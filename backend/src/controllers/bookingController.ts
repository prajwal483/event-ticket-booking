import { RequestHandler } from 'express';
import { Clock } from '../domain/clock';
import { CurrentUser } from '../middleware/authenticate';
import { presentBooking } from '../presenters';
import { BookingService } from '../services/bookingService';

type IdParams = { id: string };

export function bookingController(bookings: BookingService, clock: Clock) {
  const book: RequestHandler<IdParams> = async (req, res) => {
    const user = res.locals.user as CurrentUser;
    const booking = await bookings.book(user.id, req.params.id, req.body.tickets);
    res.status(201).json(presentBooking(booking, clock.now()));
  };

  const listMine: RequestHandler = async (_req, res) => {
    const user = res.locals.user as CurrentUser;
    const now = clock.now();
    res.json((await bookings.listMine(user.id)).map((booking) => presentBooking(booking, now)));
  };

  const cancel: RequestHandler<IdParams> = async (req, res) => {
    const user = res.locals.user as CurrentUser;
    const booking = await bookings.cancel(user.id, req.params.id);
    res.json(presentBooking(booking, clock.now()));
  };

  return { book, listMine, cancel };
}
