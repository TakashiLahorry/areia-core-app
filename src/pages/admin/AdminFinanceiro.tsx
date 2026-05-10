import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/contexts/StoreContext";
import { useNavigate } from "react-router-dom";
import { useLicense } from "@/contexts/LicenseContext";
import {
  accountsReceivableInfoService,
  accountsReceivableService,
  customerService,
} from "@/service";
import { AccountsReceivable } from "@/types/accounts-receivable";
import { AccountsReceivableInfo } from "@/types/accounts-receivable-info";
import type { Customer } from "@/types/customer";
import { formatBRL } from "@/lib/format";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { openPdfFromBase64 } from "@/lib/pdf-from-base64";
import { getUserFacingApiMessage } from "@/lib/api-error";

function resolveInstallmentAccountId(item: AccountsReceivableInfo): string | undefined {
  const normalized = item.accounts_receivable?.id;
  if (normalized) return normalized;
  const raw = item as unknown as {
    accountsReceivable?: { id?: string } | string;
    accounts_receivable?: { id?: string } | string;
  };
  if (typeof raw.accountsReceivable === "string") return raw.accountsReceivable;
  if (raw.accountsReceivable?.id) return raw.accountsReceivable.id;
  if (typeof raw.accounts_receivable === "string") return raw.accounts_receivable;
  return raw.accounts_receivable?.id;
}

function buildInstallmentsFromAccounts(accounts: AccountsReceivable[]): AccountsReceivableInfo[] {
  return accounts.flatMap((account) => {
    const rawAccount = account as unknown as {
      accounts_receivable_info?: Array<Omit<AccountsReceivableInfo, "accounts_receivable">>;
    };
    const items = rawAccount.accounts_receivable_info ?? [];
    return items.map((item) => ({
      ...item,
      accounts_receivable: { id: account.id } as AccountsReceivable,
    }));
  });
}

