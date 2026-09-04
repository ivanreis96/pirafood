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

describe('Products integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdUserIds: string[] = [];
  const createdEstablishmentIds: string[] = [];
  const createdProductIds: string[] = [];

  async function registerAndLogin(prefix: string): Promise<{ userId: string; cookie: string }> {
    const email = uniqueEmail(prefix);
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .set('Origin', TRUSTED_ORIGIN)
      .send({ name: 'Carlos', email, password: PASSWORD })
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

  async function createEstablishment(cookie: string, name: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/establishments')
      .set('Origin', TRUSTED_ORIGIN)
      .set('Cookie', cookie)
      .send({ name })
      .expect(201);

    const establishmentId = response.body.id as string;
    createdEstablishmentIds.push(establishmentId);
    return establishmentId;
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
    if (createdProductIds.length > 0) {
      await prisma.product.deleteMany({
        where: { id: { in: createdProductIds } },
      });
    }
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

  describe('User Story 1: Creation and Listing with Multi-tenant Isolation', () => {
    let cookieA = '';
    let establishmentIdA = '';
    let cookieB = '';
    let establishmentIdB = '';

    beforeAll(async () => {
      const sessionA = await registerAndLogin('prod-us1-a');
      cookieA = sessionA.cookie;
      establishmentIdA = await createEstablishment(cookieA, 'Lanchonete A');

      const sessionB = await registerAndLogin('prod-us1-b');
      cookieB = sessionB.cookie;
      establishmentIdB = await createEstablishment(cookieB, 'Lanchonete B');
    });

    it('creates an active product with required and optional fields', async () => {
      const response = await request(app.getHttpServer())
        .post(`/establishments/${establishmentIdA}/products`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookieA)
        .send({
          name: '  X-Salada  ',
          description: '  Hamburguer com salada  ',
          priceInCents: 2200,
        })
        .expect(201);

      const productId = response.body.id as string;
      createdProductIds.push(productId);

      expect(response.body.name).toBe('X-Salada');
      expect(response.body.description).toBe('Hamburguer com salada');
      expect(response.body.priceInCents).toBe(2200);
      expect(response.body.isActive).toBe(true);
      expect(response.body.establishmentId).toBe(establishmentIdA);
    });

    it('creates a product with empty/whitespace description as null', async () => {
      const response = await request(app.getHttpServer())
        .post(`/establishments/${establishmentIdA}/products`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookieA)
        .send({
          name: 'Agua Mineral',
          description: '   ',
          priceInCents: 400,
        })
        .expect(201);

      const productId = response.body.id as string;
      createdProductIds.push(productId);

      expect(response.body.description).toBeNull();
    });

    it('rejects product creation with empty name or price <= 0 with 400', async () => {
      await request(app.getHttpServer())
        .post(`/establishments/${establishmentIdA}/products`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookieA)
        .send({ name: '   ', priceInCents: 1000 })
        .expect(400);

      await request(app.getHttpServer())
        .post(`/establishments/${establishmentIdA}/products`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookieA)
        .send({ name: 'Suco', priceInCents: 0 })
        .expect(400);
    });

    it('lists only products belonging to the selected establishment', async () => {
      const listA = await request(app.getHttpServer())
        .get(`/establishments/${establishmentIdA}/products`)
        .set('Cookie', cookieA)
        .expect(200);

      expect(listA.body.length).toBeGreaterThanOrEqual(2);

      const listB = await request(app.getHttpServer())
        .get(`/establishments/${establishmentIdB}/products`)
        .set('Cookie', cookieB)
        .expect(200);

      expect(listB.body).toHaveLength(0);
    });

    it('denies user B from creating or listing products in establishment A with 404 Establishment not found.', async () => {
      const listResponse = await request(app.getHttpServer())
        .get(`/establishments/${establishmentIdA}/products`)
        .set('Cookie', cookieB)
        .expect(404);

      expect(listResponse.body).toEqual({
        statusCode: 404,
        error: 'Not Found',
        message: 'Establishment not found.',
      });

      const createResponse = await request(app.getHttpServer())
        .post(`/establishments/${establishmentIdA}/products`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookieB)
        .send({ name: 'Produto Invasor', priceInCents: 1000 })
        .expect(404);

      expect(createResponse.body).toEqual({
        statusCode: 404,
        error: 'Not Found',
        message: 'Establishment not found.',
      });
    });
  });

  describe('User Story 2 & 3: Detail, Update, and Idempotent Status Toggle', () => {
    let cookie = '';
    let establishmentId = '';
    let productId = '';

    beforeAll(async () => {
      const session = await registerAndLogin('prod-us2-3');
      cookie = session.cookie;
      establishmentId = await createEstablishment(cookie, 'Restaurante Central');

      const productRes = await request(app.getHttpServer())
        .post(`/establishments/${establishmentId}/products`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Prato Feito', priceInCents: 1800 })
        .expect(201);

      productId = productRes.body.id as string;
      createdProductIds.push(productId);
    });

    it('fetches product details', async () => {
      const response = await request(app.getHttpServer())
        .get(`/establishments/${establishmentId}/products/${productId}`)
        .set('Cookie', cookie)
        .expect(200);

      expect(response.body.id).toBe(productId);
      expect(response.body.name).toBe('Prato Feito');
    });

    it('updates product fields and clears description when sending empty string', async () => {
      const updateRes = await request(app.getHttpServer())
        .patch(`/establishments/${establishmentId}/products/${productId}`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Prato Feito Executivo', priceInCents: 2000, description: ' ' })
        .expect(200);

      expect(updateRes.body.name).toBe('Prato Feito Executivo');
      expect(updateRes.body.priceInCents).toBe(2000);
      expect(updateRes.body.description).toBeNull();
    });

    it('deactivates and activates product idempotently', async () => {
      // First deactivation
      const deactivate1 = await request(app.getHttpServer())
        .patch(`/establishments/${establishmentId}/products/${productId}/deactivate`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .expect(200);

      expect(deactivate1.body.isActive).toBe(false);

      // Second deactivation (idempotent)
      const deactivate2 = await request(app.getHttpServer())
        .patch(`/establishments/${establishmentId}/products/${productId}/deactivate`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .expect(200);

      expect(deactivate2.body.isActive).toBe(false);

      // Activation
      const activate1 = await request(app.getHttpServer())
        .patch(`/establishments/${establishmentId}/products/${productId}/activate`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .expect(200);

      expect(activate1.body.isActive).toBe(true);

      // Second activation (idempotent)
      const activate2 = await request(app.getHttpServer())
        .patch(`/establishments/${establishmentId}/products/${productId}/activate`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .expect(200);

      expect(activate2.body.isActive).toBe(true);
    });

    it('returns 404 Product not found for non-existent product or mismatched establishment', async () => {
      const nonexistentId = '550e8400-e29b-41d4-a716-446655440999';
      const response = await request(app.getHttpServer())
        .get(`/establishments/${establishmentId}/products/${nonexistentId}`)
        .set('Cookie', cookie)
        .expect(404);

      expect(response.body).toEqual({
        statusCode: 404,
        error: 'Not Found',
        message: 'Product not found.',
      });
    });
  });

  describe('Public Catalog: GET /public/establishments/:establishmentId/products', () => {
    let cookie = '';
    let establishmentId = '';

    beforeAll(async () => {
      const session = await registerAndLogin('prod-public');
      cookie = session.cookie;
      establishmentId = await createEstablishment(cookie, 'Restaurante Publico');

      // Create active product
      const activeRes = await request(app.getHttpServer())
        .post(`/establishments/${establishmentId}/products`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Pizza Margherita', description: 'Queijo e manjericão', priceInCents: 4500 })
        .expect(201);
      createdProductIds.push(activeRes.body.id as string);

      // Create inactive product
      const inactiveRes = await request(app.getHttpServer())
        .post(`/establishments/${establishmentId}/products`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Pizza Fora de Linha', priceInCents: 5000 })
        .expect(201);
      createdProductIds.push(inactiveRes.body.id as string);

      await request(app.getHttpServer())
        .patch(`/establishments/${establishmentId}/products/${inactiveRes.body.id}/deactivate`)
        .set('Origin', TRUSTED_ORIGIN)
        .set('Cookie', cookie)
        .expect(200);
    });

    it('returns only active products without authentication and excludes internal metadata', async () => {
      const response = await request(app.getHttpServer())
        .get(`/public/establishments/${establishmentId}/products`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toEqual({
        id: expect.any(String),
        name: 'Pizza Margherita',
        description: 'Queijo e manjericão',
        priceInCents: 4500,
      });
      expect(response.body[0].isActive).toBeUndefined();
      expect(response.body[0].createdAt).toBeUndefined();
      expect(response.body[0].establishmentId).toBeUndefined();
    });

    it('returns 404 Establishment not found for nonexistent establishment', async () => {
      const nonexistentEstId = '550e8400-e29b-41d4-a716-446655440888';
      const response = await request(app.getHttpServer())
        .get(`/public/establishments/${nonexistentEstId}/products`)
        .expect(404);

      expect(response.body).toEqual({
        statusCode: 404,
        error: 'Not Found',
        message: 'Establishment not found.',
      });
    });
  });
});
