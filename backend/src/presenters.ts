import { fromCents } from './domain/money';
import { EventRecord, UserRecord } from './domain/types';
import { BookingWithEvent } from './repositories/types';

/*
 * Presenters turn domain records into the JSON the API returns:
 * no password hashes, cents become decimal prices, dates become ISO strings.
 */

export function presentUser(user: UserRecord) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function presentEvent(event: EventRecord) {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    price: fromCents(event.priceCents),
    seatsAvailable: event.seatsAvailable,
  };
}

/** `cancellable` tells the UI whether to show a Cancel button. */
export function presentBooking(booking: BookingWithEvent, now: Date) {
  const { event } = booking;
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: fromCents(booking.totalPriceCents),
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    cancellable: booking.status === 'CONFIRMED' && event.startsAt > now,
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      startsAt: event.startsAt.toISOString(),
    },
  };
}
