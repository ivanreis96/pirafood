import { ApiProperty } from '@nestjs/swagger';
import type { IntegrationStatusValue } from '@pirafood/contracts';

export class DatabaseCheckDto {
  @ApiProperty({ enum: ['connected', 'unavailable'] })
  database!: 'connected' | 'unavailable';
}

export class IntegrationStatusDto {
  @ApiProperty({ enum: ['healthy', 'database_unavailable'] })
  status!: IntegrationStatusValue;

  @ApiProperty({ format: 'date-time' })
  checkedAt!: string;

  @ApiProperty({ type: DatabaseCheckDto })
  checks!: DatabaseCheckDto;
}
