process.env.DATABASE_URL ??= 'postgresql://pirafood:pirafood@localhost:5432/pirafood?schema=public';
process.env.API_PORT ??= '3000';
if (!process.env.AUTH_JWT_SECRET || process.env.AUTH_JWT_SECRET.length < 32) {
  process.env.AUTH_JWT_SECRET = 'test-only-jwt-secret-3232323232323232';
}
process.env.AUTH_SESSION_TTL_SECONDS ??= '604800';
process.env.WEB_ORIGIN ??= 'http://localhost:5173,http://127.0.0.1:5173';
