import type { ReactElement } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { useEstablishment } from '../../features/establishments/use-establishments';

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleString('pt-BR');
}

export function EstablishmentPage(): ReactElement {
  const params = useParams<{ id: string }>();
  const establishmentId = params.id ?? '';
  const establishmentQuery = useEstablishment(establishmentId);

  if (establishmentQuery.isPending) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <p role="status">Carregando estabelecimento...</p>
      </main>
    );
  }

  if (establishmentQuery.isError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <p role="alert" className="text-sm text-red-700">
          Nao foi possivel carregar o estabelecimento.
        </p>
      </main>
    );
  }

  if (!establishmentQuery.data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <Card className="p-6">
          <h1 className="mb-2 text-xl font-semibold text-[#2b2118]">
            Estabelecimento nao encontrado
          </h1>
          <p className="text-sm text-[#6b5b4d]">
            Este estabelecimento nao existe ou voce nao tem acesso a ele.
          </p>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <Card className="p-6">
        <Link
          to="/account"
          className="mb-4 inline-block text-sm font-medium text-[#e85d3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e85d3f] focus-visible:ring-offset-1"
        >
          Voltar para minha conta
        </Link>
        <h1 className="mb-4 text-xl font-semibold text-[#2b2118]">
          {establishmentQuery.data.name}
        </h1>
        <p className="text-sm text-[#2b2118]">
          <span className="font-medium">Criado em:</span>{' '}
          {formatDate(establishmentQuery.data.createdAt)}
        </p>
        <div className="mt-6 pt-4 border-t border-[#e7e1dc]">
          <Link
            to={`/establishments/${establishmentId}/products`}
            className="inline-block rounded-md bg-[#e85d3f] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#cf4930] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e85d3f]"
          >
            Gerenciar catalogo de produtos
          </Link>
        </div>
      </Card>
    </main>
  );
}
