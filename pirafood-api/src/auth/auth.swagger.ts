import { ApiProperty } from '@nestjs/swagger';
import type { AuthenticatedUser } from '@pirafood/contracts';

export class AuthenticatedUserDto implements AuthenticatedUser {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ format: 'email' })
  email!: string;
}

export class ErrorResponseDto {
  @ApiProperty()
  message!: string;
}
