import { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, NotFoundError, ValidationError } from '../domain/errors';

export const notFoundHandler: RequestHandler = (req) => {
  throw new NotFoundError(`Route ${req.method} ${req.path} not found`);
};

/** Turns any thrown error into the API's `{ error: { code, message } }` shape. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const appError = toAppError(err);
  if (appError) {
    res.status(appError.status).json({ error: { code: appError.code, message: appError.message } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
};

function toAppError(err: unknown): AppError | null {
  if (err instanceof AppError) return err;
  // express.json() raises a SyntaxError with type 'entity.parse.failed' for bad JSON.
  if (isBodyParseError(err)) return new ValidationError('Request body must be valid JSON');
  return null;
}

function isBodyParseError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { type?: string }).type === 'entity.parse.failed';
}
