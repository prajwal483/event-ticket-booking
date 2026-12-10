import { Router } from 'express';
import { eventController } from '../controllers/eventController';
import { requireAdmin } from '../middleware/requireAdmin';
import { validate } from '../middleware/validate';
import { EventService } from '../services/eventService';
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from '../validation/schemas';

/** Mounted behind `authenticate`, so every route here needs a logged-in user. */
export function eventRoutes(events: EventService): Router {
  const controller = eventController(events);
  return Router()
    .get('/', controller.list)
    .get('/search', validate(searchEventsSchema, 'query'), controller.search)
    .post('/', requireAdmin, validate(createEventSchema), controller.create)
    .put('/:id', requireAdmin, validate(updateEventSchema), controller.update)
    .delete('/:id', requireAdmin, controller.remove)
    .post('/:id/add-seats', requireAdmin, validate(addSeatsSchema), controller.addSeats);
}
