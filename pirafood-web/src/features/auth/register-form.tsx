import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { ReactElement } from 'react';
import type { AuthenticatedUser } from '@pirafood/contracts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRegisterMutation } from './use-auth';
import { registerSchema, type RegisterFormValues } from './auth-schemas';

interface RegisterFormProps {
  onSuccess?: (user: AuthenticatedUser) => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps): ReactElement {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });
  const registerMutation = useRegisterMutation();

  const onSubmit = handleSubmit(async (values) => {
    try {
      const user = await registerMutation.mutateAsync(values);
      onSuccess?.(user);
    } catch {
      // Failure is already reflected in registerMutation.isError/error below.
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Formulario de cadastro">
      <div className="mb-4">
        <Label htmlFor="register-name">Nome</Label>
        <Input
          id="register-name"
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'register-name-error' : undefined}
          {...register('name')}
        />
        {errors.name ? (
          <p id="register-name-error" role="alert" className="mt-1 text-sm text-red-700">
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="mb-4">
        <Label htmlFor="register-email">E-mail</Label>
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'register-email-error' : undefined}
          {...register('email')}
        />
        {errors.email ? (
          <p id="register-email-error" role="alert" className="mt-1 text-sm text-red-700">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="mb-4">
        <Label htmlFor="register-password">Senha</Label>
        <Input
          id="register-password"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'register-password-error' : undefined}
          {...register('password')}
        />
        {errors.password ? (
          <p id="register-password-error" role="alert" className="mt-1 text-sm text-red-700">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      {registerMutation.isError ? (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {registerMutation.error instanceof Error
            ? registerMutation.error.message
            : 'Nao foi possivel concluir o cadastro.'}
        </p>
      ) : null}

      {registerMutation.isSuccess ? (
        <p role="status" className="mb-4 text-sm text-[#2b7a4b]">
          Conta criada com sucesso.
        </p>
      ) : null}

      <Button type="submit" disabled={registerMutation.isPending}>
        {registerMutation.isPending ? 'Criando conta...' : 'Criar conta'}
      </Button>
    </form>
  );
}
