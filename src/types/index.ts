// Multi-tenant domain types — toda entidade pertence a um tenant
export type UUID = string;

export interface Tenant {
  id: UUID;
  slug: string;
  name: string;
  logo: string;
  banner: string;
  description: string;
  // Customização leve (HSL components — sobrescreve --brand-h/s/l)
  theme: { h: number; s: number; l: number };
  status: "open" | "closed";
  hours: string;
  plan: "starter" | "growth" | "scale";
  createdAt: string;
  ownerEmail: string;
  // Métricas agregadas (mock)
  stats: { revenue30d: number; orders30d: number; products: number };
}

export interface Category {
  id: UUID;
  tenantId: UUID;
  name: string;
  parentId?: UUID | null;
  isPromo?: boolean;
  promoDiscount?: number; // em percentual (ex: 20 para 20%)
}

export interface ProductVariant {
  id: UUID;
  name: string;        // ex: "P", "M", "G" ou "Vermelho"
  priceDelta?: number; // em centavos, opcional
  stock: number;
}

export interface Product {
  id: UUID;
  tenantId: UUID;
  categoryId: UUID;
  name: string;
  description: string;
  price: number;       // em centavos
  images: string[];
  stock: number;
  variants?: ProductVariant[];
  active: boolean;
  createdAt: string;
}

export type OrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";

export interface OrderItem {
  productId: UUID;
  name: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: UUID;
  tenantId: UUID;
  code: string;       // #1042
  customer: { name: string; phone: string; email?: string };
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  channel: "online" | "pdv";
  createdAt: string;
  notes?: string;
}

export interface Client {
  id: UUID;
  tenantId: UUID;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  isDefault?: boolean; // para cliente padrão "Consumidor"
  createdAt: string;
}

export interface CartItem {
  productId: UUID;
  variantId?: UUID;
  name: string;
  variantName?: string;
  unitPrice: number;
  quantity: number;
  image?: string;
  /** Espelha o produto: false = exibir "Sob consulta" na vitrine/carrinho. */
  showPriceInCatalog?: boolean;
}
