import { prisma, resetDb } from '../support/db';
import { PrismaEventRepository } from '../../src/repositories/prisma/eventRepository';
import { PrismaBookingRepository } from '../../src/repositories/prisma/bookingRepository';
import { PrismaUserRepository } from '../../src/repositories/prisma/userRepository';
import { ConflictError, NotFoundError } from '../../src/domain/errors';
import { NewEvent } from '../../src/repositories/types';

const events = new PrismaEventRepository(prisma);
const bookings = new PrismaBookingRepository(prisma);
const users = new PrismaUserRepository(prisma);

function newEvent(overrides: Partial<NewEvent> = {}) {
  return events.create({
    code: 'ROCK24',
    name: 'Rock Night',
    venue: 'Pune Arena',
    category: 'CONCERT',
    startsAt: new Date('2030-01-10T14:30:00Z'),
    priceCents: 1999,
    seatsAvailable: 3,
    ...overrides,
  });
}

function newUser() {
  return users.create({ name: 'Asha', email: 'asha@example.com', passwordHash: 'x', role: 'USER' });
}

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('PrismaBookingRepository', () => {
  it('returns null and leaves seats unchanged when tickets exceed seats', async () => {
    const event = await newEvent();
    const user = await newUser();

    const booking = await bookings.createWithSeatDecrement({
      userId: user.id, eventId: event.id, tickets: 4, totalPriceCents: 7996, bookedAt: new Date(),
    });

    expect(booking).toBeNull();
    expect((await events.findById(event.id))?.seatsAvailable).toBe(3);
  });

  it('decrements seats and stores a CONFIRMED booking', async () => {
    const event = await newEvent();
    const user = await newUser();
    const bookedAt = new Date('2026-12-10T10:00:00Z');

    const booking = await bookings.createWithSeatDecrement({
      userId: user.id, eventId: event.id, tickets: 2, totalPriceCents: 3998, bookedAt,
    });

    expect(booking).toMatchObject({ tickets: 2, totalPriceCents: 3998, status: 'CONFIRMED', bookedAt, cancelledAt: null });
    expect((await events.findById(event.id))?.seatsAvailable).toBe(1);
  });

  it('restores seats and marks the booking CANCELLED with cancelledAt', async () => {
    const event = await newEvent();
    const user = await newUser();
    const booking = await bookings.createWithSeatDecrement({
      userId: user.id, eventId: event.id, tickets: 2, totalPriceCents: 3998, bookedAt: new Date(),
    });
    const cancelledAt = new Date('2026-12-11T10:00:00Z');

    const cancelled = await bookings.cancelAndRestoreSeats(booking!.id, cancelledAt);

    expect(cancelled).toMatchObject({ status: 'CANCELLED', cancelledAt });
    expect((await events.findById(event.id))?.seatsAvailable).toBe(3);
  });

  it('returns null and restores nothing when the booking is already cancelled', async () => {
    const event = await newEvent();
    const user = await newUser();
    const booking = await bookings.createWithSeatDecrement({
      userId: user.id, eventId: event.id, tickets: 2, totalPriceCents: 3998, bookedAt: new Date(),
    });

    const results = await Promise.all([
      bookings.cancelAndRestoreSeats(booking!.id, new Date()),
      bookings.cancelAndRestoreSeats(booking!.id, new Date()),
    ]);

    expect(results.filter((r) => r === null)).toHaveLength(1);
    expect((await events.findById(event.id))?.seatsAvailable).toBe(3);
  });

  it("lists a user's bookings newest first with the event attached", async () => {
    const event = await newEvent({ seatsAvailable: 10 });
    const user = await newUser();
    const base = { userId: user.id, eventId: event.id, tickets: 1, totalPriceCents: 1999 };
    await bookings.createWithSeatDecrement({ ...base, bookedAt: new Date('2026-12-01T00:00:00Z') });
    await bookings.createWithSeatDecrement({ ...base, bookedAt: new Date('2026-12-05T00:00:00Z') });

    const list = await bookings.findByUserWithEvent(user.id);

    expect(list.map((b) => b.bookedAt.toISOString())).toEqual(['2026-12-05T00:00:00.000Z', '2026-12-01T00:00:00.000Z']);
    expect(list[0].event.code).toBe('ROCK24');
  });

  it('counts only confirmed bookings for an event', async () => {
    const event = await newEvent({ seatsAvailable: 10 });
    const user = await newUser();
    const base = { userId: user.id, eventId: event.id, tickets: 1, totalPriceCents: 1999, bookedAt: new Date() };
    const first = await bookings.createWithSeatDecrement(base);
    await bookings.createWithSeatDecrement(base);
    await bookings.cancelAndRestoreSeats(first!.id, new Date());

    expect(await bookings.countConfirmedForEvent(event.id)).toBe(1);
  });
});

