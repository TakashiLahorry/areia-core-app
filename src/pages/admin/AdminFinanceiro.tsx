import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/contexts/StoreContext";
import { useNavigate } from "react-router-dom";
import { useLicense } from "@/contexts/LicenseContext";
import { accountsReceivableInfoService, accountsReceivableService } from "@/service";
import { AccountsReceivable } from "@/types/accounts-receivable";
import { AccountsReceivableInfo } from "@/types/accounts-receivable-info";
import { formatBRL } from "@/lib/format";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { toast } from "sonner";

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

  const totalPending = useMemo(
    () =>
      installments
        .filter((i) => i.status !== "paid")
        .reduce((sum, i) => sum + Number(i.totalAmount ?? i.amount ?? 0), 0),
    [installments],
  );

  const installmentsByAccount = useMemo(() => {
    return installments.reduce<Record<string, AccountsReceivableInfo[]>>((acc, item) => {
      const accountId = resolveInstallmentAccountId(item);
      if (!accountId) return acc;
      if (!acc[accountId]) acc[accountId] = [];
      acc[accountId].push(item);
      return acc;
    }, {});
  }, [installments]);

  const toggleAccountExpanded = (accountId: string) => {
    setExpandedAccounts((prev) => ({ ...prev, [accountId]: !prev[accountId] }));
  };

  if (!financialEnabled) {
    return (
      <div className="space-y-5 w-full max-w-3xl">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Financeiro</h2>
          <p className="text-sm text-muted-foreground">Módulo bloqueado no plano atual.</p>
        </div>
        <div className="rounded-xl border border-warning/30 bg-warning/10 p-5 space-y-2">
          <h3 className="font-semibold text-warning">Recurso indisponível no seu plano</h3>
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
        <h2 className="font-display text-2xl font-bold tracking-tight">Financeiro</h2>
        <p className="text-sm text-muted-foreground">
          Gestão de contas a receber, parcelas e geração de carnês.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-3">
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">Contas a receber</div>
            <div className="font-semibold">{accounts.length}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Parcelas</div>
            <div className="font-semibold">{installments.length}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Saldo pendente</div>
            <div className="font-semibold">{formatBRL(totalPending)}</div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando...
          </div>
        ) : (
          <div className="space-y-1.5">
            {accounts.map((account) => {
              const accountInstallments = [...(installmentsByAccount[account.id] ?? [])].sort((a, b) => {
                const installmentDiff = Number(a.installment ?? 0) - Number(b.installment ?? 0);
                if (installmentDiff !== 0) return installmentDiff;
                const dueA = new Date(a.dueDate).getTime();
                const dueB = new Date(b.dueDate).getTime();
                return dueA - dueB;
              });
              const accountPending = accountInstallments.filter((item) => item.status !== "paid").length;
              const isExpanded = !!expandedAccounts[account.id];

              return (
                <div key={account.id} className="rounded-lg border border-border text-sm">
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left hover:bg-muted/30 transition-colors"
                    onClick={() => toggleAccountExpanded(account.id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium leading-tight truncate">{account.customer?.name ?? "Cliente não informado"}</div>
                        <div className="text-muted-foreground text-xs leading-tight">
                          Pedido {account.order?.code ?? "—"} · {account.installments} parcela(s)
                        </div>
                        <div className="text-muted-foreground text-xs leading-tight">
                          Total {formatBRL(Number(account.totalAmount ?? 0))} · {accountPending} pendente(s)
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
                    <div className="border-t border-border px-3 py-2 space-y-2">
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 px-2.5 text-xs"
                          disabled={bookletLoadingId === account.id}
                          onClick={() => void handleOpenBooklet(account)}
                        >
                          {bookletLoadingId === account.id ? "Gerando carnê..." : "Ver carnê (PDF)"}
                        </Button>
                      </div>

                      <div className="space-y-1.5">
                        {accountInstallments.map((item) => (
                          <div key={item.id} className="rounded-md border border-border px-2.5 py-2">
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-medium text-xs leading-tight">
                                  Parcela {item.installment} · {item.status === "paid" ? "Paga" : item.status === "overdue" ? "Em atraso" : "Pendente"}
                                </div>
                                <div className="text-muted-foreground text-xs leading-tight">
                                  Vencimento {new Date(item.dueDate).toLocaleDateString("pt-BR")}
                                </div>
                                <div className="text-muted-foreground text-xs leading-tight">
                                  Valor {formatBRL(Number(item.totalAmount ?? item.amount ?? 0))}
                                </div>
                              </div>
                              <Button
                                size="sm"
                                className="h-8 px-2.5 text-xs shrink-0"
                                variant={item.status === "paid" ? "secondary" : "default"}
                                disabled={item.status === "paid"}
                                onClick={() => handleOpenInstallmentReceive(item)}
                              >
                                {item.status === "paid" ? "Recebida" : "Receber"}
                              </Button>
                            </div>
                          </div>
                        ))}
                        {accountInstallments.length === 0 && (
                          <div className="text-sm text-muted-foreground">Nenhuma parcela encontrada para esta conta.</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {accounts.length === 0 && (
              <div className="text-sm text-muted-foreground">Nenhuma conta a receber cadastrada.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
