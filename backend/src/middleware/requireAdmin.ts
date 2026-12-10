import { RequestHandler } from 'express';
import { ForbiddenError } from '../domain/errors';
import { CurrentUser } from './authenticate';

/** Must run after `authenticate`. */
export const requireAdmin: RequestHandler = (_req, res, next) => {
  if ((res.locals.user as CurrentUser).role !== 'ADMIN') {
    throw new ForbiddenError('Admin access required');
  }
  next();
};
