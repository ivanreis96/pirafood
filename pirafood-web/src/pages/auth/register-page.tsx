import { useNavigate } from 'react-router-dom';
import type { ReactElement } from 'react';
import { Card } from '@/components/ui/card';
import { RegisterForm } from '../../features/auth/register-form';

export function RegisterPage(): ReactElement {
  const navigate = useNavigate();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <Card className="p-6">
        <h1 className="mb-4 text-xl font-semibold text-[#2b2118]">Criar conta no PiraFood</h1>
        <RegisterForm onSuccess={() => navigate('/login')} />
      </Card>
    </main>
  );
}
