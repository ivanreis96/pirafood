import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AuthenticatedUser, LoginRequest, RegisterRequest } from '@pirafood/contracts';
import { fetchCurrentUser, loginRequest, logoutRequest, registerRequest } from './auth-api';

export const AUTH_ME_QUERY_KEY = ['auth', 'me'] as const;

export function useCurrentUser() {
  return useQuery({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: () => fetchCurrentUser(),
  });
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: (dto: RegisterRequest) => registerRequest(dto),
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: LoginRequest) => loginRequest(dto),
    onSuccess: (user: AuthenticatedUser) => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, user);
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => logoutRequest(),
    onSuccess: () => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, null);
    },
  });
}
