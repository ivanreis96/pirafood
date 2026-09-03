import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class UpdateProductDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'O nome do produto nao pode ser vazio.' })
  name?: string;

  @Transform(({ value }) => {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed;
    }
    return value;
  })
  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsInt({ message: 'O preco deve ser um valor inteiro em centavos.' })
  @Min(1, { message: 'O preco deve ser estritamente maior que zero.' })
  priceInCents?: number;
}
