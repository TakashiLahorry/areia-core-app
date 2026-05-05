import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, Search } from "lucide-react";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import {
  buildOrderTableSchema,
  orderTableActions,
} from "@/schemas/order.table.schema";
import { useOrder } from "@/hooks/use-order";
import { OrderStatus } from "@/types/order";
import { useStore } from "@/contexts/StoreContext";
import { orderService } from "@/service";
import { downloadOrderReceiptPdf } from "@/lib/pdf/downloadOrderReceipt";
import { htmlToPdfBase64 } from "@/lib/pdf/htmlToPdf";
import { buildOrderReceiptHtml } from "@/lib/pdf/orderReceiptTemplate";
import { useEvolution } from "@/hooks/use-evolution";
import { buildOrderConfirmationMessage } from "@/lib/whatsapp-templates";
import type { Order } from "@/types/order";

type Tab = "all" | "active" | "done";

const ACTIVE_STATUS: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PREPARING,
];
const DONE_STATUS: OrderStatus[] = [
  OrderStatus.DELIVERED,
  OrderStatus.CANCELLED,
];

export default function AdminOrders() {
  const navigate = useNavigate();
  const { store } = useStore();
  const ev = useEvolution();
  const {
    orders,
    isLoading,
    searchParam,
    setSearchParam,
    handleStatusChange,
    handleDelete,
  } = useOrder();
  const [tab, setTab] = useState<Tab>("all");

  const filtered = orders.filter((o) => {
    if (tab === "active") return ACTIVE_STATUS.includes(o.status);
    if (tab === "done") return DONE_STATUS.includes(o.status);
    return true;
  });

  const handleEditOrder = (orderId: string) => {
    navigate(`/admin/pdv?editOrder=${orderId}`);
  };

  const handlePayment = (orderId: string) => {
    navigate(`/admin/pedidos/recebimento?orderId=${orderId}`);
  };

  const onChangeStatus = async (id: string, status: OrderStatus) => {
    const target = orders.find((o) => o.id === id);
    await handleStatusChange(id, status);
    if (
      status === OrderStatus.CONFIRMED &&
      ev.isConfigured &&
      target?.customer?.whatsapp
    ) {
      try {
        const full = await orderService.findOrder(id);
        const order = full.data ?? target;
        const msg = buildOrderConfirmationMessage(order, store?.name ?? "Loja");
        const ok = await ev.sendText(target.customer.whatsapp, msg);
        if (ok) toast.success("Mensagem de confirmação enviada ao cliente.");
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleSendOrderPdf = async (order: Order) => {
    if (!ev.isConfigured) {
      toast.error("WhatsApp da loja não conectado.");
      return;
    }
    if (!order.customer?.whatsapp) {
      toast.error("Cliente sem WhatsApp cadastrado.");
      return;
    }
    try {
      const res = await orderService.findOrder(order.id);
      const full = res.data ?? order;
      const html = buildOrderReceiptHtml(full, store?.name ?? "Loja");
      const base64 = await htmlToPdfBase64(html, {
        filename: `nota-pedido-${full.code}.pdf`,
      });
      const ok = await ev.sendMedia(order.customer.whatsapp, {
        mediatype: "document",
        mimetype: "application/pdf",
        media: base64,
        fileName: `nota-pedido-${full.code}.pdf`,
        caption: `Recibo do pedido #${full.code}`,
      });
      if (ok) toast.success("Recibo enviado pelo WhatsApp.");
    } catch (e) {
      console.error(e);
      toast.error("Erro ao enviar recibo.");
    }
  };

  const handleDownloadPdf = async (order: Order) => {
    try {
      const res = await orderService.findOrder(order.id);
      const full = res.data;
      if (!full?.id) {
        toast.error("Não foi possível carregar o pedido.");
        return;
      }
      await downloadOrderReceiptPdf(full, store?.name ?? "Loja");
      toast.success("PDF gerado.");
    } catch {
      toast.error("Erro ao gerar PDF.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Pedidos
          </h2>
          <p className="text-sm text-muted-foreground">
            {orders.length} pedidos cadastrados.
          </p>
        </div>
        <Button variant="outline" className="gap-1.5">
          <Download className="h-4 w-4" /> Exportar
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", "Todos"],
            ["active", "Em andamento"],
            ["done", "Finalizados"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${tab === k
                ? "bg-foreground text-background border-foreground"
                : "bg-card border-border text-muted-foreground hover:text-foreground"
              }`}
          >
            {l}
          </button>
        ))}
        <div className="relative ml-auto flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchParam}
            onChange={(e) => setSearchParam(e.target.value)}
            placeholder="Buscar #1042 ou cliente"
            className="pl-8 h-9"
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <CrudDataTable
          data={filtered}
          schema={buildOrderTableSchema(onChangeStatus)}
          getRowId={(o) => o.id}
          getActions={orderTableActions(
            handleEditOrder,
            handlePayment,
            handleDelete,
            handleDownloadPdf,
            ev.isConfigured ? handleSendOrderPdf : undefined,
          )}
          emptyMessage="Nenhum pedido encontrado"
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
