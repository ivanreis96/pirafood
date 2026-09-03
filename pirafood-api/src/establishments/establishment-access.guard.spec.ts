import { NotFoundException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { EstablishmentAccessGuard } from './establishment-access.guard';
import type { PrismaService } from '../prisma.service';

function createContext(userId: string | undefined, establishmentId: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        user: userId ? { id: userId, name: 'Ana', email: 'ana@example.com' } : undefined,
        params: { id: establishmentId },
      }),
    }),
  } as unknown as ExecutionContext;
}

function createContextWithEstablishmentId(
  userId: string | undefined,
  establishmentId: string,
): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        user: userId ? { id: userId, name: 'Ana', email: 'ana@example.com' } : undefined,
        params: { establishmentId },
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('EstablishmentAccessGuard', () => {
  it('allows access when an administrative link exists for (userId, establishmentId)', async () => {
    const findUnique = jest.fn().mockResolvedValue({ id: 'link-1' });
    const prisma = {
      establishmentAdministrator: { findUnique },
    } as unknown as PrismaService;
    const guard = new EstablishmentAccessGuard(prisma);

    await expect(
      guard.canActivate(createContext('user-1', '550e8400-e29b-41d4-a716-446655440000')),
    ).resolves.toBe(true);

    expect(findUnique).toHaveBeenCalledWith({
      where: {
        userId_establishmentId: {
          userId: 'user-1',
          establishmentId: '550e8400-e29b-41d4-a716-446655440000',
        },
      },
      select: { id: true },
    });
  });

  it('allows access when establishmentId is supplied in params.establishmentId', async () => {
    const findUnique = jest.fn().mockResolvedValue({ id: 'link-1' });
    const prisma = {
      establishmentAdministrator: { findUnique },
    } as unknown as PrismaService;
    const guard = new EstablishmentAccessGuard(prisma);

    await expect(
      guard.canActivate(
        createContextWithEstablishmentId('user-1', '550e8400-e29b-41d4-a716-446655440000'),
      ),
    ).resolves.toBe(true);

    expect(findUnique).toHaveBeenCalledWith({
      where: {
        userId_establishmentId: {
          userId: 'user-1',
          establishmentId: '550e8400-e29b-41d4-a716-446655440000',
        },
      },
      select: { id: true },
    });
  });

  it('rejects with 404 when the establishment does not belong to the authenticated user', async () => {
    const prisma = {
      establishmentAdministrator: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const guard = new EstablishmentAccessGuard(prisma);

    await expect(
      guard.canActivate(createContext('user-1', '550e8400-e29b-41d4-a716-446655440000')),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects with the same 404 message for nonexistent and unauthorized identifiers', async () => {
    const prisma = {
      establishmentAdministrator: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const guard = new EstablishmentAccessGuard(prisma);

    const unauthorizedPromise = guard.canActivate(
      createContext('user-1', '550e8400-e29b-41d4-a716-446655440000'),
    );
    const nonexistentPromise = guard.canActivate(
      createContext('user-1', '550e8400-e29b-41d4-a716-446655440111'),
    );

    await expect(unauthorizedPromise).rejects.toMatchObject({
      response: { message: 'Establishment not found.' },
    });
    await expect(nonexistentPromise).rejects.toMatchObject({
      response: { message: 'Establishment not found.' },
    });
  });

  it('rejects with 404 for invalid UUID format without leaking details', async () => {
    const findUnique = jest.fn();
    const prisma = {
      establishmentAdministrator: { findUnique },
    } as unknown as PrismaService;
    const guard = new EstablishmentAccessGuard(prisma);

    await expect(guard.canActivate(createContext('user-1', 'not-a-uuid'))).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects when no authenticated user is present in request context', async () => {
    const prisma = {
      establishmentAdministrator: { findUnique: jest.fn() },
    } as unknown as PrismaService;
    const guard = new EstablishmentAccessGuard(prisma);

    await expect(
      guard.canActivate(createContext(undefined, '550e8400-e29b-41d4-a716-446655440000')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
