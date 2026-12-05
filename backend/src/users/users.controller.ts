import { Body, ConflictException, Controller, Get, NotFoundException, Param, Patch, Post } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { PrismaService } from '../prisma/prisma.service';

class CreateUserDto {
  @IsString() @MinLength(2) name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
  @IsEnum(Role) role: Role;
}

class UpdateUserDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

class ResetPasswordDto {
  @IsString() @MinLength(8) password: string;
}

const select = { id: true, name: true, email: true, role: true, isActive: true, createdAt: true };

@Controller('users')
@Roles('ADMIN')
export class UsersController {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  @Get()
  list() {
    return this.prisma.user.findMany({ select, orderBy: { createdAt: 'asc' } });
  }

  @Post()
  async create(@Body() dto: CreateUserDto, @CurrentUser() me: AuthUser) {
    const email = dto.email.toLowerCase().trim();
    if (await this.prisma.user.findUnique({ where: { email } })) throw new ConflictException('A user with this email already exists');
    return this.prisma.$transaction(async (tx) => {
      const u = await tx.user.create({ data: { name: dto.name, email, role: dto.role, passwordHash: await bcrypt.hash(dto.password, 10) }, select });
      await this.audit.log(tx, me.id, 'USER_CREATED', 'User', u.id, { email, role: dto.role });
      return u;
    });
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() me: AuthUser) {
    if (id === me.id && (dto.isActive === false || (dto.role && dto.role !== 'ADMIN'))) throw new ConflictException('You cannot deactivate or demote your own account');
    if (!(await this.prisma.user.findUnique({ where: { id } }))) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      const u = await tx.user.update({ where: { id }, data: dto, select });
      await this.audit.log(tx, me.id, 'USER_UPDATED', 'User', id, { ...dto });
      return u;
    });
  }

  @Post(':id/reset-password')
  async resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordDto, @CurrentUser() me: AuthUser) {
    if (!(await this.prisma.user.findUnique({ where: { id } }))) throw new NotFoundException();
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(dto.password, 10) } });
      await this.audit.log(tx, me.id, 'USER_PASSWORD_RESET', 'User', id);
    });
    return { ok: true };
  }
}
