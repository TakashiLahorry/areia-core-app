import { useState } from "react";
import { Plus, Search, MoreVertical } from "lucide-react";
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
  isPromo?: boolean;
  promoDiscount?: number;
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
        setForm({
          name: category.name,
          isPromo: category.isPromo || false,
          promoDiscount: category.promoDiscount || 0,
        });
        setEditingId(categoryId);
      }
    } else {
      setForm({ name: "", isPromo: false, promoDiscount: 0 });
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
    <div className="space-y-5 w-full">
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

              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="isPromo"
                    checked={form.isPromo || false}
                    onChange={(e) => setForm({ ...form, isPromo: e.target.checked })}
                    className="rounded border-border"
                  />
                  <label htmlFor="isPromo" className="text-sm font-medium cursor-pointer">
                    Esta categoria está em promoção
                  </label>
                </div>

                {form.isPromo && (
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Desconto (%)</label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Ex: 20"
                      value={form.promoDiscount || ""}
                      onChange={(e) => setForm({ ...form, promoDiscount: parseInt(e.target.value) || 0 })}
                      className="h-10"
                    />
                    <p className="text-xs text-muted-foreground mt-1.5">
                      Todos os produtos desta categoria terão este desconto aplicado automaticamente.
                    </p>
                  </div>
                )}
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

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border bg-muted/30">
                <th className="font-medium px-5 py-2.5">Categoria</th>
                <th className="font-medium px-3 py-2.5">Promoção</th>
                <th className="font-medium px-3 py-2.5">ID</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center">
                    <p className="text-sm text-muted-foreground">Nenhuma categoria encontrada</p>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3 font-medium">{c.name}</td>
                    <td className="px-3 py-3">
                      {c.isPromo ? (
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                          -{c.promoDiscount}%
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{c.id}</td>
                    <td className="px-3 py-3">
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
