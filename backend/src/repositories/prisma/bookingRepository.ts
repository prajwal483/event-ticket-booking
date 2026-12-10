import { PrismaClient } from '@prisma/client';
import { BookingRecord } from '../../domain/types';
import { BookingRepository, BookingWithEvent, NewBooking } from '../types';
import { toBookingRecord, toEventRecord } from './mappers';

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createWithSeatDecrement(data: NewBooking): Promise<BookingRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      // The seat check and the decrement are one conditional UPDATE, so two
      // concurrent bookings can never both take the last seats.
      const { count } = await tx.event.updateMany({
        where: { id: data.eventId, seatsAvailable: { gte: data.tickets } },
        data: { seatsAvailable: { decrement: data.tickets } },
      });
      if (count === 0) return null;
      return toBookingRecord(await tx.booking.create({ data: { ...data, status: 'CONFIRMED' } }));
    });
  }

  async findById(id: string): Promise<BookingRecord | null> {
    const row = await this.prisma.booking.findUnique({ where: { id } });
    return row && toBookingRecord(row);
  }

  async findByUserWithEvent(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return rows.map(({ event, ...booking }) => ({ ...toBookingRecord(booking), event: toEventRecord(event) }));
  }

  async cancelAndRestoreSeats(id: string, cancelledAt: Date): Promise<BookingRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      // Only a CONFIRMED booking flips, so a second, simultaneous cancel changes nothing.
      const { count } = await tx.booking.updateMany({
        where: { id, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', cancelledAt },
      });
      if (count === 0) return null;
      const booking = await tx.booking.findUniqueOrThrow({ where: { id } });
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      return toBookingRecord(booking);
    });
  }

  countConfirmedForEvent(eventId: string): Promise<number> {
    return this.prisma.booking.count({ where: { eventId, status: 'CONFIRMED' } });
  }
}
