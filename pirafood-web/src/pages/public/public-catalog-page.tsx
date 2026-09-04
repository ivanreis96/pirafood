import { useEffect, useState, type ReactElement } from 'react';
import { useParams } from 'react-router-dom';
import type { PublicProduct } from '@pirafood/contracts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CartConflictDialog } from '../../features/cart/cart-conflict-dialog';
import { formatPriceBrl } from '../../features/cart/cart-item-row';
import { CartSheet } from '../../features/cart/cart-sheet';
import { useCart } from '../../features/cart/use-cart';
import { usePublicProducts } from '../../features/products/use-products';

export function PublicCatalogPage(): ReactElement {
  const params = useParams<{ establishmentId: string }>();
  const establishmentId = params.establishmentId ?? '';

  const productsQuery = usePublicProducts(establishmentId);
  const { cart, addItem, reconcileWithCatalog } = useCart();
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Trigger automatic reconciliation when catalog is successfully loaded
  useEffect(() => {
    if (productsQuery.data && establishmentId) {
      reconcileWithCatalog(establishmentId, productsQuery.data);
    }
  }, [productsQuery.data, establishmentId, reconcileWithCatalog]);

  if (productsQuery.isPending) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-8">
        <p role="status" className="text-center text-sm text-[#6b5b4d]">
          Carregando cardápio...
        </p>
      </main>
    );
  }

  if (productsQuery.isError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-8">
        <Card className="p-6 text-center space-y-2">
          <h1 className="text-lg font-bold text-[#2b2118]">Cardápio indisponível</h1>
          <p role="alert" className="text-sm text-red-700">
            Não foi possível carregar os produtos deste estabelecimento.
          </p>
        </Card>
      </main>
    );
  }

  const products = productsQuery.data ?? [];

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between border-b border-[#e7e1dc] pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2b2118]">Cardápio</h1>
          <p className="text-xs text-[#6b5b4d]">Produtos disponíveis para pedido</p>
        </div>

        <Button
          type="button"
          aria-label={`Ver carrinho com ${cart.totalItems} itens`}
          onClick={() => setIsCartOpen(true)}
          className="relative bg-[#e85d3f] text-white hover:bg-[#cf4930] px-4 py-2 text-sm font-semibold"
        >
          Carrinho
          {cart.totalItems > 0 ? (
            <span
              aria-label={`${cart.totalItems} itens`}
              className="ml-2 inline-flex items-center justify-center rounded-full bg-white px-2 py-0.5 text-xs font-bold text-[#e85d3f]"
            >
              {cart.totalItems}
            </span>
          ) : null}
        </Button>
      </header>

      {products.length === 0 ? (
        <Card className="p-8 text-center text-[#6b5b4d]">
          <p className="text-base font-medium">Nenhum produto disponível no momento.</p>
          <p className="mt-1 text-xs text-[#78716c]">
            Volte mais tarde para conferir as novidades.
          </p>
        </Card>
      ) : (
        <section aria-label="Lista de produtos disponíveis" className="space-y-4">
          {products.map((product: PublicProduct) => (
            <Card
              key={product.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[#2b2118]">{product.name}</h2>
                {product.description ? (
                  <p className="text-sm text-[#6b5b4d]">{product.description}</p>
                ) : null}
                <p className="text-sm font-bold text-[#2b2118]">
                  {formatPriceBrl(product.priceInCents)}
                </p>
              </div>

              <div className="pt-2 sm:pt-0">
                <Button
                  type="button"
                  aria-label={`Adicionar ${product.name} ao carrinho`}
                  onClick={() => addItem(establishmentId, product)}
                  className="w-full sm:w-auto bg-[#e85d3f] text-white hover:bg-[#cf4930] text-xs font-semibold px-4 py-2"
                >
                  Adicionar
                </Button>
              </div>
            </Card>
          ))}
        </section>
      )}

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      <CartConflictDialog />
    </main>
  );
}
