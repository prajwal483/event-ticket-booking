import cors from 'cors';
import express, { Express } from 'express';
import { Config } from './config';
import { AppDeps } from './container';
import { authenticate } from './middleware/authenticate';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/authRoutes';
import { bookingRoutes } from './routes/bookingRoutes';
import { eventRoutes } from './routes/eventRoutes';

/** Builds the Express app without listening, so tests can drive it with supertest. */
export function createApp(deps: AppDeps, config: Pick<Config, 'corsOrigin'>): Express {
  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(deps.authService));

  const requireUser = authenticate(deps.tokens, deps.users);
  app.use('/api/events', requireUser, eventRoutes(deps.eventService, deps.bookingService, deps.clock));
  app.use('/api/bookings', requireUser, bookingRoutes(deps.bookingService, deps.clock));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
