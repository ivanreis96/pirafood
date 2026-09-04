import type { ReactElement } from 'react';
import type { CartItem } from '@pirafood/contracts';
import { Button } from '@/components/ui/button';
import { useCart } from './use-cart';

export function formatPriceBrl(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export interface CartItemRowProps {
  item: CartItem;
}

export function CartItemRow({ item }: CartItemRowProps): ReactElement {
  const { updateQuantity, removeItem } = useCart();
  const isUnavailable = Boolean(item.isUnavailable);

  return (
    <div
      className={`flex flex-col gap-2 rounded-md border p-3 ${
        isUnavailable ? 'border-gray-300 bg-gray-50 opacity-80' : 'border-[#e7e1dc] bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-[#2b2118]">{item.name}</h4>
            {isUnavailable ? (
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 border border-amber-300">
                Indisponível
              </span>
            ) : null}
          </div>
          {item.description ? <p className="text-xs text-[#6b5b4d]">{item.description}</p> : null}
          <p className="text-xs text-[#6b5b4d]">{formatPriceBrl(item.priceInCents)} un.</p>
        </div>

        <p className="text-sm font-bold text-[#2b2118]">
          {isUnavailable ? 'R$ 0,00' : formatPriceBrl(item.subtotalInCents)}
        </p>
      </div>

      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            aria-label={`Diminuir quantidade de ${item.name}`}
            onClick={() => updateQuantity(item.productId, -1)}
            disabled={item.quantity <= 1 || isUnavailable}
            className="h-7 w-7 p-0 bg-gray-200 text-[#2b2118] hover:bg-gray-300 text-sm font-bold disabled:opacity-40"
          >
            -
          </Button>

          <span
            aria-label={`Quantidade: ${item.quantity}`}
            className="min-w-[1.5rem] text-center text-sm font-semibold text-[#2b2118]"
          >
            {item.quantity}
          </span>

          <Button
            type="button"
            aria-label={`Aumentar quantidade de ${item.name}`}
            onClick={() => updateQuantity(item.productId, 1)}
            disabled={isUnavailable}
            className="h-7 w-7 p-0 bg-gray-200 text-[#2b2118] hover:bg-gray-300 text-sm font-bold disabled:opacity-40"
          >
            +
          </Button>
        </div>

        <Button
          type="button"
          aria-label={`Remover ${item.name} do carrinho`}
          onClick={() => removeItem(item.productId)}
          className="text-xs font-medium bg-red text-red-700 px-2 py-1"
        >
          Remover
        </Button>
      </div>
    </div>
  );
}
