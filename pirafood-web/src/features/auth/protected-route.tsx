import { Navigate } from 'react-router-dom';
import type { PropsWithChildren, ReactElement } from 'react';
import { useCurrentUser } from './use-auth';

/**
 * Server-authoritative route guard: `GET /auth/me` (via useCurrentUser) is the only
 * source of truth for authentication state. No local/global auth store is used.
 */
export function ProtectedRoute({ children }: PropsWithChildren): ReactElement {
  const { data: user, isPending } = useCurrentUser();

  if (isPending) {
    return <p role="status">Verificando autenticacao...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
