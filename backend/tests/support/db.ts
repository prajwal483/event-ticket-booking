import { createPrismaClient } from '../../src/db';

export const prisma = createPrismaClient();

/** Empties every table, children first, so each test starts clean. */
export async function resetDb(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
