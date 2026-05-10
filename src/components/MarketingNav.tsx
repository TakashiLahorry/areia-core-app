import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { ArrowUpRight } from "lucide-react";

export function MarketingNav() {
  const handleSmoothScroll = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const el = document.getElementById(targetId);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className="sticky top-4 z-40">
      <div className="container">
        <div className="mx-auto flex h-14 items-center justify-between rounded-full border border-border/70 bg-card/90 pl-5 pr-2 shadow-card backdrop-blur-xl">
          <Logo />
          <nav className="hidden md:flex items-center gap-8 text-sm">
            <a href="#features" onClick={(e) => handleSmoothScroll(e, "features")} className="text-foreground/70 hover:text-foreground transition-colors cursor-pointer">Recursos</a>
            <a href="#showcase" onClick={(e) => handleSmoothScroll(e, "showcase")} className="text-foreground/70 hover:text-foreground transition-colors cursor-pointer">Lojas</a>
            <a href="#contact" onClick={(e) => handleSmoothScroll(e, "contact")} className="text-foreground/70 hover:text-foreground transition-colors cursor-pointer">Contato</a>
          </nav>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-foreground hover:text-background transition-colors"
          >
            Entrar <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
