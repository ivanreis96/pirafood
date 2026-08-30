import type { PrismaService } from '../prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns healthy when PostgreSQL accepts the availability query', async () => {
    const prisma = { $queryRawUnsafe: jest.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const service = new HealthService(prisma as unknown as PrismaService);

    await expect(service.getStatus()).resolves.toMatchObject({
      status: 'healthy',
      checks: { database: 'connected' },
    });
  });

  it('returns database_unavailable when PostgreSQL rejects the availability query', async () => {
    const prisma = {
      $queryRawUnsafe: jest.fn().mockRejectedValue(new Error('Database unavailable')),
    };
    const service = new HealthService(prisma as unknown as PrismaService);

    await expect(service.getStatus()).resolves.toMatchObject({
      status: 'database_unavailable',
      checks: { database: 'unavailable' },
    });
  });
});
