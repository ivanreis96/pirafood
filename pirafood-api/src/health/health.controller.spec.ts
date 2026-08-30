import { ServiceUnavailableException } from '@nestjs/common';
import type { IntegrationStatus } from '@pirafood/contracts';
import { HealthController } from './health.controller';
import type { HealthService } from './health.service';

describe('HealthController', () => {
  const healthyStatus: IntegrationStatus = {
    status: 'healthy',
    checkedAt: '2026-08-30T12:00:00.000Z',
    checks: { database: 'connected' },
  };

  it('returns the healthy response', async () => {
    const controller = new HealthController({
      getStatus: jest.fn().mockResolvedValue(healthyStatus),
    } as unknown as HealthService);

    await expect(controller.getHealth()).resolves.toEqual(healthyStatus);
  });

  it('returns a 503 response with the structured database status', async () => {
    const unavailableStatus: IntegrationStatus = {
      ...healthyStatus,
      status: 'database_unavailable',
      checks: { database: 'unavailable' },
    };
    const controller = new HealthController({
      getStatus: jest.fn().mockResolvedValue(unavailableStatus),
    } as unknown as HealthService);

    await expect(controller.getHealth()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
