import { fromCents } from './domain/money';
import { EventRecord, UserRecord } from './domain/types';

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
