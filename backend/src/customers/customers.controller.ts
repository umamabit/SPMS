import { Body, ConflictException, Controller, Get, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { paged, PageQuery } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';

const CNIC = /^\d{5}-\d{7}-\d$/;
const CNIC_MSG = { message: 'CNIC must be in the format 12345-1234567-1' };

class CreateCustomerDto {
  @IsString() @MinLength(2) fullName: string;
  @Matches(CNIC, CNIC_MSG) cnic: string;
  @IsString() @MinLength(7) phone: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() nomineeName?: string;
  @IsOptional() @Matches(CNIC, CNIC_MSG) nomineeCnic?: string;
  @IsOptional() @IsString() nomineeRelation?: string;
}

class UpdateCustomerDto {
  @IsOptional() @IsString() @MinLength(2) fullName?: string;
  @IsOptional() @Matches(CNIC, CNIC_MSG) cnic?: string;
  @IsOptional() @IsString() @MinLength(7) phone?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() nomineeName?: string;
  @IsOptional() @Matches(CNIC, CNIC_MSG) nomineeCnic?: string;
  @IsOptional() @IsString() nomineeRelation?: string;
}

class CustomerQuery extends PageQuery {
  @IsOptional() @IsString() q?: string;
}

@Controller('customers')
export class CustomersController {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  @Get()
  async list(@Query() q: CustomerQuery) {
    const where: Prisma.CustomerWhereInput = q.q
      ? { OR: [{ fullName: { contains: q.q, mode: 'insensitive' } }, { cnic: { contains: q.q } }, { phone: { contains: q.q } }] }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.customer.findMany({ where, include: { _count: { select: { bookings: true } } }, orderBy: { fullName: 'asc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
      this.prisma.customer.count({ where }),
    ]);
    return paged(items, total, q);
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const c = await this.prisma.customer.findUnique({
      where: { id },
      include: { bookings: { include: { plot: { include: { block: { include: { phase: true } } } } }, orderBy: { createdAt: 'desc' } } },
    });
    if (!c) throw new NotFoundException('Customer not found');
    return c;
  }

  @Post()
  @Roles('ADMIN')
  async create(@Body() dto: CreateCustomerDto, @CurrentUser() me: AuthUser) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const c = await tx.customer.create({ data: dto });
        await this.audit.log(tx, me.id, 'CUSTOMER_CREATED', 'Customer', c.id, { fullName: dto.fullName });
        return c;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('A customer with this CNIC already exists');
      throw e;
    }
  }

  @Patch(':id')
  @Roles('ADMIN')
  async update(@Param('id') id: string, @Body() dto: UpdateCustomerDto, @CurrentUser() me: AuthUser) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const c = await tx.customer.update({ where: { id }, data: dto });
        await this.audit.log(tx, me.id, 'CUSTOMER_UPDATED', 'Customer', id, { ...dto });
        return c;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('A customer with this CNIC already exists');
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') throw new NotFoundException('Customer not found');
      throw e;
    }
  }
}
