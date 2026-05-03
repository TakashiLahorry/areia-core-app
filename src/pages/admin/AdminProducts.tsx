import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import { productTableActions, productTableSchema } from "@/schemas/product.table.schema";
import { ProductModal } from "@/components/ProductModal";
import { useProduct } from "@/hooks/use-product";
import { useCategory } from "@/hooks/use-category";

export default function AdminProducts() {
  const {
    products,
    searchParam,
    isLoading: productsLoading,
    isUploadingImage,
    isOpen,
    editingId,

    setIsOpen,
    setSearchParam,

    handleOpenDialog,
    handleSave,
    handleDelete,
    handleUploadImage
  } = useProduct();

  const { categories } = useCategory();
  const [initialTab, setInitialTab] = useState<"info" | "variants">("info");

  const handleOpenVariantTab = (productId: string) => {
    setInitialTab("variants");
    handleOpenDialog(productId);
  };

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Produtos</h2>
          <p className="text-sm text-muted-foreground">{products.length} produtos no catálogo.</p>
        </div>
        <Button className="gap-1.5" onClick={() => { setInitialTab("info"); handleOpenDialog(); }}>
          <Plus className="h-4 w-4" /> Novo produto
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-3 border-b border-border">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input value={searchParam} onChange={(e) => setSearchParam(e.target.value)} placeholder="Buscar produto" className="pl-8 h-9" />
          </div>
        </div>

        <CrudDataTable
          data={products}
          schema={productTableSchema}
          getRowId={(p) => p.id}
          getActions={productTableActions(
            (id) => { setInitialTab("info"); handleOpenDialog(id); },
            (id) => handleOpenVariantTab(id),
            (id) => handleDelete(id),
          )}
          emptyMessage="Nenhum produto encontrado"
          isLoading={productsLoading}
        />
      </div>

      <ProductModal
        open={isOpen}
        onOpenChange={setIsOpen}
        product={editingId ? products.find((p) => p.id === editingId) : undefined}
        categories={categories}
        onSave={handleSave}
        initialTab={initialTab}
        onUploadImage={handleUploadImage}
        isUploadingImage={isUploadingImage}
      />
    </div>
  );
}
