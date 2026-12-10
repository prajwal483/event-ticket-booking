import { z } from 'zod';
import { MAX_PRICE, MAX_SEATS } from '../domain/limits';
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
const price = z.number().min(0, 'Price cannot be negative').max(MAX_PRICE, `Price cannot be more than ${MAX_PRICE}`);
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
  seatsAvailable: z
    .number()
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative')
    .max(MAX_SEATS, `An event can have at most ${MAX_SEATS} seats`),
});

// Strict: seatsAvailable (or anything unknown) is rejected rather than silently ignored.
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

export const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1')
    .max(MAX_SEATS, `An event can have at most ${MAX_SEATS} seats`),
});

// Query-string values arrive as strings; blank ones (e.g. an empty search box) count as "not given".
const blankToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalQuery = <T extends z.ZodType>(schema: T) => z.preprocess(blankToUndefined, schema.optional());
const day = z.iso.date({ error: 'Dates must be real dates in the form YYYY-MM-DD' });
const queryPrice = z.coerce
  .number({ error: 'Price must be a number' })
  .min(0, 'Price cannot be negative')
  .max(MAX_PRICE, `Price cannot be more than ${MAX_PRICE}`);

export const searchEventsSchema = z
  .object({
    name: optionalQuery(z.string().trim()),
    venue: optionalQuery(z.string().trim()),
    category: optionalQuery(category),
    from: optionalQuery(day),
    to: optionalQuery(day),
    minPrice: optionalQuery(queryPrice),
    maxPrice: optionalQuery(queryPrice),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: 'from cannot be after to' });

// No coercion: { "tickets": "2" } is a client bug and gets a 400, not a silent fix.
export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Tickets must be a whole number of at least 1' })
    .int('Tickets must be a whole number of at least 1')
    .min(1, 'Tickets must be a whole number of at least 1'),
});
