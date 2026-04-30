import { useState } from "react";
import { Plus, Search, Filter, MoreVertical } from "lucide-react";
import { CURRENT_TENANT_ID, getProductsByTenant, getCategoriesByTenant } from "@/data/mock";
import { formatBRL } from "@/lib/format";
import { Product } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ProductModal } from "@/components/ProductModal";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function AdminProducts() {
  const all = getProductsByTenant(CURRENT_TENANT_ID);
  const categories = getCategoriesByTenant(CURRENT_TENANT_ID);
  const [q, setQ] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>();
  const list = all.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  const handleOpenModal = (product?: Product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleSaveProduct = (data: Partial<Product>) => {
    console.log(editingProduct ? "Atualizar produto:" : "Criar produto:", data);
    // Aqui você conectaria com uma API real
    setIsModalOpen(false);
    setEditingProduct(undefined);
  };

  return (
    <div className="space-y-5 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Produtos</h2>
          <p className="text-sm text-muted-foreground">{all.length} itens no catálogo desta loja.</p>
        </div>
        <Button className="gap-1.5" onClick={() => handleOpenModal()}>
          <Plus className="h-4 w-4" /> Novo produto
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-3 border-b border-border flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto" className="pl-8 h-9" />
          </div>
          <Button variant="outline" size="sm" className="gap-1.5"><Filter className="h-3.5 w-3.5" /> Filtros</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border bg-muted/30">
                <th className="font-medium px-5 py-2.5">Produto</th>
                <th className="font-medium px-3 py-2.5">Status</th>
                <th className="font-medium px-3 py-2.5">Estoque</th>
                <th className="font-medium px-3 py-2.5">Variações</th>
                <th className="font-medium px-3 py-2.5 text-right">Preço</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-md bg-muted overflow-hidden shrink-0">
                        <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium truncate">{p.name}</div>
                        <div className="text-xs text-muted-foreground truncate max-w-xs">{p.description}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline" className={p.active ? "border-success/30 bg-success/10 text-success" : "border-border bg-muted text-muted-foreground"}>
                      {p.active ? "Ativo" : "Rascunho"}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 tabular-nums">{p.stock}</td>
                  <td className="px-3 py-3 text-muted-foreground">{p.variants?.length ?? "—"}</td>
                  <td className="px-3 py-3 text-right font-medium tabular-nums">{formatBRL(p.price)}</td>
                  <td className="px-3 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleOpenModal(p)}>Editar</DropdownMenuItem>
                        <DropdownMenuItem>Duplicar</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive">Excluir</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ProductModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        product={editingProduct}
        categories={categories}
        onSave={handleSaveProduct}
      />
    </div>
  );
}
