import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor, act } from '@testing-library/react';
import { createElement, type PropsWithChildren } from 'react';
import {
  AUTH_ME_QUERY_KEY,
  useCurrentUser,
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
} from './use-auth';

const user = { id: 'user-1', name: 'Ana', email: 'ana@example.com' };

function response(body: unknown, status: number): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function createWrapper(client: QueryClient) {
  return ({ children }: PropsWithChildren) =>
    createElement(QueryClientProvider, { client }, children);
}

describe('useCurrentUser', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('resolves to the authenticated user on 200', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response(user, 200));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useCurrentUser(), { wrapper: createWrapper(client) });

    await waitFor(() => expect(result.current.data).toEqual(user));
  });

  it('resolves to null (unauthenticated) on 401', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response({ message: 'Unauthorized' }, 401));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useCurrentUser(), { wrapper: createWrapper(client) });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });
});

describe('mutations update the auth/me cache', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('useLoginMutation sets the cache to the logged-in user on success', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response(user, 200));
    const client = new QueryClient();
    const { result } = renderHook(() => useLoginMutation(), { wrapper: createWrapper(client) });

    await act(async () => {
      await result.current.mutateAsync({ email: user.email, password: 'x' });
    });

    expect(client.getQueryData(AUTH_ME_QUERY_KEY)).toEqual(user);
  });

  it('useLogoutMutation clears the cache to null on success', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response(undefined, 204));
    const client = new QueryClient();
    client.setQueryData(AUTH_ME_QUERY_KEY, user);
    const { result } = renderHook(() => useLogoutMutation(), { wrapper: createWrapper(client) });

    await act(async () => {
      await result.current.mutateAsync();
    });

    expect(client.getQueryData(AUTH_ME_QUERY_KEY)).toBeNull();
  });

  it('useRegisterMutation resolves with the created user without touching auth/me cache', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response(user, 201));
    const client = new QueryClient();
    const { result } = renderHook(() => useRegisterMutation(), { wrapper: createWrapper(client) });
    let createdUser: unknown;

    await act(async () => {
      createdUser = await result.current.mutateAsync({
        name: 'Ana',
        email: user.email,
        password: 'x',
      });
    });

    expect(createdUser).toEqual(user);
    expect(client.getQueryData(AUTH_ME_QUERY_KEY)).toBeUndefined();
  });
});
