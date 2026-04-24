import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, LayoutDashboard, Database, Sparkles, Zap, Lock, Globe, Check } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { tenants } from "@/data/mock";

const features = [
  { icon: Database, title: "Isolamento por tenant", desc: "Cada loja com seus próprios produtos, pedidos e clientes — sem cruzamento de dados." },
  { icon: Globe, title: "URL pública por loja", desc: "Slug agora, subdomínio depois. Compartilhe /loja/sua-loja com seus clientes." },
  { icon: LayoutDashboard, title: "Painel completo", desc: "Dashboard, produtos, pedidos em tempo real, PDV de balcão e configurações." },
  { icon: Sparkles, title: "Tema customizável", desc: "Logo, cor primária e banner. Identidade leve sem fugir do padrão." },
  { icon: Zap, title: "Rápido por padrão", desc: "Stack moderna, microinterações elegantes e UI fluida em qualquer dispositivo." },
  { icon: Lock, title: "Pronto para escalar", desc: "Arquitetura preparada para planos, billing e milhares de tenants." },
];

const plans = [
  { name: "Starter", price: "Grátis", desc: "Para validar sua ideia", features: ["1 loja", "Até 50 produtos", "Pedidos ilimitados", "Subdomínio catalogo.app"], cta: "Começar", featured: false },
  { name: "Growth", price: "R$ 79", suffix: "/mês", desc: "Para crescer com tração", features: ["Até 5 lojas", "Produtos ilimitados", "PDV de balcão", "Domínio próprio", "Suporte prioritário"], cta: "Assinar Growth", featured: true },
  { name: "Scale", price: "R$ 249", suffix: "/mês", desc: "Para operações maduras", features: ["Lojas ilimitadas", "API e webhooks", "Multi-usuário", "SLA 99.9%", "Gerente de conta"], cta: "Falar com vendas", featured: false },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      <MarketingNav />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-mesh pointer-events-none" />
        <div className="absolute inset-0 grid-pattern opacity-40 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)] pointer-events-none" />
        <div className="container relative pt-20 pb-24 md:pt-28 md:pb-32">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="outline" className="mb-6 gap-1.5 rounded-full border-border bg-background/60 backdrop-blur animate-in-fade">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              <span className="text-xs">Multi-tenant · Pronto para SaaS</span>
            </Badge>
            <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tight text-balance animate-in-up">
              Catálogos digitais para{" "}
              <span className="bg-gradient-to-br from-foreground to-foreground/50 bg-clip-text text-transparent">
                cada estabelecimento
              </span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-muted-foreground text-balance max-w-2xl mx-auto animate-in-up" style={{ animationDelay: "80ms" }}>
              Uma plataforma. Múltiplas lojas. Cada uma com seu próprio espaço, design leve e dados isolados.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3 animate-in-up" style={{ animationDelay: "160ms" }}>
              <Link to="/signup">
                <Button size="lg" className="gap-2 h-12 px-7 text-base">
                  Criar minha loja <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/loja/norte-store">
                <Button size="lg" variant="outline" className="h-12 px-7 text-base">
                  Ver loja demo
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Sem cartão. Sua primeira loja em menos de 2 minutos.</p>
          </div>

          {/* Preview “janela” */}
          <div className="mt-16 mx-auto max-w-5xl animate-in-up" style={{ animationDelay: "240ms" }}>
            <div className="rounded-2xl border border-border bg-card shadow-elevated overflow-hidden">
              <div className="flex items-center gap-1.5 border-b border-border bg-muted/40 px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-destructive/40" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning/50" />
                <span className="h-2.5 w-2.5 rounded-full bg-success/50" />
                <div className="ml-3 flex-1 max-w-md mx-auto rounded-md border border-border bg-background px-3 py-1 text-xs text-muted-foreground font-mono text-center">
                  catalogo.app/loja/norte-store
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-px bg-border">
                {tenants.slice(0, 3).map((t) => (
                  <Link key={t.id} to={`/loja/${t.slug}`} className="group bg-card p-6 hover-lift">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-lg bg-secondary text-lg">{t.logo}</div>
                      <div>
                        <div className="font-semibold text-sm">{t.name}</div>
                        <div className="text-xs text-muted-foreground">/loja/{t.slug}</div>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground line-clamp-2">{t.description}</p>
                    <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{t.stats.products} produtos</span>
                      <span className="inline-flex items-center gap-1 group-hover:text-foreground transition-colors">
                        Visitar <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 border-t border-border">
        <div className="container">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium">Plataforma</p>
            <h2 className="mt-3 font-display text-3xl md:text-5xl font-bold tracking-tight text-balance">
              Tudo o que um lojista precisa, em um só lugar.
            </h2>
            <p className="mt-4 text-muted-foreground text-lg">
              Construído desde a base para suportar múltiplos estabelecimentos com isolamento total.
            </p>
          </div>
          <div className="mt-14 grid gap-px bg-border rounded-xl overflow-hidden border border-border">
            {features.map((f) => (
              <div key={f.title} className="bg-card p-7 sm:col-span-1 [@media(min-width:640px)]:col-span-1 sm:[grid-column:span_1] hover-lift">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-secondary border border-border">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold text-base">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
          <style>{`#features .grid.gap-px { grid-template-columns: repeat(1, minmax(0,1fr)); } @media(min-width:640px){ #features .grid.gap-px { grid-template-columns: repeat(2, minmax(0,1fr)); }} @media(min-width:1024px){ #features .grid.gap-px { grid-template-columns: repeat(3, minmax(0,1fr)); }}`}</style>
        </div>
      </section>

      {/* Showcase */}
      <section id="showcase" className="py-24 border-t border-border bg-secondary/30">
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium">Lojas reais</p>
              <h2 className="mt-2 font-display text-3xl md:text-4xl font-bold tracking-tight">Construídas na Catalogo</h2>
            </div>
            <p className="text-muted-foreground max-w-md">Layouts consistentes com identidade leve por loja — logo, cor e banner.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {tenants.map((t) => (
              <Link key={t.id} to={`/loja/${t.slug}`} className="group block rounded-xl overflow-hidden border border-border bg-card hover-lift">
                <div className="aspect-[4/3] overflow-hidden bg-muted relative">
                  <img src={t.banner} alt={t.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div
                    className="absolute inset-0 mix-blend-multiply opacity-30"
                    style={{ background: `hsl(${t.theme.h} ${t.theme.s}% ${t.theme.l}%)` }}
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{t.name}</span>
                    <span className="text-xs text-muted-foreground">{t.plan}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{t.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 border-t border-border">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium">Preços</p>
            <h2 className="mt-3 font-display text-3xl md:text-5xl font-bold tracking-tight">Simples, transparente.</h2>
            <p className="mt-4 text-muted-foreground text-lg">Comece grátis. Atualize quando precisar.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {plans.map((p) => (
              <div key={p.name} className={`rounded-xl border p-7 bg-card relative ${p.featured ? "border-foreground shadow-elevated" : "border-border"}`}>
                {p.featured && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-foreground text-background hover:bg-foreground">Mais popular</Badge>
                )}
                <div className="font-semibold">{p.name}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">{p.price}</span>
                  {p.suffix && <span className="text-muted-foreground text-sm">{p.suffix}</span>}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{p.desc}</p>
                <Link to="/signup" className="block mt-6">
                  <Button className="w-full" variant={p.featured ? "default" : "outline"}>{p.cta}</Button>
                </Link>
                <ul className="mt-6 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 mt-0.5 text-foreground/70" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 border-t border-border">
        <div className="container">
          <div className="rounded-2xl border border-border bg-foreground text-background p-12 md:p-16 text-center relative overflow-hidden">
            <div className="absolute inset-0 grid-pattern opacity-[0.05]" />
            <h2 className="relative font-display text-3xl md:text-5xl font-bold tracking-tight text-balance">
              Sua próxima loja começa agora.
            </h2>
            <p className="relative mt-3 text-background/70 max-w-lg mx-auto">
              Crie a conta, escolha um slug, suba seus produtos. Em minutos.
            </p>
            <div className="relative mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/signup">
                <Button size="lg" variant="secondary" className="h-12 px-7 gap-2 bg-background text-foreground hover:bg-background/90">
                  <ShoppingBag className="h-4 w-4" /> Criar minha loja
                </Button>
              </Link>
              <Link to="/loja/atelier-luma">
                <Button size="lg" variant="outline" className="h-12 px-7 border-background/30 text-background hover:bg-background/10 hover:text-background">
                  Ver outra demo
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
};

export default Landing;
