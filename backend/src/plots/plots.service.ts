import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PlotStatus, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { toNum } from '../common/decimal';
import { paged } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePlotDto, PlotQuery, PlotStatusDto, UpdatePlotDto } from './dto';

export const plotInclude = { block: { include: { phase: true } } } satisfies Prisma.PlotInclude;

@Injectable()
export class PlotsService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  buildWhere(q: PlotQuery, forceStatuses?: PlotStatus[]): Prisma.PlotWhereInput {
    let status = q.status?.length ? q.status : undefined;
    if (forceStatuses) status = status ? status.filter((s) => forceStatuses.includes(s)) : forceStatuses;
    return {
      blockId: q.blockId || undefined,
      block: q.phaseId ? { phaseId: q.phaseId } : undefined,
      status: status ? { in: status } : undefined,
      category: q.category,
      sizeUnit: q.sizeUnit,
      size: q.sizeMin !== undefined || q.sizeMax !== undefined ? { gte: q.sizeMin, lte: q.sizeMax } : undefined,
      totalPrice: q.priceMin !== undefined || q.priceMax !== undefined ? { gte: q.priceMin, lte: q.priceMax } : undefined,
      plotNumber: q.q ? { contains: q.q, mode: 'insensitive' } : undefined,
    };
  }

  orderBy(sort?: string): Prisma.PlotOrderByWithRelationInput[] {
    if (sort === 'price_asc') return [{ totalPrice: 'asc' }];
    if (sort === 'price_desc') return [{ totalPrice: 'desc' }];
    return [{ block: { phase: { sortOrder: 'asc' } } }, { block: { name: 'asc' } }, { plotNumber: 'asc' }];
  }

  async list(q: PlotQuery) {
    const where = this.buildWhere(q);
    const [items, total] = await Promise.all([
      this.prisma.plot.findMany({
        where,
        include: { ...plotInclude, bookings: { where: { status: { not: 'CANCELLED' } }, select: { id: true, bookingNo: true, customer: { select: { fullName: true } } } } },
        orderBy: this.orderBy(q.sort),
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
      this.prisma.plot.count({ where }),
    ]);
    return paged(items, total, q);
  }

  async get(id: string) {
    const p = await this.prisma.plot.findUnique({
      where: { id },
      include: { ...plotInclude, bookings: { include: { customer: { select: { id: true, fullName: true, cnic: true } } }, orderBy: { createdAt: 'desc' } } },
    });
    if (!p) throw new NotFoundException('Plot not found');
    return p;
  }

  async create(dto: CreatePlotDto, userId: string) {
    const extra = dto.extraCharges ?? 0;
    try {
      return await this.prisma.$transaction(async (tx) => {
        const p = await tx.plot.create({ data: { ...dto, attributes: dto.attributes ?? [], extraCharges: extra, totalPrice: dto.basePrice + extra }, include: plotInclude });
        await this.audit.log(tx, userId, 'PLOT_CREATED', 'Plot', p.id, { ...dto });
        return p;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException(`Plot ${dto.plotNumber} already exists in this block`);
      throw e;
    }
  }

  async update(id: string, dto: UpdatePlotDto, userId: string) {
    const before = await this.get(id);
    const base = dto.basePrice ?? toNum(before.basePrice);
    const extra = dto.extraCharges ?? toNum(before.extraCharges);
    const priceChanged = base !== toNum(before.basePrice) || extra !== toNum(before.extraCharges);
    if (priceChanged && before.bookings.some((b) => b.status !== 'CANCELLED')) {
      throw new BadRequestException('Price cannot change while the plot has an active booking');
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const p = await tx.plot.update({ where: { id }, data: { ...dto, totalPrice: base + extra }, include: plotInclude });
        await this.audit.log(tx, userId, priceChanged ? 'PLOT_PRICE_CHANGED' : 'PLOT_UPDATED', 'Plot', id, {
          changes: { ...dto },
          before: priceChanged ? { basePrice: toNum(before.basePrice), extraCharges: toNum(before.extraCharges) } : undefined,
        });
        return p;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('A plot with this number already exists in the block');
      throw e;
    }
  }

  async setStatus(id: string, dto: PlotStatusDto, userId: string) {
    const p = await this.get(id);
    if (p.bookings.some((b) => b.status !== 'CANCELLED')) throw new BadRequestException('Status of a plot with an active booking is managed by the booking. Cancel the booking first.');
    if (dto.status === 'BOOKED' || dto.status === 'SOLD') throw new BadRequestException('BOOKED/SOLD are set by creating a booking');
    return this.prisma.$transaction(async (tx) => {
      const u = await tx.plot.update({ where: { id }, data: { status: dto.status }, include: plotInclude });
      await this.audit.log(tx, userId, 'PLOT_STATUS_CHANGED', 'Plot', id, { from: p.status, to: dto.status, reason: dto.reason });
      return u;
    });
  }

  async remove(id: string, userId: string) {
    const p = await this.get(id);
    if (p.bookings.length) throw new BadRequestException('Plot has booking history and cannot be deleted');
    await this.prisma.$transaction(async (tx) => {
      await tx.lead.updateMany({ where: { plotId: id }, data: { plotId: null } });
      await tx.plot.delete({ where: { id } });
      await this.audit.log(tx, userId, 'PLOT_DELETED', 'Plot', id, { plotNumber: p.plotNumber, block: p.block.name });
    });
    return { ok: true };
  }
}
