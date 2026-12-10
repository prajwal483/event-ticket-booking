import { RequestHandler } from 'express';
import { Clock } from '../domain/clock';
import { currentUser } from '../middleware/authenticate';
import { presentBooking } from '../presenters';
import { BookingService } from '../services/bookingService';

type IdParams = { id: string };

export function bookingController(bookings: BookingService, clock: Clock) {
  const book: RequestHandler<IdParams> = async (req, res) => {
    const booking = await bookings.book(currentUser(res).id, req.params.id, req.body.tickets);
    res.status(201).json(presentBooking(booking, clock.now()));
  };

  const listMine: RequestHandler = async (_req, res) => {
    const now = clock.now();
    res.json((await bookings.listMine(currentUser(res).id)).map((booking) => presentBooking(booking, now)));
  };

  const cancel: RequestHandler<IdParams> = async (req, res) => {
    const booking = await bookings.cancel(currentUser(res).id, req.params.id);
    res.json(presentBooking(booking, clock.now()));
  };

  return { book, listMine, cancel };
}
