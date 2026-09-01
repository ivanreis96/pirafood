import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateEstablishmentRequest } from '@pirafood/contracts';
import { createEstablishment, getEstablishment, listEstablishments } from './establishments-api';

export const ESTABLISHMENTS_QUERY_KEY = ['establishments'] as const;

export function establishmentDetailQueryKey(id: string) {
  return [...ESTABLISHMENTS_QUERY_KEY, id] as const;
}

export function useEstablishments() {
  return useQuery({
    queryKey: ESTABLISHMENTS_QUERY_KEY,
    queryFn: () => listEstablishments(),
  });
}

export function useEstablishment(id: string) {
  return useQuery({
    queryKey: establishmentDetailQueryKey(id),
    queryFn: () => getEstablishment(id),
    enabled: Boolean(id),
  });
}

export function useCreateEstablishment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateEstablishmentRequest) => createEstablishment(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ESTABLISHMENTS_QUERY_KEY });
    },
  });
}
