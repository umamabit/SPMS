import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  /** v1 is single-society: the first Society row is "the" society. */
  async getSociety() {
    const s = await this.prisma.society.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!s) throw new NotFoundException('Society is not configured. Run the seed script.');
    return s;
  }
}
