import { PrismaClient } from '@prisma/client';

/** Use the supplied PostgreSQL pool URL; direct migrations use DIRECT_URL. */
export function createPrismaClient(databaseUrl = process.env.DATABASE_URL): PrismaClient {
  if (!databaseUrl) throw new Error('DATABASE_URL must be set (see backend/.env.example)');
  return new PrismaClient({
    datasourceUrl: databaseUrl,
    transactionOptions: { maxWait: 15_000, timeout: 15_000 },
  });
}
