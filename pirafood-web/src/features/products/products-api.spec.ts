import { listPublicProducts } from './products-api';

describe('listPublicProducts', () => {
  afterEach(() => {
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('fetches and returns public active products for an establishment', async () => {
    const mockProducts = [
      {
        id: 'prod-1',
        name: 'Pizza Margherita',
        description: 'Molho e queijo',
        priceInCents: 4500,
      },
    ];

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockProducts,
    } as Response);

    const result = await listPublicProducts('est-1', 'http://localhost:3000');
    expect(result).toEqual(mockProducts);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:3000/public/establishments/est-1/products',
    );
  });

  it('throws an error with API message when response is not ok', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ message: 'Establishment not found.' }),
    } as Response);

    await expect(listPublicProducts('est-999', 'http://localhost:3000')).rejects.toThrow(
      'Establishment not found.',
    );
  });
});
