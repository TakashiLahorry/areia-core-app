import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";

export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden md:flex items-center gap-7 text-sm">
          <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">Recursos</a>
          <a href="#showcase" className="text-muted-foreground hover:text-foreground transition-colors">Lojas</a>
          <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">Preços</a>
          <Link to="/loja/norte-store" className="text-muted-foreground hover:text-foreground transition-colors">Demo</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/login" className="hidden sm:inline-flex"><Button variant="ghost" size="sm">Entrar</Button></Link>
          <Link to="/signup"><Button size="sm">Começar grátis</Button></Link>
        </div>
      </div>
    </header>
  );
}
