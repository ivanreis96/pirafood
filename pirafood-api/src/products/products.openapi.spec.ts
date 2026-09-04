import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { ProductsController, PublicProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { EstablishmentAccessGuard } from '../establishments/establishment-access.guard';
import { PrismaService } from '../prisma.service';

describe('products OpenAPI contract', () => {
  async function createProductsDocument() {
    const module = await Test.createTestingModule({
      controllers: [ProductsController, PublicProductsController],
      providers: [
        {
          provide: ProductsService,
          useValue: {
            create: jest.fn(),
            listForEstablishment: jest.fn(),
            listPublicForEstablishment: jest.fn(),
            getByIdForEstablishment: jest.fn(),
            update: jest.fn(),
            activate: jest.fn(),
            deactivate: jest.fn(),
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
      new DocumentBuilder().setTitle('PiraFood Product Catalog API').setVersion('0.1.0').build(),
    );

    return { app, document };
  }

  it('documents expected response codes for products routes', async () => {
    const { app, document } = await createProductsDocument();

    const basePath = '/establishments/{establishmentId}/products';
    const detailPath = '/establishments/{establishmentId}/products/{productId}';
    const publicPath = '/public/establishments/{establishmentId}/products';

    expect(document.paths[basePath].post?.responses).toHaveProperty('201');
    expect(document.paths[basePath].get?.responses).toHaveProperty('200');
    expect(document.paths[detailPath].get?.responses).toHaveProperty('200');
    expect(document.paths[detailPath].patch?.responses).toHaveProperty('200');
    expect(document.paths[publicPath].get?.responses).toHaveProperty('200');
    expect(document.paths[publicPath].get?.responses).toHaveProperty('404');

    await app.close();
  });

  it('keeps generated response codes aligned with checked-in products.openapi.yaml and public-catalog.openapi.yaml', async () => {
    const contractPath = resolve(
      __dirname,
      '../../../specs/004-product-catalog/contracts/products.openapi.yaml',
    );
    const publicContractPath = resolve(
      __dirname,
      '../../../specs/005-shopping-cart/contracts/public-catalog.openapi.yaml',
    );
    const contract = parse(readFileSync(contractPath, 'utf8')) as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    };
    const publicContract = parse(readFileSync(publicContractPath, 'utf8')) as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    };
    const { app, document } = await createProductsDocument();

    const routes: Array<{ path: string; method: 'post' | 'get' | 'patch' }> = [
      { path: '/establishments/{establishmentId}/products', method: 'post' },
      { path: '/establishments/{establishmentId}/products', method: 'get' },
      { path: '/establishments/{establishmentId}/products/{productId}', method: 'get' },
      { path: '/establishments/{establishmentId}/products/{productId}', method: 'patch' },
      { path: '/establishments/{establishmentId}/products/{productId}/activate', method: 'patch' },
      {
        path: '/establishments/{establishmentId}/products/{productId}/deactivate',
        method: 'patch',
      },
    ];

    for (const { path, method } of routes) {
      const generated = document.paths[path]?.[method]?.responses ?? {};
      const expected = contract.paths[path][method].responses;

      expect(Object.keys(generated).sort()).toEqual(Object.keys(expected).sort());
    }

    const publicGenerated =
      document.paths['/public/establishments/{establishmentId}/products']?.get?.responses ?? {};
    const publicExpected =
      publicContract.paths['/public/establishments/{establishmentId}/products'].get.responses;
    expect(Object.keys(publicGenerated).sort()).toEqual(Object.keys(publicExpected).sort());

    await app.close();
  });
});
