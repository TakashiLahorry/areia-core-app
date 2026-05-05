import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PackageSearch, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function StoreOrderLookup() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [code, setCode] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed || !slug) return;
    navigate(`/loja/${slug}/pedido/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="container py-12 max-w-md">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="flex justify-center mb-6">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
            <PackageSearch className="h-7 w-7" />
          </div>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-center">
          Acompanhar pedido
        </h1>
        <p className="mt-2 text-sm text-muted-foreground text-center leading-relaxed">
          Digite o código do seu pedido (encontrado na confirmação ou no contato da loja).
        </p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="order-code">Código do pedido</Label>
            <Input
              id="order-code"
              autoComplete="off"
              placeholder="Ex.: ORD-20260505-XXXX"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="font-mono text-sm"
            />
          </div>
          <Button type="submit" className="w-full gap-2" disabled={!code.trim()}>
            Ver status <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
        <div className="mt-6 text-center">
          <Link
            to={`/loja/${slug}`}
            className="text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
          >
            Voltar à loja
          </Link>
        </div>
      </div>
    </div>
  );
}
