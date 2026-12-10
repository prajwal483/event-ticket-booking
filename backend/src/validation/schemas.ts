import { z } from 'zod';
import { CATEGORIES } from '../domain/types';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().pipe(z.email('Enter a valid email address')),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});

const category = z.enum(CATEGORIES, { error: `Category must be one of ${CATEGORIES.join(', ')}` });
const price = z.number().min(0, 'Price cannot be negative');
const startsAt = z.iso.datetime({ offset: true, error: 'startsAt must be an ISO date-time' }).transform((value) => new Date(value));
const code = z.string().trim().min(1, 'Code is required').max(50);
const text = (field: string) => z.string().trim().min(1, `${field} is required`).max(200);

export const createEventSchema = z.object({
  code,
  name: text('Name'),
  venue: text('Venue'),
  category,
  startsAt,
  price,
  seatsAvailable: z.number().int('Seats must be a whole number').min(0, 'Seats cannot be negative'),
});

// Strict: seatsAvailable (or anything unknown) is rejected rather than silently ignored.
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Seats must be at least 1'),
});
