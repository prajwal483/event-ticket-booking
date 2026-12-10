import { Router } from 'express';
import { bookingController } from '../controllers/bookingController';
import { eventController } from '../controllers/eventController';
import { Clock } from '../domain/clock';
import { requireAdmin } from '../middleware/requireAdmin';
import { validate } from '../middleware/validate';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import { addSeatsSchema, bookTicketsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from '../validation/schemas';

/** Mounted behind `authenticate`, so every route here needs a logged-in user. */
export function eventRoutes(events: EventService, bookings: BookingService, clock: Clock): Router {
  const controller = eventController(events);
  const booking = bookingController(bookings, clock);
  return Router()
    .get('/', controller.list)
    .get('/search', validate(searchEventsSchema, 'query'), controller.search)
    .post('/', requireAdmin, validate(createEventSchema), controller.create)
    .put('/:id', requireAdmin, validate(updateEventSchema), controller.update)
    .delete('/:id', requireAdmin, controller.remove)
    .post('/:id/add-seats', requireAdmin, validate(addSeatsSchema), controller.addSeats)
    .post('/:id/book', validate(bookTicketsSchema), booking.book);
}
