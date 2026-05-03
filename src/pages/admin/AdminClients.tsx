import { Plus, Search, MoreVertical, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog";
import { useCustomer } from "@/hooks/use-customer";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import { customerTableActions, customerTableSchema } from "@/schemas/customer.table.schema";

export default function AdminClients() {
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
    handleOpenDialog,
    handleSave,
    handleDelete
  } = useCustomer();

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

            <div className="space-y-4">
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
                <div>
                  <label className="block text-sm font-medium mb-1.5">Celular *</label>
                  <Input
                    name="phone"
                    placeholder="(85) 99999-9999"
                    value={form.phone || ""}
                    onChange={handleInputChange}
                    className="h-10"
                  />
                </div>

                <div className="flex items-center gap-2 mt-6">
                  <input
                    type="checkbox"
                    name="phoneIsWhatsapp"
                    checked={form.phoneIsWhatsapp || false}
                    onChange={handleInputChange}
                  />
                  <label className="text-sm">É WhatsApp</label>
                </div>
              </div>

              {!form.phoneIsWhatsapp && (
                <div>
                  <label className="block text-sm font-medium mb-1.5">WhatsApp</label>
                  <Input
                    name="whatsapp"
                    placeholder="(85) 99999-9999"
                    value={form.whatsapp || ""}
                    onChange={handleInputChange}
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
                    value={form.zipCode || ""}
                    onChange={handleInputChange}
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
            </div>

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
