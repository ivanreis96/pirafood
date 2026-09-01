import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateEstablishmentRequest, Establishment } from '@pirafood/contracts';
import { PrismaService } from '../prisma.service';

const ESTABLISHMENT_NOT_FOUND_MESSAGE = 'Establishment not found.';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface PersistedEstablishment {
  id: string;
  name: string;
  createdAt: Date;
}

function toContract(establishment: PersistedEstablishment): Establishment {
  return {
    id: establishment.id,
    name: establishment.name,
    createdAt: establishment.createdAt.toISOString(),
  };
}

@Injectable()
export class EstablishmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateEstablishmentRequest): Promise<Establishment> {
    const name = dto.name.trim();

    if (name.length === 0) {
      throw new BadRequestException('Establishment name must not be empty.');
    }

    const establishment = await this.prisma.$transaction(async (transaction) => {
      const created = await transaction.establishment.create({
        data: { name },
      });

      await transaction.establishmentAdministrator.create({
        data: {
          userId,
          establishmentId: created.id,
        },
      });

      return created;
    });

    return toContract(establishment);
  }

  async listForUser(userId: string): Promise<Establishment[]> {
    const establishments = await this.prisma.establishment.findMany({
      where: {
        administrators: {
          some: { userId },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return establishments.map(toContract);
  }

  async getByIdForUser(establishmentId: string, userId: string): Promise<Establishment> {
    if (!UUID_PATTERN.test(establishmentId)) {
      throw new NotFoundException(ESTABLISHMENT_NOT_FOUND_MESSAGE);
    }

    const link = await this.prisma.establishmentAdministrator.findUnique({
      where: {
        userId_establishmentId: {
          userId,
          establishmentId,
        },
      },
      include: {
        establishment: true,
      },
    });

    if (!link) {
      throw new NotFoundException(ESTABLISHMENT_NOT_FOUND_MESSAGE);
    }

    return toContract(link.establishment);
  }
}
