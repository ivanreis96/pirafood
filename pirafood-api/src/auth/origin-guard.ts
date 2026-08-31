import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';

export function getAllowedOrigins(environment: NodeJS.ProcessEnv = process.env): string[] {
  return (environment.WEB_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173').split(',');
}

function extractOrigin(referer: string | undefined): string | undefined {
  if (!referer) {
    return undefined;
  }

  try {
    const url = new URL(referer);
    return `${url.protocol}//${url.host}`;
  } catch {
    return undefined;
  }
}

/**
 * Fail-closed Origin/Referer validation for POST /auth/register, /auth/login, /auth/logout.
 * Defense-in-depth alongside SameSite=Lax (see research.md §Mitigacao de CSRF).
 */
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const allowedOrigins = getAllowedOrigins();
    const origin = request.headers.origin;

    if (origin) {
      if (allowedOrigins.includes(origin)) {
        return true;
      }
      throw new ForbiddenException('Origin not allowed.');
    }

    const refererOrigin = extractOrigin(request.headers.referer);

    if (refererOrigin && allowedOrigins.includes(refererOrigin)) {
      return true;
    }

    throw new ForbiddenException('Origin/Referer not allowed.');
  }
}
