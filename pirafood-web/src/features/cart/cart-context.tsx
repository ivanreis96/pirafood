import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import type { Cart, CartItem, PersistedCart, PublicProduct } from '@pirafood/contracts';

export const CART_STORAGE_KEY = 'pirafood:cart';

export interface PendingConflict {
  establishmentId: string;
  product: {
    id: string;
    name: string;
    description?: string | null;
    priceInCents: number;
  };
}

export interface CartContextValue {
  cart: Cart;
  pendingConflict: PendingConflict | null;
  addItem: (
    establishmentId: string,
    product: { id: string; name: string; description?: string | null; priceInCents: number },
  ) => void;
  confirmConflictReplacement: () => void;
  cancelConflict: () => void;
  updateQuantity: (productId: string, delta: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  reconcileWithCatalog: (establishmentId: string, activeProducts: PublicProduct[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadPersistedCart(): { establishmentId: string; items: CartItem[] } {
  try {
    const raw = globalThis.localStorage?.getItem(CART_STORAGE_KEY);
    if (!raw) return { establishmentId: '', items: [] };
    const parsed = JSON.parse(raw) as PersistedCart;
    if (!parsed || !Array.isArray(parsed.items)) {
      return { establishmentId: '', items: [] };
    }

    const items: CartItem[] = parsed.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      description: item.description,
      priceInCents: item.priceInCents,
      quantity: Math.max(1, item.quantity),
      subtotalInCents: item.priceInCents * Math.max(1, item.quantity),
      isUnavailable: false,
    }));

    return {
      establishmentId: parsed.establishmentId ?? '',
      items,
    };
  } catch {
    return { establishmentId: '', items: [] };
  }
}

function savePersistedCart(establishmentId: string, items: CartItem[]): void {
  try {
    if (!items.length) {
      globalThis.localStorage?.removeItem(CART_STORAGE_KEY);
      return;
    }

    const payload: PersistedCart = {
      establishmentId,
      items: items.map((item) => ({
        productId: item.productId,
        name: item.name,
        description: item.description,
        priceInCents: item.priceInCents,
        quantity: item.quantity,
      })),
    };

    globalThis.localStorage?.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors (e.g. private browsing quota)
  }
}

export function CartProvider({ children }: PropsWithChildren): ReactElement {
  const [establishmentId, setEstablishmentId] = useState<string>(
    () => loadPersistedCart().establishmentId,
  );
  const [rawItems, setRawItems] = useState<CartItem[]>(() => loadPersistedCart().items);
  const [pendingConflict, setPendingConflict] = useState<PendingConflict | null>(null);

  // Sync minimal state to localStorage on changes
  useEffect(() => {
    savePersistedCart(establishmentId, rawItems);
  }, [establishmentId, rawItems]);

  const addItem = useCallback(
    (
      newEstablishmentId: string,
      product: { id: string; name: string; description?: string | null; priceInCents: number },
    ) => {
      if (establishmentId && establishmentId !== newEstablishmentId && rawItems.length > 0) {
        setPendingConflict({ establishmentId: newEstablishmentId, product });
        return;
      }

      setEstablishmentId(newEstablishmentId);
      setRawItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.productId === product.id);
        if (existingIndex >= 0) {
          const updated = [...prev];
          const current = updated[existingIndex];
          const newQty = current.quantity + 1;
          updated[existingIndex] = {
            ...current,
            quantity: newQty,
            subtotalInCents: current.priceInCents * newQty,
            isUnavailable: false,
          };
          return updated;
        }

        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            description: product.description,
            priceInCents: product.priceInCents,
            quantity: 1,
            subtotalInCents: product.priceInCents,
            isUnavailable: false,
          },
        ];
      });
    },
    [establishmentId, rawItems.length],
  );

  const confirmConflictReplacement = useCallback(() => {
    if (!pendingConflict) return;
    const { establishmentId: newEstId, product } = pendingConflict;

    setEstablishmentId(newEstId);
    setRawItems([
      {
        productId: product.id,
        name: product.name,
        description: product.description,
        priceInCents: product.priceInCents,
        quantity: 1,
        subtotalInCents: product.priceInCents,
        isUnavailable: false,
      },
    ]);
    setPendingConflict(null);
  }, [pendingConflict]);

  const cancelConflict = useCallback(() => {
    setPendingConflict(null);
  }, []);

  const updateQuantity = useCallback((productId: string, delta: number) => {
    setRawItems((prev) => {
      return prev.map((item) => {
        if (item.productId !== productId) return item;
        const newQty = item.quantity + delta;
        if (newQty < 1) return item; // Min quantity is 1
        return {
          ...item,
          quantity: newQty,
          subtotalInCents: item.priceInCents * newQty,
        };
      });
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setRawItems((prev) => {
      const remaining = prev.filter((item) => item.productId !== productId);
      if (remaining.length === 0) {
        setEstablishmentId('');
      }
      return remaining;
    });
  }, []);

  const clearCart = useCallback(() => {
    setRawItems([]);
    setEstablishmentId('');
  }, []);

  const reconcileWithCatalog = useCallback(
    (catEstablishmentId: string, activeProducts: PublicProduct[]) => {
      if (!establishmentId || establishmentId !== catEstablishmentId) return;

      setRawItems((prev) => {
        const activeMap = new Map(activeProducts.map((p) => [p.id, p]));
        let hasChanges = false;

        const updated = prev.map((item) => {
          const activeProduct = activeMap.get(item.productId);
          if (!activeProduct) {
            if (!item.isUnavailable) {
              hasChanges = true;
              return { ...item, isUnavailable: true };
            }
            return item;
          }

          const priceChanged = item.priceInCents !== activeProduct.priceInCents;
          const wasUnavailable = item.isUnavailable === true;

          if (priceChanged || wasUnavailable) {
            hasChanges = true;
            return {
              ...item,
              priceInCents: activeProduct.priceInCents,
              subtotalInCents: activeProduct.priceInCents * item.quantity,
              isUnavailable: false,
            };
          }

          return item;
        });

        return hasChanges ? updated : prev;
      });
    },
    [establishmentId],
  );

  const cart: Cart = useMemo(() => {
    const availableItems = rawItems.filter((i) => !i.isUnavailable);
    const totalItems = availableItems.reduce((acc, curr) => acc + curr.quantity, 0);
    const subtotalInCents = availableItems.reduce(
      (acc, curr) => acc + curr.priceInCents * curr.quantity,
      0,
    );

    return {
      establishmentId,
      items: rawItems,
      totalItems,
      subtotalInCents,
    };
  }, [establishmentId, rawItems]);

  const value: CartContextValue = useMemo(
    () => ({
      cart,
      pendingConflict,
      addItem,
      confirmConflictReplacement,
      cancelConflict,
      updateQuantity,
      removeItem,
      clearCart,
      reconcileWithCatalog,
    }),
    [
      cart,
      pendingConflict,
      addItem,
      confirmConflictReplacement,
      cancelConflict,
      updateQuantity,
      removeItem,
      clearCart,
      reconcileWithCatalog,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
