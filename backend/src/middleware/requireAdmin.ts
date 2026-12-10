import { RequestHandler } from 'express';
import { ForbiddenError } from '../domain/errors';
import { currentUser } from './authenticate';

/** Must run after `authenticate`. */
export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (currentUser(res).role !== 'ADMIN') {
    throw new ForbiddenError('Admin access required');
  }
  next();
};
