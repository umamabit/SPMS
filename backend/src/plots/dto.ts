import { PlotAttribute, PlotCategory, PlotStatus, SizeUnit } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { PageQuery } from '../common/pagination';

export class CreatePlotDto {
  @IsString() blockId: string;
  @IsString() @MinLength(1) plotNumber: string;
  @Type(() => Number) @IsNumber() @Min(0.01) size: number;
  @IsEnum(SizeUnit) sizeUnit: SizeUnit;
  @IsEnum(PlotCategory) category: PlotCategory;
  @IsOptional() @IsArray() @IsEnum(PlotAttribute, { each: true }) attributes?: PlotAttribute[];
  @Type(() => Number) @IsNumber() @Min(0) basePrice: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) extraCharges?: number;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsBoolean() isFeatured?: boolean;
}

export class UpdatePlotDto {
  @IsOptional() @IsString() blockId?: string;
  @IsOptional() @IsString() @MinLength(1) plotNumber?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0.01) size?: number;
  @IsOptional() @IsEnum(SizeUnit) sizeUnit?: SizeUnit;
  @IsOptional() @IsEnum(PlotCategory) category?: PlotCategory;
  @IsOptional() @IsArray() @IsEnum(PlotAttribute, { each: true }) attributes?: PlotAttribute[];
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) basePrice?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) extraCharges?: number;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsBoolean() isFeatured?: boolean;
}

export class PlotStatusDto {
  @IsEnum(PlotStatus) status: PlotStatus;
  @IsOptional() @IsString() reason?: string;
}

const toList = ({ value }: { value: unknown }) => (value === undefined || value === '' ? undefined : String(value).split(','));

export class PlotQuery extends PageQuery {
  @IsOptional() @IsString() phaseId?: string;
  @IsOptional() @IsString() blockId?: string;
  @IsOptional() @Transform(toList) @IsEnum(PlotStatus, { each: true }) status?: PlotStatus[];
  @IsOptional() @IsEnum(PlotCategory) category?: PlotCategory;
  @IsOptional() @IsEnum(SizeUnit) sizeUnit?: SizeUnit;
  @IsOptional() @Type(() => Number) @IsNumber() sizeMin?: number;
  @IsOptional() @Type(() => Number) @IsNumber() sizeMax?: number;
  @IsOptional() @Type(() => Number) @IsNumber() priceMin?: number;
  @IsOptional() @Type(() => Number) @IsNumber() priceMax?: number;
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() sort?: 'price_asc' | 'price_desc' | 'number';
}
