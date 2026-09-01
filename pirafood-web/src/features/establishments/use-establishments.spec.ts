import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type PropsWithChildren } from 'react';
import {
  ESTABLISHMENTS_QUERY_KEY,
  useCreateEstablishment,
  useEstablishment,
  useEstablishments,
} from './use-establishments';

function response(body: unknown, status: number): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function createWrapper(client: QueryClient) {
  return ({ children }: PropsWithChildren) =>
    createElement(QueryClientProvider, { client }, children);
}

describe('useEstablishments', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('loads the authenticated user establishments list', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(
        response([{ id: 'est-1', name: 'Padaria', createdAt: '2026-09-01T00:00:00.000Z' }], 200),
      );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useEstablishments(), { wrapper: createWrapper(client) });

    await waitFor(() => expect(result.current.data).toHaveLength(1));
  });
});

describe('useEstablishment', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('loads establishment detail on 200', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(
        response({ id: 'est-1', name: 'Padaria', createdAt: '2026-09-01T00:00:00.000Z' }, 200),
      );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useEstablishment('est-1'), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => expect(result.current.data?.name).toBe('Padaria'));
  });

  it('resolves to null on 404 so the UI can show not found', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response({ message: 'Not Found' }, 404));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useEstablishment('est-missing'), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => expect(result.current.data).toBeNull());
  });
});

describe('useCreateEstablishment', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('invalidates establishments list query after successful creation', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(
        response({ id: 'est-1', name: 'Padaria', createdAt: '2026-09-01T00:00:00.000Z' }, 201),
      );
    const client = new QueryClient();
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');

    const { result } = renderHook(() => useCreateEstablishment(), {
      wrapper: createWrapper(client),
    });

    await act(async () => {
      await result.current.mutateAsync({ name: 'Padaria' });
    });

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ESTABLISHMENTS_QUERY_KEY });
  });
});
