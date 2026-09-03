import { useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Product } from '@pirafood/contracts';
import { Card } from '@/components/ui/card';
import { useEstablishment } from '../../features/establishments/use-establishments';
import { ProductForm } from '../../features/products/product-form';
import { ProductsList } from '../../features/products/products-list';
import { useProducts } from '../../features/products/use-products';

export function ProductsPage(): ReactElement {
  const params = useParams<{ establishmentId: string }>();
  const establishmentId = params.establishmentId ?? '';

  const establishmentQuery = useEstablishment(establishmentId);
  const productsQuery = useProducts(establishmentId);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  if (establishmentQuery.isPending) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-8">
        <p role="status">Carregando estabelecimento...</p>
      </main>
    );
  }

  if (establishmentQuery.isError || !establishmentQuery.data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-8">
        <Card className="p-6">
          <h1 className="mb-2 text-xl font-semibold text-[#2b2118]">
            Estabelecimento nao encontrado
          </h1>
          <p className="mb-4 text-sm text-[#6b5b4d]">
            Este estabelecimento nao existe ou voce nao tem permissao para administra-lo.
          </p>
          <Link
            to="/account"
            className="text-sm font-medium text-[#e85d3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e85d3f]"
          >
            Voltar para minha conta
          </Link>
        </Card>
      </main>
    );
  }

  const establishment = establishmentQuery.data;

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <Link
        to="/account"
        className="mb-4 inline-block text-sm font-medium text-[#e85d3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e85d3f]"
      >
        &larr; Voltar para minha conta
      </Link>

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-[#2b2118]">Catalogo de Produtos</h1>
        <p className="text-sm text-[#6b5b4d]">{establishment.name}</p>
      </header>

      <div className="grid gap-8 md:grid-cols-1">
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold text-[#2b2118]">
            {editingProduct ? 'Editar Produto' : 'Cadastrar Novo Produto'}
          </h2>
          <ProductForm
            key={editingProduct ? editingProduct.id : 'new'}
            establishmentId={establishmentId}
            initialProduct={editingProduct}
            onSuccess={() => setEditingProduct(null)}
            onCancel={editingProduct ? () => setEditingProduct(null) : undefined}
          />
        </Card>

        <section aria-label="Produtos cadastrados">
          <h2 className="mb-4 text-lg font-semibold text-[#2b2118]">Produtos do Catalogo</h2>
          <ProductsList
            establishmentId={establishmentId}
            products={productsQuery.data}
            isLoading={productsQuery.isPending}
            isError={productsQuery.isError}
            onEditProduct={(product) => setEditingProduct(product)}
          />
        </section>
      </div>
    </main>
  );
}