describe('PrismaEventRepository', () => {
  it('matches name case-insensitively and bounds startsAt inclusively', async () => {
    await newEvent({ code: 'A', name: 'Rock Night', startsAt: new Date('2030-01-10T00:00:00Z') });
    await newEvent({ code: 'B', name: 'Jazz Evening', startsAt: new Date('2030-01-10T00:00:00Z') });
    await newEvent({ code: 'C', name: 'Rock Morning', startsAt: new Date('2030-01-11T00:00:00Z') });

    const found = await events.search({
      name: 'rock',
      from: new Date('2030-01-01T00:00:00Z'),
      to: new Date('2030-01-10T00:00:00Z'),
    });

    expect(found.map((e) => e.code)).toEqual(['A']);
  });

  it('filters by category, venue and price range, ordered by start time', async () => {
    await newEvent({ code: 'A', category: 'SPORTS', venue: 'Wankhede Stadium', priceCents: 5000, startsAt: new Date('2030-02-01T00:00:00Z') });
    await newEvent({ code: 'B', category: 'SPORTS', venue: 'Wankhede Stadium', priceCents: 1000, startsAt: new Date('2030-01-01T00:00:00Z') });
    await newEvent({ code: 'C', category: 'SPORTS', venue: 'Wankhede Stadium', priceCents: 9000 });
    await newEvent({ code: 'D', category: 'THEATRE', venue: 'Wankhede Stadium', priceCents: 1000 });

    const found = await events.search({ category: 'SPORTS', venue: 'wankhede', minPriceCents: 1000, maxPriceCents: 5000 });

    expect(found.map((e) => e.code)).toEqual(['B', 'A']);
  });

  it('adds seats to an event', async () => {
    const event = await newEvent();
    expect((await events.addSeats(event.id, 50)).seatsAvailable).toBe(53);
  });

  it('updates event details', async () => {
    const event = await newEvent();
    const updated = await events.update(event.id, { name: 'Rock Night II', priceCents: 2500 });
    expect(updated).toMatchObject({ name: 'Rock Night II', priceCents: 2500, code: 'ROCK24' });
  });

  it('refuses, in one atomic step, to delete an event that has a confirmed booking', async () => {
    const event = await newEvent();
    const user = await newUser();
    await bookings.createWithSeatDecrement({
      userId: user.id, eventId: event.id, tickets: 1, totalPriceCents: 1999, bookedAt: new Date(),
    });

    expect(await events.deleteUnlessBooked(event.id)).toBe(false);
    expect(await events.findById(event.id)).not.toBeNull();
    expect(await bookings.countConfirmedForEvent(event.id)).toBe(1);
  });

  it('deletes an event together with its cancelled bookings', async () => {
    const event = await newEvent();
    const user = await newUser();
    const booking = await bookings.createWithSeatDecrement({
      userId: user.id, eventId: event.id, tickets: 1, totalPriceCents: 1999, bookedAt: new Date(),
    });
    await bookings.cancelAndRestoreSeats(booking!.id, new Date());

    expect(await events.deleteUnlessBooked(event.id)).toBe(true);

    expect(await events.findById(event.id)).toBeNull();
    expect(await bookings.findById(booking!.id)).toBeNull();
  });

  it('finds an event by its code', async () => {
    await newEvent({ code: 'ROCK24' });
    expect((await events.findByCode('ROCK24'))?.name).toBe('Rock Night');
    expect(await events.findByCode('NOPE')).toBeNull();
  });
});

describe('database constraint errors', () => {
  it('turns a duplicate event code into a ConflictError', async () => {
    await newEvent({ code: 'ROCK24' });
    await expect(newEvent({ code: 'ROCK24' })).rejects.toThrow(new ConflictError("Event code 'ROCK24' already exists"));
  });

  it('turns an update to a taken code into a ConflictError', async () => {
    await newEvent({ code: 'TAKEN' });
    const event = await newEvent({ code: 'MINE' });
    await expect(events.update(event.id, { code: 'TAKEN' })).rejects.toThrow(new ConflictError("Event code 'TAKEN' already exists"));
  });

  it('turns a duplicate email into a ConflictError', async () => {
    await newUser();
    await expect(newUser()).rejects.toThrow(new ConflictError('An account with this email already exists'));
  });

  it('turns an event that vanished mid-request into a NotFoundError', async () => {
    await expect(events.addSeats('missing', 5)).rejects.toThrow(new NotFoundError('Event not found'));
    await expect(events.update('missing', { name: 'x' })).rejects.toThrow(new NotFoundError('Event not found'));
  });
});

describe('PrismaUserRepository', () => {
  it('creates and finds users by email and id', async () => {
    const user = await newUser();
    expect((await users.findByEmail('asha@example.com'))?.id).toBe(user.id);
    expect((await users.findById(user.id))?.email).toBe('asha@example.com');
    expect(await users.findByEmail('missing@example.com')).toBeNull();
  });
});
