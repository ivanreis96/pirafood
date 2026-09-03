import { useState, type ReactElement } from 'react';
import type { Product } from '@pirafood/contracts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCreateProduct, useUpdateProduct } from './use-products';

export interface ProductFormProps {
  establishmentId: string;
  initialProduct?: Product | null;
  onSuccess?: (product: Product) => void;
  onCancel?: () => void;
}

function parsePriceToCents(priceString: string): number | null {
  if (!priceString) return null;
  const normalized = priceString.trim().replace(',', '.');
  const num = Number(normalized);
  if (isNaN(num) || num <= 0) return null;
  return Math.round(num * 100);
}

function formatCentsToBrlInput(cents?: number): string {
  if (cents === undefined || cents === null) return '';
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function ProductForm({
  establishmentId,
  initialProduct,
  onSuccess,
  onCancel,
}: ProductFormProps): ReactElement {
  const isEditing = Boolean(initialProduct);

  const [name, setName] = useState(initialProduct?.name ?? '');
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [priceString, setPriceString] = useState(
    formatCentsToBrlInput(initialProduct?.priceInCents),
  );

  const [nameError, setNameError] = useState<string | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);

  const createMutation = useCreateProduct(establishmentId);
  const updateMutation = useUpdateProduct(establishmentId);

  const isPending = createMutation.isPending || updateMutation.isPending;
  const isError = createMutation.isError || updateMutation.isError;
  const errorObj = createMutation.error || updateMutation.error;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let hasError = false;
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      setNameError('Informe o nome do produto.');
      hasError = true;
    } else {
      setNameError(null);
    }

    const priceInCents = parsePriceToCents(priceString);
    if (!priceInCents || priceInCents <= 0) {
      setPriceError('Informe um preco maior que zero (ex: 19,90).');
      hasError = true;
    } else {
      setPriceError(null);
    }

    if (hasError || !priceInCents) {
      return;
    }

    const trimmedDesc = description.trim();
    const finalDescription = trimmedDesc.length > 0 ? trimmedDesc : null;

    try {
      let result: Product;
      if (isEditing && initialProduct) {
        result = await updateMutation.mutateAsync({
          productId: initialProduct.id,
          dto: {
            name: trimmedName,
            description: finalDescription,
            priceInCents,
          },
        });
      } else {
        result = await createMutation.mutateAsync({
          name: trimmedName,
          description: finalDescription,
          priceInCents,
        });
        setName('');
        setDescription('');
        setPriceString('');
      }

      onSuccess?.(result);
    } catch {
      // Error state reflected below
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={
        isEditing ? 'Formulario de edicao de produto' : 'Formulario de criacao de produto'
      }
      className="space-y-4"
    >
      <div>
        <Label htmlFor="product-name">Nome do produto</Label>
        <Input
          id="product-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError(null);
          }}
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? 'product-name-error' : undefined}
          required
        />
        {nameError ? (
          <p id="product-name-error" role="alert" className="mt-1 text-sm text-red-700">
            {nameError}
          </p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="product-price">Preco em R$</Label>
        <Input
          id="product-price"
          type="text"
          placeholder="0,00"
          value={priceString}
          onChange={(e) => {
            setPriceString(e.target.value);
            if (priceError) setPriceError(null);
          }}
          aria-invalid={Boolean(priceError)}
          aria-describedby={priceError ? 'product-price-error' : undefined}
          required
        />
        {priceError ? (
          <p id="product-price-error" role="alert" className="mt-1 text-sm text-red-700">
            {priceError}
          </p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="product-description">Descricao (opcional)</Label>
        <Input
          id="product-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      {isError ? (
        <p role="alert" className="text-sm text-red-700">
          {errorObj instanceof Error ? errorObj.message : 'Ocorreu um erro ao salvar o produto.'}
        </p>
      ) : null}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Salvando...' : isEditing ? 'Salvar alteracoes' : 'Criar produto'}
        </Button>

        {onCancel ? (
          <Button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="bg-gray-200 text-gray-800 hover:bg-gray-300"
          >
            Cancelar
          </Button>
        ) : null}
      </div>
    </form>
  );
}
