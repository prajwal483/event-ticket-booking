import { Router } from 'express';

// Placeholder so auth can be tested against a protected route; replaced when bookings land.
export function bookingRoutes(): Router {
  return Router().get('/me', (_req, res) => {
    res.json([]);
  });
}
