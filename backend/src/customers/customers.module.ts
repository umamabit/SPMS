import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller';
import { LeadsController } from './leads.controller';

@Module({ controllers: [CustomersController, LeadsController] })
export class CustomersModule {}
