import { Injectable } from '@nestjs/common';
import type { IntegrationStatus } from '@pirafood/contracts';
import { PrismaService } from '../prisma.service';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus(): Promise<IntegrationStatus> {
    const checkedAt = new Date().toISOString();

    try {
      await this.prisma.$queryRawUnsafe('SELECT 1');
      return { status: 'healthy', checkedAt, checks: { database: 'connected' } };
    } catch {
      return {
        status: 'database_unavailable',
        checkedAt,
        checks: { database: 'unavailable' },
      };
    }
  }
}