function mergeInstallments(
  fromInfos: AccountsReceivableInfo[],
  fromAccounts: AccountsReceivableInfo[],
): AccountsReceivableInfo[] {
  const map = new Map<string, AccountsReceivableInfo>();
  for (const item of [...fromInfos, ...fromAccounts]) {
    map.set(item.id, item);
  }
  return [...map.values()];
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(d: Date, days: number): Date {
  const n = new Date(d);
  n.setDate(n.getDate() + days);
  return n;
}

type ParcelScope = "open_only" | "all";
type DuePreset = "any" | "overdue" | "next_7" | "next_30" | "range";

function installmentMatchesDue(
  item: AccountsReceivableInfo,
  preset: DuePreset,
  rangeStart: string,
  rangeEnd: string,
  parcelScope: ParcelScope,
): boolean {
  if (parcelScope === "open_only" && item.status === "paid") {
    return false;
  }

  const due = new Date(item.dueDate);
  if (Number.isNaN(due.getTime())) return false;

  const today = startOfToday();
  due.setHours(0, 0, 0, 0);

  if (preset === "any") return true;

  if (preset === "overdue") {
    return item.status !== "paid" && due < today;
  }

  if (preset === "next_7") {
    const until = addDays(today, 8);
    return item.status !== "paid" && due >= today && due < until;
  }

  if (preset === "next_30") {
    const until = addDays(today, 31);
    return item.status !== "paid" && due >= today && due < until;
  }

  if (preset === "range") {
    const rs = rangeStart ? new Date(`${rangeStart}T00:00:00`) : null;
    const re = rangeEnd ? new Date(`${rangeEnd}T23:59:59.999`) : null;
    if (rs && due < rs) return false;
    if (re && due > re) return false;
    if (parcelScope === "open_only" && item.status === "paid") return false;
    return true;
  }

  return true;
}

export default function AdminFinanceiro() {
  const navigate = useNavigate();
  const { store } = useStore();
  const { hasFeature } = useLicense();
  const financialEnabled = hasFeature("financial");
  const [loading, setLoading] = useState(false);
  const [bookletLoadingId, setBookletLoadingId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<AccountsReceivable[]>([]);
  const [installments, setInstallments] = useState<AccountsReceivableInfo[]>([]);
  const [expandedAccounts, setExpandedAccounts] = useState<Record<string, boolean>>({});
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerFilterId, setCustomerFilterId] = useState<string>("__all");
  const [parcelScope, setParcelScope] = useState<ParcelScope>("open_only");
  const [duePreset, setDuePreset] = useState<DuePreset>("any");
  const [dueRangeStart, setDueRangeStart] = useState("");
  const [dueRangeEnd, setDueRangeEnd] = useState("");

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleAccount, setRescheduleAccount] = useState<AccountsReceivable | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AccountsReceivable | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [bookletOfferBase64, setBookletOfferBase64] = useState<string | null>(null);

  const loadFinanceData = async (storeId: string, isCancelled?: () => boolean) => {
    setLoading(true);
    try {
      const [accRes, instRes] = await Promise.all([
        accountsReceivableService.findAccountsReceivables(storeId),
        accountsReceivableInfoService.findAccountsReceivableInfos(storeId),
      ]);
      if (isCancelled?.()) return;
      const nextAccounts = accRes.data ?? [];
      const fromInfos = instRes.data ?? [];
      const fromAccounts = buildInstallmentsFromAccounts(nextAccounts);
      setAccounts(nextAccounts);
      setInstallments(mergeInstallments(fromInfos, fromAccounts));
    } finally {
      if (!isCancelled?.()) setLoading(false);
    }
  };

  useEffect(() => {
    if (!financialEnabled || !store?.id) return;
    let cancelled = false;
    void customerService
      .findCustomers(store.id)
      .then((res) => {
        if (!cancelled) setCustomers(res.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setCustomers([]);
      });
    return () => {
      cancelled = true;
    };
  }, [store?.id, financialEnabled]);

  useEffect(() => {
    if (!financialEnabled) return;
    if (!store?.id) return;
    let cancelled = false;
    void loadFinanceData(store.id, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [store?.id, financialEnabled]);

  const handleOpenInstallmentReceive = (item: AccountsReceivableInfo) => {
    navigate(`/admin/pedidos/recebimento?accountsReceivableInfoId=${item.id}`);
  };

  const handleConfirmReschedule = async () => {
    if (!store?.id || !rescheduleAccount?.id || !rescheduleDate.trim()) return;
    setRescheduleLoading(true);
    try {
      const res = await accountsReceivableService.reschedulePendingInstallments(
        rescheduleAccount.id,
        { firstDueDate: rescheduleDate.trim() },
      );
      toast.success("Parcelas em aberto reagendadas.");
      setRescheduleOpen(false);
      setRescheduleAccount(null);
      await loadFinanceData(store.id);
      const b64 = res.data?.paymentBookletPdfBase64;
      if (b64) setBookletOfferBase64(b64);
    } catch (e) {
      toast.error(getUserFacingApiMessage(e));
    } finally {
      setRescheduleLoading(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!store?.id || !deleteTarget?.id) return;
    setDeleteLoading(true);
    try {
      await accountsReceivableService.deleteAccountsReceivable(deleteTarget.id);
      toast.success("Conta a receber excluída.");
      setDeleteOpen(false);
      setDeleteTarget(null);
      await loadFinanceData(store.id);
    } catch (e) {
      toast.error(getUserFacingApiMessage(e));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleOpenBooklet = async (account: AccountsReceivable) => {
    setBookletLoadingId(account.id);
    try {
      const { buffer } = await accountsReceivableService.getBookletPdf(account.id);
      const blob = new Blob([buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível gerar o carnê.");
    } finally {
      setBookletLoadingId(null);
    }
  };

  const installmentsByAccount = useMemo(() => {
    return installments.reduce<Record<string, AccountsReceivableInfo[]>>((acc, item) => {
      const accountId = resolveInstallmentAccountId(item);
      if (!accountId) return acc;
      if (!acc[accountId]) acc[accountId] = [];
      acc[accountId].push(item);
      return acc;
    }, {});
  }, [installments]);

  const openRescheduleModal = (account: AccountsReceivable) => {
    const raw = installmentsByAccount[account.id] ?? [];
    const openRows = raw
      .filter((i) => i.status !== "paid")
      .sort((a, b) => Number(a.installment) - Number(b.installment));
    const firstDue = openRows[0]?.dueDate
      ? new Date(openRows[0].dueDate).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    setRescheduleDate(firstDue);
    setRescheduleAccount(account);
    setRescheduleOpen(true);
  };

  const installmentPassesFilters = useMemo(() => {
    return (item: AccountsReceivableInfo): boolean =>
      installmentMatchesDue(item, duePreset, dueRangeStart, dueRangeEnd, parcelScope);
  }, [duePreset, dueRangeStart, dueRangeEnd, parcelScope]);

  const filteredAccounts = useMemo(() => {
    return accounts.filter((account) => {
      if (customerFilterId !== "__all" && account.customer?.id !== customerFilterId) {
        return false;
      }
      const raw = installmentsByAccount[account.id] ?? [];
      const matchingCount = raw.filter(installmentPassesFilters).length;
      return matchingCount > 0;
    });
  }, [accounts, customerFilterId, installmentsByAccount, installmentPassesFilters]);

  const totalPendingGlobal = useMemo(
    () =>
      installments
        .filter((i) => i.status !== "paid")
        .reduce((sum, i) => sum + Number(i.totalAmount ?? i.amount ?? 0), 0),
    [installments],
  );

  const filteredPendingSum = useMemo(() => {
    let sum = 0;
    for (const account of filteredAccounts) {
      const rows = installmentsByAccount[account.id] ?? [];
      for (const item of rows) {
        if (item.status !== "paid" && installmentPassesFilters(item)) {
          sum += Number(item.totalAmount ?? item.amount ?? 0);
        }
      }
    }
    return sum;
  }, [filteredAccounts, installmentsByAccount, installmentPassesFilters]);

  const toggleAccountExpanded = (accountId: string) => {
    setExpandedAccounts((prev) => ({ ...prev, [accountId]: !prev[accountId] }));
  };

  const sortInstallments = (list: AccountsReceivableInfo[]) =>
    [...list].sort((a, b) => {
      const installmentDiff = Number(a.installment ?? 0) - Number(b.installment ?? 0);
      if (installmentDiff !== 0) return installmentDiff;
      const dueA = new Date(a.dueDate).getTime();
      const dueB = new Date(b.dueDate).getTime();
      return dueA - dueB;
    });

  const customerOptions = useMemo(() => {
    if (customers.length > 0) {
      return [...customers].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "pt-BR"));
    }
    const fromAccounts = accounts
      .map((a) => a.customer)
      .filter((c): c is Customer => Boolean(c?.id));
    const map = new Map(fromAccounts.map((c) => [c.id, c]));
    return [...map.values()].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "pt-BR"));
  }, [customers, accounts]);

  if (!financialEnabled) {
    return (
      <div className="space-y-5 w-full max-w-3xl">
        <div>
          <h2 className="font-sans text-3xl md:text-[2rem] font-bold tracking-tight">Financeiro</h2>
          <p className="text-sm text-muted-foreground">Módulo bloqueado no plano atual.</p>
        </div>
        <div className="rounded-bento border border-warning/30 bg-warning/10 p-5 space-y-2 shadow-card">
          <h3 className="font-sans font-semibold text-warning">Recurso indisponível no seu plano</h3>
          <p className="text-sm text-warning/90">
            Para gerir contas a receber, parcelas e carnês, faça upgrade para um plano com a feature financeira habilitada.
          </p>
          <Button type="button" variant="outline" onClick={() => navigate("/admin/configuracoes")}>
            Ver opções de melhoria de plano
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 w-full">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full border border-coral/35 bg-coral/5 px-3 py-1 text-xs font-medium text-coral font-sans">
          <span className="h-1.5 w-1.5 rounded-full bg-coral animate-pulse" />
          Visão financeira
        </span>
        <h2 className="mt-3 font-sans text-3xl md:text-[2rem] font-bold tracking-tight">Financeiro</h2>
        <p className="text-sm text-muted-foreground">
          Gestão de contas a receber, parcelas e carnês — filtre parcelas por vencimento e por cliente.
        </p>
      </div>

      <div className="rounded-bento border border-border/60 bg-card p-4 md:p-5 shadow-card space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5 lg:col-span-2">
            <Label htmlFor="fin-customer">Cliente</Label>
            <select
              id="fin-customer"
              value={customerFilterId}
              onChange={(e) => setCustomerFilterId(e.target.value)}
              className="flex h-10 w-full rounded-full border border-border/70 bg-background px-4 font-sans text-sm"
            >
              <option value="__all">Todos os clientes</option>
              {customerOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name ?? c.id}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fin-parcels">Situação</Label>
            <select
              id="fin-parcels"
              value={parcelScope}
              onChange={(e) => setParcelScope(e.target.value as ParcelScope)}
              className="flex h-10 w-full rounded-full border border-border/70 bg-background px-4 font-sans text-sm"
            >
              <option value="open_only">Só parcelas em aberto</option>
              <option value="all">Todas (inclui pagas)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fin-due">Vencimento</Label>
            <select
              id="fin-due"
              value={duePreset}
              onChange={(e) => setDuePreset(e.target.value as DuePreset)}
              className="flex h-10 w-full rounded-full border border-border/70 bg-background px-4 font-sans text-sm"
            >
              <option value="any">Qualquer data</option>
              <option value="overdue">Em atraso</option>
              <option value="next_7">A vencer até 7 dias</option>
              <option value="next_30">A vencer até 30 dias</option>
              <option value="range">Por período (vencimento)</option>
            </select>
          </div>
          <div className="flex items-end lg:justify-end">
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full rounded-full sm:w-auto shrink-0"
              onClick={() => {
                setCustomerFilterId("__all");
                setParcelScope("open_only");
                setDuePreset("any");
                setDueRangeStart("");
                setDueRangeEnd("");
              }}
              disabled={loading}
            >
              Limpar filtros
            </Button>
          </div>
        </div>

        {duePreset === "range" && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="fin-due-start">Vencimento de</Label>
              <input
                id="fin-due-start"
                type="date"
                value={dueRangeStart}
                onChange={(e) => setDueRangeStart(e.target.value)}
                className="flex h-10 w-full rounded-full border border-border/70 bg-background px-4 font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fin-due-end">Vencimento até</Label>
              <input
                id="fin-due-end"
                type="date"
                value={dueRangeEnd}
                onChange={(e) => setDueRangeEnd(e.target.value)}
                className="flex h-10 w-full rounded-full border border-border/70 bg-background px-4 font-mono text-sm"
              />
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm font-sans border-t border-border/60 pt-4">
          <div>
            <div className="text-muted-foreground text-xs uppercase tracking-wide">Contas (filtro)</div>
            <div className="font-semibold">{filteredAccounts.length}</div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs uppercase tracking-wide">Contas · total na loja</div>
            <div className="font-semibold tabular-nums">{accounts.length}</div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs uppercase tracking-wide">Saldo pendente (filtro)</div>
            <div className="font-mono text-base font-semibold tabular-nums">{formatBRL(filteredPendingSum)}</div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs uppercase tracking-wide">Saldo pendente · loja</div>
            <div className="font-mono text-base font-semibold tabular-nums text-muted-foreground">
              {formatBRL(totalPendingGlobal)}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-bento border border-border/60 bg-card p-4 shadow-card">
        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm font-sans">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando...
          </div>
        ) : (
          <div className="space-y-2">
            {filteredAccounts.map((account) => {
              const rawInstallments = installmentsByAccount[account.id] ?? [];
              const visibleInstallments = sortInstallments(
                rawInstallments.filter((item) => installmentPassesFilters(item)),
              );
              const accountPendingCount = visibleInstallments.filter((i) => i.status !== "paid").length;
              const isExpanded = !!expandedAccounts[account.id];

              return (
                <div key={account.id} className="rounded-2xl border border-border/70 text-sm overflow-hidden shadow-sm font-sans">
                  <button
                    type="button"
                    className="w-full px-4 py-3.5 text-left hover:bg-muted/30 transition-colors"
                    onClick={() => toggleAccountExpanded(account.id)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold leading-tight truncate text-base tracking-tight">
                          {account.customer?.name ?? "Cliente não informado"}
                        </div>
                        <div className="text-muted-foreground text-xs leading-tight mt-1 flex flex-wrap gap-x-3 gap-y-1">
                          <span>
                            Pedido{" "}
                            <span className="font-mono tabular-nums">{account.order?.code ?? "—"}</span>
                          </span>
                          <span>
                            Parcelas neste filtro:{" "}
                            <span className="font-mono tabular-nums">{visibleInstallments.length}</span>
                          </span>
                          <span>
                            Pendente(s):{" "}
                            <span className="font-mono tabular-nums">{accountPendingCount}</span>
                          </span>
                        </div>
                        <div className="text-muted-foreground text-xs mt-1">
                          Total{" "}
                          <span className="font-mono font-medium text-foreground tabular-nums">
                            {formatBRL(Number(account.totalAmount ?? 0))}
                          </span>
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-border/70 px-3 py-3 space-y-2 bg-muted/10">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 px-3 text-xs rounded-full"
                          disabled={bookletLoadingId === account.id}
                          onClick={() => void handleOpenBooklet(account)}
                        >
                          {bookletLoadingId === account.id ? "Gerando carnê..." : "Ver carnê (PDF)"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="h-8 px-3 text-xs rounded-full"
                          onClick={() => openRescheduleModal(account)}
                        >
                          Reagendar parcelas abertas
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          className="h-8 px-3 text-xs rounded-full bg-destructive/10 text-destructive hover:bg-destructive/15 border border-destructive/25"
                          onClick={() => {
                            setDeleteTarget(account);
                            setDeleteOpen(true);
                          }}
                        >
                          Excluir conta
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {visibleInstallments.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl border border-border/70 px-3 py-2.5 bg-card/80 backdrop-blur-sm"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div className="min-w-0 space-y-0.5">
                                <div className="font-semibold text-xs leading-tight">
                                  Parcela <span className="font-mono tabular-nums">{item.installment}</span>
                                  {" · "}
                                  {item.status === "paid"
                                    ? "Paga"
                                    : item.status === "overdue"
                                      ? "Em atraso"
                                      : "Pendente"}
                                </div>
                                <div className="text-muted-foreground text-xs">
                                  Venc.{" "}
                                  <span className="font-mono tabular-nums">
                                    {new Date(item.dueDate).toLocaleDateString("pt-BR")}
                                  </span>
                                  {" · "}
                                  Valor{" "}
                                  <span className="font-mono tabular-nums">
                                    {formatBRL(Number(item.totalAmount ?? item.amount ?? 0))}
                                  </span>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                className="h-8 px-3 text-xs shrink-0 rounded-full"
                                variant={item.status === "paid" ? "secondary" : "default"}
                                disabled={item.status === "paid"}
                                onClick={() => handleOpenInstallmentReceive(item)}
                              >
                                {item.status === "paid" ? "Recebida" : "Receber"}
                              </Button>
                            </div>
                          </div>
                        ))}
                        {visibleInstallments.length === 0 && (
                          <div className="text-sm text-muted-foreground px-1 py-2">
                            Nenhuma parcela com os filtros atuais nesta conta.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {filteredAccounts.length === 0 && (
              <div className="text-sm text-muted-foreground px-2 py-10 text-center border border-dashed border-border/60 rounded-2xl">
                Nenhuma conta com parcelas neste conjunto de filtros.
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reagendar parcelas em aberto</DialogTitle>
            <DialogDescription>
              Informe a data do primeiro vencimento das parcelas ainda não pagas. Intervalo entre parcelas segue o
              plano de pagamento. Parcelas já recebidas não são alteradas.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="fin-reschedule-date">Nova data do 1º vencimento</Label>
            <input
              id="fin-reschedule-date"
              type="date"
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="flex h-10 w-full rounded-md border border-border bg-background px-3 font-mono text-sm"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setRescheduleOpen(false)} disabled={rescheduleLoading}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void handleConfirmReschedule()} disabled={rescheduleLoading}>
              {rescheduleLoading ? "Gerando..." : "Confirmar reagendamento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir conta a receber?</AlertDialogTitle>
            <AlertDialogDescription>
              Todas as parcelas em aberto serão removidas. Se houver parcela já recebida, a exclusão é bloqueada.
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteLoading}
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmDeleteAccount();
              }}
            >
              {deleteLoading ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={bookletOfferBase64 !== null} onOpenChange={(o) => !o && setBookletOfferBase64(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Abrir carnê em PDF?</AlertDialogTitle>
            <AlertDialogDescription>
              O reagendamento gerou um novo carnê. Deseja abrir o arquivo agora no navegador?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Agora não</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (bookletOfferBase64) openPdfFromBase64(bookletOfferBase64);
                setBookletOfferBase64(null);
              }}
            >
              Abrir PDF
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
