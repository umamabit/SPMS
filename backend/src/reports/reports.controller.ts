import { Controller, Get, Query, Res } from '@nestjs/common';
import { PaymentMode } from '@prisma/client';
import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { Response } from 'express';
import { Roles } from '../auth/decorators';
import { SettingsService } from '../settings/settings.service';
import { toPdf, toXlsx } from './export';
import { Report, ReportsService } from './reports.service';

class ReportQuery {
  @IsOptional() @IsIn(['json', 'xlsx', 'pdf']) format?: 'json' | 'xlsx' | 'pdf';
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  @IsOptional() @IsString() collectedById?: string;
  @IsOptional() @IsEnum(PaymentMode) mode?: PaymentMode;
  @IsOptional() @IsString() phaseId?: string;
  @IsOptional() @IsString() blockId?: string;
}

@Controller('reports')
@Roles('ADMIN')
export class ReportsController {
  constructor(private reports: ReportsService, private settings: SettingsService) {}

  private async send(res: Response, r: Report, format: ReportQuery['format'], file: string) {
    if (format === 'xlsx') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${file}.xlsx"`);
      return res.send(await toXlsx(r));
    }
    if (format === 'pdf') {
      const s = await this.settings.getSociety();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${file}.pdf"`);
      return res.send(await toPdf(r, s.name));
    }
    return res.json(r);
  }

  @Get('dashboard')
  dashboard() {
    return this.reports.dashboard();
  }

  @Get('collections')
  async collections(@Query() q: ReportQuery, @Res() res: Response) {
    return this.send(res, await this.reports.collections(q), q.format, 'collections');
  }

  @Get('dues')
  async dues(@Query() q: ReportQuery, @Res() res: Response) {
    return this.send(res, await this.reports.dues(), q.format, 'outstanding-dues');
  }

  @Get('defaulters')
  async defaulters(@Query() q: ReportQuery, @Res() res: Response) {
    return this.send(res, await this.reports.defaulters(), q.format, 'defaulters');
  }

  @Get('sales')
  async sales(@Query() q: ReportQuery, @Res() res: Response) {
    return this.send(res, await this.reports.sales(q), q.format, 'sales');
  }
}
