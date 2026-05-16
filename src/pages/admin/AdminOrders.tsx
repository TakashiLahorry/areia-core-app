import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, Search } from "lucide-react";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import {
  buildOrderTableSchema,
} from "@/schemas/order.table.schema";
import { useOrder } from "@/hooks/use-order";
import { OrderStatus } from "@/types/order";
import { useStore } from "@/contexts/StoreContext";
import { documentsService, orderService, storeUsersService } from "@/service";
import { downloadOrderReceiptPdf } from "@/lib/pdf/downloadOrderReceipt";
import { arrayBufferToBase64Pdf } from "@/lib/pdf/pdfBinary";
import { useEvolution } from "@/hooks/use-evolution";
import { buildOrderConfirmationMessage } from "@/lib/whatsapp-templates";
import type { Order } from "@/types/order";

type Tab = "all" | "active" | "done";
type PeriodPreset = "7d" | "15d" | "30d" | "90d" | "custom";

const PRESET_DAYS: Record<Exclude<PeriodPreset, "custom">, number> = {
  "7d": 7,
  "15d": 15,
  "30d": 30,
  "90d": 90,
};

const ACTIVE_STATUS: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PREPARING,
];

const DONE_STATUS: OrderStatus[] = [
  OrderStatus.DELIVERED,
  OrderStatus.FINALIZED,
  OrderStatus.CANCELLED,
];

const LOCKED_ORDERS: OrderStatus[] = [
  OrderStatus.DELIVERED,
  OrderStatus.FINALIZED,
  OrderStatus.CANCELLED,
];

