import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useCustomer } from "@/hooks/use-customer";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import { customerTableActions, customerTableSchema } from "@/schemas/customer.table.schema";
import { formatCepDisplay, formatPhoneDisplay, formatWhatsappDisplay } from "@/lib/brazil-contact";
import { useStore } from "@/contexts/StoreContext";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { accountsReceivableInfoService, accountsReceivableService } from "@/service";
import { AccountsReceivable } from "@/types/accounts-receivable";
import { AccountsReceivableInfo } from "@/types/accounts-receivable-info";
import { formatBRL } from "@/lib/format";

export default function AdminClients() {
  const navigate = useNavigate();
  const { store } = useStore();
  const [accounts, setAccounts] = useState<AccountsReceivable[]>([]);
  const [installments, setInstallments] = useState<AccountsReceivableInfo[]>([]);
  const {
    customers,
    isLoading,
    searchParam,
    isOpen,
    editingId,
    form,

    setIsOpen,
    setEditingId,
    setSearchParam,

    fetchCustomers,
    handleInputChange,
    handlePhoneInputChange,
    handleWhatsappInputChange,
    handlePhoneBlur,
    handleZipBlur,
    handlePhoneIsWhatsappChange,
    handleOpenDialog,
    handleSave,
    handleDelete,
  } = useCustomer();

  const loadReceivableData = async () => {
    if (!store?.id) return;
    try {
      const [accRes, instRes] = await Promise.all([
        accountsReceivableService.findAccountsReceivables(store.id),
        accountsReceivableInfoService.findAccountsReceivableInfos(store.id),
      ]);
      setAccounts(accRes.data ?? []);
      setInstallments(instRes.data ?? []);
    } catch {
      // sem bloquear o fluxo de clientes
    }
  };

  useEffect(() => {
    void loadReceivableData();
  }, [store?.id]);

  const handleOpenInstallmentReceive = (item: AccountsReceivableInfo) => {
    navigate(`/admin/pedidos/recebimento?accountsReceivableInfoId=${item.id}`);
  };

  const selectedCustomerInstallments = useMemo(() => {
    if (!editingId) return [];
    const accIds = new Set(
      accounts.filter((a) => a.customer?.id === editingId).map((a) => a.id),
    );
    return installments.filter((i) => accIds.has(i.accounts_receivable?.id));
  }, [accounts, installments, editingId]);

  const selectedCustomerDebit = useMemo(
    () =>
      selectedCustomerInstallments
        .filter((i) => i.status !== "paid")
        .reduce((sum, i) => sum + Number(i.totalAmount ?? i.amount ?? 0), 0),
    [selectedCustomerInstallments],
  );

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl md:text-4xl font-normal tracking-tight">Clientes</h2>
          <p className="text-sm text-muted-foreground">{customers.length} clientes cadastrados.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-1.5" onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4" /> Novo cliente
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] gap-4 overflow-y-auto">
            <DialogHeader className="space-y-1 text-left border-b border-border/60 pb-4">
              <DialogTitle>{editingId ? "Editar cliente" : "Novo cliente"}</DialogTitle>
              {editingId ? (
                <p className="break-all font-mono text-[11px] tracking-tight text-muted-foreground">
                  ID <span className="tabular-nums">{editingId}</span>
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Cadastre os dados cadastrais. Contas aparecem após vínculos com carnês ou financeiro.
                </p>
              )}
            </DialogHeader>

            <Tabs defaultValue="dados" className="w-full space-y-4">
              <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-full border border-border/60 bg-muted/40 p-1">
                <TabsTrigger value="dados" className="rounded-full">
                  Cadastro
                </TabsTrigger>
                <TabsTrigger value="contas" className="rounded-full">
                  Financeiro · parcelas
                </TabsTrigger>
              </TabsList>

              <TabsContent value="dados" className="space-y-4 pb-6">
                {/* Identidade */}
                <section className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground font-sans">
                    Identidade
                  </h3>
                  <div className="space-y-2">
                    <Label htmlFor="adm-c-name">Nome completo *</Label>
                    <Input
                      id="adm-c-name"
                      name="name"
                      placeholder="João Silva"
                      value={form.name || ""}
                      onChange={handleInputChange}
                      className="h-10 rounded-xl border-border/70"
                    />
                  </div>
                  <Separator className="bg-border/50" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="adm-c-email">E-mail</Label>
                      <Input
                        id="adm-c-email"
                        type="email"
                        name="email"
                        placeholder="joao@email.com"
                        value={form.email || ""}
                        onChange={handleInputChange}
                        className="h-10 rounded-xl border-border/70"
                      />
                    </div>
                    <div className="rounded-xl border border-dashed border-border/60 bg-card/70 p-3 space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">Preferências da loja</p>
                      <div className="flex items-start gap-2.5">
                        <Checkbox
                          id="adm-customer-is-default-inline"
                          checked={form.isDefault || false}
                          onCheckedChange={(v) =>
                            handleInputChange({
                              target: { name: "isDefault", type: "checkbox", checked: v === true },
                            } as React.ChangeEvent<HTMLInputElement>)
                          }
                        />
                        <div>
                          <Label htmlFor="adm-customer-is-default-inline" className="text-sm cursor-pointer leading-tight">
                            Cliente padrão para vendas rápidas
                          </Label>
                          <p className="mt-1 text-[11px] text-muted-foreground leading-snug">
                            Priorizado no PDV quando a loja marca essa preferência nas configurações.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Comunicação */}
                <section className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground font-sans">
                    Comunicação
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="adm-c-phone">Celular *</Label>
                      <Input
                        id="adm-c-phone"
                        name="phone"
                        placeholder="(00) 0 0000-0000"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        value={formatPhoneDisplay(form.phone || "")}
                        onChange={handlePhoneInputChange}
                        onBlur={handlePhoneBlur}
                        className="h-10 rounded-xl border-border/70 font-mono text-[13px] tabular-nums"
                      />
                    </div>
                    <div className="rounded-xl border border-border/60 bg-background/80 p-3 flex items-center gap-2.5 self-end">
                      <Checkbox
                        id="adm-phone-wa"
                        checked={form.phoneIsWhatsapp || false}
                        onCheckedChange={(v) => handlePhoneIsWhatsappChange(v === true)}
                      />
                      <Label htmlFor="adm-phone-wa" className="text-sm font-normal cursor-pointer">
                        Este número também é WhatsApp
                      </Label>
                    </div>
                  </div>
                  {!form.phoneIsWhatsapp && (
                    <div className="space-y-2">
                      <Label htmlFor="adm-c-wa-sep">WhatsApp (separado)</Label>
                      <Input
                        id="adm-c-wa-sep"
                        name="whatsapp"
                        placeholder="(00) 0000-0000"
                        inputMode="numeric"
                        value={formatWhatsappDisplay(form.whatsapp || "")}
                        onChange={handleWhatsappInputChange}
                        className="h-10 rounded-xl border-border/70 font-mono text-[13px] tabular-nums"
                      />
                    </div>
                  )}
                </section>

                {/* Status + endereço */}
                <section className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground font-sans">
                    Status / endereço
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background/80 px-4 py-3">
                      <div className="flex items-center gap-2.5 justify-between">
                        <Label htmlFor="adm-customer-active" className="cursor-pointer">
                          Cliente ativo no catálogo
                        </Label>
                        <Checkbox
                          id="adm-customer-active"
                          checked={form.isActive !== false}
                          onCheckedChange={(v) =>
                            handleInputChange({
                              target: {
                                name: "isActive",
                                type: "checkbox",
                                checked: v === true,
                              },
                            } as React.ChangeEvent<HTMLInputElement>)
                          }
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="adm-customer-status">Classificação financeira</Label>
                      <select
                        id="adm-customer-status"
                        name="status"
                        value={form.status ?? "in_days"}
                        onChange={handleInputChange}
                        className="flex h-10 w-full rounded-full border border-border/70 bg-background px-4 text-sm"
                      >
                        <option value="in_days">Em dia</option>
                        <option value="in_debit">Em débito</option>
                      </select>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        Apenas marcação organizacional dos cadastros; integra com relatórios e alertas futuros.
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label htmlFor="adm-c-address">Endereço</Label>
                    <Input
                      id="adm-c-address"
                      name="address"
                      placeholder="Rua Principal, 123"
                      value={form.address || ""}
                      onChange={handleInputChange}
                      className="h-10 rounded-xl border-border/70"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-1 space-y-2">
                      <Label htmlFor="adm-c-cep">CEP</Label>
                      <Input
                        id="adm-c-cep"
                        name="zipCode"
                        placeholder="00000-000"
                        inputMode="numeric"
                        value={formatCepDisplay(form.zipCode || "")}
                        onChange={handleInputChange}
                        onBlur={handleZipBlur}
                        className="h-10 rounded-xl border-border/70 font-mono text-[12px]"
                      />
                    </div>
                    <div className="col-span-2 space-y-2">
                      <Label htmlFor="adm-c-neighborhood">Bairro</Label>
                      <Input
                        id="adm-c-neighborhood"
                        name="neighborhood"
                        placeholder="Centro"
                        value={form.neighborhood || ""}
                        onChange={handleInputChange}
                        className="h-10 rounded-xl border-border/70"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2 space-y-2">
                      <Label htmlFor="adm-c-city">Cidade</Label>
                      <Input
                        id="adm-c-city"
                        name="city"
                        placeholder="Fortaleza"
                        value={form.city || ""}
                        onChange={handleInputChange}
                        className="h-10 rounded-xl border-border/70"
                      />
                    </div>
                    <div className="col-span-1 space-y-2">
                      <Label htmlFor="adm-c-state">UF</Label>
                      <Input
                        id="adm-c-state"
                        name="state"
                        placeholder="CE"
                        maxLength={2}
                        value={form.state || ""}
                        onChange={handleInputChange}
                        className="h-10 rounded-xl border-border/70 uppercase font-mono text-center"
                      />
                    </div>
                  </div>
                </section>
              </TabsContent>

              <TabsContent value="contas" className="space-y-3 pb-6">
                <div className="rounded-2xl border border-border/60 bg-muted/25 p-4 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Débito em aberto (est.)</div>
                    <div className="font-mono text-xl font-semibold tabular-nums tracking-tight text-foreground">
                      {formatBRL(selectedCustomerDebit)}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-2 max-w-sm leading-relaxed">
                      Valores vindos das parcelas vinculadas a carnês criados pelo financeiro para este cliente.
                    </p>
                  </div>
                </div>
                <div className="max-h-[min(340px,calc(90vh-16rem))] space-y-2 overflow-y-auto pr-1">
                  {selectedCustomerInstallments.map((item) => (
                    <div key={item.id} className="rounded-xl border border-border/70 bg-card/85 p-3 text-sm backdrop-blur-sm">
                      <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                        <div className="min-w-0">
                          <span className="font-mono tabular-nums text-xs font-medium text-muted-foreground">
                            #{item.installment}
                          </span>
                          <span className="ml-2 text-sm font-semibold">
                            · {item.status === "paid"
                              ? "Recebida"
                              : item.status === "overdue"
                                ? "Em atraso"
                                : "Pendente"}
                          </span>
                          <div className="mt-2 space-y-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                            <div>
                              Vencto {" "}{new Date(item.dueDate).toLocaleDateString("pt-BR")}
                            </div>
                            <div className="text-foreground">{formatBRL(Number(item.totalAmount ?? item.amount ?? 0))}</div>
                          </div>
                        </div>
                        <div className="shrink-0 pt-3 sm:pt-0 flex sm:justify-end">
                          <Button
                            size="sm"
                            className="rounded-full"
                            variant={item.status === "paid" ? "secondary" : "default"}
                            disabled={item.status === "paid"}
                            onClick={() => handleOpenInstallmentReceive(item)}
                          >
                            {item.status === "paid"
                              ? "Recebida"
                              : "Ir para recebimento"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {selectedCustomerInstallments.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
                      Nenhuma conta a receber para este cliente.
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex gap-2 justify-end border-t border-border/60 pt-4 sticky bottom-0 bg-card pb-2 -mb-4">
              <DialogClose asChild>
                <Button variant="outline">Cancelar</Button>
              </DialogClose>
              <Button onClick={handleSave}>
                {editingId ? "Atualizar" : "Criar"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative ml-auto w-full min-w-[200px] max-w-md flex-1 sm:flex-initial sm:max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchParam}
            onChange={(e) => setSearchParam(e.target.value)}
            placeholder="Buscar por nome, telefone ou email"
            className="pl-8 h-10 rounded-full border-border/80 bg-card"
          />
        </div>
      </div>

      <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
        <CrudDataTable
          data={customers}
          schema={customerTableSchema}
          getRowId={(c) => c.id}
          getActions={customerTableActions(
            (id) => handleOpenDialog(id),
            (id) => handleDelete(id),
          )}
          emptyMessage="Nenhum cliente encontrado"
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
