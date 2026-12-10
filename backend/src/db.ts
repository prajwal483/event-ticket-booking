import { PrismaClient } from '@prisma/client';

const TRANSACTION_WAIT_MS = 15_000;

/**
 * Creates the Prisma client for the app, the seed script and the tests.
 *
 * SQLite allows only one writer at a time. With Prisma's default pool of several
 * connections, simultaneous bookings fight over that lock and time out with 500s.
 * A single connection makes Prisma queue the writes instead, which is the
 * recommended setup for SQLite.
 */
export function createPrismaClient(databaseUrl = process.env.DATABASE_URL): PrismaClient {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set (see backend/.env.example)');
  }
  return new PrismaClient({
    datasourceUrl: withSingleSqliteConnection(databaseUrl),
    // With one connection, booking transactions wait in line. Prisma's default 2s wait
    // turned a busy moment into 500s, so allow a longer queue.
    transactionOptions: { maxWait: TRANSACTION_WAIT_MS, timeout: TRANSACTION_WAIT_MS },
  });
}

export function withSingleSqliteConnection(databaseUrl: string): string {
  if (!databaseUrl.startsWith('file:') || databaseUrl.includes('connection_limit=')) return databaseUrl;
  return `${databaseUrl}${databaseUrl.includes('?') ? '&' : '?'}connection_limit=1`;
}
