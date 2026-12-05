import { Injectable } from '@nestjs/common';
import { PlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type Counts = Record<PlotStatus, number> & { total: number };
const emptyCounts = (): Counts => ({ AVAILABLE: 0, RESERVED: 0, BOOKED: 0, SOLD: 0, total: 0 });

@Injectable()
export class SocietyService {
  constructor(private prisma: PrismaService) {}

  /** Phases → blocks with plot counts per status. `publicView` hides RESERVED/SOLD detail. */
  async phasesWithCounts(publicView: boolean) {
    const [phases, grouped] = await Promise.all([
      this.prisma.phase.findMany({ include: { blocks: { orderBy: { name: 'asc' } } }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
      this.prisma.plot.groupBy({ by: ['blockId', 'status'], _count: { _all: true } }),
    ]);
    const byBlock = new Map<string, Counts>();
    for (const g of grouped) {
      const c = byBlock.get(g.blockId) ?? emptyCounts();
      c[g.status] += g._count._all;
      c.total += g._count._all;
      byBlock.set(g.blockId, c);
    }
    return phases.map((p) => {
      const blocks = p.blocks.map((b) => {
        const c = byBlock.get(b.id) ?? emptyCounts();
        return { id: b.id, name: b.name, counts: publicView ? { available: c.AVAILABLE, total: c.total } : c };
      });
      return { id: p.id, name: p.name, description: p.description, sortOrder: p.sortOrder, blocks };
    });
  }
}
