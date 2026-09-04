import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Product, PublicProduct } from '@pirafood/contracts';
import { PrismaService } from '../prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

const PRODUCT_NOT_FOUND_MESSAGE = 'Product not found.';
const ESTABLISHMENT_NOT_FOUND_MESSAGE = 'Establishment not found.';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface PersistedProduct {
  id: string;
  establishmentId: string;
  name: string;
  description: string | null;
  priceInCents: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function toContract(product: PersistedProduct): Product {
  return {
    id: product.id,
    establishmentId: product.establishmentId,
    name: product.name,
    description: product.description,
    priceInCents: product.priceInCents,
    isActive: product.isActive,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(establishmentId: string, dto: CreateProductDto): Promise<Product> {
    const name = dto.name.trim();
    if (name.length === 0) {
      throw new BadRequestException('O nome do produto nao pode ser vazio.');
    }
    if (dto.priceInCents <= 0 || !Number.isInteger(dto.priceInCents)) {
      throw new BadRequestException('O preco deve ser um valor inteiro maior que zero.');
    }

    let description: string | null = null;
    if (typeof dto.description === 'string') {
      const trimmed = dto.description.trim();
      description = trimmed.length > 0 ? trimmed : null;
    }

    const product = await this.prisma.product.create({
      data: {
        establishmentId,
        name,
        description,
        priceInCents: dto.priceInCents,
        isActive: true,
      },
    });

    return toContract(product);
  }

  async listForEstablishment(establishmentId: string): Promise<Product[]> {
    const products = await this.prisma.product.findMany({
      where: { establishmentId },
      orderBy: { createdAt: 'asc' },
    });

    return products.map(toContract);
  }

  async listPublicForEstablishment(establishmentId: string): Promise<PublicProduct[]> {
    if (!UUID_PATTERN.test(establishmentId)) {
      throw new NotFoundException(ESTABLISHMENT_NOT_FOUND_MESSAGE);
    }

    const establishment = await this.prisma.establishment.findUnique({
      where: { id: establishmentId },
      select: { id: true },
    });

    if (!establishment) {
      throw new NotFoundException(ESTABLISHMENT_NOT_FOUND_MESSAGE);
    }

    const products = await this.prisma.product.findMany({
      where: {
        establishmentId,
        isActive: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    return products.map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      priceInCents: product.priceInCents,
    }));
  }

  async getByIdForEstablishment(id: string, establishmentId: string): Promise<Product> {
    if (!UUID_PATTERN.test(id) || !UUID_PATTERN.test(establishmentId)) {
      throw new NotFoundException(PRODUCT_NOT_FOUND_MESSAGE);
    }

    const product = await this.prisma.product.findFirst({
      where: {
        id,
        establishmentId,
      },
    });

    if (!product) {
      throw new NotFoundException(PRODUCT_NOT_FOUND_MESSAGE);
    }

    return toContract(product);
  }

  async update(id: string, establishmentId: string, dto: UpdateProductDto): Promise<Product> {
    const existing = await this.getByIdForEstablishment(id, establishmentId);

    let name = existing.name;
    if (dto.name !== undefined) {
      const trimmedName = dto.name.trim();
      if (trimmedName.length === 0) {
        throw new BadRequestException('O nome do produto nao pode ser vazio.');
      }
      name = trimmedName;
    }

    let priceInCents = existing.priceInCents;
    if (dto.priceInCents !== undefined) {
      if (dto.priceInCents <= 0 || !Number.isInteger(dto.priceInCents)) {
        throw new BadRequestException('O preco deve ser um valor inteiro maior que zero.');
      }
      priceInCents = dto.priceInCents;
    }

    let description = existing.description;
    if (dto.description !== undefined) {
      if (typeof dto.description === 'string') {
        const trimmed = dto.description.trim();
        description = trimmed.length > 0 ? trimmed : null;
      } else {
        description = null;
      }
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        name,
        description,
        priceInCents,
      },
    });

    return toContract(updated);
  }

  async activate(id: string, establishmentId: string): Promise<Product> {
    const product = await this.getByIdForEstablishment(id, establishmentId);
    if (product.isActive) {
      return product;
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: { isActive: true },
    });

    return toContract(updated);
  }

  async deactivate(id: string, establishmentId: string): Promise<Product> {
    const product = await this.getByIdForEstablishment(id, establishmentId);
    if (!product.isActive) {
      return product;
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    return toContract(updated);
  }
}
