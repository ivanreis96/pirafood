import type { ReactElement } from 'react';
import type { Product } from '@pirafood/contracts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useActivateProduct, useDeactivateProduct } from './use-products';

export interface ProductsListProps {
  establishmentId: string;
  products?: Product[];
  isLoading?: boolean;
  isError?: boolean;
  onEditProduct?: (product: Product) => void;
}

export function formatPriceBrl(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function ProductsList({
  establishmentId,
  products,
  isLoading,
  isError,
  onEditProduct,
}: ProductsListProps): ReactElement {
  const activateMutation = useActivateProduct(establishmentId);
  const deactivateMutation = useDeactivateProduct(establishmentId);

  if (isLoading) {
    return <p role="status">Carregando produtos...</p>;
  }

  if (isError) {
    return (
      <p role="alert" className="text-sm text-red-700">
        Nao foi possivel carregar os produtos do catalogo.
      </p>
    );
  }

  if (!products || products.length === 0) {
    return (
      <Card className="p-6 text-center text-[#6b5b4d]">
        <p>Nenhum produto cadastrado no catalogo deste estabelecimento.</p>
      </Card>
    );
  }

  return (
    <ul className="space-y-4" aria-label="Lista de produtos do catalogo">
      {products.map((product) => {
        const isMutatingThisProduct =
          (activateMutation.isPending && activateMutation.variables === product.id) ||
          (deactivateMutation.isPending && deactivateMutation.variables === product.id);

        return (
          <li key={product.id}>
            <Card className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-[#2b2118]">{product.name}</h3>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      product.isActive
                        ? 'bg-green-100 text-green-800 border border-green-300'
                        : 'bg-gray-100 text-gray-800 border border-gray-300'
                    }`}
                  >
                    {product.isActive ? 'Status: Ativo' : 'Status: Inativo'}
                  </span>
                </div>

                {product.description ? (
                  <p className="mt-1 text-sm text-[#6b5b4d]">{product.description}</p>
                ) : null}

                <p className="mt-1 text-sm font-medium text-[#2b2118]">
                  {formatPriceBrl(product.priceInCents)}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 sm:pt-0">
                {onEditProduct ? (
                  <Button
                    type="button"
                    onClick={() => onEditProduct(product)}
                    className="bg-amber-600 hover:bg-amber-700 text-xs px-3 py-1.5"
                  >
                    Editar
                  </Button>
                ) : null}

                {product.isActive ? (
                  <Button
                    type="button"
                    onClick={() => deactivateMutation.mutate(product.id)}
                    disabled={isMutatingThisProduct}
                    className="bg-gray-600 hover:bg-gray-700 text-xs px-3 py-1.5"
                  >
                    {isMutatingThisProduct ? 'Aguarde...' : 'Desativar'}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => activateMutation.mutate(product.id)}
                    disabled={isMutatingThisProduct}
                    className="bg-emerald-600 hover:bg-emerald-700 text-xs px-3 py-1.5"
                  >
                    {isMutatingThisProduct ? 'Aguarde...' : 'Ativar'}
                  </Button>
                )}
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
