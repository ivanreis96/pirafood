import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { fetchIntegrationStatus, useIntegrationStatus } from './integration-query';

const healthyResponse = {
  status: 'healthy',
  checkedAt: '2026-08-30T12:00:00.000Z',
  checks: { database: 'connected' },
};

describe('integration query', () => {
  const response = (body: unknown, status: number) =>
    ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    }) as Response;

  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('returns a structured 503 response instead of treating it as a network failure', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(
      response(
        {
          ...healthyResponse,
          status: 'database_unavailable',
          checks: { database: 'unavailable' },
        },
        503,
      ),
    );

    await expect(fetchIntegrationStatus('http://api.test')).resolves.toMatchObject({
      status: 'database_unavailable',
    });
  });

  it('surfaces an unreachable API as a query error and allows retrying', async () => {
    const fetchMock = jest
      .fn()
      .mockRejectedValueOnce(new TypeError('Network error'))
      .mockResolvedValueOnce(response(healthyResponse, 200));
    globalThis.fetch = fetchMock;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useIntegrationStatus('http://api.test'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));

    result.current.refetch();
    await waitFor(() => expect(result.current.data).toMatchObject({ status: 'healthy' }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
