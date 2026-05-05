import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { ProductVariant } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatBRL } from "@/lib/format";
import { Category } from "@/types/category";
import { Textarea } from "@/components/ui/textarea";
import { Product } from "@/types/product";
import { productVariantService, productService } from "@/service";
import { CreateProductVariantDto } from "@/types/product-variant";
import { toast } from "sonner";
import { useProductVariant } from "@/hooks/use-product-variant";
import { generateInternalBarCode } from "@/lib/barcode";

interface ProductModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product;
  categories: Category[];
  onSave: (data: any) => void;
  initialTab?: "info" | "variants";
  onUploadImage: (file: File) => Promise<string | null>;
  isUploadingImage?: boolean;
}

interface ProductFormData {
  name: string;
  description: string;
  barCode: string;
  price: number;
  category: string;
  stock: number;
  minimumStock: number;
  active: boolean;
  imageUrl: string;
  images: string[];
}

export function ProductModal({
  open, onOpenChange, product, categories, onSave, initialTab = "info", onUploadImage, isUploadingImage = false
}: ProductModalProps) {
  const [activeTab, setActiveTab] = useState<"info" | "variants">(initialTab);
  const [currentProduct, setCurrentProduct] = useState<Product | undefined>(product);
  const [form, setForm] = useState<ProductFormData>(
    product ? {
      name: product.name,
      description: product.description,
      barCode: product.barCode ?? "",
      price: product.price,
      category: product.category?.id || "",
      stock: product.stock,
      minimumStock: product.minimumStock,
      active: product.active,
      imageUrl: product.imageUrl,
      images: product.images || [],
    } : {
      name: "",
      description: "",
      barCode: "",
      price: 0,
      category: "",
      stock: 0,
      minimumStock: 0,
      active: true,
      imageUrl: "",
      images: [],
    }
  );

  const [newVariant, setNewVariant] = useState({ name: "", price: 0, stock: 0, imageUrl: "" });

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (product) {
      setCurrentProduct(product);
      setForm({
        name: product.name,
        description: product.description,
        barCode: product.barCode ?? "",
        price: product.price,
        category: product.category?.id || "",
        stock: product.stock,
        minimumStock: product.minimumStock,
        active: product.active,
        imageUrl: product.imageUrl,
        images: product.images || [],
      });
    } else {
      setCurrentProduct(undefined);
      setForm({
        name: "",
        description: "",
        barCode: "",
        price: 0,
        category: "",
        stock: 0,
        minimumStock: 0,
        active: true,
        imageUrl: "",
        images: [],
      });
    }
  }, [product, open]);

  const handleSave = () => {
    if (!form.name.trim() || !form.category) return;

    const trimmedBar = form.barCode.trim();
    const barCode = trimmedBar || currentProduct?.barCode?.trim() || generateInternalBarCode();

    onSave({
      name: form.name,
      description: form.description,
      barCode,
      price: Number(form.price),
      category: form.category,
      stock: form.stock,
      minimumStock: form.minimumStock,
      active: form.active,
      imageUrl: form.imageUrl,
      images: form.images,
    });

    onOpenChange(false);
  };

  const {
    variants,
    isLoading: variantsLoading,
    fetchVariants,
    handleAddVariant,
    handleDeleteVariant,
  } = useProductVariant({ productId: currentProduct?.id });

  const canAccessVariants = !!currentProduct?.id;

  const reloadProduct = async () => {
    if (!currentProduct?.id) return;
    
    try {
      const response = await productService.findProduct(currentProduct.id);
      const updatedProduct = response.data;
      setCurrentProduct(updatedProduct);
      setForm({
        name: updatedProduct.name,
        description: updatedProduct.description,
        barCode: updatedProduct.barCode ?? "",
        price: updatedProduct.price,
        category: updatedProduct.category?.id || "",
        stock: updatedProduct.stock,
        minimumStock: updatedProduct.minimumStock,
        active: updatedProduct.active,
        imageUrl: updatedProduct.imageUrl,
        images: updatedProduct.images || [],
      });
    } catch (error) {
      console.error("Erro ao recarregar produto:", error);
    }
  };

  const handleAdd = async () => {
    const success = await handleAddVariant({
      ...newVariant,
      barCode: generateInternalBarCode(),
    });

    if (success) {
      setNewVariant({ name: "", price: 0, stock: 0, imageUrl: "" });
      await reloadProduct();
    }
  };

  const handleDelete = async (variantId: string) => {
    const success = await handleDeleteVariant(variantId);
    if (success) {
      await reloadProduct();
    }
  };

  useEffect(() => {
    if (currentProduct?.id && open) {
      fetchVariants();
    }
  }, [currentProduct?.id, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {currentProduct ? "Editar produto" : "Novo produto"}
          </DialogTitle>
          {currentProduct && (
            <p className="text-xs text-muted-foreground mt-1">
              ID: {currentProduct.id}
            </p>
          )}
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "info" | "variants")} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="info">Informações</TabsTrigger>
            <TabsTrigger
              value="variants"
              disabled={!canAccessVariants}
              title={!canAccessVariants ? "Crie o produto primeiro para gerenciar variantes" : ""}
            >
              Variantes
            </TabsTrigger>
          </TabsList>

          {/* Tab de Informações */}
          <TabsContent value="info" className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Nome do produto *</label>
              <Input
                placeholder="Ex: Camiseta Premium"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Código de barras</label>
              <Input
                placeholder="Deixe em branco para gerar automaticamente"
                value={form.barCode}
                onChange={(e) => setForm({ ...form, barCode: e.target.value })}
                className="h-10"
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Se vazio, um código EAN-13 interno é criado ao salvar.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Descrição</label>
              <Textarea
                placeholder="Descrição detalhada do produto..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="min-h-24 resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Categoria *</label>
              <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Selecionar categoria..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Preço (R$) *</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.price ?? ""}
                  onChange={(e) => {
                    const value = e.target.value;

                    setForm({
                      ...form,
                      price: value === "" ? undefined : Number(value),
                    });
                  }}
                  className="h-10"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Estoque *</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })}
                  className="h-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Estoque Mínimo</label>
              <Input
                type="number"
                min="0"
                placeholder="0"
                value={form.minimumStock}
                onChange={(e) => setForm({ ...form, minimumStock: parseInt(e.target.value) || 0 })}
                className="h-10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Imagem do Produto
              </label>

              <Input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const imageUrl = await onUploadImage(file);
                    if (imageUrl) {
                      setForm({ ...form, imageUrl });
                    }
                  }
                }}
                disabled={isUploadingImage}
                className="h-10"
              />

              {isUploadingImage && (
                <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enviando imagem...
                </div>
              )}

              {form.imageUrl && (
                <img
                  src={form.imageUrl}
                  alt="preview"
                  className="mt-2 h-24 rounded-md object-cover"
                />
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <input
                type="checkbox"
                id="active"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="rounded border-border"
              />
              <label htmlFor="active" className="text-sm font-medium cursor-pointer">
                Produto ativo (visível na loja)
              </label>
            </div>
          </TabsContent>

          <TabsContent value="variants" className="space-y-4">
            {!canAccessVariants ? (
              <div className="p-4 rounded-lg bg-muted/50 border border-border">
                <p className="text-sm text-muted-foreground">
                  Crie o produto primeiro para gerenciar suas variantes.
                </p>
              </div>
            ) : (
              <>
                <div className="bg-muted/50 p-3 rounded-lg border border-border">
                  <p className="text-sm text-muted-foreground mb-4">
                    Adicione variantes do produto como tamanho, cor, etc. Cada variante pode ter seu próprio estoque e preço.
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Nome da variante (Ex: P, M, G)</label>
                      <Input
                        placeholder="Ex: Pequeno, Vermelho"
                        value={newVariant.name}
                        onChange={(e) => setNewVariant({ ...newVariant, name: e.target.value })}
                        className="h-10"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium mb-1.5">Preço (R$)</label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={newVariant.price > 0 ? newVariant.price : ""}
                          onChange={(e) => {
                            const numValue = parseFloat(e.target.value);
                            if (!isNaN(numValue)) {
                              setNewVariant({ ...newVariant, price: numValue });
                            }
                          }}
                          className="h-10"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1.5">Estoque</label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={newVariant.stock}
                          onChange={(e) => setNewVariant({ ...newVariant, stock: parseInt(e.target.value) || 0 })}
                          className="h-10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1.5">URL da Imagem</label>
                      <Input
                        placeholder="https://exemplo.com/imagem.jpg"
                        value={newVariant.imageUrl}
                        onChange={(e) => setNewVariant({ ...newVariant, imageUrl: e.target.value })}
                        className="h-10"
                      />
                    </div>

                    <Button
                      size="sm"
                      onClick={handleAdd}
                      disabled={!newVariant.name.trim() || variantsLoading}
                      className="w-full gap-1.5"
                    >
                      {variantsLoading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Adicionando...
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" /> Adicionar variante
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {variants && variants.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Variantes cadastradas ({variants.length})</label>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {variants.map((v) => (
                        <div key={v.id} className="flex items-center justify-between p-3 border border-border rounded-lg bg-card hover:bg-muted/30 transition-colors">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm">{v.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {formatBRL(v.price)} • Estoque: {v.stock}
                              {v.barCode ? ` • EAN: ${v.barCode}` : ""}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0"
                            onClick={() => handleDelete(v.id)}
                            disabled={variantsLoading}
                          >
                            {variantsLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4 text-destructive" />
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>

        <div className="flex gap-2 justify-end pt-4 border-t border-border">
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button onClick={handleSave} disabled={!form.name.trim() || !form.category || form.price === 0 || variantsLoading}>
            {currentProduct ? "Atualizar" : "Criar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
