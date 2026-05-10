export const formatBRL = (value: number | string): string => {
  const number = typeof value === "string" ? Number(value) : value;

  if (isNaN(number)) return "R$ 0,00";

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(number);
};

export const CATALOG_PRICE_ON_REQUEST = "Sob consulta";

export function formatCatalogUnitPrice(unitPrice: number, showPriceInCatalog: boolean | undefined): string {
  if (showPriceInCatalog === false) return CATALOG_PRICE_ON_REQUEST;
  return formatBRL(unitPrice);
}

export function formatCatalogLineTotal(
  unitPrice: number,
  quantity: number,
  showPriceInCatalog: boolean | undefined,
): string {
  if (showPriceInCatalog === false) return CATALOG_PRICE_ON_REQUEST;
  return formatBRL(unitPrice * quantity);
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export const formatRelative = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h`;
  return `${Math.floor(diff / 86400)} d`;
};

export const orderStatusLabel: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  preparing: "Em preparo",
  ready: "Pronto",
  delivered: "Entregue",
  finalized: "Finalizado",
  cancelled: "Cancelado",
};

export const orderStatusTone: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  confirmed: "bg-primary/10 text-primary border-primary/20",
  preparing: "bg-primary/10 text-primary border-primary/20",
  ready: "bg-success/15 text-success border-success/30",
  delivered: "bg-muted text-muted-foreground border-border",
  finalized: "bg-muted text-muted-foreground border-border",
  cancelled: "bg-destructive/10 text-destructive border-destructive/30",
};
