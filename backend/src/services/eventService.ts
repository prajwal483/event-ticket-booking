import { Clock } from '../domain/clock';
import { ConflictError, NotFoundError, ValidationError } from '../domain/errors';
import { istDayEnd, istDayStart } from '../domain/istDateRange';
import { MAX_SEATS } from '../domain/limits';
import { toCents } from '../domain/money';
import { Category, EventRecord } from '../domain/types';
import { BookingRepository, EventChanges, EventRepository, EventSearchCriteria } from '../repositories/types';

/** Event details as an admin enters them (price in currency units, e.g. 19.99). */
export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  price: number;
  seatsAvailable: number;
}

/** Search filters as the API receives them. Dates are YYYY-MM-DD days in India time. */
export interface EventSearchQuery {
  name?: string;
  venue?: string;
  category?: Category;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

/** Seats are not editable here; they change only through add-seats, bookings and cancellations. */
export type EventUpdate = Partial<Omit<EventInput, 'seatsAvailable'>>;

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async create(input: EventInput): Promise<EventRecord> {
    const { price, ...details } = input;
    const priceCents = toCents(price);
    await this.ensureCodeIsFree(input.code);
    return this.events.create({ ...details, priceCents });
  }

  async update(id: string, input: EventUpdate): Promise<EventRecord> {
    const { price, ...details } = input;
    const changes: EventChanges = { ...details };
    if (price !== undefined) changes.priceCents = toCents(price);

    await this.getExisting(id);
    if (input.code !== undefined) await this.ensureCodeIsFree(input.code, id);
    return this.events.update(id, changes);
  }

  async delete(id: string): Promise<void> {
    await this.getExisting(id);
    if ((await this.bookings.countConfirmedForEvent(id)) > 0) {
      throw new ConflictError('Cannot delete an event with confirmed bookings');
    }
    await this.events.delete(id);
  }

  listUpcoming(): Promise<EventRecord[]> {
    return this.search({});
  }

  /** Without an explicit `from` date, only events that have not started yet are returned. */
  async search(query: EventSearchQuery): Promise<EventRecord[]> {
    const criteria: EventSearchCriteria = {
      name: query.name,
      venue: query.venue,
      category: query.category,
      from: query.from ? istDayStart(query.from) : undefined,
      to: query.to ? istDayEnd(query.to) : undefined,
      minPriceCents: query.minPrice === undefined ? undefined : toCents(query.minPrice),
      maxPriceCents: query.maxPrice === undefined ? undefined : toCents(query.maxPrice),
    };
    if (query.from) return this.events.search(criteria);

    const now = this.clock.now();
    const events = await this.events.search({ ...criteria, from: now });
    return events.filter((event) => event.startsAt > now);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const event = await this.getExisting(id);
    if (event.seatsAvailable + seats > MAX_SEATS) {
      throw new ValidationError(`An event can have at most ${MAX_SEATS} seats`);
    }
    return this.events.addSeats(id, seats);
  }

  private async getExisting(id: string): Promise<EventRecord> {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }

  /** A code is free if no event uses it, or only the event being updated does. */
  private async ensureCodeIsFree(code: string, exceptEventId?: string): Promise<void> {
    const holder = await this.events.findByCode(code);
    if (holder && holder.id !== exceptEventId) {
      throw new ConflictError(`Event code '${code}' already exists`);
    }
  }
}
