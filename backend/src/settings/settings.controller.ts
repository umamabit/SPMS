import { Body, Controller, Get, Patch } from '@nestjs/common';
import { LateFeeType } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from './settings.service';

class UpdateSettingsDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() tagline?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() logoUrl?: string;
  @IsOptional() @IsString() masterPlanUrl?: string;
  @IsOptional() @IsBoolean() lateFeeEnabled?: boolean;
  @IsOptional() @IsEnum(LateFeeType) lateFeeType?: LateFeeType;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) lateFeeValue?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) graceDays?: number;
}

@Controller('settings')
export class SettingsController {
  constructor(private settings: SettingsService, private prisma: PrismaService, private audit: AuditService) {}

  @Get()
  get() {
    return this.settings.getSociety();
  }

  @Patch()
  @Roles('ADMIN')
  async update(@Body() dto: UpdateSettingsDto, @CurrentUser() me: AuthUser) {
    const s = await this.settings.getSociety();
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.society.update({ where: { id: s.id }, data: dto });
      await this.audit.log(tx, me.id, 'SETTINGS_UPDATED', 'Society', s.id, { ...dto });
      return updated;
    });
  }
}
