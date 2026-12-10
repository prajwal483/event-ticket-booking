import { RequestHandler } from 'express';
import { z } from 'zod';
import { ValidationError } from '../domain/errors';

/**
 * Validates the request body or query string against a zod schema.
 * The parsed (trimmed/coerced) value replaces `req.body`, or is stored on
 * `res.locals.query` because Express 5 makes `req.query` read-only.
 */
export function validate(schema: z.ZodType, source: 'body' | 'query' = 'body'): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(source === 'body' ? (req.body ?? {}) : req.query);
    if (!result.success) {
      throw new ValidationError(describeIssue(result.error.issues[0]));
    }
    if (source === 'body') req.body = result.data;
    else res.locals.query = result.data;
    next();
  };
}

function describeIssue(issue: z.core.$ZodIssue): string {
  const field = issue.path.join('.');
  return field ? `${field}: ${issue.message}` : issue.message;
}
