import type { AuthenticatedUser, LoginRequest, RegisterRequest } from '@pirafood/contracts';
import { getApiBaseUrl } from '@/config/environment';

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string };
    return body.message ?? 'Ocorreu um erro inesperado.';
  } catch {
    return 'Ocorreu um erro inesperado.';
  }
}

export async function registerRequest(
  dto: RegisterRequest,
  apiBaseUrl = getApiBaseUrl(),
): Promise<AuthenticatedUser> {
  const response = await fetch(`${apiBaseUrl}/auth/register`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as AuthenticatedUser;
}

export async function loginRequest(
  dto: LoginRequest,
  apiBaseUrl = getApiBaseUrl(),
): Promise<AuthenticatedUser> {
  const response = await fetch(`${apiBaseUrl}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as AuthenticatedUser;
}

export async function logoutRequest(apiBaseUrl = getApiBaseUrl()): Promise<void> {
  const response = await fetch(`${apiBaseUrl}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
}

/**
 * Returns the authenticated user, or `null` when there is no valid session (401).
 * Any other failure (network error, 5xx) is thrown so the caller/query can surface it.
 */
export async function fetchCurrentUser(
  apiBaseUrl = getApiBaseUrl(),
): Promise<AuthenticatedUser | null> {
  const response = await fetch(`${apiBaseUrl}/auth/me`, { credentials: 'include' });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as AuthenticatedUser;
}
