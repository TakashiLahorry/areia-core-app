import { useState } from "react";
import { Plus, Search, MoreVertical, Edit, Trash2 } from "lucide-react";
import { CURRENT_TENANT_ID, clients as allClients, getClientsByTenant } from "@/data/mock";
import { Client } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface ClientForm {
  name: string;
  phone: string;
  email: string;
  address: string;
}

export default function AdminClients() {
  const [clients, setClients] = useState<Client[]>(getClientsByTenant(CURRENT_TENANT_ID));
  const [q, setQ] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ClientForm>({ name: "", phone: "", email: "", address: "" });

  const filtered = clients.filter((c) =>
    c.name.toLowerCase().includes(q.toLowerCase()) ||
    c.phone.includes(q) ||
    c.email.toLowerCase().includes(q.toLowerCase())
  );

  const handleOpenDialog = (clientId?: string) => {
    if (clientId) {
      const client = clients.find((c) => c.id === clientId);
      if (client && !client.isDefault) {
        setForm({
          name: client.name,
          phone: client.phone,
          email: client.email || "",
          address: client.address || "",
        });
        setEditingId(clientId);
      }
    } else {
      setForm({ name: "", phone: "", email: "", address: "" });
      setEditingId(null);
    }
    setIsOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Nome e telefone são obrigatórios");
      return;
    }

    if (editingId) {
      // Atualizar cliente
      const updated = clients.map((c) =>
        c.id === editingId
          ? { ...c, name: form.name, phone: form.phone, email: form.email, address: form.address }
          : c,
      );
      setClients(updated);
      const globalIndex = allClients.findIndex((c) => c.id === editingId);
      if (globalIndex >= 0) allClients[globalIndex] = updated.find((c) => c.id === editingId)!;
      toast.success("Cliente atualizado");
    } else {
      // Criar novo cliente
      const newClient: Client = {
        id: `${CURRENT_TENANT_ID}-client-${Date.now()}`,
        tenantId: CURRENT_TENANT_ID,
        name: form.name,
        phone: form.phone,
        email: form.email,
        address: form.address,
        createdAt: new Date().toISOString(),
      };
      setClients([...clients, newClient]);
      allClients.push(newClient);
      toast.success("Cliente criado");
    }

    setIsOpen(false);
    setForm({ name: "", phone: "", email: "", address: "" });
    setEditingId(null);
  };

  const handleDelete = (clientId: string) => {
    const target = clients.find((c) => c.id === clientId);
    if (target?.isDefault) {
      toast.error("Não é possível deletar o cliente padrão");
      return;
    }
    setClients(clients.filter((c) => c.id !== clientId));
    const globalIndex = allClients.findIndex((c) => c.id === clientId);
    if (globalIndex >= 0) allClients.splice(globalIndex, 1);
    toast.success("Cliente removido");
  };

  return (
    <div className="space-y-5 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Clientes</h2>
          <p className="text-sm text-muted-foreground">{clients.length} clientes cadastrados.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-1.5" onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4" /> Novo cliente
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Editar cliente" : "Novo cliente"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Nome completo *</label>
                <Input
                  placeholder="João Silva"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-10"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Telefone/WhatsApp *</label>
                <Input
                  placeholder="(85) 99999-9999"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="h-10"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Email</label>
                <Input
                  type="email"
                  placeholder="joao@email.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="h-10"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Endereço</label>
                <Input
                  placeholder="Rua Principal, 123"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="h-10"
                />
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
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome, telefone ou email"
              className="pl-8 h-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border bg-muted/30">
                <th className="font-medium px-5 py-2.5">Nome</th>
                <th className="font-medium px-3 py-2.5">Telefone</th>
                <th className="font-medium px-3 py-2.5">Email</th>
                <th className="font-medium px-3 py-2.5">Endereço</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center">
                    <p className="text-sm text-muted-foreground">Nenhum cliente encontrado</p>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3">
                      <div className="font-medium">{c.name}</div>
                      {c.isDefault && (
                        <div className="text-xs text-muted-foreground">Padrão</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{c.phone || "—"}</td>
                    <td className="px-3 py-3 text-muted-foreground truncate max-w-xs">{c.email || "—"}</td>
                    <td className="px-3 py-3 text-muted-foreground truncate max-w-xs">{c.address || "—"}</td>
                    <td className="px-3 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleOpenDialog(c.id)}
                            disabled={c.isDefault}
                            className="gap-2"
                          >
                            <Edit className="h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDelete(c.id)}
                            disabled={c.isDefault}
                            className="text-destructive gap-2"
                          >
                            <Trash2 className="h-4 w-4" />
                            Deletar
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
