import type {
  CreateProductRequest,
  Product,
  PublicProduct,
  UpdateProductRequest,
} from '@pirafood/contracts';
import { getApiBaseUrl } from '@/config/environment';

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string };
    return body.message ?? 'Ocorreu um erro inesperado.';
  } catch {
    return 'Ocorreu um erro inesperado.';
  }
}

export async function listPublicProducts(
  establishmentId: string,
  apiBaseUrl = getApiBaseUrl(),
): Promise<PublicProduct[]> {
  const response = await fetch(`${apiBaseUrl}/public/establishments/${establishmentId}/products`);

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as PublicProduct[];
}

export async function createProduct(
  establishmentId: string,
  dto: CreateProductRequest,
  apiBaseUrl = getApiBaseUrl(),
): Promise<Product> {
  const response = await fetch(`${apiBaseUrl}/establishments/${establishmentId}/products`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Product;
}

export async function listProducts(
  establishmentId: string,
  apiBaseUrl = getApiBaseUrl(),
): Promise<Product[]> {
  const response = await fetch(`${apiBaseUrl}/establishments/${establishmentId}/products`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Product[];
}

export async function getProduct(
  establishmentId: string,
  productId: string,
  apiBaseUrl = getApiBaseUrl(),
): Promise<Product | null> {
  const response = await fetch(
    `${apiBaseUrl}/establishments/${establishmentId}/products/${productId}`,
    {
      credentials: 'include',
    },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Product;
}

export async function updateProduct(
  establishmentId: string,
  productId: string,
  dto: UpdateProductRequest,
  apiBaseUrl = getApiBaseUrl(),
): Promise<Product> {
  const response = await fetch(
    `${apiBaseUrl}/establishments/${establishmentId}/products/${productId}`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    },
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Product;
}

export async function activateProduct(
  establishmentId: string,
  productId: string,
  apiBaseUrl = getApiBaseUrl(),
): Promise<Product> {
  const response = await fetch(
    `${apiBaseUrl}/establishments/${establishmentId}/products/${productId}/activate`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Product;
}

export async function deactivateProduct(
  establishmentId: string,
  productId: string,
  apiBaseUrl = getApiBaseUrl(),
): Promise<Product> {
  const response = await fetch(
    `${apiBaseUrl}/establishments/${establishmentId}/products/${productId}/deactivate`,
    {
      method: 'PATCH',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Product;
}
