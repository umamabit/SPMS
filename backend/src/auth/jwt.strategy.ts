import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from './decorators';
import { jwtSecret } from './secret';

export const COOKIE_NAME = 'spms_token';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([(req: Request) => req?.cookies?.[COOKIE_NAME] ?? null, ExtractJwt.fromAuthHeaderAsBearerToken()]),
      secretOrKey: jwtSecret(),
    });
  }

  // Re-check the user on every request so deactivated accounts lose access immediately.
  async validate(payload: { sub: string }): Promise<AuthUser> {
    const u = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!u || !u.isActive) throw new UnauthorizedException();
    return { id: u.id, role: u.role, name: u.name, email: u.email };
  }
}
