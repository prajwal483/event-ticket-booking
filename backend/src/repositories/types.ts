import { BookingRecord, Category, EventRecord, Role, UserRecord } from '../domain/types';

/*
 * Repository interfaces are what the services depend on (Dependency Inversion).
 * Prisma implementations live in ./prisma; unit tests use in-memory fakes.
 */

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(data: NewUser): Promise<UserRecord>;
}

export type NewEvent = Omit<EventRecord, 'id' | 'createdAt' | 'updatedAt'>;

/** Seats are deliberately absent: they only change via add-seats, bookings and cancellations. */
export type EventChanges = Partial<Omit<NewEvent, 'seatsAvailable'>>;

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: Category;
  /** Inclusive lower bound on startsAt. */
  from?: Date;
  /** Inclusive upper bound on startsAt. */
  to?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}

export interface EventRepository {
  create(data: NewEvent): Promise<EventRecord>;
  findById(id: string): Promise<EventRecord | null>;
  findByCode(code: string): Promise<EventRecord | null>;
  update(id: string, changes: EventChanges): Promise<EventRecord>;
  /**
   * Deletes the event and its (cancelled) bookings in one atomic step, unless it
   * has a confirmed booking. Returns false, deleting nothing, in that case.
   */
  deleteUnlessBooked(id: string): Promise<boolean>;
  /** Results are ordered by startsAt, earliest first. */
  search(criteria: EventSearchCriteria): Promise<EventRecord[]>;
  addSeats(id: string, seats: number): Promise<EventRecord>;
}

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceCents: number;
  bookedAt: Date;
}

export type BookingWithEvent = BookingRecord & { event: EventRecord };

export interface BookingRepository {
  /**
   * Atomically takes `tickets` seats from the event and records the booking.
   * Returns null, changing nothing, when fewer seats remain than requested.
   */
  createWithSeatDecrement(data: NewBooking): Promise<BookingRecord | null>;
  findById(id: string): Promise<BookingRecord | null>;
  /** Newest booking first. */
  findByUserWithEvent(userId: string): Promise<BookingWithEvent[]>;
  /**
   * Atomically marks a CONFIRMED booking cancelled and returns its tickets to the event.
   * Returns null, changing nothing, if the booking was already cancelled.
   */
  cancelAndRestoreSeats(id: string, cancelledAt: Date): Promise<BookingRecord | null>;
  countConfirmedForEvent(eventId: string): Promise<number>;
}
