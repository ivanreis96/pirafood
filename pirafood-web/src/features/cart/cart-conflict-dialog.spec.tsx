import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartConflictDialog } from './cart-conflict-dialog';
import * as useCartModule from './use-cart';

describe('CartConflictDialog component', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders nothing when pendingConflict is null', () => {
    jest.spyOn(useCartModule, 'useCart').mockReturnValue({
      cart: { establishmentId: '', items: [], totalItems: 0, subtotalInCents: 0 },
      pendingConflict: null,
      addItem: jest.fn(),
      confirmConflictReplacement: jest.fn(),
      cancelConflict: jest.fn(),
      updateQuantity: jest.fn(),
      removeItem: jest.fn(),
      clearCart: jest.fn(),
      reconcileWithCatalog: jest.fn(),
    });

    const { container } = render(<CartConflictDialog />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders warning dialog and handles Cancel and Replace actions', async () => {
    const cancelConflict = jest.fn();
    const confirmConflictReplacement = jest.fn();

    jest.spyOn(useCartModule, 'useCart').mockReturnValue({
      cart: { establishmentId: 'est-1', items: [], totalItems: 0, subtotalInCents: 0 },
      pendingConflict: {
        establishmentId: 'est-2',
        product: { id: 'prod-2', name: 'Pizza', priceInCents: 4000 },
      },
      addItem: jest.fn(),
      confirmConflictReplacement,
      cancelConflict,
      updateQuantity: jest.fn(),
      removeItem: jest.fn(),
      clearCart: jest.fn(),
      reconcileWithCatalog: jest.fn(),
    });

    const user = userEvent.setup();

    render(<CartConflictDialog />);

    expect(screen.getByText('Substituir carrinho atual?')).toBeInTheDocument();
    expect(
      screen.getByText(/Seu carrinho já possui itens de outro estabelecimento/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(cancelConflict).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Substituir carrinho' }));
    expect(confirmConflictReplacement).toHaveBeenCalledTimes(1);
  });
});
