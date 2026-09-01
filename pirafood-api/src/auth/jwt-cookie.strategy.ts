import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type StrategyOptionsWithoutRequest } from 'passport-jwt';
import type { Request } from 'express';
import { loadEnvironment } from '../config/environment';
import { PrismaService } from '../prisma.service';
import type { AuthenticatedUser } from '@pirafood/contracts';

export const SESSION_COOKIE_NAME = 'pirafood_session';

interface JwtPayload {
  sub: string;
}

export function cookieExtractor(request: Request): string | null {
  const cookies = (request as Request & { cookies?: Record<string, string> }).cookies;
  return cookies?.[SESSION_COOKIE_NAME] ?? null;
}

@Injectable()
export class JwtCookieStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: cookieExtractor,
      secretOrKey: loadEnvironment().jwtSecret,
      ignoreExpiration: false,
    } as StrategyOptionsWithoutRequest);
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });

    if (!user) {
      throw new UnauthorizedException('Invalid session.');
    }

    return { id: user.id, name: user.name, email: user.email };
  }
}
