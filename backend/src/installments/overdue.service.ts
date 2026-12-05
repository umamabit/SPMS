import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { todayUtc } from '../common/dates';
import { PrismaService } from '../prisma/prisma.service';

/** Persists OVERDUE status nightly. Reads always compute live status too, so this is for reporting/filters. */
@Injectable()
export class OverdueService {
  private log = new Logger(OverdueService.name);
  constructor(private prisma: PrismaService) {}

  @Cron('5 0 * * *')
  async markOverdue() {
    const r = await this.prisma.installment.updateMany({
      where: { status: { in: ['PENDING', 'PARTIAL'] }, dueDate: { lt: todayUtc() }, booking: { status: 'ACTIVE' } },
      data: { status: 'OVERDUE' },
    });
    this.log.log(`Marked ${r.count} installments overdue`);
    return r.count;
  }
}
