import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { CreatePlotDto, PlotQuery, PlotStatusDto, UpdatePlotDto } from './dto';
import { buildTemplate, parsePlotWorkbook } from './import';
import { PlotsService } from './plots.service';

@Controller('plots')
export class PlotsController {
  constructor(private plots: PlotsService, private prisma: PrismaService, private audit: AuditService, private settings: SettingsService) {}

  @Get()
  list(@Query() q: PlotQuery) {
    return this.plots.list(q);
  }

  @Get('import/template')
  @Roles('ADMIN')
  async template(@Res() res: Response) {
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="plots-import-template.xlsx"');
    res.send(await buildTemplate());
  }

  @Post('import')
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  async import(@UploadedFile() file: Express.Multer.File, @CurrentUser() me: AuthUser) {
    if (!file) throw new BadRequestException('Upload an .xlsx file in the "file" field');
    const { rows, errors } = await parsePlotWorkbook(file.buffer);
    const society = await this.settings.getSociety();
    let created = 0, skipped = 0;
    for (const r of rows) {
      const phase =
        (await this.prisma.phase.findFirst({ where: { societyId: society.id, name: r.phase } })) ??
        (await this.prisma.phase.create({ data: { societyId: society.id, name: r.phase } }));
      const block = await this.prisma.block.upsert({ where: { phaseId_name: { phaseId: phase.id, name: r.block } }, create: { phaseId: phase.id, name: r.block }, update: {} });
      if (await this.prisma.plot.findUnique({ where: { blockId_plotNumber: { blockId: block.id, plotNumber: r.plotNumber } } })) {
        skipped++;
        errors.push({ row: r.row, message: `Plot ${r.plotNumber} already exists in ${r.phase} / ${r.block} — skipped` });
        continue;
      }
      await this.prisma.plot.create({
        data: { blockId: block.id, plotNumber: r.plotNumber, size: r.size, sizeUnit: r.sizeUnit, category: r.category, attributes: r.attributes, basePrice: r.basePrice, extraCharges: r.extraCharges, totalPrice: r.basePrice + r.extraCharges },
      });
      created++;
    }
    await this.audit.log(this.prisma, me.id, 'PLOTS_IMPORTED', 'Plot', '-', { file: file.originalname, created, skipped, errors: errors.length });
    return { created, skipped, errors: errors.sort((a, b) => a.row - b.row) };
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.plots.get(id);
  }

  @Post()
  @Roles('ADMIN')
  create(@Body() dto: CreatePlotDto, @CurrentUser() me: AuthUser) {
    return this.plots.create(dto, me.id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() dto: UpdatePlotDto, @CurrentUser() me: AuthUser) {
    return this.plots.update(id, dto, me.id);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  setStatus(@Param('id') id: string, @Body() dto: PlotStatusDto, @CurrentUser() me: AuthUser) {
    return this.plots.setStatus(id, dto, me.id);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @CurrentUser() me: AuthUser) {
    return this.plots.remove(id, me.id);
  }
}
