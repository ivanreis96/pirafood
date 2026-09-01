import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { EstablishmentsController } from './establishments.controller';
import { EstablishmentAccessGuard } from './establishment-access.guard';
import { EstablishmentsService } from './establishments.service';
import { PrismaService } from '../prisma.service';

describe('establishments OpenAPI contract', () => {
  async function createEstablishmentsDocument() {
    const module = await Test.createTestingModule({
      controllers: [EstablishmentsController],
      providers: [
        {
          provide: EstablishmentsService,
          useValue: {
            create: jest.fn(),
            listForUser: jest.fn(),
            getByIdForUser: jest.fn(),
          },
        },
        {
          provide: EstablishmentAccessGuard,
          useValue: {
            canActivate: jest.fn().mockResolvedValue(true),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            establishmentAdministrator: {
              findUnique: jest.fn(),
            },
          },
        },
      ],
    }).compile();
    const app = module.createNestApplication();
    await app.init();

    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('PiraFood Establishments API').setVersion('0.1.0').build(),
    );

    return { app, document };
  }

  it('documents the expected response codes for create, list and detail', async () => {
    const { app, document } = await createEstablishmentsDocument();

    expect(document.paths['/establishments'].post?.responses).toHaveProperty('201');
    expect(document.paths['/establishments'].post?.responses).toHaveProperty('400');
    expect(document.paths['/establishments'].get?.responses).toHaveProperty('200');
    expect(document.paths['/establishments/{id}'].get?.responses).toHaveProperty('404');
    await app.close();
  });

  it('keeps generated response codes aligned with the checked-in contract', async () => {
    const contractPath = resolve(
      __dirname,
      '../../../specs/003-establishments/contracts/establishments.openapi.yaml',
    );
    const contract = parse(readFileSync(contractPath, 'utf8')) as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    };
    const { app, document } = await createEstablishmentsDocument();

    const routes: Array<{ path: string; method: 'post' | 'get' }> = [
      { path: '/establishments', method: 'post' },
      { path: '/establishments', method: 'get' },
      { path: '/establishments/{id}', method: 'get' },
    ];

    for (const { path, method } of routes) {
      const generated = document.paths[path]?.[method]?.responses ?? {};
      const expected = contract.paths[path][method].responses;

      expect(Object.keys(generated).sort()).toEqual(Object.keys(expected).sort());
    }

    await app.close();
  });
});
