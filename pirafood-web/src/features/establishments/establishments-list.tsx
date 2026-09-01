import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useEstablishments } from './use-establishments';

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('pt-BR');
}

export function EstablishmentsList(): ReactElement {
  const establishmentsQuery = useEstablishments();

  if (establishmentsQuery.isPending) {
    return <p role="status">Carregando estabelecimentos...</p>;
  }

  if (establishmentsQuery.isError) {
    return (
      <p role="alert" className="text-sm text-red-700">
        Nao foi possivel carregar seus estabelecimentos.
      </p>
    );
  }

  if (!establishmentsQuery.data || establishmentsQuery.data.length === 0) {
    return (
      <p role="status" className="text-sm text-[#6b5b4d]">
        Voce ainda nao possui estabelecimentos. Crie o primeiro para comecar.
      </p>
    );
  }

  return (
    <ul aria-label="Lista de estabelecimentos" className="space-y-2">
      {establishmentsQuery.data.map((establishment) => (
        <li key={establishment.id}>
          <Link
            to={`/establishments/${establishment.id}`}
            className="block rounded-md border border-[#e7e1dc] bg-[#fffaf7] p-3 text-sm text-[#2b2118] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e85d3f] focus-visible:ring-offset-1"
          >
            <span className="block font-semibold">{establishment.name}</span>
            <span className="text-xs text-[#6b5b4d]">
              Criado em {formatDate(establishment.createdAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
