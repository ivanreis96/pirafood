export interface PublicProduct {
  id: string;
  name: string;
  description: string | null;
  priceInCents: number;
}

export interface CartItem {
  productId: string;
  name: string;
  description?: string | null;
  priceInCents: number;
  quantity: number;
  subtotalInCents: number;
  isUnavailable?: boolean;
}

export interface Cart {
  establishmentId: string;
  items: CartItem[];
  totalItems: number;
  subtotalInCents: number;
}

export interface PersistedCartItem {
  productId: string;
  name: string;
  description?: string | null;
  priceInCents: number;
  quantity: number;
}

export interface PersistedCart {
  establishmentId: string;
  items: PersistedCartItem[];
}
