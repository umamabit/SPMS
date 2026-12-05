import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { LeadStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { paged, PageQuery } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';

class LeadQuery extends PageQuery {
  @IsOptional() @IsEnum(LeadStatus) status?: LeadStatus;
}

class UpdateLeadDto {
  @IsOptional() @IsEnum(LeadStatus) status?: LeadStatus;
  @IsOptional() @IsString() notes?: string;
}

@Controller('leads')
@Roles('ADMIN')
export class LeadsController {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  @Get()
  async list(@Query() q: LeadQuery) {
    const where = { status: q.status };
    const [items, total] = await Promise.all([
      this.prisma.lead.findMany({ where, include: { plot: { include: { block: { include: { phase: true } } } } }, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
      this.prisma.lead.count({ where }),
    ]);
    return paged(items, total, q);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateLeadDto, @CurrentUser() me: AuthUser) {
    return this.prisma.$transaction(async (tx) => {
      const l = await tx.lead.update({ where: { id }, data: dto });
      await this.audit.log(tx, me.id, 'LEAD_UPDATED', 'Lead', id, { ...dto });
      return l;
    });
  }
}
