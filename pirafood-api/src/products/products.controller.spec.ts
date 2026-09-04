import { ProductsController, PublicProductsController } from './products.controller';
import type { ProductsService } from './products.service';

describe('ProductsController and PublicProductsController', () => {
  const mockProduct = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    establishmentId: '550e8400-e29b-41d4-a716-446655440000',
    name: 'X-Burguer',
    description: 'Hamburguer artesanal',
    priceInCents: 2500,
    isActive: true,
    createdAt: '2026-09-01T12:00:00.000Z',
    updatedAt: '2026-09-01T12:00:00.000Z',
  };

  it('delegates public listing to ProductsService.listPublicForEstablishment', async () => {
    const listPublicForEstablishment = jest.fn().mockResolvedValue([
      {
        id: '550e8400-e29b-41d4-a716-446655440001',
        name: 'X-Burguer',
        description: 'Hamburguer artesanal',
        priceInCents: 2500,
      },
    ]);
    const service = { listPublicForEstablishment } as unknown as ProductsService;
    const controller = new PublicProductsController(service);

    const result = await controller.listPublic('550e8400-e29b-41d4-a716-446655440000');

    expect(result).toEqual([
      {
        id: '550e8400-e29b-41d4-a716-446655440001',
        name: 'X-Burguer',
        description: 'Hamburguer artesanal',
        priceInCents: 2500,
      },
    ]);
    expect(listPublicForEstablishment).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
  });

  it('delegates creation to ProductsService', async () => {
    const create = jest.fn().mockResolvedValue(mockProduct);
    const service = { create } as unknown as ProductsService;
    const controller = new ProductsController(service);

    const dto = { name: 'X-Burguer', priceInCents: 2500 };
    const result = await controller.create('550e8400-e29b-41d4-a716-446655440000', dto);

    expect(result).toBe(mockProduct);
    expect(create).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000', dto);
  });

  it('delegates listing to ProductsService', async () => {
    const listForEstablishment = jest.fn().mockResolvedValue([mockProduct]);
    const service = { listForEstablishment } as unknown as ProductsService;
    const controller = new ProductsController(service);

    const result = await controller.list('550e8400-e29b-41d4-a716-446655440000');

    expect(result).toEqual([mockProduct]);
    expect(listForEstablishment).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
  });

  it('delegates detail, update, activate and deactivate to ProductsService', async () => {
    const getByIdForEstablishment = jest.fn().mockResolvedValue(mockProduct);
    const update = jest.fn().mockResolvedValue({ ...mockProduct, name: 'X-Burguer Especial' });
    const activate = jest.fn().mockResolvedValue({ ...mockProduct, isActive: true });
    const deactivate = jest.fn().mockResolvedValue({ ...mockProduct, isActive: false });

    const service = {
      getByIdForEstablishment,
      update,
      activate,
      deactivate,
    } as unknown as ProductsService;
    const controller = new ProductsController(service);

    await controller.detail('est-1', 'prod-1');
    expect(getByIdForEstablishment).toHaveBeenCalledWith('prod-1', 'est-1');

    await controller.update('est-1', 'prod-1', { name: 'X-Burguer Especial' });
    expect(update).toHaveBeenCalledWith('prod-1', 'est-1', { name: 'X-Burguer Especial' });

    await controller.activate('est-1', 'prod-1');
    expect(activate).toHaveBeenCalledWith('prod-1', 'est-1');

    await controller.deactivate('est-1', 'prod-1');
    expect(deactivate).toHaveBeenCalledWith('prod-1', 'est-1');
  });
});
