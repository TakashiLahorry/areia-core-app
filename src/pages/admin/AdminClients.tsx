import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog";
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
          <h2 className="font-display text-2xl font-bold tracking-tight">Clientes</h2>
          <p className="text-sm text-muted-foreground">{customers.length} clientes cadastrados.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-1.5" onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4" /> Novo cliente
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Editar cliente" : "Novo cliente"}
              </DialogTitle>
            </DialogHeader>

            <Tabs defaultValue="dados" className="space-y-4">
              <TabsList>
                <TabsTrigger value="dados">Dados</TabsTrigger>
                <TabsTrigger value="contas">Contas a receber</TabsTrigger>
              </TabsList>

              <TabsContent value="dados" className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Nome completo *</label>
                <Input
                  name="name"
                  placeholder="João Silva"
                  value={form.name || ""}
                  onChange={handleInputChange}
                  className="h-10"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-2 border-t border-border">
                <input
                  type="checkbox"
                  name="isDefault"
                  id="isDefault"
                  checked={form.isDefault || false}
                  onChange={handleInputChange}
                  className="rounded border-border"
                />
                <label htmlFor="isDefault" className="text-sm font-medium cursor-pointer">
                  Cliente padrão
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2.5">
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
                  <Label htmlFor="adm-customer-active" className="text-sm font-normal cursor-pointer">
                    Cliente ativo
                  </Label>
                </div>
                <div>
                  <Label htmlFor="adm-customer-status" className="block text-sm font-medium mb-1.5">
                    Status financeiro
                  </Label>
                  <select
                    id="adm-customer-status"
                    name="status"
                    value={form.status ?? "in_days"}
                    onChange={handleInputChange}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="in_days">Em dia</option>
                    <option value="in_debit">Em débito</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="block text-sm font-medium mb-1.5">Celular *</Label>
                  <Input
                    name="phone"
                    placeholder="(00) 0 0000-0000"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={formatPhoneDisplay(form.phone || "")}
                    onChange={handlePhoneInputChange}
                    onBlur={handlePhoneBlur}
                    className="h-10"
                  />
                </div>

                <div className="flex items-end gap-2 pb-2">
                  <Checkbox
                    id="adm-phone-wa"
                    checked={form.phoneIsWhatsapp || false}
                    onCheckedChange={(v) => handlePhoneIsWhatsappChange(v === true)}
                  />
                  <Label htmlFor="adm-phone-wa" className="text-sm font-normal cursor-pointer">
                    É WhatsApp
                  </Label>
                </div>
              </div>

              {!form.phoneIsWhatsapp && (
                <div>
                  <Label className="block text-sm font-medium mb-1.5">WhatsApp</Label>
                  <Input
                    name="whatsapp"
                    placeholder="(00) 0000-0000"
                    inputMode="numeric"
                    value={formatWhatsappDisplay(form.whatsapp || "")}
                    onChange={handleWhatsappInputChange}
                    className="h-10"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1.5">Email</label>
                <Input
                  type="email"
                  name="email"
                  placeholder="joao@email.com"
                  value={form.email || ""}
                  onChange={handleInputChange}
                  className="h-10"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Endereço</label>
                <Input
                  name="address"
                  placeholder="Rua Principal, 123"
                  value={form.address || ""}
                  onChange={handleInputChange}
                  className="h-10"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-sm font-medium mb-1.5">CEP</label>
                  <Input
                    name="zipCode"
                    placeholder="00000-000"
                    inputMode="numeric"
                    value={formatCepDisplay(form.zipCode || "")}
                    onChange={handleInputChange}
                    onBlur={handleZipBlur}
                    className="h-10"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium mb-1.5">Bairro</label>
                  <Input
                    name="neighborhood"
                    placeholder="Centro"
                    value={form.neighborhood || ""}
                    onChange={handleInputChange}
                    className="h-10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium mb-1.5">Cidade</label>
                  <Input
                    name="city"
                    placeholder="Fortaleza"
                    value={form.city || ""}
                    onChange={handleInputChange}
                    className="h-10"
                  />
                </div>

                <div className="col-span-1">
                  <label className="block text-sm font-medium mb-1.5">Estado</label>
                  <Input
                    name="state"
                    placeholder="CE"
                    maxLength={2}
                    value={form.state || ""}
                    onChange={handleInputChange}
                    className="h-10"
                  />
                </div>
              </div>
              </TabsContent>

              <TabsContent value="contas" className="space-y-3">
                <div className="rounded-lg border border-border p-3 text-sm">
                  <div className="text-muted-foreground">Total de débitos</div>
                  <div className="text-lg font-semibold">{formatBRL(selectedCustomerDebit)}</div>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {selectedCustomerInstallments.map((item) => (
                    <div key={item.id} className="rounded-lg border border-border p-3 text-sm">
                      <div className="font-medium">
                        Parcela {item.installment} · {item.status === "paid" ? "Recebida" : item.status === "overdue" ? "Em atraso" : "Pendente"}
                      </div>
                      <div className="text-muted-foreground">
                        Vencimento {new Date(item.dueDate).toLocaleDateString("pt-BR")}
                      </div>
                      <div className="text-muted-foreground">
                        Valor {formatBRL(Number(item.totalAmount ?? item.amount ?? 0))}
                      </div>
                      <div className="pt-2">
                        <Button
                          size="sm"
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
                  ))}
                  {selectedCustomerInstallments.length === 0 && (
                    <div className="text-sm text-muted-foreground">
                      Nenhuma conta a receber para este cliente.
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex gap-2 justify-end pt-2">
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

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-3 border-b border-border">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchParam}
              onChange={(e) => setSearchParam(e.target.value)}
              placeholder="Buscar por nome, telefone ou email"
              className="pl-8 h-9"
            />
          </div>
        </div>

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
