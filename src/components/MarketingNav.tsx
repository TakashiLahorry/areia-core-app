import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";

export function MarketingNav() {
  const handleSmoothScroll = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden md:flex items-center gap-7 text-sm">
          <a href="#features" onClick={(e) => handleSmoothScroll(e, "features")} className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">Recursos</a>
          <a href="#showcase" onClick={(e) => handleSmoothScroll(e, "showcase")} className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">Lojas</a>
          <a href="#contact" onClick={(e) => handleSmoothScroll(e, "contact")} className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">Solicitar plataforma</a>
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
