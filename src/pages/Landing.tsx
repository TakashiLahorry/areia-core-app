import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ShoppingBag,
  Receipt,
  CalendarClock,
  Wallet,
  Smartphone,
  MessageCircle,
  Check,
  TrendingUp,
} from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Button } from "@/components/ui/button";
import { RequestPlatformForm } from "@/components/RequestPlatformForm";
import { tenants } from "@/data/mock";
import heroIllustration from "@/assets/hero-fineline.png";

const features = [
  { icon: ShoppingBag, title: "PDV de balcão", desc: "Lance vendas, busque produtos e finalize pedidos com poucos cliques." },
  { icon: Smartphone, title: "Catálogo online", desc: "Sua vitrine pública para receber pedidos pelo WhatsApp e link direto." },
  { icon: CalendarClock, title: "Carnês & parcelas", desc: "Crie planos de pagamento, gere carnês e acompanhe recebimentos." },
  { icon: Receipt, title: "Recibos & comprovantes", desc: "Gere recibos em PDF e envie pelo WhatsApp em um clique." },
  { icon: MessageCircle, title: "WhatsApp integrado", desc: "Confirmações automáticas e mensagens personalizadas para clientes." },
  { icon: Wallet, title: "Recebimentos no painel", desc: "Cartão, Pix e dinheiro centralizados com fechamento por dia." },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      <MarketingNav />

      {/* HERO — bento fineline */}
      <section className="container pt-6 pb-16 md:pb-24">
        <div className="grid gap-3 lg:grid-cols-[1.55fr,1fr] lg:grid-rows-[auto,auto]">
          {/* Main card */}
          <div className="relative overflow-hidden rounded-[28px] bg-card border border-border/60 p-8 md:p-12 lg:row-span-2 min-h-[520px] flex flex-col">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-coral/40 bg-coral/5 pl-3 pr-1.5 py-1 text-xs text-coral">
              <span className="h-1.5 w-1.5 rounded-full bg-coral animate-pulse" />
              Novo: carnês digitais com lembrete por WhatsApp
              <span className="grid h-5 w-5 place-items-center rounded-full bg-coral text-coral-foreground">
                <ArrowUpRight className="h-3 w-3" />
              </span>
            </div>

            <h1 className="mt-7 font-serif text-5xl md:text-6xl xl:text-7xl leading-[0.98] tracking-tight text-balance text-foreground">
              Tome o controle do seu balcão e do seu online.
            </h1>

            <p className="mt-5 max-w-lg text-base md:text-lg text-foreground/60 text-balance">
              PDV, catálogo digital e carnês no mesmo painel. Venda no balcão, receba pedidos pelo WhatsApp e organize as parcelas sem planilha.
            </p>

            <div className="mt-7">
              <Link to="/signup">
                <Button size="lg" className="h-12 rounded-full px-7 bg-foreground text-background hover:bg-foreground/90 gap-2 text-base">
                  Começar agora <ArrowUpRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Sem cartão de crédito</span>
              <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Setup em minutos</span>
            </div>

            {/* Fineline illustration */}
            <img
              src={heroIllustration}
              alt=""
              aria-hidden
              width={1024}
              height={1024}
              className="pointer-events-none absolute -bottom-6 -right-6 w-[60%] max-w-[520px] opacity-90 select-none"
            />
          </div>

          {/* Coral panel */}
          <div className="relative overflow-hidden rounded-[28px] bg-coral text-coral-foreground p-7 min-h-[260px]">
            <h3 className="font-serif text-3xl md:text-4xl leading-[1.05] tracking-tight">
              Receba pelo<br />WhatsApp
            </h3>
            {/* Mini chart */}
            <svg viewBox="0 0 220 90" className="absolute bottom-5 left-5 right-5 w-[calc(100%-2.5rem)] h-[90px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M0 70 L40 60 L80 65 L120 40 L160 45 L200 18" opacity="0.85" />
              <circle cx="40" cy="60" r="2.5" />
              <circle cx="80" cy="65" r="2.5" />
              <circle cx="120" cy="40" r="2.5" />
              <circle cx="160" cy="45" r="2.5" />
              <circle cx="200" cy="18" r="3.5" fill="currentColor" />
            </svg>
            <span className="absolute right-5 top-20 inline-flex items-center gap-1 rounded-full bg-warning px-2.5 py-1 text-[11px] font-medium text-foreground">
              <TrendingUp className="h-3 w-3" /> +46%
            </span>
          </div>

          {/* Dark panel */}
          <div className="relative overflow-hidden rounded-[28px] bg-foreground text-background p-7 min-h-[240px] flex flex-col justify-between">
            <div>
              <h3 className="font-serif text-3xl md:text-4xl leading-[1.05] tracking-tight">
                Carnês sem<br />planilha
              </h3>
              <p className="mt-2 text-sm text-background/60 max-w-[220px]">
                Crie parcelas, marque pagamentos e envie lembretes.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {["bg-coral", "bg-warning", "bg-background"].map((c, i) => (
                  <span key={i} className={`h-8 w-8 rounded-full ${c} border-2 border-foreground`} />
                ))}
              </div>
              <span className="rounded-full border border-background/30 px-3 py-1 text-xs">+1.2k lojistas</span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="container py-20 md:py-28">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.2em] text-coral font-medium">Funcionalidades</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl leading-[1] tracking-tight text-balance">
              Tudo que o seu balcão precisa, em um só lugar.
            </h2>
          </div>
          <p className="text-muted-foreground md:max-w-sm">
            Pensado para quem vende no balcão e online — sem complicar a operação do dia a dia.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <article key={f.title} className="group relative rounded-2xl border border-border bg-card p-6 hover:border-foreground/20 transition-colors">
              <div className="flex items-start justify-between">
                <div className="grid h-10 w-10 place-items-center rounded-full border border-border">
                  <f.icon className="h-4.5 w-4.5" strokeWidth={1.5} />
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <h3 className="mt-5 font-serif text-2xl leading-tight tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* SHOWCASE */}
      <section id="showcase" className="container py-20 md:py-28">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-coral font-medium">Lojas</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl leading-[1] tracking-tight">
              Lojistas que já vendem com a Areia
            </h2>
          </div>
          <p className="text-muted-foreground max-w-md">Identidade própria, vitrine elegante e operação leve em qualquer nicho.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {tenants.map((t) => (
            <article key={t.id} className="group block rounded-2xl overflow-hidden border border-border bg-card">
              <div className="aspect-[4/3] overflow-hidden bg-muted relative">
                <img src={t.banner} alt={t.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-lg leading-none">{t.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{t.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="container py-20 md:py-28">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs uppercase tracking-[0.2em] text-coral font-medium">Solicitar acesso</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl leading-[1] tracking-tight">Vamos conversar</h2>
          <p className="mt-4 text-muted-foreground">Conte um pouco sobre o seu negócio e nosso time entra em contato.</p>
        </div>
        <RequestPlatformForm />
      </section>

      {/* CTA */}
      <section className="container pb-24">
        <div className="rounded-[28px] bg-foreground text-background p-12 md:p-16 text-center relative overflow-hidden">
          <h2 className="font-serif text-4xl md:text-6xl leading-[0.98] tracking-tight text-balance">
            Sua próxima venda começa agora.
          </h2>
          <p className="mt-4 text-background/60 max-w-md mx-auto">
            Crie sua conta, suba seus produtos e venda no balcão e no WhatsApp ainda hoje.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/signup">
              <Button size="lg" className="h-12 rounded-full px-7 bg-background text-foreground hover:bg-background/90 gap-2">
                Criar minha loja <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#contact">
              <Button size="lg" variant="outline" className="h-12 rounded-full px-7 border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background">
                Falar com o time
              </Button>
            </a>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
};

export default Landing;
