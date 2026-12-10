import { PrismaClient } from '@prisma/client';
import { UserRecord } from '../../domain/types';
import { NewUser, UserRepository } from '../types';
import { toUserRecord } from './mappers';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row && toUserRecord(row);
  }

  async findById(id: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row && toUserRecord(row);
  }

  async create(data: NewUser): Promise<UserRecord> {
    return toUserRecord(await this.prisma.user.create({ data }));
  }
}
