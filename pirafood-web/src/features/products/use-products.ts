import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateProductRequest, UpdateProductRequest } from '@pirafood/contracts';
import {
  activateProduct,
  createProduct,
  deactivateProduct,
  getProduct,
  listProducts,
  listPublicProducts,
  updateProduct,
} from './products-api';

export function publicProductsQueryKey(establishmentId: string) {
  return ['public-products', establishmentId] as const;
}

export function productsQueryKey(establishmentId: string) {
  return ['products', establishmentId] as const;
}

export function productDetailQueryKey(establishmentId: string, productId: string) {
  return ['products', establishmentId, productId] as const;
}

export function usePublicProducts(establishmentId: string) {
  return useQuery({
    queryKey: publicProductsQueryKey(establishmentId),
    queryFn: () => listPublicProducts(establishmentId),
    enabled: Boolean(establishmentId),
  });
}

export function useProducts(establishmentId: string) {
  return useQuery({
    queryKey: productsQueryKey(establishmentId),
    queryFn: () => listProducts(establishmentId),
    enabled: Boolean(establishmentId),
  });
}

export function useProduct(establishmentId: string, productId: string) {
  return useQuery({
    queryKey: productDetailQueryKey(establishmentId, productId),
    queryFn: () => getProduct(establishmentId, productId),
    enabled: Boolean(establishmentId) && Boolean(productId),
  });
}

export function useCreateProduct(establishmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateProductRequest) => createProduct(establishmentId, dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productsQueryKey(establishmentId) });
    },
  });
}

export function useUpdateProduct(establishmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, dto }: { productId: string; dto: UpdateProductRequest }) =>
      updateProduct(establishmentId, productId, dto),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: productsQueryKey(establishmentId) });
      void queryClient.invalidateQueries({
        queryKey: productDetailQueryKey(establishmentId, variables.productId),
      });
    },
  });
}

export function useActivateProduct(establishmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => activateProduct(establishmentId, productId),
    onSuccess: (_, productId) => {
      void queryClient.invalidateQueries({ queryKey: productsQueryKey(establishmentId) });
      void queryClient.invalidateQueries({
        queryKey: productDetailQueryKey(establishmentId, productId),
      });
    },
  });
}

export function useDeactivateProduct(establishmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => deactivateProduct(establishmentId, productId),
    onSuccess: (_, productId) => {
      void queryClient.invalidateQueries({ queryKey: productsQueryKey(establishmentId) });
      void queryClient.invalidateQueries({
        queryKey: productDetailQueryKey(establishmentId, productId),
      });
    },
  });
}
