import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren, ReactElement } from 'react';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
  },
});

export function AppProviders({ children }: PropsWithChildren): ReactElement {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
