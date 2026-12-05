import { Module } from '@nestjs/common';
import { OverdueService } from '../installments/overdue.service';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({ controllers: [BookingsController], providers: [BookingsService, OverdueService], exports: [BookingsService] })
export class BookingsModule {}
