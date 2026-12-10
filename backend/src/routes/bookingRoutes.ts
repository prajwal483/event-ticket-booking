import { Router } from 'express';
import { bookingController } from '../controllers/bookingController';
import { Clock } from '../domain/clock';
import { BookingService } from '../services/bookingService';

/** Mounted behind `authenticate`. Booking itself lives at POST /api/events/:id/book. */
export function bookingRoutes(bookings: BookingService, clock: Clock): Router {
  const controller = bookingController(bookings, clock);
  return Router()
    .get('/me', controller.listMine)
    .post('/:id/cancel', controller.cancel);
}
