import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paged, PageQuery } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';

type Db = Prisma.TransactionClient | PrismaService;

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  /** Write an audit entry. Pass the transaction client so the entry commits/rolls back with the change. */
  log(db: Db, userId: string | null, action: string, entity: string, entityId: string, details?: object) {
    return db.auditLog.create({ data: { userId, action, entity, entityId, details: (details ?? undefined) as Prisma.InputJsonValue } });
  }

  async list(q: PageQuery & { entity?: string; userId?: string; from?: string; to?: string }) {
    const where: Prisma.AuditLogWhereInput = {
      entity: q.entity || undefined,
      userId: q.userId || undefined,
      createdAt: q.from || q.to ? { gte: q.from ? new Date(q.from) : undefined, lte: q.to ? new Date(q.to + 'T23:59:59Z') : undefined } : undefined,
    };
    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({ where, include: { user: { select: { name: true, role: true } } }, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
      this.prisma.auditLog.count({ where }),
    ]);
    return paged(items, total, q);
  }
}
