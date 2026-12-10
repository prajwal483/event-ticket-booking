import { Clock } from '../domain/clock';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../domain/errors';
import { MAX_BOOKING_TOTAL_CENTS } from '../domain/limits';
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
    const totalPriceCents = event.priceCents * tickets;
    if (totalPriceCents > MAX_BOOKING_TOTAL_CENTS) {
      throw new ValidationError('A single booking cannot cost more than ₹2 crore');
    }

    const booking = await this.bookings.createWithSeatDecrement({
      userId,
      eventId,
      tickets,
      totalPriceCents,
      bookedAt: now,
    });
    // Someone else may have taken the seats between our read and the atomic update.
    if (!booking) throw notEnoughSeats((await this.getExistingEvent(eventId)).seatsAvailable);
    return { ...booking, event: { ...event, seatsAvailable: event.seatsAvailable - tickets } };
  }

  /** Newest first, each with its event. */
  listMine(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings.findByUserWithEvent(userId);
  }

  /**
   * Cancels a booking and returns its tickets to the event. Checked in order:
   * booking exists → caller owns it → not already cancelled → event not started.
   */
  async cancel(userId: string, bookingId: string): Promise<BookingWithEvent> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
    if (booking.status === 'CANCELLED') throw alreadyCancelled();

    const now = this.clock.now();
    const event = await this.getExistingEvent(booking.eventId);
    this.ensureNotStarted(event, now);
    // A parallel cancel of the same booking may have won the race; the repository reports that as null.
    const cancelled = await this.bookings.cancelAndRestoreSeats(bookingId, now);
    if (!cancelled) throw alreadyCancelled();
    return { ...cancelled, event: { ...event, seatsAvailable: event.seatsAvailable + cancelled.tickets } };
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

function alreadyCancelled(): ConflictError {
  return new ConflictError('Booking is already cancelled');
}

function notEnoughSeats(seatsAvailable: number): ValidationError {
  return new ValidationError(`Only ${seatsAvailable} ${seatsAvailable === 1 ? 'seat' : 'seats'} available`);
}
