import type { Tenant, Product, Category, Order, Client } from "@/types";

const img = (seed: string, w = 800, h = 800) =>
  `https://images.unsplash.com/photo-${seed}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;

// Imagens neutras (mix de produtos genéricos — não temáticos de um nicho)
const PROD_IMAGES = [
  "1523275335684-37898b6baf30", // headphone
  "1542291026-7eec264c27ff",    // tênis
  "1572635196237-14b3f281503f", // óculos
  "1546868871-7041f2a55e12",    // smartwatch
  "1556228720-195a672e8a03",    // mochila
  "1505740420928-5e560c06d30e", // headphone 2
  "1560343090-f0409e92791a",    // garrafa
  "1606813907291-d86efa9b94db", // câmera
];

export const tenants: Tenant[] = [
  {
    id: "t-1",
    slug: "norte-store",
    name: "Norte Store",
    logo: "🧭",
    banner: img("1441986300917-64674bd600d8", 1600, 600),
    description: "Curadoria de equipamentos para quem vive ao ar livre.",
    theme: { h: 217, s: 33, l: 22 },
    status: "open",
    hours: "Seg–Sáb · 09h às 19h",
    plan: "growth",
    createdAt: "2024-08-12",
    ownerEmail: "ana@nortestore.com",
    stats: { revenue30d: 4280000, orders30d: 312, products: 64 },
  },
  {
    id: "t-2",
    slug: "atelier-luma",
    name: "Atelier Luma",
    logo: "✦",
    banner: img("1483985988355-763728e1935b", 1600, 600),
    description: "Peças autorais em pequenos lotes.",
    theme: { h: 12, s: 65, l: 38 },
    status: "open",
    hours: "Ter–Sáb · 11h às 20h",
    plan: "starter",
    createdAt: "2025-01-04",
    ownerEmail: "luma@atelier.com",
    stats: { revenue30d: 1890000, orders30d: 142, products: 28 },
  },
  {
    id: "t-3",
    slug: "tecno-base",
    name: "Tecno Base",
    logo: "▲",
    banner: img("1518770660439-4636190af475", 1600, 600),
    description: "Acessórios e periféricos para a sua mesa.",
    theme: { h: 158, s: 45, l: 30 },
    status: "open",
    hours: "Aberto 24h",
    plan: "scale",
    createdAt: "2024-03-20",
    ownerEmail: "ops@tecnobase.io",
    stats: { revenue30d: 9620000, orders30d: 821, products: 142 },
  },
  {
    id: "t-4",
    slug: "casa-comum",
    name: "Casa Comum",
    logo: "◐",
    banner: img("1556228453-efd6c1ff04f6", 1600, 600),
    description: "Objetos de uso diário com design honesto.",
    theme: { h: 38, s: 35, l: 35 },
    status: "closed",
    hours: "Qua–Dom · 10h às 18h",
    plan: "growth",
    createdAt: "2024-11-09",
    ownerEmail: "contato@casacomum.com",
    stats: { revenue30d: 2140000, orders30d: 178, products: 51 },
  },
];

const baseCategories = [
  "Destaques", "Novidades", "Acessórios", "Equipamentos", "Promoções",
];

export const categories: Category[] = tenants.flatMap((t) =>
  baseCategories.map((name, i) => ({
    id: `${t.id}-c-${i}`,
    tenantId: t.id,
    name,
    parentId: null,
  }))
);

const productNames = [
  "Linha Essencial 01", "Edição Limitada 02", "Modelo Compacto", "Versão Pro",
  "Kit Conforto", "Conjunto Diário", "Série Outono", "Edição Numerada",
  "Linha Trabalho", "Coleção Aberta", "Modelo Premium", "Versão Standard",
];

export const products: Product[] = tenants.flatMap((t, ti) =>
  Array.from({ length: 12 }).map((_, i) => {
    const cat = categories.find((c) => c.tenantId === t.id)!;
    return {
      id: `${t.id}-p-${i}`,
      tenantId: t.id,
      categoryId: categories.filter((c) => c.tenantId === t.id)[i % baseCategories.length].id,
      name: productNames[i],
      description:
        "Produto cuidadosamente selecionado, com acabamento premium e garantia de 12 meses. Envio rápido e devolução facilitada.",
      price: 4900 + ((i + ti) * 1700) % 28000,
      images: [img(PROD_IMAGES[(i + ti) % PROD_IMAGES.length])],
      stock: 5 + ((i * 7) % 40),
      variants: i % 3 === 0 ? [
        { id: `v-${ti}-${i}-1`, name: "P", stock: 4 },
        { id: `v-${ti}-${i}-2`, name: "M", stock: 9 },
        { id: `v-${ti}-${i}-3`, name: "G", stock: 2 },
      ] : undefined,
      active: i % 11 !== 0,
      createdAt: new Date(Date.now() - i * 86400000).toISOString(),
    } satisfies Product;
  })
);

const statuses: Order["status"][] = ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled"];
const customerNames = ["Marina Rocha", "Pedro Alves", "João Beltrão", "Sofia Lemos", "Rafael Dutra", "Camila Sá", "Vitor Hugo", "Lara Pinto"];

export const orders: Order[] = tenants.flatMap((t) =>
  Array.from({ length: 14 }).map((_, i) => {
    const p = products.filter((p) => p.tenantId === t.id)[i % 8];
    const qty = 1 + (i % 3);
    return {
      id: `${t.id}-o-${i}`,
      tenantId: t.id,
      code: `#${1000 + i}`,
      customer: { name: customerNames[i % customerNames.length], phone: "(11) 9 9999-0000" },
      items: [{ productId: p.id, name: p.name, quantity: qty, unitPrice: p.price }],
      total: p.price * qty,
      status: statuses[i % statuses.length],
      channel: i % 4 === 0 ? "pdv" : "online",
      createdAt: new Date(Date.now() - i * 3600_000).toISOString(),
    } satisfies Order;
  })
);

const defaultClientForTenant = (tenantId: string): Client => ({
  id: `${tenantId}-client-default`,
  tenantId,
  name: "Consumidor",
  phone: "",
  email: "",
  address: "",
  isDefault: true,
  createdAt: new Date().toISOString(),
});

export const clients: Client[] = tenants.flatMap((t) => [
  defaultClientForTenant(t.id),
]);

export const getTenantBySlug = (slug: string) => tenants.find((t) => t.slug === slug);
export const getProductsByTenant = (tenantId: string) => products.filter((p) => p.tenantId === tenantId);
export const getOrdersByTenant = (tenantId: string) => orders.filter((o) => o.tenantId === tenantId);
export const getCategoriesByTenant = (tenantId: string) => categories.filter((c) => c.tenantId === tenantId);
export const getClientsByTenant = (tenantId: string) => clients.filter((c) => c.tenantId === tenantId);
export const getProductById = (id: string) => products.find((p) => p.id === id);

// Tenant "logado" no painel admin (mock — em produção viria do auth)
export const CURRENT_TENANT_ID = "t-1";
