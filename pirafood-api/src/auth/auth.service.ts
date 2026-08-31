import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '@pirafood/contracts';
import { PrismaService } from '../prisma.service';
import { PasswordService } from './password.service';
import { normalizeEmail } from './email-normalization.util';
import type { RegisterDto } from './dto/register.dto';
import type { LoginDto } from './dto/login.dto';

const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';
const GENERIC_INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';

export interface LoginResult {
  user: AuthenticatedUser;
  token: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthenticatedUser> {
    const email = normalizeEmail(dto.email);
    const passwordHash = await this.passwordService.hash(dto.password);

    try {
      const user = await this.prisma.user.create({
        data: { name: dto.name, email, passwordHash },
      });

      return { id: user.id, name: user.name, email: user.email };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
      ) {
        throw new ConflictException('E-mail already registered.');
      }

      throw error;
    }
  }

  async validateCredentials(email: string, password: string): Promise<AuthenticatedUser> {
    const normalizedEmail = normalizeEmail(email);
    const user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user) {
      throw new UnauthorizedException(GENERIC_INVALID_CREDENTIALS_MESSAGE);
    }

    const passwordMatches = await this.passwordService.verify(user.passwordHash, password);

    if (!passwordMatches) {
      throw new UnauthorizedException(GENERIC_INVALID_CREDENTIALS_MESSAGE);
    }

    return { id: user.id, name: user.name, email: user.email };
  }

  async login(dto: LoginDto): Promise<LoginResult> {
    const user = await this.validateCredentials(dto.email, dto.password);
    const token = await this.jwtService.signAsync({ sub: user.id });

    return { user, token };
  }

  /** Re-signs a fresh token for the sliding-expiration window (GET /auth/me only). */
  async reissueToken(userId: string): Promise<string> {
    return this.jwtService.signAsync({ sub: userId });
  }
}
