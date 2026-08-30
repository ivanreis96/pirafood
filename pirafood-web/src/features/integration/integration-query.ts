import { useQuery } from '@tanstack/react-query';
import type { IntegrationStatus } from '@pirafood/contracts';
import { getApiBaseUrl } from '@/config/environment';

export async function fetchIntegrationStatus(apiBaseUrl: string): Promise<IntegrationStatus> {
  const response = await fetch(`${apiBaseUrl}/health`);
  const body = (await response.json()) as IntegrationStatus;

  if (response.ok || response.status === 503) {
    return body;
  }

  throw new Error('A API retornou uma resposta inesperada.');
}

export function useIntegrationStatus(apiBaseUrl = getApiBaseUrl()) {
  return useQuery({
    queryKey: ['integration-status', apiBaseUrl],
    queryFn: () => fetchIntegrationStatus(apiBaseUrl),
  });
}
