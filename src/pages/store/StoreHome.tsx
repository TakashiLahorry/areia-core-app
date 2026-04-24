import { Link } from "react-router-dom";
import { useState } from "react";
import { useTenant } from "@/contexts/TenantTheme";
import { getCategoriesByTenant, getProductsByTenant } from "@/data/mock";
import { formatBRL } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export default function StoreHome() {
  const tenant = useTenant();
  const products = getProductsByTenant(tenant.id).filter((p) => p.active);
  const categories = getCategoriesByTenant(tenant.id);
  const [cat, setCat] = useState<string>("all");

  const list = cat === "all" ? products : products.filter((p) => p.categoryId === cat);

  return (
    <>
      {/* Banner */}
      <section className="relative">
        <div className="aspect-[3/1] sm:aspect-[4/1] overflow-hidden bg-muted relative">
          <img src={tenant.banner} alt={tenant.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        </div>
        <div className="container relative -mt-16 sm:-mt-20">
          <div className="rounded-2xl border border-border bg-card shadow-card p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <div className="grid h-14 w-14 sm:h-16 sm:w-16 place-items-center rounded-xl bg-primary text-primary-foreground text-2xl shadow-card shrink-0">
                {tenant.logo}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">{tenant.name}</h1>
                  <Badge
                    variant="outline"
                    className={tenant.status === "open" ? "border-success/40 bg-success/10 text-success" : "border-muted-foreground/30 text-muted-foreground"}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full mr-1.5 ${tenant.status === "open" ? "bg-success" : "bg-muted-foreground"}`} />
                    {tenant.status === "open" ? "Aberto" : "Fechado"}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground max-w-2xl">{tenant.description}</p>
                <p className="mt-1 text-xs text-muted-foreground">{tenant.hours}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categorias */}
      <section className="container mt-8">
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-6 px-6 sm:mx-0 sm:px-0">
          <button
            onClick={() => setCat("all")}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm border transition-all ${cat === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:text-foreground"}`}
          >
            Todos · {products.length}
          </button>
          {categories.map((c) => {
            const n = products.filter((p) => p.categoryId === c.id).length;
            return (
              <button
                key={c.id}
                onClick={() => setCat(c.id)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm border transition-all ${cat === c.id ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:text-foreground"}`}
              >
                {c.name} · {n}
              </button>
            );
          })}
        </div>
      </section>

      {/* Produtos */}
      <section className="container mt-6">
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => (
            <Link
              key={p.id}
              to={`/loja/${tenant.slug}/produto/${p.id}`}
              className="group rounded-xl border border-border bg-card overflow-hidden hover-lift"
            >
              <div className="aspect-square bg-muted overflow-hidden relative">
                <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                {p.stock < 5 && (
                  <Badge className="absolute top-2 left-2 bg-warning/95 text-warning-foreground hover:bg-warning text-[10px]">Últimas {p.stock}</Badge>
                )}
              </div>
              <div className="p-3">
                <div className="text-sm font-medium line-clamp-1">{p.name}</div>
                <div className="mt-1 text-base font-semibold tabular-nums">{formatBRL(p.price)}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
