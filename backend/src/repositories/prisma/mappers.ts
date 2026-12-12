import type { Booking, Event, User } from '@prisma/client';
import { BookingRecord, BookingStatus, Category, EventRecord, Role, UserRecord } from '../../domain/types';

// The database stores role/category/status as plain strings; validation guarantees
// only allowed values are ever written, so narrowing them here is safe.

export function toUserRecord(row: User): UserRecord {
  return { ...row, role: row.role as Role };
}

export function toEventRecord(row: Event): EventRecord {
  return { ...row, category: row.category as Category };
}

export function toBookingRecord(row: Booking): BookingRecord {
  return { ...row, status: row.status as BookingStatus };
}
