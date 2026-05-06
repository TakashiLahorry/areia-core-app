import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import { useLogin } from "@/hooks/use-login";

type Testimonial = {
  quote: string;
  name: string;
  store: string;
};

const testimonials: Testimonial[] = [
  {
    quote: "Em uma tarde montei o catálogo, configurei os horários e comecei a receber pedidos no mesmo dia.",
    name: "Ana Lopes",
    store: "Norte Store",
  },
  {
    quote: "O PDV ficou simples para a equipe e agora registramos recebimentos sem planilhas espalhadas.",
    name: "Carlos Mendes",
    store: "Atelier Luma",
  },
  {
    quote: "A loja ficou profissional no celular e no computador. Ficou muito mais fácil fechar pedidos.",
    name: "Juliana Costa",
    store: "Tecno Base",
  },
];

export default function Login() {
  const {
    isLoading,
    handleLogin,
    handleInputChange,
    formData
  } = useLogin();
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const currentTestimonial = testimonials[activeTestimonial];
  const initial = currentTestimonial.name.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="flex flex-col p-8">
        <div className="flex items-center justify-between">
          <Logo />
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Voltar
          </Link>
        </div>
        <div className="flex-1 grid place-items-center">
          <div className="w-full max-w-sm space-y-7">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">Entrar</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Acesse o painel da sua loja.</p>
            </div>

            <form
              className="space-y-4"
              onSubmit={handleLogin}
            >
              <div className="space-y-1.5">
                <Label htmlFor="accessCode">Codigo de Acesso</Label>
                <Input
                  id="accessCode"
                  name="accessCode"
                  type="text"
                  required
                  placeholder="FG8TTV"
                  value={formData.accessCode}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Senha</Label>
                  <a href="#" className="text-xs text-muted-foreground hover:text-foreground">Esqueci</a>
                </div>
                <Input id="password" name="password" type="password" placeholder="****" required value={formData.password} onChange={handleInputChange} />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Entrando…" : "Entrar"}
              </Button>
            </form>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">© Areia</div>
      </div>

      <div className="hidden lg:block relative bg-secondary border-l border-border">
        <div className="absolute inset-0 bg-mesh" />
        <div className="absolute inset-0 grid-pattern opacity-40" />
        <div className="relative h-full grid place-items-center p-10">
          <blockquote key={`${currentTestimonial.name}-${activeTestimonial}`} className="max-w-md animate-in-fade duration-500">
            <p className="font-display text-2xl tracking-tight text-balance">
              "{currentTestimonial.quote}"
            </p>
            <footer className="mt-5 flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-foreground text-background font-semibold">{initial}</div>
              <div className="text-sm">
                <div className="font-semibold">{currentTestimonial.name}</div>
                <div className="text-muted-foreground">{currentTestimonial.store}</div>
              </div>
            </footer>
            <div className="mt-4 flex items-center gap-1.5">
              {testimonials.map((t, idx) => (
                <span
                  key={t.name}
                  className={`h-1.5 rounded-full transition-all ${idx === activeTestimonial ? "w-5 bg-foreground/80" : "w-1.5 bg-foreground/30"}`}
                />
              ))}
            </div>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
