import { useState } from "react";
import { Plus, Search, MoreVertical, X } from "lucide-react";
import { CURRENT_TENANT_ID, getCategoriesByTenant, categories as allCategories } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog";

interface CategoryForm {
  name: string;
}

export default function AdminCategories() {
  const list = getCategoriesByTenant(CURRENT_TENANT_ID);
  const [q, setQ] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>({ name: "" });

  const filtered = list.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));

  const handleOpenDialog = (categoryId?: string) => {
    if (categoryId) {
      const category = list.find((c) => c.id === categoryId);
      if (category) {
        setForm({ name: category.name });
        setEditingId(categoryId);
      }
    } else {
      setForm({ name: "" });
      setEditingId(null);
    }
    setIsOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    
    // Aqui você conectaria com uma API real
    // Por enquanto, apenas fecha o modal
    console.log(editingId ? "Atualizar categoria:" : "Criar categoria:", form);
    
    setIsOpen(false);
    setForm({ name: "" });
    setEditingId(null);
  };

  return (
    <div className="space-y-5 max-w-[800px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Categorias</h2>
          <p className="text-sm text-muted-foreground">{list.length} categorias no catálogo.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-1.5" onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4" /> Nova categoria
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Editar categoria" : "Nova categoria"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Nome</label>
                <Input
                  placeholder="Ex: Eletrônicos"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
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
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar categoria" className="pl-8 h-9" />
          </div>
        </div>

        <div className="divide-y divide-border">
          {filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-muted-foreground">Nenhuma categoria encontrada</p>
            </div>
          ) : (
            filtered.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">ID: {c.id}</div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleOpenDialog(c.id)}>
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">
                      Excluir
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
