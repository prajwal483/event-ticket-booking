import { Clock } from '../../src/domain/clock';
import { BookingRecord, EventRecord, UserRecord } from '../../src/domain/types';
import {
  BookingRepository,
  BookingWithEvent,
  EventChanges,
  EventRepository,
  EventSearchCriteria,
  NewBooking,
  NewEvent,
  NewUser,
  UserRepository,
} from '../../src/repositories/types';

/** A clock that only moves when the test says so. */
export class FixedClock implements Clock {
  constructor(public current: Date) {}
  now(): Date {
    return new Date(this.current);
  }
}

function idFactory(prefix: string) {
  let next = 1;
  return () => `${prefix}${next++}`;
}

export class InMemoryUserRepository implements UserRepository {
  readonly users: UserRecord[] = [];
  private nextId = idFactory('u');

  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: string) {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(data: NewUser) {
    const user = { ...data, id: this.nextId(), createdAt: new Date() };
    this.users.push(user);
    return user;
  }
}

export class InMemoryEventRepository implements EventRepository {
  readonly events: EventRecord[] = [];
  private nextId = idFactory('e');

  async create(data: NewEvent) {
    const now = new Date();
    const event = { ...data, id: this.nextId(), createdAt: now, updatedAt: now };
    this.events.push(event);
    return { ...event };
  }

  async findById(id: string) {
    const event = this.events.find((e) => e.id === id);
    return event ? { ...event } : null;
  }

  async findByCode(code: string) {
    const event = this.events.find((e) => e.code === code);
    return event ? { ...event } : null;
  }

  async update(id: string, changes: EventChanges) {
    const event = this.mustFind(id);
    Object.assign(event, changes, { updatedAt: new Date() });
    return { ...event };
  }

  /** Set by the booking fake so this fake can see bookings, as the database can. */
  hasConfirmedBooking: (eventId: string) => boolean = () => false;

  async deleteUnlessBooked(id: string) {
    if (this.hasConfirmedBooking(id)) return false;
    this.events.splice(this.events.indexOf(this.mustFind(id)), 1);
    return true;
  }

  async search(c: EventSearchCriteria) {
    const contains = (value: string, part?: string) => !part || value.toLowerCase().includes(part.toLowerCase());
    return this.events
      .filter((e) => contains(e.name, c.name) && contains(e.venue, c.venue))
      .filter((e) => !c.category || e.category === c.category)
      .filter((e) => (!c.from || e.startsAt >= c.from) && (!c.to || e.startsAt <= c.to))
      .filter((e) => (c.minPriceCents === undefined || e.priceCents >= c.minPriceCents)
        && (c.maxPriceCents === undefined || e.priceCents <= c.maxPriceCents))
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map((e) => ({ ...e }));
  }

  async addSeats(id: string, seats: number) {
    const event = this.mustFind(id);
    event.seatsAvailable += seats;
    return { ...event };
  }

  mustFind(id: string): EventRecord {
    const event = this.events.find((e) => e.id === id);
    if (!event) throw new Error(`fake: no event ${id}`);
    return event;
  }
}

export class InMemoryBookingRepository implements BookingRepository {
  readonly bookings: BookingRecord[] = [];
  private nextId = idFactory('b');

  constructor(private readonly events: InMemoryEventRepository) {
    events.hasConfirmedBooking = (eventId) =>
      this.bookings.some((b) => b.eventId === eventId && b.status === 'CONFIRMED');
  }

  async createWithSeatDecrement(data: NewBooking) {
    const event = this.events.mustFind(data.eventId);
    if (event.seatsAvailable < data.tickets) return null;
    event.seatsAvailable -= data.tickets;
    const booking: BookingRecord = { ...data, id: this.nextId(), status: 'CONFIRMED', cancelledAt: null };
    this.bookings.push(booking);
    return { ...booking };
  }

  async findById(id: string) {
    const booking = this.bookings.find((b) => b.id === id);
    return booking ? { ...booking } : null;
  }

  async findByUserWithEvent(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
      .map((b) => ({ ...b, event: { ...this.events.mustFind(b.eventId) } }));
  }

  async cancelAndRestoreSeats(id: string, cancelledAt: Date) {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) throw new Error(`fake: no booking ${id}`);
    if (booking.status === 'CANCELLED') return null;
    booking.status = 'CANCELLED';
    booking.cancelledAt = cancelledAt;
    this.events.mustFind(booking.eventId).seatsAvailable += booking.tickets;
    return { ...booking };
  }

  async countConfirmedForEvent(eventId: string) {
    return this.bookings.filter((b) => b.eventId === eventId && b.status === 'CONFIRMED').length;
  }
}
