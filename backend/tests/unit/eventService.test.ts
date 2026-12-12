import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors';
import { EventInput, EventService } from '../../src/services/eventService';
import { NewEvent } from '../../src/repositories/types';
import { FixedClock, InMemoryBookingRepository, InMemoryEventRepository } from '../support/fakes';

const NOW = new Date('2026-12-10T12:00:00Z');

function setup() {
  const events = new InMemoryEventRepository();
  const bookings = new InMemoryBookingRepository(events);
  const clock = new FixedClock(NOW);
  return { events, bookings, clock, service: new EventService(events, clock) };
}

function input(overrides: Partial<EventInput> = {}): EventInput {
  return {
    code: 'ROCK24',
    name: 'Rock Night',
    venue: 'Pune Arena',
    category: 'CONCERT',
    startsAt: new Date('2026-12-20T14:30:00Z'),
    price: 19.99,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Puts an event straight into the fake store, e.g. one that has already started. */
function storeDirectly(events: InMemoryEventRepository, overrides: Partial<NewEvent> = {}) {
  const { price, ...details } = input();
  return events.create({ ...details, priceCents: Math.round(price * 100), ...overrides });
}

describe('EventService.create', () => {
  it('stores the price in cents', async () => {
    const { service } = setup();

    const event = await service.create(input());

    expect(event).toMatchObject({ code: 'ROCK24', priceCents: 1999, seatsAvailable: 100 });
  });

  it('rejects a duplicate event code', async () => {
    const { service } = setup();
    await service.create(input());

    await expect(service.create(input({ name: 'Another' }))).rejects.toThrow(
      new ConflictError("Event code 'ROCK24' already exists"),
    );
  });

  it.each([
    ['in the past', new Date('2026-12-09T12:00:00Z')],
    ['right now', NOW],
  ])('rejects an event that starts %s', async (_label, startsAt) => {
    const { service, events } = setup();

    await expect(service.create(input({ startsAt }))).rejects.toThrow(
      new ValidationError('Event date must be in the future'),
    );
    expect(events.events).toHaveLength(0);
  });

  it('rejects a price with more than two decimals', async () => {
    const { service } = setup();
    await expect(service.create(input({ price: 10.999 }))).rejects.toThrow(ValidationError);
  });
});

describe('EventService.update', () => {
  it('changes the given fields only', async () => {
    const { service } = setup();
    const event = await service.create(input());

    const updated = await service.update(event.id, { name: 'Rock Night II', price: 25 });

    expect(updated).toMatchObject({ name: 'Rock Night II', priceCents: 2500, venue: 'Pune Arena', seatsAvailable: 100 });
  });

  it('rejects a code already used by another event', async () => {
    const { service } = setup();
    await service.create(input({ code: 'TAKEN' }));
    const event = await service.create(input());

    await expect(service.update(event.id, { code: 'TAKEN' })).rejects.toThrow(
      new ConflictError("Event code 'TAKEN' already exists"),
    );
  });

  it('accepts the event keeping its own unchanged code', async () => {
    const { service } = setup();
    const event = await service.create(input());

    const updated = await service.update(event.id, { code: 'ROCK24', venue: 'Mumbai Dome' });

    expect(updated).toMatchObject({ code: 'ROCK24', venue: 'Mumbai Dome' });
  });

  it('rejects an unknown event', async () => {
    const { service } = setup();
    await expect(service.update('missing', { name: 'x' })).rejects.toThrow(new NotFoundError('Event not found'));
  });

  it('refuses to move an event into the past', async () => {
    const { service } = setup();
    const event = await service.create(input());

    await expect(service.update(event.id, { startsAt: new Date('2026-12-01T10:00:00Z') })).rejects.toThrow(
      new ValidationError('Event date must be in the future'),
    );
  });

  it('still lets an admin fix the name of an event that has already started', async () => {
    const { service, events } = setup();
    const started = await storeDirectly(events, { startsAt: new Date('2026-12-01T10:00:00Z') });

    expect(await service.update(started.id, { name: 'Rock Night (Pune)' })).toMatchObject({ name: 'Rock Night (Pune)' });
  });
});

describe('EventService.delete', () => {
  it('refuses to delete an event that has confirmed bookings', async () => {
    const { service, bookings } = setup();
    const event = await service.create(input());
    await bookings.createWithSeatDecrement({ userId: 'u1', eventId: event.id, tickets: 1, totalPriceCents: 1999, bookedAt: NOW });

    await expect(service.delete(event.id)).rejects.toThrow(
      new ConflictError('Cannot delete an event with booking history'),
    );
  });

  it('refuses deletion when bookings are cancelled', async () => {
    const { service, bookings, events } = setup();
    const event = await service.create(input());
    const booking = await bookings.createWithSeatDecrement({ userId: 'u1', eventId: event.id, tickets: 1, totalPriceCents: 1999, bookedAt: NOW });
    await bookings.cancelAndRestoreSeats(booking!.id, NOW);

    await expect(service.delete(event.id)).rejects.toThrow(new ConflictError('Cannot delete an event with booking history'));

    expect(await events.findById(event.id)).not.toBeNull();
  });

  it('rejects an unknown event', async () => {
    const { service } = setup();
    await expect(service.delete('missing')).rejects.toThrow(new NotFoundError('Event not found'));
  });
});

describe('EventService.listUpcoming', () => {
  it('returns only events that have not started, earliest first', async () => {
    const { service, events } = setup();
    await service.create(input({ code: 'LATER', startsAt: new Date('2026-12-30T10:00:00Z') }));
    await storeDirectly(events, { code: 'PAST', startsAt: new Date('2026-12-01T10:00:00Z') });
    await storeDirectly(events, { code: 'NOW', startsAt: NOW });
    await service.create(input({ code: 'SOON', startsAt: new Date('2026-12-11T10:00:00Z') }));

    const upcoming = await service.listUpcoming();

    expect(upcoming.map((e) => e.code)).toEqual(['SOON', 'LATER']);
  });
});

describe('EventService.addSeats', () => {
  it('adds seats to the event', async () => {
    const { service } = setup();
    const event = await service.create(input({ seatsAvailable: 10 }));

    expect((await service.addSeats(event.id, 50)).seatsAvailable).toBe(60);
  });

  it('rejects an unknown event', async () => {
    const { service } = setup();
    await expect(service.addSeats('missing', 5)).rejects.toThrow(new NotFoundError('Event not found'));
  });
});

describe('EventService.search', () => {
  async function seed(service: EventService, events: InMemoryEventRepository) {
    await service.create(input({ code: 'ROCK', name: 'Rock Night', category: 'CONCERT', price: 20, startsAt: new Date('2026-12-15T10:00:00Z') }));
    await service.create(input({ code: 'JAZZ', name: 'Jazz Evening', category: 'CONCERT', price: 50, startsAt: new Date('2026-12-16T10:00:00Z') }));
    await service.create(input({ code: 'IPL', name: 'Rock Cricket Cup', category: 'SPORTS', venue: 'Wankhede', price: 80, startsAt: new Date('2026-12-17T10:00:00Z') }));
    await storeDirectly(events, { code: 'PAST', name: 'Rock Classic', category: 'CONCERT', priceCents: 2000, startsAt: new Date('2026-12-01T10:00:00Z') });
  }

  it('returns only upcoming events when no criteria are given', async () => {
    const { service, events } = setup();
    await seed(service, events);

    const found = await service.search({});

    expect(found.map((e) => e.code)).toEqual(['ROCK', 'JAZZ', 'IPL']);
  });

  it('combines name and category with AND', async () => {
    const { service, events } = setup();
    await seed(service, events);

    const found = await service.search({ name: 'rock', category: 'CONCERT' });

    expect(found.map((e) => e.code)).toEqual(['ROCK']);
  });

  it('filters by venue', async () => {
    const { service, events } = setup();
    await seed(service, events);

    expect((await service.search({ venue: 'wankhede' })).map((e) => e.code)).toEqual(['IPL']);
  });

  it('treats the date range as whole days in India time', async () => {
    const { service } = setup();
    // 23:59 IST on 20 Dec is 18:29 UTC; 00:01 IST on 21 Dec is 18:31 UTC.
    await service.create(input({ code: 'LATE', startsAt: new Date('2026-12-20T18:29:00Z') }));
    await service.create(input({ code: 'NEXT', startsAt: new Date('2026-12-20T18:31:00Z') }));
    await service.create(input({ code: 'EARLY', startsAt: new Date('2026-12-19T18:30:00Z') }));

    const found = await service.search({ from: '2026-12-20', to: '2026-12-20' });

    expect(found.map((e) => e.code)).toEqual(['EARLY', 'LATE']);
  });

  it('includes past events when a start date is given explicitly', async () => {
    const { service, events } = setup();
    await seed(service, events);

    const found = await service.search({ name: 'rock', from: '2026-11-01' });

    expect(found.map((e) => e.code)).toEqual(['PAST', 'ROCK', 'IPL']);
  });

  it('filters by an inclusive price range', async () => {
    const { service, events } = setup();
    await seed(service, events);

    const found = await service.search({ minPrice: 20, maxPrice: 50 });

    expect(found.map((e) => e.code)).toEqual(['ROCK', 'JAZZ']);
  });
});
