import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartProvider } from './cart-context';
import { CartSheet } from './cart-sheet';
import * as useCartModule from './use-cart';

describe('CartSheet component', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders empty cart message when no items exist', () => {
    render(
      <CartProvider>
        <CartSheet isOpen={true} onClose={jest.fn()} />
      </CartProvider>,
    );

    expect(screen.getByText('Seu carrinho está vazio.')).toBeInTheDocument();
  });

  it('renders cart items, derived subtotal in BRL, and handles controls', async () => {
    const updateQuantity = jest.fn();
    const removeItem = jest.fn();
    const clearCart = jest.fn();

    jest.spyOn(useCartModule, 'useCart').mockReturnValue({
      cart: {
        establishmentId: 'est-1',
        items: [
          {
            productId: 'prod-1',
            name: 'X-Burguer',
            description: 'Burger',
            priceInCents: 2500,
            quantity: 2,
            subtotalInCents: 5000,
            isUnavailable: false,
          },
        ],
        totalItems: 2,
        subtotalInCents: 5000,
      },
      pendingConflict: null,
      addItem: jest.fn(),
      confirmConflictReplacement: jest.fn(),
      cancelConflict: jest.fn(),
      updateQuantity,
      removeItem,
      clearCart,
      reconcileWithCatalog: jest.fn(),
    });

    const user = userEvent.setup();

    render(<CartSheet isOpen={true} onClose={jest.fn()} />);

    expect(screen.getByText('X-Burguer')).toBeInTheDocument();
    expect(screen.getByText('2 itens compráveis')).toBeInTheDocument();
    expect(screen.getAllByText(/R\$\s*50,00/).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /Aumentar quantidade de X-Burguer/i }));
    expect(updateQuantity).toHaveBeenCalledWith('prod-1', 1);

    await user.click(screen.getByRole('button', { name: /Diminuir quantidade de X-Burguer/i }));
    expect(updateQuantity).toHaveBeenCalledWith('prod-1', -1);

    await user.click(screen.getByRole('button', { name: /Remover X-Burguer do carrinho/i }));
    expect(removeItem).toHaveBeenCalledWith('prod-1');

    await user.click(screen.getByRole('button', { name: /Esvaziar carrinho/i }));
    expect(clearCart).toHaveBeenCalled();
  });

  it('renders unavailable badge and notice for inactive items', () => {
    jest.spyOn(useCartModule, 'useCart').mockReturnValue({
      cart: {
        establishmentId: 'est-1',
        items: [
          {
            productId: 'prod-2',
            name: 'Item Desativado',
            description: null,
            priceInCents: 1500,
            quantity: 1,
            subtotalInCents: 1500,
            isUnavailable: true,
          },
        ],
        totalItems: 0,
        subtotalInCents: 0,
      },
      pendingConflict: null,
      addItem: jest.fn(),
      confirmConflictReplacement: jest.fn(),
      cancelConflict: jest.fn(),
      updateQuantity: jest.fn(),
      removeItem: jest.fn(),
      clearCart: jest.fn(),
      reconcileWithCatalog: jest.fn(),
    });

    render(<CartSheet isOpen={true} onClose={jest.fn()} />);

    expect(screen.getByText('Indisponível')).toBeInTheDocument();
    expect(
      screen.getByText('Alguns produtos ficaram indisponíveis e não serão cobrados no subtotal.'),
    ).toBeInTheDocument();
    expect(screen.getByText('0 itens compráveis')).toBeInTheDocument();
    expect(screen.getAllByText(/R\$\s*0,00/).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole('button', { name: /Aumentar quantidade de Item Desativado/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /Diminuir quantidade de Item Desativado/i }),
    ).toBeDisabled();
  });
});
