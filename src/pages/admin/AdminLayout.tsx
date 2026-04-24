import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Package, ShoppingCart, ScanLine, Settings, ExternalLink, Bell, Search, ChevronDown, LogOut,
} from "lucide-react";
import { tenants, CURRENT_TENANT_ID } from "@/data/mock";
import { Logo } from "@/components/Logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const nav = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/produtos", label: "Produtos", icon: Package },
  { to: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart },
  { to: "/admin/pdv", label: "PDV", icon: ScanLine },
  { to: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

export default function AdminLayout() {
  const tenant = tenants.find((t) => t.id === CURRENT_TENANT_ID)!;
  const loc = useLocation();
  const current = nav.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));

  return (
    <div className="min-h-screen flex bg-secondary/30">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-card border-r border-border">
        <div className="h-16 px-5 flex items-center border-b border-border">
          <Logo to="/admin" />
        </div>

        {/* Tenant switcher */}
        <div className="p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="w-full flex items-center gap-2.5 rounded-lg border border-border bg-background px-2.5 py-2 hover:bg-muted/60 transition-colors text-left">
                <span className="grid h-8 w-8 place-items-center rounded-md bg-secondary text-base shrink-0">{tenant.logo}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold truncate">{tenant.name}</span>
                  <span className="block text-[11px] text-muted-foreground truncate">/loja/{tenant.slug}</span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel>Suas lojas</DropdownMenuLabel>
              {tenants.map((t) => (
                <DropdownMenuItem key={t.id} className="gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded bg-secondary text-xs">{t.logo}</span>
                  <span className="flex-1 truncate">{t.name}</span>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem>+ Criar nova loja</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <nav className="px-3 pb-3 space-y-0.5 flex-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                  isActive ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <Link to={`/loja/${tenant.slug}`} target="_blank" className="flex items-center justify-between rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors">
            <span>Ver loja pública</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-muted/60 transition-colors">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-foreground text-background text-xs font-semibold">A</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium truncate">Ana Lopes</span>
                  <span className="block text-[11px] text-muted-foreground truncate">{tenant.ownerEmail}</span>
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem>Conta</DropdownMenuItem>
              <DropdownMenuItem>Faturamento</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/" className="gap-2"><LogOut className="h-3.5 w-3.5" /> Sair</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-5 md:px-8 flex items-center gap-3 bg-card/70 backdrop-blur border-b border-border sticky top-0 z-30">
          <h1 className="text-base font-semibold tracking-tight">{current?.label ?? "Painel"}</h1>
          <div className="hidden sm:flex items-center gap-2 ml-auto max-w-sm w-full">
            <div className="relative w-full">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Buscar pedidos, produtos…" className="pl-8 h-9 bg-background" />
            </div>
          </div>
          <Button variant="ghost" size="icon" className="ml-auto sm:ml-0 h-9 w-9 relative">
            <Bell className="h-4 w-4" />
            <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-destructive" />
          </Button>
        </header>
        <main className="flex-1 p-5 md:p-8 animate-in-fade">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
