import { Prisma, PrismaClient } from '@prisma/client';
import { EventRecord } from '../../domain/types';
import { EventChanges, EventRepository, EventSearchCriteria, NewEvent } from '../types';
import { toEventRecord } from './mappers';

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: NewEvent): Promise<EventRecord> {
    return toEventRecord(await this.prisma.event.create({ data }));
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
    return toEventRecord(await this.prisma.event.update({ where: { id }, data: changes }));
  }

  async delete(id: string): Promise<void> {
    // Bookings cascade-delete with the event (see schema.prisma).
    await this.prisma.event.delete({ where: { id } });
  }

  async search(criteria: EventSearchCriteria): Promise<EventRecord[]> {
    const rows = await this.prisma.event.findMany({
      where: buildSearchFilter(criteria),
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(toEventRecord);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const row = await this.prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
    return toEventRecord(row);
  }
}

// SQLite's LIKE (used by Prisma's `contains`) is already case-insensitive for ASCII text.
function buildSearchFilter(c: EventSearchCriteria): Prisma.EventWhereInput {
  return {
    name: c.name ? { contains: c.name } : undefined,
    venue: c.venue ? { contains: c.venue } : undefined,
    category: c.category,
    startsAt: { gte: c.from, lte: c.to },
    priceCents: { gte: c.minPriceCents, lte: c.maxPriceCents },
  };
}
