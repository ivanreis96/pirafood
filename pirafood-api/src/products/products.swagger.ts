import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Product, PublicProduct } from '@pirafood/contracts';

export class PublicProductDto implements PublicProduct {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiProperty({ minimum: 1 })
  priceInCents!: number;
}

export class ProductDto implements Product {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  establishmentId!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiProperty({ minimum: 1 })
  priceInCents!: number;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class ErrorResponseDto {
  @ApiProperty()
  message!: string;
}
