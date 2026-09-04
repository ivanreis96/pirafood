import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { CartItemRow, formatPriceBrl } from './cart-item-row';
import { useCart } from './use-cart';

export interface CartSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CartSheet({ isOpen, onClose }: CartSheetProps): ReactElement | null {
  const { cart, clearCart } = useCart();

  if (!isOpen) return null;

  const hasUnavailableItems = cart.items.some((item) => item.isUnavailable);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho de compras"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#fff9f5] p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#e7e1dc] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#2b2118]">Meu Carrinho</h2>
            <p className="text-xs text-[#6b5b4d]">
              {cart.totalItems} {cart.totalItems === 1 ? 'item comprável' : 'itens compráveis'}
            </p>
          </div>

          <Button
            type="button"
            aria-label="Fechar carrinho"
            onClick={onClose}
            className="h-8 w-8 p-0 bg-gray-200 text-[#2b2118] hover:bg-gray-300 font-bold"
          >
            ✕
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          {cart.items.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center text-[#6b5b4d]">
              <p className="text-sm">Seu carrinho está vazio.</p>
              <p className="text-xs text-[#78716c]">Adicione produtos do catálogo para começar.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {hasUnavailableItems ? (
                <div
                  role="status"
                  className="rounded-md bg-amber-50 p-2.5 text-xs text-amber-900 border border-amber-200"
                >
                  Alguns produtos ficaram indisponíveis e não serão cobrados no subtotal.
                </div>
              ) : null}

              {cart.items.map((item) => (
                <CartItemRow key={item.productId} item={item} />
              ))}
            </div>
          )}
        </div>

        {cart.items.length > 0 ? (
          <div className="border-t border-[#e7e1dc] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#6b5b4d]">Subtotal</span>
              <span className="text-lg font-bold text-[#2b2118]">
                {formatPriceBrl(cart.subtotalInCents)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={clearCart}
                className="w-full bg-gray-200 text-xs font-semibold text-[#2b2118] hover:bg-gray-300"
              >
                Esvaziar carrinho
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
