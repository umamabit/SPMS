import { Module } from '@nestjs/common';
import { PlotsModule } from '../plots/plots.module';
import { SocietyModule } from '../society/society.module';
import { PublicController } from './public.controller';

@Module({ imports: [PlotsModule, SocietyModule], controllers: [PublicController] })
export class PublicModule {}
