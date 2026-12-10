import { Clock } from '../domain/clock';
import { NotFoundError, ValidationError } from '../domain/errors';
import { EventRecord } from '../domain/types';
import { BookingRepository, BookingWithEvent, EventRepository } from '../repositories/types';

export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Books tickets for a user. Rules are checked in this order:
   * valid ticket count → event exists → event not started → enough seats.
   */
  async book(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Tickets must be a whole number of at least 1');
    }
    const event = await this.getExistingEvent(eventId);
    const now = this.clock.now();
    this.ensureNotStarted(event, now);
    if (tickets > event.seatsAvailable) throw notEnoughSeats(event.seatsAvailable);

    const booking = await this.bookings.createWithSeatDecrement({
      userId,
      eventId,
      tickets,
      totalPriceCents: event.priceCents * tickets,
      bookedAt: now,
    });
    // Someone else may have taken the seats between our read and the atomic update.
    if (!booking) throw notEnoughSeats((await this.getExistingEvent(eventId)).seatsAvailable);
    return { ...booking, event: { ...event, seatsAvailable: event.seatsAvailable - tickets } };
  }

  private async getExistingEvent(eventId: string): Promise<EventRecord> {
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }

  private ensureNotStarted(event: EventRecord, now: Date): void {
    if (event.startsAt <= now) throw new ValidationError('Event has already started');
  }
}

function notEnoughSeats(seatsAvailable: number): ValidationError {
  return new ValidationError(`Only ${seatsAvailable} ${seatsAvailable === 1 ? 'seat' : 'seats'} available`);
}
