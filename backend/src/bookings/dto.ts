import { BookingStatus, Frequency, PaymentType } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, Min, MinLength, ValidateNested } from 'class-validator';
import { PageQuery } from '../common/pagination';

export class ScheduleRowDto {
  @IsDateString() dueDate: string;
  @Type(() => Number) @IsNumber() amountDue: number;
  @IsOptional() @IsString() label?: string;
}

export class PlanDto {
  @IsEnum(PaymentType) paymentType: PaymentType;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) discount?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) downPayment?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(240) installmentCount?: number;
  @IsOptional() @IsEnum(Frequency) frequency?: Frequency;
  @IsDateString() startDate: string;
}

export class PreviewDto extends PlanDto {
  @IsString() plotId: string;
}

export class CreateBookingDto extends PlanDto {
  @IsString() plotId: string;
  @IsString() customerId: string;
  @IsOptional() @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ScheduleRowDto) customSchedule?: ScheduleRowDto[];
  @IsOptional() @IsString() customPlanNote?: string;
}

export class OverrideScheduleDto {
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ScheduleRowDto) rows: ScheduleRowDto[];
  @IsString() @MinLength(3) note: string;
}

export class CancelDto {
  @IsString() @MinLength(3) reason: string;
}

export class BookingQuery extends PageQuery {
  @IsOptional() @IsEnum(BookingStatus) status?: BookingStatus;
  @IsOptional() @IsString() q?: string;
}
