import { NotFoundError, ValidationError } from '../../src/domain/errors';
import { NewEvent } from '../../src/repositories/types';
import { BookingService } from '../../src/services/bookingService';
import { FixedClock, InMemoryBookingRepository, InMemoryEventRepository } from '../support/fakes';

const NOW = new Date('2026-12-10T12:00:00Z');

function setup() {
  const events = new InMemoryEventRepository();
  const bookings = new InMemoryBookingRepository(events);
  const clock = new FixedClock(NOW);
  return { events, bookings, clock, service: new BookingService(events, bookings, clock) };
}

function eventData(overrides: Partial<NewEvent> = {}): NewEvent {
  return {
    code: 'ROCK24',
    name: 'Rock Night',
    venue: 'Pune Arena',
    category: 'CONCERT',
    startsAt: new Date('2026-12-20T14:30:00Z'),
    priceCents: 1999,
    seatsAvailable: 3,
    ...overrides,
  };
}

describe('BookingService.book', () => {
  it.each([0, -1, 2.5])('rejects %p tickets and leaves seats unchanged', async (tickets) => {
    const { service, events } = setup();
    const event = await events.create(eventData());

    await expect(service.book('u1', event.id, tickets)).rejects.toThrow(
      new ValidationError('Tickets must be a whole number of at least 1'),
    );
    expect((await events.findById(event.id))?.seatsAvailable).toBe(3);
  });

  it('rejects an unknown event', async () => {
    const { service } = setup();
    await expect(service.book('u1', 'missing', 1)).rejects.toThrow(new NotFoundError('Event not found'));
  });

  it('rejects an event that has already started', async () => {
    const { service, events } = setup();
    const event = await events.create(eventData({ startsAt: NOW }));

    await expect(service.book('u1', event.id, 1)).rejects.toThrow(new ValidationError('Event has already started'));
  });

  it('rejects more tickets than seats available and leaves seats unchanged', async () => {
    const { service, events } = setup();
    const event = await events.create(eventData({ seatsAvailable: 3 }));

    await expect(service.book('u1', event.id, 4)).rejects.toThrow(new ValidationError('Only 3 seats available'));
    expect((await events.findById(event.id))?.seatsAvailable).toBe(3);
  });

  it('says "1 seat" rather than "1 seats" when one is left', async () => {
    const { service, events } = setup();
    const event = await events.create(eventData({ seatsAvailable: 1 }));

    await expect(service.book('u1', event.id, 2)).rejects.toThrow(new ValidationError('Only 1 seat available'));
  });

  it('can book exactly the remaining seats', async () => {
    const { service, events } = setup();
    const event = await events.create(eventData({ seatsAvailable: 3 }));

    await service.book('u1', event.id, 3);

    expect((await events.findById(event.id))?.seatsAvailable).toBe(0);
  });

  it('stores total = current price x tickets, booked now, as CONFIRMED', async () => {
    const { service, events } = setup();
    const event = await events.create(eventData({ priceCents: 1999 }));

    const booking = await service.book('u1', event.id, 3);

    expect(booking).toMatchObject({
      userId: 'u1',
      eventId: event.id,
      tickets: 3,
      totalPriceCents: 5997,
      bookedAt: NOW,
      status: 'CONFIRMED',
      cancelledAt: null,
    });
  });

  it('keeps the booked total when the event price changes later', async () => {
    const { service, events, bookings } = setup();
    const event = await events.create(eventData({ priceCents: 1999 }));
    const booking = await service.book('u1', event.id, 2);

    await events.update(event.id, { priceCents: 5000 });

    expect((await bookings.findById(booking.id))?.totalPriceCents).toBe(3998);
  });
});
