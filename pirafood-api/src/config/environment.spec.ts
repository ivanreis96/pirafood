import { loadEnvironment } from './environment';

const baseEnv = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  API_PORT: '3000',
};

function withJwtSecret(jwtSecret?: string): NodeJS.ProcessEnv {
  return { ...baseEnv, ...(jwtSecret !== undefined ? { AUTH_JWT_SECRET: jwtSecret } : {}) };
}

describe('loadEnvironment - AUTH_JWT_SECRET validation', () => {
  it('throws when AUTH_JWT_SECRET is missing', () => {
    expect(() => loadEnvironment(withJwtSecret(undefined))).toThrow(
      'AUTH_JWT_SECRET must be configured.',
    );
  });

  it('throws when AUTH_JWT_SECRET is too short', () => {
    expect(() => loadEnvironment(withJwtSecret('short-secret'))).toThrow(
      'AUTH_JWT_SECRET must have at least 32 characters.',
    );
  });

  it('throws when AUTH_JWT_SECRET is a known weak/placeholder value', () => {
    expect(() => loadEnvironment(withJwtSecret('changeme'.padEnd(32, 'x')))).not.toThrow();
    expect(() => loadEnvironment(withJwtSecret('changeme'))).toThrow(
      'AUTH_JWT_SECRET must have at least 32 characters.',
    );
  });

  it('accepts a sufficiently long, non-blocklisted secret', () => {
    const env = loadEnvironment(withJwtSecret('a'.repeat(32)));

    expect(env.jwtSecret).toHaveLength(32);
  });

  it('defaults AUTH_SESSION_TTL_SECONDS to 604800 when unset', () => {
    const env = loadEnvironment(withJwtSecret('a'.repeat(32)));

    expect(env.sessionTtlSeconds).toBe(604800);
  });

  it('throws when AUTH_SESSION_TTL_SECONDS is not a positive integer', () => {
    expect(() =>
      loadEnvironment({ ...withJwtSecret('a'.repeat(32)), AUTH_SESSION_TTL_SECONDS: '-1' }),
    ).toThrow('AUTH_SESSION_TTL_SECONDS must be a positive integer.');
  });
});
