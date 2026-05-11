import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { AlertCircle, ArrowLeft, Home } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <MarketingNav />

      <main className="flex-1 flex items-center justify-center px-4">
        <div className="container py-16 md:py-24">
          <div className="flex flex-col items-center text-center gap-8 max-w-2xl mx-auto">
            {/* Icon */}
            <div className="flex items-center justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-coral to-warning rounded-full opacity-20 blur-xl" />
                <div className="relative rounded-full border border-coral/20 bg-coral/5 p-6">
                  <AlertCircle className="h-12 w-12 text-coral" strokeWidth={1.5} />
                </div>
              </div>
            </div>

            {/* Error Code Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2">
              <span className="text-sm font-medium text-muted-foreground">Erro</span>
              <span className="text-2xl font-bold text-foreground">404</span>
            </div>

            {/* Heading */}
            <div className="space-y-3">
              <h1 className="font-sans font-semibold text-4xl md:text-5xl lg:text-6xl leading-tight tracking-tight text-foreground">
                Página não encontrada
              </h1>
              <p className="text-lg text-muted-foreground max-w-md mx-auto">
                Desculpe, não conseguimos encontrar a página que você está procurando. A URL <code className="bg-card px-2 py-1 rounded text-sm text-coral font-mono">{location.pathname}</code> não existe.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Link to="/">
                <Button
                  size="lg"
                  className="h-12 rounded-full px-7 gap-2 text-base bg-foreground text-background hover:bg-foreground/90"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Voltar para Home
                </Button>
              </Link>
              <Link to="/">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full px-7 gap-2 text-base"
                >
                  <Home className="h-4 w-4" />
                  Ir para Landing
                </Button>
              </Link>
            </div>

            {/* Suggestions */}
            <div className="pt-8">
              <p className="text-sm text-muted-foreground mb-4">O que você pode fazer:</p>
              <div className="grid gap-2 sm:grid-cols-3 w-full">
                <Link to="/" className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 hover:border-foreground/20 transition-colors">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <Home className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" strokeWidth={1.5} />
                    <span className="text-sm font-medium text-foreground">Início</span>
                  </div>
                </Link>
                <Link to="/login" className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 hover:border-foreground/20 transition-colors">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <AlertCircle className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" strokeWidth={1.5} />
                    <span className="text-sm font-medium text-foreground">Entrar</span>
                  </div>
                </Link>
                <a href="/#contact" className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 hover:border-foreground/20 transition-colors">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <AlertCircle className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" strokeWidth={1.5} />
                    <span className="text-sm font-medium text-foreground">Suporte</span>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
};

export default NotFound;
