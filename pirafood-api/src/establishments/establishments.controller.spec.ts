import { NotFoundException } from '@nestjs/common';
import { EstablishmentsController } from './establishments.controller';
import type { EstablishmentsService } from './establishments.service';

const user = { id: 'user-1', name: 'Ana', email: 'ana@example.com' };

describe('EstablishmentsController', () => {
  it('POST /establishments delegates to service.create with authenticated user id', async () => {
    const service = {
      create: jest.fn().mockResolvedValue({
        id: 'est-1',
        name: 'Padaria Aurora',
        createdAt: '2026-09-01T00:00:00.000Z',
      }),
    } as unknown as EstablishmentsService;
    const controller = new EstablishmentsController(service);

    const result = await controller.create({ user } as never, { name: 'Padaria Aurora' } as never);

    expect(service.create).toHaveBeenCalledWith('user-1', { name: 'Padaria Aurora' });
    expect(result.name).toBe('Padaria Aurora');
  });

  it('GET /establishments delegates to service.listForUser', async () => {
    const service = {
      listForUser: jest.fn().mockResolvedValue([]),
    } as unknown as EstablishmentsService;
    const controller = new EstablishmentsController(service);

    await controller.list({ user } as never);

    expect(service.listForUser).toHaveBeenCalledWith('user-1');
  });

  it('GET /establishments/:id delegates to service.getByIdForUser', async () => {
    const service = {
      getByIdForUser: jest.fn().mockResolvedValue({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Padaria Aurora',
        createdAt: '2026-09-01T00:00:00.000Z',
      }),
    } as unknown as EstablishmentsService;
    const controller = new EstablishmentsController(service);

    await controller.detail({ user } as never, '550e8400-e29b-41d4-a716-446655440000');

    expect(service.getByIdForUser).toHaveBeenCalledWith(
      '550e8400-e29b-41d4-a716-446655440000',
      'user-1',
    );
  });

  it('propagates service errors in detail route (404)', async () => {
    const service = {
      getByIdForUser: jest
        .fn()
        .mockRejectedValue(new NotFoundException('Establishment not found.')),
    } as unknown as EstablishmentsService;
    const controller = new EstablishmentsController(service);

    await expect(
      controller.detail({ user } as never, '550e8400-e29b-41d4-a716-446655440000'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
