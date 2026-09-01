import { ApiProperty } from '@nestjs/swagger';
import type { Establishment } from '@pirafood/contracts';

export class EstablishmentDto implements Establishment {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class ErrorResponseDto {
  @ApiProperty()
  message!: string;
}
