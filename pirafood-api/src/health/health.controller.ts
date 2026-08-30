import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { IntegrationStatus } from '@pirafood/contracts';
import { HealthService } from './health.service';
import { IntegrationStatusDto } from './health.swagger';

@ApiTags('Foundation')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Verifica a disponibilidade da API e da persistencia' })
  @ApiResponse({
    status: 200,
    type: IntegrationStatusDto,
    description: 'API e persistencia disponiveis.',
  })
  @ApiResponse({
    status: 503,
    type: IntegrationStatusDto,
    description: 'API disponivel, persistencia indisponivel.',
  })
  async getHealth(): Promise<IntegrationStatus> {
    const status = await this.healthService.getStatus();

    if (status.status === 'database_unavailable') {
      throw new ServiceUnavailableException(status);
    }

    return status;
  }
}
