import { renderHook, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { CART_STORAGE_KEY, CartProvider, useCart } from './cart-context';

describe('useCart hook and CartContext', () => {
  beforeEach(() => {
    globalThis.localStorage.clear();
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <CartProvider>{children}</CartProvider>
  );

  it('initializes empty cart and adds product deriving subtotal and totalItems', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    expect(result.current.cart.items).toHaveLength(0);
    expect(result.current.cart.totalItems).toBe(0);
    expect(result.current.cart.subtotalInCents).toBe(0);

    act(() => {
      result.current.addItem('est-1', {
        id: 'prod-1',
        name: 'X-Burguer',
        description: 'Delicioso burger',
        priceInCents: 2500,
      });
    });

    expect(result.current.cart.establishmentId).toBe('est-1');
    expect(result.current.cart.items).toHaveLength(1);
    expect(result.current.cart.items[0]).toEqual({
      productId: 'prod-1',
      name: 'X-Burguer',
      description: 'Delicioso burger',
      priceInCents: 2500,
      quantity: 1,
      subtotalInCents: 2500,
      isUnavailable: false,
    });
    expect(result.current.cart.totalItems).toBe(1);
    expect(result.current.cart.subtotalInCents).toBe(2500);
  });

  it('increments quantity on adding the same product and derives updated totals', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem('est-1', {
        id: 'prod-1',
        name: 'X-Burguer',
        priceInCents: 2500,
      });
      result.current.addItem('est-1', {
        id: 'prod-1',
        name: 'X-Burguer',
        priceInCents: 2500,
      });
    });

    expect(result.current.cart.items).toHaveLength(1);
    expect(result.current.cart.items[0].quantity).toBe(2);
    expect(result.current.cart.items[0].subtotalInCents).toBe(5000);
    expect(result.current.cart.totalItems).toBe(2);
    expect(result.current.cart.subtotalInCents).toBe(5000);
  });

  it('persists only minimal state in localStorage without storing derived values', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem('est-1', {
        id: 'prod-1',
        name: 'X-Burguer',
        description: 'Burger',
        priceInCents: 2500,
      });
    });

    const storedRaw = globalThis.localStorage.getItem(CART_STORAGE_KEY);
    expect(storedRaw).toBeTruthy();
    const parsed = JSON.parse(storedRaw!);

    expect(parsed).toEqual({
      establishmentId: 'est-1',
      items: [
        {
          productId: 'prod-1',
          name: 'X-Burguer',
          description: 'Burger',
          priceInCents: 2500,
          quantity: 1,
        },
      ],
    });
    expect(parsed.totalItems).toBeUndefined();
    expect(parsed.subtotalInCents).toBeUndefined();
    expect(parsed.items[0].subtotalInCents).toBeUndefined();
    expect(parsed.items[0].isUnavailable).toBeUndefined();
  });

  it('enforces minimum quantity of 1 when decrementing and allows explicit removal', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem('est-1', { id: 'prod-1', name: 'X-Burguer', priceInCents: 2500 });
      result.current.addItem('est-1', { id: 'prod-1', name: 'X-Burguer', priceInCents: 2500 });
    });

    expect(result.current.cart.items[0].quantity).toBe(2);

    act(() => {
      result.current.updateQuantity('prod-1', -1);
    });
    expect(result.current.cart.items[0].quantity).toBe(1);

    // Cannot decrement below 1
    act(() => {
      result.current.updateQuantity('prod-1', -1);
    });
    expect(result.current.cart.items[0].quantity).toBe(1);

    // Explicit removal
    act(() => {
      result.current.removeItem('prod-1');
    });
    expect(result.current.cart.items).toHaveLength(0);
    expect(result.current.cart.establishmentId).toBe('');
  });

  it('clears cart with clearCart', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem('est-1', { id: 'prod-1', name: 'X-Burguer', priceInCents: 2500 });
      result.current.clearCart();
    });

    expect(result.current.cart.items).toHaveLength(0);
    expect(result.current.cart.establishmentId).toBe('');
  });

  it('handles establishment conflict and replacement flow', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem('est-1', { id: 'prod-1', name: 'X-Burguer', priceInCents: 2500 });
    });

    // Try adding from another establishment
    act(() => {
      result.current.addItem('est-2', { id: 'prod-2', name: 'Pizza', priceInCents: 4000 });
    });

    expect(result.current.pendingConflict).toEqual({
      establishmentId: 'est-2',
      product: { id: 'prod-2', name: 'Pizza', priceInCents: 4000 },
    });
    // Cart 1 remains untouched
    expect(result.current.cart.establishmentId).toBe('est-1');
    expect(result.current.cart.items).toHaveLength(1);

    // Cancel conflict
    act(() => {
      result.current.cancelConflict();
    });
    expect(result.current.pendingConflict).toBeNull();
    expect(result.current.cart.establishmentId).toBe('est-1');

    // Re-trigger and confirm replacement
    act(() => {
      result.current.addItem('est-2', { id: 'prod-2', name: 'Pizza', priceInCents: 4000 });
    });
    act(() => {
      result.current.confirmConflictReplacement();
    });

    expect(result.current.pendingConflict).toBeNull();
    expect(result.current.cart.establishmentId).toBe('est-2');
    expect(result.current.cart.items).toHaveLength(1);
    expect(result.current.cart.items[0].productId).toBe('prod-2');
  });

  it('reconciles item availability, updates price, and excludes unavailable items from totals', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem('est-1', { id: 'prod-1', name: 'X-Burguer', priceInCents: 2500 });
      result.current.addItem('est-1', { id: 'prod-2', name: 'Refrigerante', priceInCents: 750 });
    });

    expect(result.current.cart.totalItems).toBe(2);
    expect(result.current.cart.subtotalInCents).toBe(3250);

    // Reconcile when prod-2 is no longer active in catalog and prod-1 has price changed to 2800
    act(() => {
      result.current.reconcileWithCatalog('est-1', [
        { id: 'prod-1', name: 'X-Burguer', description: null, priceInCents: 2800 },
      ]);
    });

    expect(result.current.cart.items).toHaveLength(2);
    const item1 = result.current.cart.items.find((i) => i.productId === 'prod-1')!;
    const item2 = result.current.cart.items.find((i) => i.productId === 'prod-2')!;

    expect(item1.isUnavailable).toBe(false);
    expect(item1.priceInCents).toBe(2800);
    expect(item1.subtotalInCents).toBe(2800);

    expect(item2.isUnavailable).toBe(true);

    // Total and subtotal exclude unavailable item2
    expect(result.current.cart.totalItems).toBe(1);
    expect(result.current.cart.subtotalInCents).toBe(2800);

    // Reconcile again when prod-2 is reactivated
    act(() => {
      result.current.reconcileWithCatalog('est-1', [
        { id: 'prod-1', name: 'X-Burguer', description: null, priceInCents: 2800 },
        { id: 'prod-2', name: 'Refrigerante', description: null, priceInCents: 750 },
      ]);
    });

    const restoredItem2 = result.current.cart.items.find((i) => i.productId === 'prod-2')!;
    expect(restoredItem2.isUnavailable).toBe(false);
    expect(result.current.cart.totalItems).toBe(2);
    expect(result.current.cart.subtotalInCents).toBe(3550);
  });
});
