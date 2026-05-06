import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, LayoutDashboard, Database, Sparkles, Zap, Lock, Globe, Check } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RequestPlatformForm } from "@/components/RequestPlatformForm";
import { tenants } from "@/data/mock";

const features = [
  { icon: Database, title: "Isolamento por tenant", desc: "Cada loja com seus próprios produtos, pedidos e clientes — sem cruzamento de dados." },
  { icon: Globe, title: "URL pública por loja", desc: "Slug agora, subdomínio depois. Compartilhe /loja/sua-loja com seus clientes." },
  { icon: LayoutDashboard, title: "Painel completo", desc: "Dashboard, produtos, pedidos em tempo real, PDV de balcão e configurações." },
  { icon: Sparkles, title: "Tema customizável", desc: "Logo, cor primária e banner. Identidade leve sem fugir do padrão." },
  { icon: Zap, title: "Rápido por padrão", desc: "Stack moderna, microinterações elegantes e UI fluida em qualquer dispositivo." },
  { icon: Lock, title: "Pronto para escalar", desc: "Arquitetura preparada para planos, billing e milhares de tenants." },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      <MarketingNav />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-mesh pointer-events-none" />
        <div className="absolute inset-0 grid-pattern opacity-40 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)] pointer-events-none" />
        <div className="container relative pt-20 pb-24 md:pt-28 md:pb-32">
          <div className="grid gap-10 lg:grid-cols-[1.1fr,0.9fr] lg:items-center">
            <div>
              <Badge variant="outline" className="mb-6 gap-1.5 rounded-full border-border bg-background/60 backdrop-blur animate-in-fade">
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                <span className="text-xs">Catalogo + pedidos + recebimentos</span>
              </Badge>
              <h1 className="font-display text-5xl md:text-6xl xl:text-7xl font-bold tracking-tight text-balance animate-in-up">
                Venda online com
                {" "}
                <span className="bg-gradient-to-br from-foreground to-foreground/50 bg-clip-text text-transparent">
                  cara de marca
                </span>
                {" "}
                e gestão de verdade.
              </h1>
              <p className="mt-6 text-lg md:text-xl text-muted-foreground text-balance max-w-2xl animate-in-up" style={{ animationDelay: "80ms" }}>
                Crie sua vitrine, receba pedidos no WhatsApp e controle recebimentos no mesmo painel. Tudo pensado para quem precisa vender mais, sem complicação.
              </p>
              <div className="mt-9 flex flex-col sm:flex-row items-start sm:items-center gap-3 animate-in-up" style={{ animationDelay: "160ms" }}>
                <Link to="/signup">
                  <Button size="lg" className="gap-2 h-12 px-7 text-base">
                    Criar minha loja <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="#features">
                  <Button size="lg" variant="outline" className="h-12 px-7 text-base">
                    Ver funcionalidades
                  </Button>
                </Link>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Sem cartão de crédito</span>
                <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Setup em poucos minutos</span>
                <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Painel web responsivo</span>
              </div>
            </div>

            <div className="animate-in-up" style={{ animationDelay: "240ms" }}>
              <div className="rounded-2xl border border-border bg-card shadow-elevated overflow-hidden">
                <div className="flex items-center gap-1.5 border-b border-border bg-muted/40 px-4 py-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-destructive/40" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/50" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/50" />
                  <div className="ml-3 flex-1 rounded-md border border-border bg-background px-3 py-1 text-xs text-muted-foreground font-mono text-center">
                    painel.areia.app/admin
                  </div>
                </div>
                <div className="space-y-3 p-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">Pedidos hoje</p>
                      <p className="mt-1 text-lg font-semibold">24</p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">Receita dia</p>
                      <p className="mt-1 text-lg font-semibold">R$ 2.180</p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">Ticket médio</p>
                      <p className="mt-1 text-lg font-semibold">R$ 90</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-xs text-muted-foreground">Ultimo pedido</p>
                    <div className="mt-2 flex items-center justify-between text-sm">
                      <span className="font-medium">#2048 · Julia Martins</span>
                      <span className="text-success">Confirmado</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Pix + retirada em loja</p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-xs text-muted-foreground">Recebimento</p>
                    <div className="mt-2 flex items-center justify-between text-sm">
                      <span className="font-medium">Cartão + Dinheiro</span>
                      <span>R$ 132,00</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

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
              <div key={f.title} className="bg-card p-7 [@media(min-width:640px)]:col-span-1 sm:[grid-column:span_1] hover-lift">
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

      <section id="showcase" className="py-24 border-t border-border bg-secondary/30">
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium">Modelos de vitrine</p>
              <h2 className="mt-2 font-display text-3xl md:text-4xl font-bold tracking-tight">Visual profissional para qualquer nicho</h2>
            </div>
            <p className="text-muted-foreground max-w-md">Layouts consistentes com identidade leve por loja: logo, cor e banner em poucos cliques.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {tenants.map((t) => (
              <article key={t.id} className="group block rounded-xl overflow-hidden border border-border bg-card hover-lift">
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
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section id="contact" className="py-24 border-t border-border">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium">Comece já</p>
            <h2 className="mt-3 font-display text-3xl md:text-5xl font-bold tracking-tight">Solicite sua plataforma</h2>
            <p className="mt-4 text-muted-foreground text-lg">Preencha seus dados e entraremos em contato para entender melhor as necessidades do seu negócio.</p>
          </div>
          <RequestPlatformForm />
        </div>
      </section>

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
              <Link to="#contact">
                <Button size="lg" variant="outline" className="h-12 px-7 border-background/30 text-background hover:bg-background/10 hover:text-background">
                  Falar com o time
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
