import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('health OpenAPI contract', () => {
  async function createHealthDocument() {
    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: HealthService, useValue: { getStatus: jest.fn() } }],
    }).compile();
    const app = module.createNestApplication();
    await app.init();

    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('PiraFood Foundation API').setVersion('0.1.0').build(),
    );

    return { app, document };
  }

  it('documents the 200 and 503 availability responses', async () => {
    const { app, document } = await createHealthDocument();
    const responses = document.paths['/health'].get?.responses;

    expect(responses).toHaveProperty('200');
    expect(responses).toHaveProperty('503');
    await app.close();
  });

  it('keeps the generated health response codes aligned with the checked-in contract', async () => {
    const contractPath = resolve(
      __dirname,
      '../../../specs/001-project-foundation/contracts/health.openapi.yaml',
    );
    const contract = parse(readFileSync(contractPath, 'utf8')) as {
      paths: { '/health': { get: { responses: Record<string, unknown> } } };
    };
    const { app, document } = await createHealthDocument();
    const generatedResponses = document.paths['/health'].get?.responses ?? {};

    expect(Object.keys(generatedResponses).sort()).toEqual(
      Object.keys(contract.paths['/health'].get.responses).sort(),
    );
    await app.close();
  });
});
