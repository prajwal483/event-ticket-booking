import { Prisma, PrismaClient } from '@prisma/client';
import { eventCodeTaken, eventNotFound } from '../../domain/errors';
import { EventRecord } from '../../domain/types';
import { EventChanges, EventRepository, EventSearchCriteria, NewEvent } from '../types';
import { toEventRecord } from './mappers';
import { translatePrismaErrors } from './prismaErrors';

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: NewEvent): Promise<EventRecord> {
    const row = await translatePrismaErrors(() => this.prisma.event.create({ data }), {
      onDuplicate: () => eventCodeTaken(data.code),
    });
    return toEventRecord(row);
  }

  async findById(id: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row && toEventRecord(row);
  }

  async findByCode(code: string): Promise<EventRecord | null> {
    const row = await this.prisma.event.findUnique({ where: { code } });
    return row && toEventRecord(row);
  }

  async update(id: string, changes: EventChanges): Promise<EventRecord> {
    const row = await translatePrismaErrors(() => this.prisma.event.update({ where: { id }, data: changes }), {
      onDuplicate: () => eventCodeTaken(changes.code ?? ''),
      onMissing: eventNotFound,
    });
    return toEventRecord(row);
  }

  async deleteUnlessBooked(id: string): Promise<boolean> {
    // One DELETE with the booking check in its WHERE clause, so no booking can slip in
    // between the check and the delete. Keep all booking history, including cancelled bookings.
    const { count } = await this.prisma.event.deleteMany({
      where: { id, bookings: { none: {} } },
    });
    return count === 1;
  }

  async search(criteria: EventSearchCriteria): Promise<EventRecord[]> {
    const rows = await this.prisma.event.findMany({
      where: buildSearchFilter(criteria),
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(toEventRecord);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const row = await translatePrismaErrors(
      () => this.prisma.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } } }),
      { onMissing: eventNotFound },
    );
    return toEventRecord(row);
  }
}

// PostgreSQL requires an explicit insensitive mode for case-insensitive text search.
function buildSearchFilter(c: EventSearchCriteria): Prisma.EventWhereInput {
  return {
    name: c.name ? { contains: c.name, mode: 'insensitive' } : undefined,
    venue: c.venue ? { contains: c.venue, mode: 'insensitive' } : undefined,
    category: c.category,
    startsAt: { gte: c.from, lte: c.to },
    priceCents: { gte: c.minPriceCents, lte: c.maxPriceCents },
  };
}
