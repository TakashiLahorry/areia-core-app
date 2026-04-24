import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { Github, Twitter } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <Logo />
            <p className="text-sm text-muted-foreground max-w-xs">
              Plataforma SaaS multi-tenant para catálogos digitais. Cada loja, seu próprio espaço.
            </p>
          </div>
          {[
            { title: "Produto", links: [["Recursos", "#features"], ["Preços", "#pricing"], ["Demo ao vivo", "/loja/norte-store"]] },
            { title: "Plataforma", links: [["Painel do lojista", "/admin"], ["Super admin", "/super-admin"], ["Entrar", "/login"]] },
            { title: "Empresa", links: [["Sobre", "#"], ["Contato", "#"], ["Status", "#"]] },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold mb-3">{col.title}</h4>
              <ul className="space-y-2">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <Link to={href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Catalogo. Multi-tenant SaaS.</p>
          <div className="flex items-center gap-3 text-muted-foreground">
            <a href="#" aria-label="Twitter" className="hover:text-foreground transition-colors"><Twitter className="h-4 w-4" /></a>
            <a href="#" aria-label="GitHub" className="hover:text-foreground transition-colors"><Github className="h-4 w-4" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
