import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CartProvider } from '../../features/cart/cart-context';
import * as useProductsModule from '../../features/products/use-products';
import { PublicCatalogPage } from './public-catalog-page';

describe('PublicCatalogPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders loading state when query is pending', () => {
    jest.spyOn(useProductsModule, 'usePublicProducts').mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
    } as never);

    render(
      <MemoryRouter initialEntries={['/e/est-1']}>
        <Routes>
          <Route
            path="/e/:establishmentId"
            element={
              <CartProvider>
                <PublicCatalogPage />
              </CartProvider>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Carregando cardápio...');
  });

  it('renders error state when query fails', () => {
    jest.spyOn(useProductsModule, 'usePublicProducts').mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
    } as never);

    render(
      <MemoryRouter initialEntries={['/e/est-1']}>
        <Routes>
          <Route
            path="/e/:establishmentId"
            element={
              <CartProvider>
                <PublicCatalogPage />
              </CartProvider>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByText('Não foi possível carregar os produtos deste estabelecimento.'),
    ).toBeInTheDocument();
  });

  it('renders empty message when no active products exist', () => {
    jest.spyOn(useProductsModule, 'usePublicProducts').mockReturnValue({
      data: [],
      isPending: false,
      isError: false,
    } as never);

    render(
      <MemoryRouter initialEntries={['/e/est-1']}>
        <Routes>
          <Route
            path="/e/:establishmentId"
            element={
              <CartProvider>
                <PublicCatalogPage />
              </CartProvider>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Nenhum produto disponível no momento.')).toBeInTheDocument();
  });

  it('renders active products and adds them to cart, updating badge count and opening sheet', async () => {
    jest.spyOn(useProductsModule, 'usePublicProducts').mockReturnValue({
      data: [
        {
          id: 'prod-1',
          name: 'Pizza Margherita',
          description: 'Queijo e manjericão',
          priceInCents: 4500,
        },
      ],
      isPending: false,
      isError: false,
    } as never);

    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/e/est-1']}>
        <Routes>
          <Route
            path="/e/:establishmentId"
            element={
              <CartProvider>
                <PublicCatalogPage />
              </CartProvider>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Pizza Margherita')).toBeInTheDocument();
    expect(screen.getByText('Queijo e manjericão')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*45,00/)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Adicionar Pizza Margherita ao carrinho/i }),
    );

    // Cart badge should appear with 1 item
    expect(screen.getByText('1')).toBeInTheDocument();

    // Open cart sheet
    await user.click(screen.getByRole('button', { name: /Ver carrinho com 1 itens/i }));
    expect(screen.getByRole('dialog', { name: 'Carrinho de compras' })).toBeInTheDocument();
  });
});
