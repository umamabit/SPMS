import { Body, Controller, Get, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { PlotStatus, Prisma } from '@prisma/client';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Public } from '../auth/decorators';
import { paged } from '../common/pagination';
import { PlotQuery } from '../plots/dto';
import { PlotsService } from '../plots/plots.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { SocietyService } from '../society/society.service';

/** Statuses the public may see. RESERVED/SOLD plots are hidden entirely. */
const PUBLIC_STATUSES: PlotStatus[] = ['AVAILABLE', 'BOOKED'];

/** Only these fields ever leave the public API — never bookings/customers. */
const publicPlotSelect = {
  id: true,
  plotNumber: true,
  size: true,
  sizeUnit: true,
  category: true,
  attributes: true,
  totalPrice: true,
  status: true,
  description: true,
  isFeatured: true,
  block: { select: { id: true, name: true, phase: { select: { id: true, name: true } } } },
} satisfies Prisma.PlotSelect;

class InquiryDto {
  @IsString() @MinLength(2) @MaxLength(100) name: string;
  @IsString() @Matches(/^[0-9+\-\s()]{7,20}$/, { message: 'Enter a valid phone number' }) phone: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() @MaxLength(2000) message?: string;
  @IsOptional() @IsString() plotId?: string;
}

@Public()
@Controller('public')
export class PublicController {
  constructor(private prisma: PrismaService, private plots: PlotsService, private settings: SettingsService, private society: SocietyService) {}

  @Get('society')
  async societyInfo() {
    const s = await this.settings.getSociety();
    return { name: s.name, tagline: s.tagline, description: s.description, address: s.address, city: s.city, phone: s.phone, email: s.email, logoUrl: s.logoUrl, masterPlanUrl: s.masterPlanUrl };
  }

  @Get('phases')
  phases() {
    return this.society.phasesWithCounts(true);
  }

  @Get('plots')
  async list(@Query() q: PlotQuery) {
    const where = this.plots.buildWhere(q, PUBLIC_STATUSES);
    const [items, total] = await Promise.all([
      this.prisma.plot.findMany({ where, select: publicPlotSelect, orderBy: this.plots.orderBy(q.sort), skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
      this.prisma.plot.count({ where }),
    ]);
    return paged(items, total, q);
  }

  @Get('plots/:id')
  async get(@Param('id') id: string) {
    const p = await this.prisma.plot.findFirst({ where: { id, status: { in: PUBLIC_STATUSES } }, select: publicPlotSelect });
    if (!p) throw new NotFoundException('Plot not found');
    return p;
  }

  @Get('block-map/:blockId')
  async blockMap(@Param('blockId') blockId: string) {
    // Master-plan tiles: every plot in the block, but RESERVED/SOLD are shown simply as "unavailable".
    const plots = await this.prisma.plot.findMany({ where: { blockId }, select: { id: true, plotNumber: true, status: true, size: true, sizeUnit: true, category: true }, orderBy: { plotNumber: 'asc' } });
    return plots.map((p) => ({ ...p, status: PUBLIC_STATUSES.includes(p.status) ? p.status : 'UNAVAILABLE' }));
  }

  @Get('featured')
  featured() {
    return this.prisma.plot.findMany({ where: { isFeatured: true, status: 'AVAILABLE' }, select: publicPlotSelect, take: 6, orderBy: { totalPrice: 'asc' } });
  }

  @Post('inquiries')
  async inquire(@Body() dto: InquiryDto) {
    if (dto.plotId && !(await this.prisma.plot.findUnique({ where: { id: dto.plotId } }))) dto.plotId = undefined;
    const lead = await this.prisma.lead.create({ data: dto });
    return { id: lead.id, ok: true };
  }
}
