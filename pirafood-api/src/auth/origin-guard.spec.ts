import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { OriginGuard } from './origin-guard';

function contextWithHeaders(headers: Record<string, string | undefined>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ headers }),
    }),
  } as unknown as ExecutionContext;
}

describe('OriginGuard', () => {
  const guard = new OriginGuard();
  const env = { ...process.env };

  beforeEach(() => {
    process.env.WEB_ORIGIN = 'http://localhost:5173,http://127.0.0.1:5173';
  });

  afterAll(() => {
    process.env = env;
  });

  it('allows a request with a trusted Origin header', () => {
    const context = contextWithHeaders({ origin: 'http://localhost:5173' });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows a request with no Origin but a trusted Referer', () => {
    const context = contextWithHeaders({ referer: 'http://localhost:5173/login' });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rejects a request with an untrusted Origin', () => {
    const context = contextWithHeaders({ origin: 'https://evil.example' });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('rejects a request with no Origin and an untrusted Referer', () => {
    const context = contextWithHeaders({ referer: 'https://evil.example/login' });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('rejects a request with neither Origin nor Referer (fail-closed)', () => {
    const context = contextWithHeaders({});

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
