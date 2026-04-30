import { useState, useEffect } from "react";
import { Plus, X, Trash2 } from "lucide-react";
import { Product, ProductVariant, Category } from "@/types";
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

interface ProductModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product;
  categories: Category[];
  onSave: (data: Partial<Product>) => void;
}

interface ProductFormData {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  stock: number;
  active: boolean;
  variants: ProductVariant[];
}

export function ProductModal({
  open, onOpenChange, product, categories, onSave,
}: ProductModalProps) {
  const [form, setForm] = useState<ProductFormData>(
    product ? {
      name: product.name,
      description: product.description,
      price: product.price,
      categoryId: product.categoryId,
      stock: product.stock,
      active: product.active,
      variants: product.variants || [],
    } : {
      name: "",
      description: "",
      price: 0,
      categoryId: "",
      stock: 0,
      active: true,
      variants: [],
    }
  );

  const [newVariant, setNewVariant] = useState({ name: "", stock: 0, priceDelta: 0 });
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Atualizar form quando product muda
  useEffect(() => {
    if (product) {
      setForm({
        name: product.name,
        description: product.description,
        price: product.price,
        categoryId: product.categoryId,
        stock: product.stock,
        active: product.active,
        variants: product.variants || [],
      });
    } else {
      setForm({
        name: "",
        description: "",
        price: 0,
        categoryId: "",
        stock: 0,
        active: true,
        variants: [],
      });
    }
    setNewVariant({ name: "", stock: 0, priceDelta: 0 });
    setShowNewCategoryForm(false);
    setNewCategoryName("");
  }, [product]);

  const handleAddVariant = () => {
    if (!newVariant.name.trim()) return;

    const variant: ProductVariant = {
      id: `${Date.now()}`,
      name: newVariant.name,
      stock: newVariant.stock,
      priceDelta: newVariant.priceDelta || undefined,
    };

    setForm({
      ...form,
      variants: [...form.variants, variant],
    });

    setNewVariant({ name: "", stock: 0, priceDelta: 0 });
  };

  const handleRemoveVariant = (variantId: string) => {
    setForm({
      ...form,
      variants: form.variants.filter((v) => v.id !== variantId),
    });
  };

  const handleCreateCategory = () => {
    if (!newCategoryName.trim()) return;
    
    console.log("Criar categoria:", newCategoryName);
    // Aqui você conectaria com uma API real
    // Por enquanto, apenas fecha o formulário
    
    setShowNewCategoryForm(false);
    setNewCategoryName("");
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.categoryId) return;
    
    onSave({
      ...form,
      price: form.price,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {product ? "Editar produto" : "Novo produto"}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="info" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="info">Informações</TabsTrigger>
            <TabsTrigger value="variants">Variações</TabsTrigger>
          </TabsList>

          {/* Tab de Informações */}
          <TabsContent value="info" className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Nome do produto</label>
              <Input
                placeholder="Ex: Camiseta Premium"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Descrição</label>
              <textarea
                placeholder="Descrição detalhada do produto..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-brand resize-none"
                rows={4}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Preço (R$)</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={(form.price / 100).toFixed(2)}
                  onChange={(e) => setForm({ ...form, price: Math.round(parseFloat(e.target.value) * 100) })}
                  className="h-10"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Estoque</label>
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
              <label className="block text-sm font-medium mb-1.5">Categoria</label>
              <div className="space-y-2">
                <Select value={form.categoryId} onValueChange={(value) => setForm({ ...form, categoryId: value })}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecionar categoria..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                    <SelectItem value="_new">+ Criar nova categoria</SelectItem>
                  </SelectContent>
                </Select>

                {form.categoryId === "_new" && (
                  <div className="space-y-2">
                    <Input
                      placeholder="Nome da nova categoria"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="h-10"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={handleCreateCategory}
                        disabled={!newCategoryName.trim()}
                      >
                        Criar categoria
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setForm({ ...form, categoryId: "" })}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}

                {form.categoryId && form.categoryId !== "_new" && (
                  (() => {
                    const selectedCategory = categories.find((c) => c.id === form.categoryId);
                    if (selectedCategory?.isPromo) {
                      return (
                        <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                          <p className="text-sm text-orange-900 dark:text-orange-400">
                            <strong>Promoção aplicada:</strong> Esta categoria tem desconto de {selectedCategory.promoDiscount}% que será aplicado a este produto.
                          </p>
                        </div>
                      );
                    }
                    return null;
                  })()
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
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

          {/* Tab de Variações */}
          <TabsContent value="variants" className="space-y-4">
            <div className="bg-muted/50 p-3 rounded-lg border border-border">
              <p className="text-sm text-muted-foreground mb-4">
                Adicione variações como tamanho, cor, etc. Cada variação pode ter seu próprio estoque e preço.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Nome da variação</label>
                  <Input
                    placeholder="Ex: P, M, G ou Vermelho, Azul"
                    value={newVariant.name}
                    onChange={(e) => setNewVariant({ ...newVariant, name: e.target.value })}
                    className="h-10"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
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
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Preço adicional (R$)</label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={(newVariant.priceDelta / 100).toFixed(2)}
                      onChange={(e) => setNewVariant({ ...newVariant, priceDelta: Math.round(parseFloat(e.target.value) * 100) })}
                      className="h-10"
                    />
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={handleAddVariant}
                  disabled={!newVariant.name.trim()}
                  className="w-full gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" /> Adicionar variação
                </Button>
              </div>
            </div>

            {form.variants.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Variações adicionadas</label>
                <div className="space-y-2">
                  {form.variants.map((v) => (
                    <div key={v.id} className="flex items-center justify-between p-3 border border-border rounded-lg bg-card">
                      <div>
                        <div className="font-medium text-sm">{v.name}</div>
                        <div className="text-xs text-muted-foreground">
                          Estoque: {v.stock}
                          {v.priceDelta ? ` • +${formatBRL(v.priceDelta)}` : ""}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleRemoveVariant(v.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="flex gap-2 justify-end pt-4">
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button onClick={handleSave} disabled={!form.name.trim() || !form.categoryId}>
            {product ? "Atualizar" : "Criar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
