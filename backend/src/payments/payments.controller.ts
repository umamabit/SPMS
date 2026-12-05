import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { PaymentQuery, RecordPaymentDto, ReverseDto } from './dto';
import { PaymentsService } from './payments.service';
import { receiptPdf } from './receipt-pdf';

@Controller('payments')
export class PaymentsController {
  constructor(private payments: PaymentsService) {}

  @Get('lookup')
  lookup(@Query('q') q = '') {
    return this.payments.lookup(q);
  }

  @Get('mine')
  mine(@CurrentUser() me: AuthUser, @Query('date') date?: string) {
    return this.payments.mine(me.id, date);
  }

  @Get()
  @Roles('ADMIN')
  list(@Query() q: PaymentQuery) {
    return this.payments.list(q);
  }

  @Post()
  record(@Body() dto: RecordPaymentDto, @CurrentUser() me: AuthUser) {
    return this.payments.record(dto, me.id);
  }

  @Get(':id')
  receipt(@Param('id') id: string) {
    return this.payments.receipt(id);
  }

  @Get(':id/pdf')
  async pdf(@Param('id') id: string, @Res() res: Response) {
    const r = await this.payments.receipt(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${r.receiptNo}.pdf"`);
    res.send(await receiptPdf(r));
  }

  @Post(':id/reverse')
  @Roles('ADMIN')
  reverse(@Param('id') id: string, @Body() dto: ReverseDto, @CurrentUser() me: AuthUser) {
    return this.payments.reverse(id, dto, me.id);
  }
}
