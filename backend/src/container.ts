import { PrismaClient } from '@prisma/client';
import { BcryptPasswordHasher } from './auth/passwordHasher';
import { JwtTokenService, TokenService } from './auth/tokenService';
import { Config } from './config';
import { PrismaUserRepository } from './repositories/prisma/userRepository';
import { UserRepository } from './repositories/types';
import { AuthService } from './services/authService';

/** Everything the HTTP layer needs. Built once here, by hand — no DI framework. */
export interface AppDeps {
  authService: AuthService;
  tokens: TokenService;
  users: UserRepository;
}

export function buildDependencies(prisma: PrismaClient, config: Config): AppDeps {
  const users = new PrismaUserRepository(prisma);
  const tokens = new JwtTokenService(config.jwtSecret);

  return {
    authService: new AuthService(users, new BcryptPasswordHasher(), tokens),
    tokens,
    users,
  };
}
