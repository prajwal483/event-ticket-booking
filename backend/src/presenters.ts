import { UserRecord } from './domain/types';

/*
 * Presenters turn domain records into the JSON the API returns:
 * no password hashes, cents become decimal prices, dates become ISO strings.
 */

export function presentUser(user: UserRecord) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
