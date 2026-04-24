import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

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
              onSubmit={(e) => {
                e.preventDefault();
                setLoading(true);
                setTimeout(() => navigate("/admin"), 600);
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" required placeholder="voce@loja.com" defaultValue="ana@nortestore.com" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Senha</Label>
                  <a href="#" className="text-xs text-muted-foreground hover:text-foreground">Esqueci</a>
                </div>
                <Input id="password" type="password" required defaultValue="demo1234" />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Entrando…" : "Entrar"}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              Não tem conta? <Link to="/signup" className="text-foreground font-medium underline-offset-4 hover:underline">Criar grátis</Link>
            </p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">© Catalogo</div>
      </div>

      <div className="hidden lg:block relative bg-secondary border-l border-border">
        <div className="absolute inset-0 bg-mesh" />
        <div className="absolute inset-0 grid-pattern opacity-40" />
        <div className="relative h-full grid place-items-center p-10">
          <blockquote className="max-w-md">
            <p className="font-display text-2xl tracking-tight text-balance">
              “Em uma tarde montei o catálogo, configurei os horários e comecei a receber pedidos no mesmo dia.”
            </p>
            <footer className="mt-5 flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-foreground text-background font-semibold">A</div>
              <div className="text-sm">
                <div className="font-semibold">Ana Lopes</div>
                <div className="text-muted-foreground">Norte Store</div>
              </div>
            </footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
