import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('auth OpenAPI contract', () => {
  async function createAuthDocument() {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: { register: jest.fn(), login: jest.fn(), reissueToken: jest.fn() },
        },
      ],
    }).compile();
    const app = module.createNestApplication();
    await app.init();

    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('PiraFood Auth API').setVersion('0.1.0').build(),
    );

    return { app, document };
  }

  it('documents the expected response codes for register, login, logout, and me', async () => {
    const { app, document } = await createAuthDocument();

    expect(document.paths['/auth/register'].post?.responses).toHaveProperty('201');
    expect(document.paths['/auth/login'].post?.responses).toHaveProperty('200');
    expect(document.paths['/auth/logout'].post?.responses).toHaveProperty('204');
    expect(document.paths['/auth/me'].get?.responses).toHaveProperty('200');
    await app.close();
  });

  it('keeps the generated response codes aligned with the checked-in contract', async () => {
    const contractPath = resolve(
      __dirname,
      '../../../specs/002-auth-foundation/contracts/auth.openapi.yaml',
    );
    const contract = parse(readFileSync(contractPath, 'utf8')) as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    };
    const { app, document } = await createAuthDocument();

    const routes: Array<{ path: string; method: 'post' | 'get' }> = [
      { path: '/auth/register', method: 'post' },
      { path: '/auth/login', method: 'post' },
      { path: '/auth/logout', method: 'post' },
      { path: '/auth/me', method: 'get' },
    ];

    for (const { path, method } of routes) {
      const generated = document.paths[path]?.[method]?.responses ?? {};
      const expected = contract.paths[path][method].responses;

      expect(Object.keys(generated).sort()).toEqual(Object.keys(expected).sort());
    }

    await app.close();
  });
});
