export type ReplicationPhase =
  | "categories"
  | "products"
  | "customers"
  | "paymentForms"
  | "paymentPlans";

export interface ReplicationPhaseResult {
  phase: ReplicationPhase;
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
}

export const REPLICATION_PHASE_LABELS: Record<ReplicationPhase, string> = {
  categories: "Categorias",
  products: "Produtos",
  customers: "Clientes",
  paymentForms: "Formas de pagamento",
  paymentPlans: "Planos de pagamento",
};

export const REPLICATION_PHASE_ORDER: ReplicationPhase[] = [
  "categories",
  "products",
  "customers",
  "paymentForms",
  "paymentPlans",
];
