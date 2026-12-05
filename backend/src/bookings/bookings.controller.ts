import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { BookingsService } from './bookings.service';
import { BookingQuery, CancelDto, CreateBookingDto, OverrideScheduleDto, PreviewDto } from './dto';

@Controller()
export class BookingsController {
  constructor(private bookings: BookingsService) {}

  @Post('bookings/preview')
  @Roles('ADMIN')
  preview(@Body() dto: PreviewDto) {
    return this.bookings.preview(dto);
  }

  @Post('bookings')
  @Roles('ADMIN')
  create(@Body() dto: CreateBookingDto, @CurrentUser() me: AuthUser) {
    return this.bookings.create(dto, me.id);
  }

  @Get('bookings')
  list(@Query() q: BookingQuery) {
    return this.bookings.list(q);
  }

  @Get('bookings/:id')
  get(@Param('id') id: string) {
    return this.bookings.get(id);
  }

  @Put('bookings/:id/schedule')
  @Roles('ADMIN')
  override(@Param('id') id: string, @Body() dto: OverrideScheduleDto, @CurrentUser() me: AuthUser) {
    return this.bookings.overrideSchedule(id, dto, me.id);
  }

  @Post('bookings/:id/cancel')
  @Roles('ADMIN')
  cancel(@Param('id') id: string, @Body() dto: CancelDto, @CurrentUser() me: AuthUser) {
    return this.bookings.cancel(id, dto, me.id);
  }

  @Post('installments/:id/late-fee')
  @Roles('ADMIN')
  lateFee(@Param('id') id: string, @CurrentUser() me: AuthUser) {
    return this.bookings.applyLateFee(id, me.id);
  }
}
