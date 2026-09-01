import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma.service';

const TRUSTED_ORIGIN = 'http://localhost:5173';
const PASSWORD = 'correct horse battery staple';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

describe('Establishments integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdUserIds: string[] = [];
  const createdEstablishmentIds: string[] = [];

  async function registerAndLogin(prefix: string): Promise<{ userId: string; cookie: string }> {
    const email = uniqueEmail(prefix);
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .set('Origin', TRUSTED_ORIGIN)
      .send({ name: 'Ana', email, password: PASSWORD })
      .expect(201);

    const userId = registerResponse.body.id as string;
    createdUserIds.push(userId);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Origin', TRUSTED_ORIGIN)
      .send({ email, password: PASSWORD })
      .expect(200);
    const cookie = loginResponse.headers['set-cookie']?.[0] as string;

    return { userId, cookie };
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    await app.init();

    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.establishmentAdministrator.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.establishment.deleteMany({
        where: { id: { in: createdEstablishmentIds } },
      });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }

    await app.close();
  });

  describe('POST /establishments', () => {
    let userId = '';
    let cookie = '';

    beforeAll(async () => {
      const session = await registerAndLogin('est-create');
      userId = session.userId;
      cookie = session.cookie;
    });

    it('creates establishments and automatically links the creator as administrator', async () => {
      const firstCreate = await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Padaria Aurora' })
        .expect(201);
      const secondCreate = await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Cantina do Centro' })
        .expect(201);

      createdEstablishmentIds.push(firstCreate.body.id as string, secondCreate.body.id as string);

      expect(firstCreate.body.id).not.toBe(secondCreate.body.id);
      expect(firstCreate.body.name).toBe('Padaria Aurora');
      expect(secondCreate.body.name).toBe('Cantina do Centro');

      const links = await prisma.establishmentAdministrator.findMany({
        where: {
          userId,
          establishmentId: {
            in: [firstCreate.body.id as string, secondCreate.body.id as string],
          },
        },
      });

      expect(links).toHaveLength(2);
    });

    it('rejects empty and whitespace-only names with 400', async () => {
      await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: '' })
        .expect(400);

      await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: '   ' })
        .expect(400);
    });

    it('returns 401 when creating without an authenticated session', async () => {
      await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .send({ name: 'Sem Sessao' })
        .expect(401);
    });

    it('enforces the unique (userId, establishmentId) constraint in PostgreSQL', async () => {
      const created = await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Loja Constraint Real' })
        .expect(201);
      const establishmentId = created.body.id as string;
      createdEstablishmentIds.push(establishmentId);

      await expect(
        prisma.establishmentAdministrator.create({
          data: {
            userId,
            establishmentId,
          },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });
  });

  describe('GET /establishments and GET /establishments/:id', () => {
    let cookie = '';
    let ownEstablishmentId = '';

    beforeAll(async () => {
      const session = await registerAndLogin('est-read-own');
      cookie = session.cookie;

      const created = await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Bistro da Praca' })
        .expect(201);
      ownEstablishmentId = created.body.id as string;
      createdEstablishmentIds.push(ownEstablishmentId);
    });

    it('lists only establishments owned by the authenticated user', async () => {
      const response = await request(app.getHttpServer())
        .get('/establishments')
        .set('Cookie', cookie)
        .expect(200);

      expect(
        (response.body as Array<{ id: string }>).some(
          (establishment) => establishment.id === ownEstablishmentId,
        ),
      ).toBe(true);
    });

    it('returns detail for an establishment linked to the authenticated user', async () => {
      const response = await request(app.getHttpServer())
        .get(`/establishments/${ownEstablishmentId}`)
        .set('Cookie', cookie)
        .expect(200);

      expect(response.body.id).toBe(ownEstablishmentId);
      expect(response.body.name).toBe('Bistro da Praca');
      expect(response.body.createdAt).toEqual(expect.any(String));
    });

    it('returns 401 for list without session', async () => {
      await request(app.getHttpServer()).get('/establishments').expect(401);
    });

    it('returns 401 for detail without session', async () => {
      await request(app.getHttpServer()).get(`/establishments/${ownEstablishmentId}`).expect(401);
    });
  });

  describe('Isolation between establishments', () => {
    let personBCookie = '';
    let personAEstablishmentId = '';
    let personBEstablishmentId = '';

    beforeAll(async () => {
      const personA = await registerAndLogin('est-person-a');
      const personB = await registerAndLogin('est-person-b');
      personBCookie = personB.cookie;

      const personACreate = await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', personA.cookie)
        .send({ name: 'Restaurante A' })
        .expect(201);
      personAEstablishmentId = personACreate.body.id as string;
      createdEstablishmentIds.push(personAEstablishmentId);

      const personBCreate = await request(app.getHttpServer())
        .post('/establishments')
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', personBCookie)
        .send({ name: 'Restaurante B' })
        .expect(201);
      personBEstablishmentId = personBCreate.body.id as string;
      createdEstablishmentIds.push(personBEstablishmentId);
    });

    it('returns indistinguishable 404 responses for unauthorized and nonexistent ids', async () => {
      const unauthorizedResponse = await request(app.getHttpServer())
        .get(`/establishments/${personAEstablishmentId}`)
        .set('Cookie', personBCookie)
        .expect(404);
      const nonexistentResponse = await request(app.getHttpServer())
        .get('/establishments/550e8400-e29b-41d4-a716-446655440999')
        .set('Cookie', personBCookie)
        .expect(404);

      expect(unauthorizedResponse.body).toEqual(nonexistentResponse.body);
    });

    it('never includes another user establishments in the authenticated list', async () => {
      const response = await request(app.getHttpServer())
        .get('/establishments')
        .set('Cookie', personBCookie)
        .expect(200);

      const ids = (response.body as Array<{ id: string }>).map((establishment) => establishment.id);
      expect(ids).toContain(personBEstablishmentId);
      expect(ids).not.toContain(personAEstablishmentId);
    });
  });
});
