import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Check } from "lucide-react";

export default function Signup() {
  const navigate = useNavigate();
  const [slug, setSlug] = useState("minha-loja");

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
          <div className="w-full max-w-sm space-y-6">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">Crie sua loja</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Plano Starter grátis. Sem cartão.</p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate("/admin");
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="name">Nome da loja</Label>
                <Input id="name" required placeholder="Minha Loja" onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slug">URL da loja</Label>
                <div className="flex rounded-md border border-input overflow-hidden focus-within:ring-2 focus-within:ring-ring">
                  <span className="px-3 py-2 text-sm bg-muted text-muted-foreground border-r border-input font-mono">/loja/</span>
                  <input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="flex-1 px-3 py-2 text-sm bg-background outline-none" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" required placeholder="voce@email.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Senha</Label>
                <Input id="password" type="password" required minLength={8} />
              </div>
              <Button type="submit" className="w-full">Criar minha loja</Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              Já tem conta? <Link to="/login" className="text-foreground font-medium underline-offset-4 hover:underline">Entrar</Link>
            </p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">© Catalogo</div>
      </div>

      <div className="hidden lg:block relative bg-secondary border-l border-border">
        <div className="absolute inset-0 bg-mesh" />
        <div className="relative h-full grid place-items-center p-10">
          <ul className="space-y-4 max-w-sm">
            {[
              ["Catálogo público em segundos", "Compartilhe a URL e receba pedidos."],
              ["Painel completo de gestão", "Produtos, pedidos em tempo real, PDV."],
              ["Identidade leve da sua marca", "Logo, cor e banner. Sem complicar."],
              ["Pronto para crescer", "Atualize de plano quando quiser."],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-foreground text-background mt-0.5 shrink-0">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <div>
                  <div className="font-semibold text-sm">{t}</div>
                  <div className="text-sm text-muted-foreground">{d}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
