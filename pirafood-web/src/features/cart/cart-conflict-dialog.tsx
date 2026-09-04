import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCart } from './use-cart';

export function CartConflictDialog(): ReactElement | null {
  const { pendingConflict, cancelConflict, confirmConflictReplacement } = useCart();

  if (!pendingConflict) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Conflito de estabelecimentos no carrinho"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <Card className="w-full max-w-md p-6 bg-white space-y-4">
        <h3 className="text-lg font-bold text-[#2b2118]">Substituir carrinho atual?</h3>
        <p className="text-sm text-[#6b5b4d]">
          Seu carrinho já possui itens de outro estabelecimento. O PiraFood permite itens de apenas
          um estabelecimento por vez. Deseja limpar o carrinho atual e adicionar este produto?
        </p>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            onClick={cancelConflict}
            className="bg-gray-200 text-[#2b2118] hover:bg-gray-300 text-sm font-medium"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={confirmConflictReplacement}
            className="bg-[#e85d3f] text-white hover:bg-[#cf4930] text-sm font-medium"
          >
            Substituir carrinho
          </Button>
        </div>
      </Card>
    </div>
  );
}
