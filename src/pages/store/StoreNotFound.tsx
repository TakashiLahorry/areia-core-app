import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export default function StoreNotFound() {
  return (
    <div className="min-h-screen grid place-items-center bg-background px-6">
      <div className="text-center max-w-md">
        <Logo />
        <h1 className="mt-8 font-display text-4xl font-bold tracking-tight">Loja não encontrada</h1>
        <p className="mt-2 text-muted-foreground">A URL que você acessou não existe ou foi removida.</p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <Link to="/"><Button variant="outline">Ir ao site</Button></Link>
          <Link to="/loja/norte-store"><Button>Ver loja demo</Button></Link>
        </div>
      </div>
    </div>
  );
}
