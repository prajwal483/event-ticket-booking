import { assertTestDatabase } from './testDatabase';
import { createPrismaClient } from '../../src/db';

export const prisma = createPrismaClient();

/** Empties every table, children first, so each test starts clean. */
export async function resetDb(): Promise<void> {
  assertTestDatabase(process.env.DATABASE_URL, process.env.DIRECT_URL);
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
