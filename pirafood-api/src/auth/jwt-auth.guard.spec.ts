import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { cookieExtractor, JwtCookieStrategy, SESSION_COOKIE_NAME } from './jwt-cookie.strategy';
import type { PrismaService } from '../prisma.service';

describe('cookieExtractor', () => {
  it('returns null when the session cookie is missing', () => {
    const request = { cookies: {} } as unknown as Request;

    expect(cookieExtractor(request)).toBeNull();
  });

  it('returns the token when the session cookie is present', () => {
    const request = { cookies: { [SESSION_COOKIE_NAME]: 'token-value' } } as unknown as Request;

    expect(cookieExtractor(request)).toBe('token-value');
  });
});

describe('JwtCookieStrategy.validate', () => {
  const env = { ...process.env };

  beforeAll(() => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
    process.env.API_PORT = '3000';
    process.env.AUTH_JWT_SECRET = 'a'.repeat(32);
  });

  afterAll(() => {
    process.env = env;
  });

  it('accepts a valid token payload whose user still exists', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-1',
          name: 'Ana',
          email: 'ana@example.com',
          passwordHash: 'hash',
        }),
      },
    } as unknown as PrismaService;
    const strategy = new JwtCookieStrategy(prisma);

    await expect(strategy.validate({ sub: 'user-1' })).resolves.toEqual({
      id: 'user-1',
      name: 'Ana',
      email: 'ana@example.com',
    });
  });

  it('rejects a token payload referencing a user that no longer exists (tampered/stale token)', async () => {
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const strategy = new JwtCookieStrategy(prisma);

    await expect(strategy.validate({ sub: 'missing-user' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
