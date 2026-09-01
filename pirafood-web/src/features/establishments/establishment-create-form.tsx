import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { ReactElement } from 'react';
import type { Establishment } from '@pirafood/contracts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  createEstablishmentSchema,
  type CreateEstablishmentFormValues,
} from './establishment-schemas';
import { useCreateEstablishment } from './use-establishments';

interface EstablishmentCreateFormProps {
  onSuccess?: (establishment: Establishment) => void;
}

export function EstablishmentCreateForm({ onSuccess }: EstablishmentCreateFormProps): ReactElement {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateEstablishmentFormValues>({
    resolver: zodResolver(createEstablishmentSchema),
  });
  const createMutation = useCreateEstablishment();

  const onSubmit = handleSubmit(async (values) => {
    try {
      const establishment = await createMutation.mutateAsync(values);
      reset();
      onSuccess?.(establishment);
    } catch {
      // Failure is already reflected in createMutation.isError/error below.
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Formulario de criacao de estabelecimento">
      <div className="mb-4">
        <Label htmlFor="establishment-name">Nome do estabelecimento</Label>
        <Input
          id="establishment-name"
          autoComplete="organization"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'establishment-name-error' : undefined}
          {...register('name')}
        />
        {errors.name ? (
          <p id="establishment-name-error" role="alert" className="mt-1 text-sm text-red-700">
            {errors.name.message}
          </p>
        ) : null}
      </div>

      {createMutation.isError ? (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {createMutation.error instanceof Error
            ? createMutation.error.message
            : 'Nao foi possivel criar o estabelecimento.'}
        </p>
      ) : null}

      {createMutation.isSuccess ? (
        <p role="status" className="mb-4 text-sm text-[#2b7a4b]">
          Estabelecimento criado com sucesso.
        </p>
      ) : null}

      <Button type="submit" disabled={createMutation.isPending}>
        {createMutation.isPending ? 'Criando estabelecimento...' : 'Criar estabelecimento'}
      </Button>
    </form>
  );
}
