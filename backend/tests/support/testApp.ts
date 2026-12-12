import { randomUUID } from 'crypto';
import { createApp } from '../../src/app';
import { JwtTokenService } from '../../src/auth/tokenService';
import { loadConfig } from '../../src/config';
import { buildDependencies } from '../../src/container';
import { Role } from '../../src/domain/types';
import { prisma } from './db';

export { prisma, resetDb } from './db';

const config = loadConfig();

/** The real app, wired to the PostgreSQL test database. */
export function buildTestApp() {
  return createApp(buildDependencies(prisma, config), config);
}

/** Creates a user straight in the database and returns a valid token for them. */
export async function tokenFor(role: Role = 'USER'): Promise<{ token: string; userId: string }> {
  const user = await prisma.user.create({
    data: { name: `${role} user`, email: `${randomUUID()}@example.com`, passwordHash: 'not-used', role },
  });
  const token = new JwtTokenService(config.jwtSecret).sign({ sub: user.id, role });
  return { token, userId: user.id };
}
