export interface Product {
  id: string;
  establishmentId: string;
  name: string;
  description: string | null;
  priceInCents: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductRequest {
  name: string;
  description?: string | null;
  priceInCents: number;
}

export interface UpdateProductRequest {
  name?: string;
  description?: string | null;
  priceInCents?: number;
}
