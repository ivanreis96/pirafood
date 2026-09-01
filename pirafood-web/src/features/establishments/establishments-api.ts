import type { CreateEstablishmentRequest, Establishment } from '@pirafood/contracts';
import { getApiBaseUrl } from '@/config/environment';

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string };
    return body.message ?? 'Ocorreu um erro inesperado.';
  } catch {
    return 'Ocorreu um erro inesperado.';
  }
}

export async function createEstablishment(
  dto: CreateEstablishmentRequest,
  apiBaseUrl = getApiBaseUrl(),
): Promise<Establishment> {
  const response = await fetch(`${apiBaseUrl}/establishments`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Establishment;
}

export async function listEstablishments(apiBaseUrl = getApiBaseUrl()): Promise<Establishment[]> {
  const response = await fetch(`${apiBaseUrl}/establishments`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Establishment[];
}

export async function getEstablishment(
  id: string,
  apiBaseUrl = getApiBaseUrl(),
): Promise<Establishment | null> {
  const response = await fetch(`${apiBaseUrl}/establishments/${id}`, {
    credentials: 'include',
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Establishment;
}
