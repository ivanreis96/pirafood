import request from 'supertest';
import { Test } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AuthModule } from './auth.module';
import { PrismaService } from '../prisma.service';

describe('Auth integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AuthModule] }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    await app.init();
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /auth/register', () => {
    const email = `register-${Date.now()}@example.com`;

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: email.toLowerCase() } });
    });

    it('returns 201 with AuthenticatedUser (no password/hash) for a valid registration', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', 'http://localhost:5173')
        .send({ name: 'Ana', email, password: 'correct horse battery staple' });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ name: 'Ana', email: email.toLowerCase() });
      expect(response.body.password).toBeUndefined();
      expect(response.body.passwordHash).toBeUndefined();

      const persisted = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

      expect(persisted).not.toBeNull();
      expect(persisted?.passwordHash).not.toBe('correct horse battery staple');
      expect(persisted?.passwordHash.startsWith('$argon2id$')).toBe(true);
      expect((persisted as unknown as Record<string, unknown>).password).toBeUndefined();
    });

    it('returns 400 for a missing/empty required field (empty name)', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', 'http://localhost:5173')
        .send({ name: '', email: `empty-name-${Date.now()}@example.com`, password: '12345678' });

      expect(response.status).toBe(400);
    });

    it('returns 400 for an invalid email format', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', 'http://localhost:5173')
        .send({ name: 'Ana', email: 'not-an-email', password: '12345678' });

      expect(response.status).toBe(400);
    });

    it('returns 400 for a password under 8 characters', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', 'http://localhost:5173')
        .send({ name: 'Ana', email: `short-pw-${Date.now()}@example.com`, password: '1234567' });

      expect(response.status).toBe(400);
    });

    it('returns 409 for a duplicate email, including case variation', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', 'http://localhost:5173')
        .send({ name: 'Ana', email: email.toUpperCase(), password: 'correct horse battery staple' })
        .expect(409);
    });
  });

  describe('POST /auth/login and GET /auth/me', () => {
    const email = `login-${Date.now()}@example.com`;
    const password = 'correct horse battery staple';

    beforeAll(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', 'http://localhost:5173')
        .send({ name: 'Ana', email, password });
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: email.toLowerCase() } });
    });

    it('returns 200 and sets the pirafood_session cookie for valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', 'http://localhost:5173')
        .send({ email, password });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ email: email.toLowerCase() });
      expect(response.headers['set-cookie']?.[0]).toMatch(/^pirafood_session=/);
    });

    it('returns the same generic 401 for a nonexistent email and for a wrong password', async () => {
      const nonexistent = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', 'http://localhost:5173')
        .send({ email: `nobody-${Date.now()}@example.com`, password });
      const wrongPassword = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', 'http://localhost:5173')
        .send({ email, password: 'incorrect-password' });

      expect(nonexistent.status).toBe(401);
      expect(wrongPassword.status).toBe(401);
      expect(nonexistent.body.message).toBe(wrongPassword.body.message);
    });

    it('returns 200 with AuthenticatedUser and a refreshed cookie when the session cookie is valid', async () => {
      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', 'http://localhost:5173')
        .send({ email, password });
      const cookie = loginResponse.headers['set-cookie'][0] as string;

      const meResponse = await request(app.getHttpServer()).get('/auth/me').set('Cookie', cookie);

      expect(meResponse.status).toBe(200);
      expect(meResponse.body).toMatchObject({ email: email.toLowerCase() });
      expect(meResponse.headers['set-cookie']?.[0]).toMatch(/^pirafood_session=/);
    });

    it('returns 401 without a session cookie', async () => {
      await request(app.getHttpServer()).get('/auth/me').expect(401);
    });

    it('returns 401 with a tampered/invalid session cookie', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', 'pirafood_session=not-a-real-token')
        .expect(401);
    });
  });

  describe('POST /auth/logout', () => {
    const email = `logout-${Date.now()}@example.com`;
    const password = 'correct horse battery staple';

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: email.toLowerCase() } });
    });

    it('returns 204, clears pirafood_session, and leaves GET /auth/me returning 401 afterward', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', 'http://localhost:5173')
        .send({ name: 'Ana', email, password });
      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', 'http://localhost:5173')
        .send({ email, password });
      const cookie = loginResponse.headers['set-cookie'][0] as string;

      const logoutResponse = await request(app.getHttpServer())
        .post('/auth/logout')
        .set('Origin', 'http://localhost:5173')
        .set('Cookie', cookie);

      expect(logoutResponse.status).toBe(204);
      expect(logoutResponse.headers['set-cookie']?.[0]).toMatch(/^pirafood_session=;/);

      // Simulates the browser that logged out: it no longer sends any credential
      // (the raw token itself remains cryptographically valid if replayed manually,
      // which is the documented, accepted residual risk in research.md §Logout).
      await request(app.getHttpServer()).get('/auth/me').expect(401);
    });

    it('returns 401 when attempting to log out without an authenticated session', async () => {
      await request(app.getHttpServer())
        .post('/auth/logout')
        .set('Origin', 'http://localhost:5173')
        .expect(401);
    });
  });

  describe('Origin/Referer fail-closed validation (register, login, logout)', () => {
    const routes: Array<{ path: string; body: Record<string, string> }> = [
      {
        path: '/auth/register',
        body: { name: 'Ana', email: `origin-${Date.now()}@example.com`, password: '12345678' },
      },
      { path: '/auth/login', body: { email: 'nobody@example.com', password: '12345678' } },
      { path: '/auth/logout', body: {} },
    ];

    it.each(routes)('allows $path with a trusted Origin', async ({ path, body }) => {
      const response = await request(app.getHttpServer())
        .post(path)
        .set('Origin', 'http://localhost:5173')
        .send(body);

      expect(response.status).not.toBe(403);
    });

    it.each(routes)('allows $path with no Origin but a trusted Referer', async ({ path, body }) => {
      const response = await request(app.getHttpServer())
        .post(path)
        .set('Referer', 'http://localhost:5173/some-page')
        .send(body);

      expect(response.status).not.toBe(403);
    });

    it.each(routes)('rejects $path with an untrusted Origin (403)', async ({ path, body }) => {
      await request(app.getHttpServer())
        .post(path)
        .set('Origin', 'https://evil.example')
        .send(body)
        .expect(403);
    });

    it.each(routes)(
      'rejects $path with no Origin and an untrusted Referer (403)',
      async ({ path, body }) => {
        await request(app.getHttpServer())
          .post(path)
          .set('Referer', 'https://evil.example/some-page')
          .send(body)
          .expect(403);
      },
    );

    it.each(routes)(
      'rejects $path with neither Origin nor Referer (fail-closed, 403)',
      async ({ path, body }) => {
        await request(app.getHttpServer()).post(path).send(body).expect(403);
      },
    );
  });
});
