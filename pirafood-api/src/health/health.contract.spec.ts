import { integrationStatuses, type IntegrationStatus } from '@pirafood/contracts';
import type { PrismaService } from '../prisma.service';
import { HealthService } from './health.service';

describe('health contract compatibility', () => {
  it('returns only statuses exported by the shared contract', async () => {
    const prisma = { $queryRawUnsafe: jest.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const result: IntegrationStatus = await new HealthService(
      prisma as unknown as PrismaService,
    ).getStatus();

    expect(integrationStatuses).toContain(result.status);
    expect(result.checks.database).toBe('connected');
    expect(Number.isNaN(Date.parse(result.checkedAt))).toBe(false);
  });
});
