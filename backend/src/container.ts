import { PrismaClient } from '@prisma/client';
import { BcryptPasswordHasher } from './auth/passwordHasher';
import { JwtTokenService, TokenService } from './auth/tokenService';
import { Config } from './config';
import { Clock, systemClock } from './domain/clock';
import { PrismaBookingRepository } from './repositories/prisma/bookingRepository';
import { PrismaEventRepository } from './repositories/prisma/eventRepository';
import { PrismaUserRepository } from './repositories/prisma/userRepository';
import { UserRepository } from './repositories/types';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';

/** Everything the HTTP layer needs. Built once here, by hand — no DI framework. */
export interface AppDeps {
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
  clock: Clock;
  tokens: TokenService;
  users: UserRepository;
}

export function buildDependencies(prisma: PrismaClient, config: Config, clock: Clock = systemClock): AppDeps {
  const users = new PrismaUserRepository(prisma);
  const events = new PrismaEventRepository(prisma);
  const bookings = new PrismaBookingRepository(prisma);
  const tokens = new JwtTokenService(config.jwtSecret);

  return {
    authService: new AuthService(users, new BcryptPasswordHasher(), tokens),
    eventService: new EventService(events, bookings, clock),
    bookingService: new BookingService(events, bookings, clock),
    clock,
    tokens,
    users,
  };
}
