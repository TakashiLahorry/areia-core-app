import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CURRENT_TENANT_ID, getOrdersByTenant } from "@/data/mock";
import { formatBRL, formatRelative, orderStatusLabel, orderStatusTone } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Download, Store, ScanLine, Edit, CreditCard, ChevronDown, MoreVertical } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { OrderStatus } from "@/types";

export default function AdminOrders() {
  const navigate = useNavigate();
  const orders = getOrdersByTenant(CURRENT_TENANT_ID);
  const [tab, setTab] = useState<"all" | "active" | "done">("all");
  const [q, setQ] = useState("");
  const [ordersList, setOrdersList] = useState(orders);

  const filtered = ordersList
    .filter((o) => {
      if (tab === "active") return ["pending", "confirmed", "preparing", "ready"].includes(o.status);
      if (tab === "done") return ["delivered", "cancelled"].includes(o.status);
      return true;
    })
    .filter((o) => o.customer.name.toLowerCase().includes(q.toLowerCase()) || o.code.includes(q));

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setOrdersList(prevOrders =>
      prevOrders.map(o => o.id === orderId ? { ...o, status: newStatus } : o)
    );
  };

  const handleEditOrder = (orderId: string) => {
    // Navegar para PDV com modo de edição
    navigate(`/admin/pdv?editOrder=${orderId}`);
  };

  const handlePayment = (orderId: string) => {
    // Navegar para página de recebimento
    navigate(`/admin/pedidos/recebimento?orderId=${orderId}`);
  };

  return (
    <div className="space-y-5 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Pedidos</h2>
          <p className="text-sm text-muted-foreground">Atualização em tempo real.</p>
        </div>
        <Button variant="outline" className="gap-1.5"><Download className="h-4 w-4" /> Exportar</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {([["all", "Todos"], ["active", "Em andamento"], ["done", "Finalizados"]] as const).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${tab === k ? "bg-foreground text-background border-foreground" : "bg-card border-border text-muted-foreground hover:text-foreground"}`}
          >
            {l}
          </button>
        ))}
        <div className="relative ml-auto flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar #1042 ou cliente" className="pl-8 h-9" />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border bg-muted/30">
                <th className="font-medium px-5 py-2.5">Pedido</th>
                <th className="font-medium px-3 py-2.5">Cliente</th>
                <th className="font-medium px-3 py-2.5">Canal</th>
                <th className="font-medium px-3 py-2.5">Status</th>
                <th className="font-medium px-3 py-2.5">Criado</th>
                <th className="font-medium px-3 py-2.5 text-right">Total</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-sm text-muted-foreground">
                    Nenhum pedido encontrado.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{o.code}</td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{o.customer.name}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[220px]">
                        {o.items[0].name} x {o.items[0].quantity}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {o.channel === "pdv" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                          <ScanLine className="h-3 w-3" /> PDV
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                          <Store className="h-3 w-3" /> Online
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[10px] font-medium uppercase tracking-wider transition-colors ${orderStatusTone[o.status]}`}
                          >
                            {orderStatusLabel[o.status]}
                            <ChevronDown className="h-3 w-3" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          {(Object.keys(orderStatusLabel) as Array<keyof typeof orderStatusLabel>).map((s) => (
                            <DropdownMenuItem key={s} onClick={() => handleStatusChange(o.id, s as OrderStatus)}>
                              {orderStatusLabel[s]}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{formatRelative(o.createdAt)}</td>
                    <td className="px-3 py-3 text-right font-medium tabular-nums">{formatBRL(o.total)}</td>
                    <td className="px-3 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditOrder(o.id)} className="gap-2">
                            <Edit className="h-4 w-4" /> Editar pedido
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handlePayment(o.id)} className="gap-2">
                            <CreditCard className="h-4 w-4" /> Receber
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
