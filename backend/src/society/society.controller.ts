import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MinLength } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { SocietyService } from './society.service';

class PhaseDto {
  @IsString() @MinLength(1) name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

class UpdatePhaseDto {
  @IsOptional() @IsString() @MinLength(1) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

class BlockDto {
  @IsString() phaseId: string;
  @IsString() @MinLength(1) name: string;
}

class UpdateBlockDto {
  @IsString() @MinLength(1) name: string;
}

@Controller()
export class SocietyController {
  constructor(private prisma: PrismaService, private audit: AuditService, private settings: SettingsService, private society: SocietyService) {}

  @Get('phases')
  phases() {
    return this.society.phasesWithCounts(false);
  }

  @Post('phases')
  @Roles('ADMIN')
  async createPhase(@Body() dto: PhaseDto, @CurrentUser() me: AuthUser) {
    const s = await this.settings.getSociety();
    return this.prisma.$transaction(async (tx) => {
      const p = await tx.phase.create({ data: { ...dto, societyId: s.id } });
      await this.audit.log(tx, me.id, 'PHASE_CREATED', 'Phase', p.id, { ...dto });
      return p;
    });
  }

  @Patch('phases/:id')
  @Roles('ADMIN')
  updatePhase(@Param('id') id: string, @Body() dto: UpdatePhaseDto, @CurrentUser() me: AuthUser) {
    return this.prisma.$transaction(async (tx) => {
      const p = await tx.phase.update({ where: { id }, data: dto });
      await this.audit.log(tx, me.id, 'PHASE_UPDATED', 'Phase', id, { ...dto });
      return p;
    });
  }

  @Delete('phases/:id')
  @Roles('ADMIN')
  async deletePhase(@Param('id') id: string, @CurrentUser() me: AuthUser) {
    if (await this.prisma.block.count({ where: { phaseId: id } })) throw new BadRequestException('Delete the blocks in this phase first');
    await this.prisma.$transaction(async (tx) => {
      await tx.phase.delete({ where: { id } });
      await this.audit.log(tx, me.id, 'PHASE_DELETED', 'Phase', id);
    });
    return { ok: true };
  }

  @Post('blocks')
  @Roles('ADMIN')
  createBlock(@Body() dto: BlockDto, @CurrentUser() me: AuthUser) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.block.create({ data: dto });
      await this.audit.log(tx, me.id, 'BLOCK_CREATED', 'Block', b.id, { ...dto });
      return b;
    });
  }

  @Patch('blocks/:id')
  @Roles('ADMIN')
  updateBlock(@Param('id') id: string, @Body() dto: UpdateBlockDto, @CurrentUser() me: AuthUser) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.block.update({ where: { id }, data: dto });
      await this.audit.log(tx, me.id, 'BLOCK_UPDATED', 'Block', id, { ...dto });
      return b;
    });
  }

  @Delete('blocks/:id')
  @Roles('ADMIN')
  async deleteBlock(@Param('id') id: string, @CurrentUser() me: AuthUser) {
    if (await this.prisma.plot.count({ where: { blockId: id } })) throw new BadRequestException('Delete the plots in this block first');
    await this.prisma.$transaction(async (tx) => {
      await tx.block.delete({ where: { id } });
      await this.audit.log(tx, me.id, 'BLOCK_DELETED', 'Block', id);
    });
    return { ok: true };
  }
}
