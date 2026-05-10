import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import { categoryTableActions, categoryTableSchema } from "@/schemas/category.table.schema";
import { useCategory } from "@/hooks/use-category";

interface CategoryForm {
  name: string;
  isPromo?: boolean;
  promoDiscount?: number;
}

export default function AdminCategories() {
  const {
    categories,
    searchParam,
    isLoading: categoriesLoading,
    isOpen,
    editingId,
    form,

    setIsOpen,
    setSearchParam,

    handleInputChange,
    handleOpenDialog,
    handleSave,
    handleDelete
  } = useCategory();

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl md:text-4xl font-normal tracking-tight">Categorias</h2>
          <p className="text-sm text-muted-foreground">{categories.length} categorias no catálogo.</p>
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
                  name="name"
                  placeholder="Ex: Eletrônicos"
                  value={form.name || ""}
                  onChange={handleInputChange}
                  className="h-10"
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center gap-2.5">
                  <input
                    name="isPromo"
                    type="checkbox"
                    id="isPromo"
                    checked={form.isPromo || false}
                    onChange={handleInputChange}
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
                      name="promoDiscount"
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Ex: 20"
                      value={form.promoDiscount || ""}
                      onChange={handleInputChange}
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

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative ml-auto w-full min-w-[200px] max-w-sm flex-1 sm:flex-initial sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchParam}
            onChange={(e) => setSearchParam(e.target.value)}
            placeholder="Buscar categoria"
            className="pl-8 h-10 rounded-full border-border/80 bg-card"
          />
        </div>
      </div>

      <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
        <CrudDataTable
          data={categories}
          schema={categoryTableSchema}
          getRowId={(c) => c.id}
          getActions={categoryTableActions(
            (id) => handleOpenDialog(id),
            (id) => handleDelete(id),
          )}
          emptyMessage="Nenhuma categoria encontrada"
          isLoading={categoriesLoading}
        />
      </div>
    </div>
  );
}
