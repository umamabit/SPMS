import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { CustomersModule } from './customers/customers.module';
import { HealthController } from './health.controller';
import { PaymentsModule } from './payments/payments.module';
import { PlotsModule } from './plots/plots.module';
import { PrismaModule } from './prisma/prisma.module';
import { PublicModule } from './public/public.module';
import { ReportsModule } from './reports/reports.module';
import { SettingsModule } from './settings/settings.module';
import { SocietyModule } from './society/society.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuditModule,
    SettingsModule,
    AuthModule,
    UsersModule,
    SocietyModule,
    PlotsModule,
    PublicModule,
    CustomersModule,
    BookingsModule,
    PaymentsModule,
    ReportsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
