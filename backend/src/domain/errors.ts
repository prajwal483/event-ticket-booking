/**
 * Base class for errors the API turns into a specific HTTP response.
 * Services throw these; the error-handler middleware maps them to JSON.
 */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string) {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string) {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
  }
}

// Errors raised in more than one place (service checks and database constraints) share one message.
export const emailTaken = () => new ConflictError('An account with this email already exists');
export const eventCodeTaken = (code: string) => new ConflictError(`Event code '${code}' already exists`);
export const eventNotFound = () => new NotFoundError('Event not found');