const BLOCKED_EDIT_ORDERS: OrderStatus[] = [
  OrderStatus.DELIVERED,
  OrderStatus.FINALIZED,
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
    sellerFilterId,
    setSellerFilterId,
    handleStatusChange,
    handleDelete,
  } = useOrder();
  const [teamUsers, setTeamUsers] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    if (!store?.id) return;
    void storeUsersService.list(store.id).then((res) => {
      setTeamUsers(
        (res.data ?? []).map((u) => ({ id: u.id, name: u.name })),
      );
    });
  }, [store?.id]);
  const [tab, setTab] = useState<Tab>("all");
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("30d");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [busyDownloadOrderIds, setBusyDownloadOrderIds] = useState<Record<string, boolean>>({});
  const [busyWhatsappOrderIds, setBusyWhatsappOrderIds] = useState<Record<string, boolean>>({});

  const now = new Date();
  const periodRange = useMemo(() => {
    if (periodPreset === "custom") {
      const start = customStartDate ? new Date(`${customStartDate}T00:00:00`) : null;
      const end = customEndDate ? new Date(`${customEndDate}T23:59:59.999`) : null;
      return { start, end };
    }

    const days = PRESET_DAYS[periodPreset];
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    return { start, end: now };
  }, [periodPreset, customStartDate, customEndDate, now]);

  const inRange = (value: Date | string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    if (periodRange.start && date < periodRange.start) return false;
    if (periodRange.end && date > periodRange.end) return false;
    return true;
  };

  const filtered = orders.filter((o) => {
    if (tab === "active" && !ACTIVE_STATUS.includes(o.status)) return false;
    if (tab === "done" && !DONE_STATUS.includes(o.status)) return false;
    return inRange(o.createdAt);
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
    if (busyWhatsappOrderIds[order.id]) return;
    if (!ev.isConfigured) {
      toast.error("WhatsApp da loja não conectado.");
      return;
    }
    if (!order.customer?.whatsapp) {
      toast.error("Cliente sem WhatsApp cadastrado.");
      return;
    }
    try {
      setBusyWhatsappOrderIds((prev) => ({ ...prev, [order.id]: true }));
      const { buffer, filename } = await documentsService.getPedidoPdf(order.id);
      const base64 = await arrayBufferToBase64Pdf(buffer);
      const ok = await ev.sendMedia(order.customer.whatsapp, {
        mediatype: "document",
        mimetype: "application/pdf",
        media: base64,
        fileName: filename,
        caption: `Recibo do pedido #${order.code}`,
      });
      if (ok) toast.success("Recibo enviado pelo WhatsApp.");
    } catch (e) {
      console.error(e);
      toast.error("Erro ao enviar recibo.");
    } finally {
      setBusyWhatsappOrderIds((prev) => ({ ...prev, [order.id]: false }));
    }
  };

  const handleDownloadPdf = async (order: Order) => {
    if (busyDownloadOrderIds[order.id]) return;
    try {
      setBusyDownloadOrderIds((prev) => ({ ...prev, [order.id]: true }));
      await downloadOrderReceiptPdf(order.id, store?.config?.templateOrderModel);
      toast.success(
        store?.config?.templateOrderModel === "reduced"
          ? "Comprovante aberto para impressão (80mm)."
          : "PDF baixado.",
      );
    } catch {
      toast.error("Erro ao baixar PDF.");
    } finally {
      setBusyDownloadOrderIds((prev) => ({ ...prev, [order.id]: false }));
    }
  };

  const handleOrderActionDownload = (order: Order) => {
    if (busyDownloadOrderIds[order.id]) return;
    void handleDownloadPdf(order);
  };

  const handleOrderActionWhatsapp = (order: Order) => {
    if (busyWhatsappOrderIds[order.id]) return;
    void handleSendOrderPdf(order);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl md:text-4xl font-normal tracking-tight">
            Pedidos
          </h2>
          <p className="text-sm text-muted-foreground">
            {filtered.length} pedidos no período ({orders.length} no total).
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
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${tab === k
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
            className="pl-8 h-10 rounded-full border-border/80"
          />
        </div>
        <select
          value={sellerFilterId}
          onChange={(event) => setSellerFilterId(event.target.value)}
          className="h-10 rounded-full border border-input bg-background px-4 text-sm max-w-[200px]"
          title="Filtrar por vendedor"
        >
          <option value="">Todos os vendedores</option>
          {teamUsers.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          value={periodPreset}
          onChange={(event) => setPeriodPreset(event.target.value as PeriodPreset)}
          className="h-10 rounded-full border border-input bg-background px-4 text-sm"
        >
          <option value="7d">Últimos 7 dias</option>
          <option value="15d">Últimos 15 dias</option>
          <option value="30d">Últimos 30 dias</option>
          <option value="90d">Últimos 90 dias</option>
          <option value="custom">Período manual</option>
        </select>
        {periodPreset === "custom" && (
          <>
            <Input
              type="date"
              value={customStartDate}
              onChange={(event) => setCustomStartDate(event.target.value)}
              className="h-10 w-[150px] rounded-full border-border/80"
            />
            <Input
              type="date"
              value={customEndDate}
              onChange={(event) => setCustomEndDate(event.target.value)}
              className="h-10 w-[150px] rounded-full border-border/80"
            />
          </>
        )}
      </div>

      <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
        <CrudDataTable
          data={filtered}
          schema={buildOrderTableSchema(onChangeStatus)}
          getRowId={(o) => o.id}
          getActions={(row) => [
            {
              label: busyDownloadOrderIds[row.id] ? "Gerando PDF..." : "PDF da nota",
              onClick: () => handleOrderActionDownload(row),
            },
            ...(ev.isConfigured
              ? [{
                label: busyWhatsappOrderIds[row.id]
                  ? "Enviando recibo no WhatsApp..."
                  : "Enviar recibo no WhatsApp",
                onClick: () => handleOrderActionWhatsapp(row),
              }]
              : []),
            ...(BLOCKED_EDIT_ORDERS.includes(row.status)
              ? []
              : [{ label: "Editar pedido", onClick: () => handleEditOrder(row.id) }]),
            ...(LOCKED_ORDERS.includes(row.status)
              ? []
              : [{ label: "Receber", onClick: () => handlePayment(row.id) }]),
            {
              label: "Excluir",
              destructive: true,
              onClick: () => handleDelete(row.id),
            },
          ]}
          emptyMessage="Nenhum pedido encontrado"
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
