import { Prisma } from '@prisma/client';
import { AppError } from '../../domain/errors';

// Prisma error codes: https://www.prisma.io/docs/orm/reference/error-reference
const UNIQUE_CONSTRAINT_FAILED = 'P2002';
const RECORD_NOT_FOUND = 'P2025';

interface Translations {
  /** Thrown when a unique column (email, event code) is already taken. */
  onDuplicate?: () => AppError;
  /** Thrown when the row to update disappeared before the write. */
  onMissing?: () => AppError;
}

/**
 * Runs a write and turns Prisma's constraint errors into domain errors.
 * Services check uniqueness first for a friendly message; this covers the
 * race where two requests pass that check at the same moment.
 */
export async function translatePrismaErrors<T>(write: () => Promise<T>, translations: Translations): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === UNIQUE_CONSTRAINT_FAILED && translations.onDuplicate) throw translations.onDuplicate();
      if (error.code === RECORD_NOT_FOUND && translations.onMissing) throw translations.onMissing();
    }
    throw error;
  }
}
