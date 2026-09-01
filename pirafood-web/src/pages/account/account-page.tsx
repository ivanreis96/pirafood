import { useNavigate } from 'react-router-dom';
import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCurrentUser, useLogoutMutation } from '../../features/auth/use-auth';
import { EstablishmentCreateForm } from '../../features/establishments/establishment-create-form';
import { EstablishmentsList } from '../../features/establishments/establishments-list';

export function AccountPage(): ReactElement {
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const navigate = useNavigate();

  const handleLogout = async (): Promise<void> => {
    await logoutMutation.mutateAsync();
    navigate('/login');
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 py-8">
      <Card className="p-6">
        <h1 className="mb-4 text-xl font-semibold text-[#2b2118]">Minha conta</h1>
        <p className="text-sm text-[#2b2118]">
          <span className="font-medium">Nome:</span> {user?.name}
        </p>
        <p className="mb-4 text-sm text-[#2b2118]">
          <span className="font-medium">E-mail:</span> {user?.email}
        </p>
        <Button onClick={handleLogout} disabled={logoutMutation.isPending}>
          {logoutMutation.isPending ? 'Saindo...' : 'Sair'}
        </Button>
      </Card>

      <Card className="p-6">
        <h2 className="mb-2 text-lg font-semibold text-[#2b2118]">Meus estabelecimentos</h2>
        <p className="mb-4 text-sm text-[#6b5b4d]">
          Crie e visualize os dados administrativos basicos dos seus estabelecimentos.
        </p>
        <EstablishmentCreateForm />
        <div className="mt-6">
          <EstablishmentsList />
        </div>
      </Card>
    </main>
  );
}
