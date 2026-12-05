import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async login(email: string, password: string) {
    const u = await this.prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!u || !u.isActive || !(await bcrypt.compare(password, u.passwordHash))) throw new UnauthorizedException('Invalid email or password');
    const token = await this.jwt.signAsync({ sub: u.id, role: u.role, name: u.name });
    return { token, user: { id: u.id, name: u.name, email: u.email, role: u.role } };
  }
}
