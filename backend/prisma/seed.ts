/**
 * Seeds a local database with an admin account and sample events.
 * Run with `npm run seed`. Safe to run again: existing records are kept.
 */
import dotenv from 'dotenv';
import { BcryptPasswordHasher } from '../src/auth/passwordHasher';
import { createPrismaClient } from '../src/db';
import { Category } from '../src/domain/types';

dotenv.config({ quiet: true });

const prisma = createPrismaClient();
const DAY = 24 * 60 * 60 * 1000;

/** A time `days` from now, at the given hour in India time, so sample events stay upcoming. */
function daysFromNow(days: number, istHour = 19): Date {
  const date = new Date(Date.now() + days * DAY);
  const day = date.toISOString().slice(0, 10);
  return new Date(`${day}T${String(istHour).padStart(2, '0')}:00:00+05:30`);
}

interface SampleEvent {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  priceCents: number;
  seatsAvailable: number;
}

const sampleEvents: SampleEvent[] = [
  { code: 'ARIJIT-PUNE', name: 'Arijit Singh Live', venue: 'Mahalaxmi Lawns, Pune', category: 'CONCERT', startsAt: daysFromNow(12), priceCents: 249900, seatsAvailable: 500 },
  { code: 'JSCONF-BLR', name: 'JSConf India', venue: 'NIMHANS Convention Centre, Bengaluru', category: 'CONFERENCE', startsAt: daysFromNow(20, 9), priceCents: 399900, seatsAvailable: 300 },
  { code: 'IPL-MI-CSK', name: 'Mumbai Indians vs Chennai Super Kings', venue: 'Wankhede Stadium, Mumbai', category: 'SPORTS', startsAt: daysFromNow(30), priceCents: 150000, seatsAvailable: 1000 },
  { code: 'HAMLET-AMD', name: 'Hamlet', venue: 'Sanskar Kendra, Ahmedabad', category: 'THEATRE', startsAt: daysFromNow(8, 18), priceCents: 59900, seatsAvailable: 120 },
  { code: 'JAZZ-GOA', name: 'Goa Jazz Evening', venue: 'Kala Academy, Panaji', category: 'CONCERT', startsAt: daysFromNow(15, 20), priceCents: 89900, seatsAvailable: 80 },
  { code: 'CRAFT-SUMMIT', name: 'Software Craft Summit', venue: 'Taj Lands End, Mumbai', category: 'CONFERENCE', startsAt: daysFromNow(45, 10), priceCents: 0, seatsAvailable: 200 },
  { code: 'SOLD-OUT-SHOW', name: 'Stand-up Night (Sold Out)', venue: 'Canvas Laugh Club, Mumbai', category: 'THEATRE', startsAt: daysFromNow(5, 21), priceCents: 49900, seatsAvailable: 0 },
  { code: 'PAST-MARATHON', name: 'Pune Half Marathon (Finished)', venue: 'Shaniwar Wada, Pune', category: 'SPORTS', startsAt: daysFromNow(-10, 6), priceCents: 99900, seatsAvailable: 50 },
];

async function seedAdmin(): Promise<void> {
  const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? 'admin12345';
  const passwordHash = await new BcryptPasswordHasher().hash(password);
  await prisma.user.upsert({
    where: { email },
    update: { role: 'ADMIN' },
    create: { name: 'Admin', email, passwordHash, role: 'ADMIN' },
  });
  console.log(`Admin account ready: ${email}`);
}

async function seedEvents(): Promise<void> {
  for (const event of sampleEvents) {
    await prisma.event.upsert({ where: { code: event.code }, update: {}, create: event });
  }
  console.log(`${sampleEvents.length} sample events ready`);
}

seedAdmin()
  .then(seedEvents)
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
