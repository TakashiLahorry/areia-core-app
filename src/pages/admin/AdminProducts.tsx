import { FileUp, Loader2, Plus, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import { productTableActions, productTableSchema } from "@/schemas/product.table.schema";
import { ProductModal } from "@/components/ProductModal";
import { ProductXmlImport } from "@/components/ProductXmlImport";
import { useProduct } from "@/hooks/use-product";
import { useCategory } from "@/hooks/use-category";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
export default function AdminProducts() {
  const {
    products,
    searchParam,
    isLoading: productsLoading,
    isUploadingImage,
    isOpen,
    editingId,
    isBulkCreating,

    setIsOpen,
    setSearchParam,

    handleOpenDialog,
    handleSave,
    handleDelete,
    handleUploadImage,
    handleCreateMany,
  } = useProduct();

  const { categories } = useCategory();
  const [initialTab, setInitialTab] = useState<"info" | "variants">("info");
  const [xmlDrawerOpen, setXmlDrawerOpen] = useState(false);

  const handleOpenVariantTab = (productId: string) => {
    setInitialTab("variants");
    handleOpenDialog(productId);
  };

  return (
    <div className="space-y-5 w-full relative">
      {isBulkCreating && (
        <div className="absolute inset-0 z-20 bg-background/80 backdrop-blur-[1px] rounded-xl flex items-center justify-center">
          <div className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-3 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Criando produtos em lote. Aguarde...
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl md:text-4xl font-normal tracking-tight">Produtos</h2>
          <p className="text-sm text-muted-foreground">{products.length} produtos no catálogo.</p>
        </div>
        <div className="flex items-center gap-2">
          <Drawer open={xmlDrawerOpen} onOpenChange={setXmlDrawerOpen}>
            <DrawerTrigger asChild>
              <Button variant="outline" className="gap-1.5" disabled={isBulkCreating}>
                <FileUp className="h-4 w-4" /> Importar XML
              </Button>
            </DrawerTrigger>
            <DrawerContent className="mx-auto w-full max-w-5xl max-h-[90vh]">
              <DrawerHeader>
                <DrawerTitle>Importação em lote por XML</DrawerTitle>
                <DrawerDescription>
                  Faça upload do XML, revise os itens em pré-visualização e confirme o envio em lote.
                </DrawerDescription>
              </DrawerHeader>
              <div className="px-4 pb-4 overflow-y-auto">
                <ProductXmlImport onCreateMany={handleCreateMany} isLocked={isBulkCreating} />
              </div>
            </DrawerContent>
          </Drawer>
          <Button className="gap-1.5" disabled={isBulkCreating} onClick={() => { setInitialTab("info"); handleOpenDialog(); }}>
            <Plus className="h-4 w-4" /> Novo produto
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative ml-auto w-full min-w-[200px] max-w-sm flex-1 sm:flex-initial sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchParam}
            onChange={(e) => setSearchParam(e.target.value)}
            placeholder="Buscar produto"
            className="pl-8 h-10 rounded-full border-border/80 bg-card"
            disabled={isBulkCreating}
          />
        </div>
      </div>

      <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
        <CrudDataTable
          data={products}
          schema={productTableSchema}
          getRowId={(p) => p.id}
          getActions={productTableActions(
            (id) => { if (!isBulkCreating) { setInitialTab("info"); handleOpenDialog(id); } },
            (id) => { if (!isBulkCreating) handleOpenVariantTab(id); },
            (id) => { if (!isBulkCreating) handleDelete(id); },
          )}
          emptyMessage="Nenhum produto encontrado"
          isLoading={productsLoading || isBulkCreating}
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
        isUploadingImage={isUploadingImage || isBulkCreating}
      />
    </div>
  );
}
