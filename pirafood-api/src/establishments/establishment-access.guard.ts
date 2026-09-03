import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '@pirafood/contracts';
import { PrismaService } from '../prisma.service';

const ESTABLISHMENT_NOT_FOUND_MESSAGE = 'Establishment not found.';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class EstablishmentAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<
      Request & {
        user?: AuthenticatedUser;
        params: { id?: string; establishmentId?: string };
      }
    >();
    const userId = request.user?.id;
    const establishmentId = request.params.establishmentId ?? request.params.id;

    if (!userId) {
      throw new UnauthorizedException('Invalid session.');
    }

    if (!establishmentId || !UUID_PATTERN.test(establishmentId)) {
      throw new NotFoundException(ESTABLISHMENT_NOT_FOUND_MESSAGE);
    }

    const link = await this.prisma.establishmentAdministrator.findUnique({
      where: {
        userId_establishmentId: {
          userId,
          establishmentId,
        },
      },
      select: { id: true },
    });

    if (!link) {
      throw new NotFoundException(ESTABLISHMENT_NOT_FOUND_MESSAGE);
    }

    return true;
  }
}
