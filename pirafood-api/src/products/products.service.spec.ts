import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';
import type { PrismaService } from '../prisma.service';

describe('ProductsService', () => {
  const mockProduct = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    establishmentId: '550e8400-e29b-41d4-a716-446655440000',
    name: 'X-Burguer',
    description: 'Hamburguer artesanal',
    priceInCents: 2500,
    isActive: true,
    createdAt: new Date('2026-09-01T12:00:00.000Z'),
    updatedAt: new Date('2026-09-01T12:00:00.000Z'),
  };

  it('creates a product with valid fields and trims name/description', async () => {
    const create = jest.fn().mockResolvedValue(mockProduct);
    const prisma = { product: { create } } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    const result = await service.create('550e8400-e29b-41d4-a716-446655440000', {
      name: '  X-Burguer  ',
      description: '  Hamburguer artesanal  ',
      priceInCents: 2500,
    });

    expect(result).toEqual({
      id: '550e8400-e29b-41d4-a716-446655440001',
      establishmentId: '550e8400-e29b-41d4-a716-446655440000',
      name: 'X-Burguer',
      description: 'Hamburguer artesanal',
      priceInCents: 2500,
      isActive: true,
      createdAt: '2026-09-01T12:00:00.000Z',
      updatedAt: '2026-09-01T12:00:00.000Z',
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        establishmentId: '550e8400-e29b-41d4-a716-446655440000',
        name: 'X-Burguer',
        description: 'Hamburguer artesanal',
        priceInCents: 2500,
        isActive: true,
      },
    });
  });

  it('converts whitespace-only description to null on creation', async () => {
    const create = jest.fn().mockResolvedValue({
      ...mockProduct,
      description: null,
    });
    const prisma = { product: { create } } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    const result = await service.create('550e8400-e29b-41d4-a716-446655440000', {
      name: 'Suco',
      description: '   ',
      priceInCents: 500,
    });

    expect(result.description).toBeNull();
    expect(create).toHaveBeenCalledWith({
      data: {
        establishmentId: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Suco',
        description: null,
        priceInCents: 500,
        isActive: true,
      },
    });
  });

  it('throws BadRequestException on empty name or invalid price', async () => {
    const prisma = { product: { create: jest.fn() } } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    await expect(
      service.create('550e8400-e29b-41d4-a716-446655440000', {
        name: '   ',
        priceInCents: 500,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.create('550e8400-e29b-41d4-a716-446655440000', {
        name: 'Pizza',
        priceInCents: 0,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lists products for establishment', async () => {
    const findMany = jest.fn().mockResolvedValue([mockProduct]);
    const prisma = { product: { findMany } } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    const result = await service.listForEstablishment('550e8400-e29b-41d4-a716-446655440000');
    expect(result).toHaveLength(1);
    expect(findMany).toHaveBeenCalledWith({
      where: { establishmentId: '550e8400-e29b-41d4-a716-446655440000' },
      orderBy: { createdAt: 'asc' },
    });
  });

  it('lists public products for establishment filtering only active ones', async () => {
    const findUnique = jest.fn().mockResolvedValue({ id: '550e8400-e29b-41d4-a716-446655440000' });
    const findMany = jest.fn().mockResolvedValue([mockProduct]);
    const prisma = {
      establishment: { findUnique },
      product: { findMany },
    } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    const result = await service.listPublicForEstablishment('550e8400-e29b-41d4-a716-446655440000');
    expect(result).toEqual([
      {
        id: '550e8400-e29b-41d4-a716-446655440001',
        name: 'X-Burguer',
        description: 'Hamburguer artesanal',
        priceInCents: 2500,
      },
    ]);
    expect(findMany).toHaveBeenCalledWith({
      where: { establishmentId: '550e8400-e29b-41d4-a716-446655440000', isActive: true },
      orderBy: { createdAt: 'asc' },
    });
  });

  it('throws NotFoundException when establishment does not exist on public listing', async () => {
    const findUnique = jest.fn().mockResolvedValue(null);
    const prisma = {
      establishment: { findUnique },
      product: { findMany: jest.fn() },
    } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    await expect(
      service.listPublicForEstablishment('550e8400-e29b-41d4-a716-446655440000'),
    ).rejects.toThrow(new NotFoundException('Establishment not found.'));
  });

  it('gets product by id and establishmentId', async () => {
    const findFirst = jest.fn().mockResolvedValue(mockProduct);
    const prisma = { product: { findFirst } } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    const result = await service.getByIdForEstablishment(
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(result.id).toBe('550e8400-e29b-41d4-a716-446655440001');
  });

  it('throws NotFoundException with exact message Product not found when not found or mismatched establishment', async () => {
    const findFirst = jest.fn().mockResolvedValue(null);
    const prisma = { product: { findFirst } } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    await expect(
      service.getByIdForEstablishment(
        '550e8400-e29b-41d4-a716-446655440001',
        '550e8400-e29b-41d4-a716-446655440000',
      ),
    ).rejects.toThrow(new NotFoundException('Product not found.'));
  });

  it('deactivates an active product and is idempotent on second call', async () => {
    const findFirst = jest.fn().mockResolvedValue(mockProduct);
    const update = jest.fn().mockResolvedValue({ ...mockProduct, isActive: false });
    const prisma = { product: { findFirst, update } } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    const result = await service.deactivate(
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(result.isActive).toBe(false);
    expect(update).toHaveBeenCalledTimes(1);

    // Second call on already inactive product
    findFirst.mockResolvedValueOnce({ ...mockProduct, isActive: false });
    const result2 = await service.deactivate(
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(result2.isActive).toBe(false);
    expect(update).toHaveBeenCalledTimes(1); // Not called again!
  });

  it('activates an inactive product and is idempotent on second call', async () => {
    const findFirst = jest.fn().mockResolvedValue({ ...mockProduct, isActive: false });
    const update = jest.fn().mockResolvedValue({ ...mockProduct, isActive: true });
    const prisma = { product: { findFirst, update } } as unknown as PrismaService;
    const service = new ProductsService(prisma);

    const result = await service.activate(
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(result.isActive).toBe(true);
    expect(update).toHaveBeenCalledTimes(1);

    // Second call on already active product
    findFirst.mockResolvedValueOnce({ ...mockProduct, isActive: true });
    const result2 = await service.activate(
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(result2.isActive).toBe(true);
    expect(update).toHaveBeenCalledTimes(1); // Not called again!
  });
});
