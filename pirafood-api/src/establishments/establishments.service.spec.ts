import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EstablishmentsService } from './establishments.service';
import type { PrismaService } from '../prisma.service';

describe('EstablishmentsService', () => {
  describe('create', () => {
    it('creates an establishment and its administrative link in one transaction', async () => {
      const createdAt = new Date('2026-09-01T00:00:00.000Z');
      const createEstablishment = jest
        .fn()
        .mockResolvedValue({ id: 'est-1', name: 'Padaria Aurora', createdAt });
      const createLink = jest.fn().mockResolvedValue({ id: 'link-1' });
      const prisma = {
        $transaction: jest.fn().mockImplementation(async (callback) =>
          callback({
            establishment: { create: createEstablishment },
            establishmentAdministrator: { create: createLink },
          }),
        ),
      } as unknown as PrismaService;
      const service = new EstablishmentsService(prisma);

      const result = await service.create('user-1', { name: '  Padaria Aurora  ' });

      expect(createEstablishment).toHaveBeenCalledWith({ data: { name: 'Padaria Aurora' } });
      expect(createLink).toHaveBeenCalledWith({
        data: { userId: 'user-1', establishmentId: 'est-1' },
      });
      expect(result).toEqual({
        id: 'est-1',
        name: 'Padaria Aurora',
        createdAt: '2026-09-01T00:00:00.000Z',
      });
    });

    it('rejects empty/whitespace names before touching the database', async () => {
      const transaction = jest.fn();
      const prisma = { $transaction: transaction } as unknown as PrismaService;
      const service = new EstablishmentsService(prisma);

      await expect(service.create('user-1', { name: '   ' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(transaction).not.toHaveBeenCalled();
    });
  });

  describe('listForUser', () => {
    it('returns only establishments linked to the requested user', async () => {
      const createdAt = new Date('2026-09-01T00:00:00.000Z');
      const findMany = jest.fn().mockResolvedValue([{ id: 'est-1', name: 'Padaria', createdAt }]);
      const prisma = {
        establishment: { findMany },
      } as unknown as PrismaService;
      const service = new EstablishmentsService(prisma);

      const result = await service.listForUser('user-1');

      expect(findMany).toHaveBeenCalledWith({
        where: { administrators: { some: { userId: 'user-1' } } },
        orderBy: { createdAt: 'asc' },
      });
      expect(result).toEqual([
        {
          id: 'est-1',
          name: 'Padaria',
          createdAt: '2026-09-01T00:00:00.000Z',
        },
      ]);
    });
  });

  describe('getByIdForUser', () => {
    it('returns the establishment when the user has an administrative link', async () => {
      const findUnique = jest.fn().mockResolvedValue({
        id: 'link-1',
        establishment: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Padaria Aurora',
          createdAt: new Date('2026-09-01T00:00:00.000Z'),
        },
      });
      const prisma = {
        establishmentAdministrator: { findUnique },
      } as unknown as PrismaService;
      const service = new EstablishmentsService(prisma);

      const result = await service.getByIdForUser('550e8400-e29b-41d4-a716-446655440000', 'user-1');

      expect(findUnique).toHaveBeenCalledWith({
        where: {
          userId_establishmentId: {
            userId: 'user-1',
            establishmentId: '550e8400-e29b-41d4-a716-446655440000',
          },
        },
        include: { establishment: true },
      });
      expect(result.name).toBe('Padaria Aurora');
    });

    it('returns 404 when the user has no link to the establishment id', async () => {
      const prisma = {
        establishmentAdministrator: { findUnique: jest.fn().mockResolvedValue(null) },
      } as unknown as PrismaService;
      const service = new EstablishmentsService(prisma);

      await expect(
        service.getByIdForUser('550e8400-e29b-41d4-a716-446655440000', 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns 404 for invalid uuid format without querying the database', async () => {
      const findUnique = jest.fn();
      const prisma = {
        establishmentAdministrator: { findUnique },
      } as unknown as PrismaService;
      const service = new EstablishmentsService(prisma);

      await expect(service.getByIdForUser('invalid-uuid', 'user-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(findUnique).not.toHaveBeenCalled();
    });
  });
});
