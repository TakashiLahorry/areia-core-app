import { useState, useCallback } from "react";
import { ProductVariant } from "@/types/product-variant";
import { CreateProductVariantDto, UpdateProductVariantDto } from "@/types/product-variant";
import { productVariantService } from "@/service";
import { toast } from "sonner";

interface UseProductVariantProps {
    productId?: string;
}

export const useProductVariant = ({ productId }: UseProductVariantProps) => {
    const [variants, setVariants] = useState<ProductVariant[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [editingVariantId, setEditingVariantId] = useState<string | null>(null);

    const fetchVariants = useCallback(async () => {
        if (!productId) return;

        setIsLoading(true);
        try {
            const response = await productVariantService.findProductVariants(productId);
            setVariants(response.data);
        } catch (error) {
            console.error(error);
            toast.error("Erro ao buscar variantes");
        } finally {
            setIsLoading(false);
        }
    }, [productId]);

    const handleAddVariant = async (data: CreateProductVariantDto) => {
        if (!productId || !data.name.trim()) return;

        setIsLoading(true);
        try {
            const response = await productVariantService.createProductVariant(productId, data);
            setVariants((prev) => [...prev, response.data]);
            toast.success("Variante adicionada com sucesso!");
            return true;
        } catch (error) {
            console.error(error);
            toast.error("Erro ao adicionar variante");
            return false;
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateVariant = async (variantId: string, data: UpdateProductVariantDto) => {
        if (!data.name?.trim()) return;

        setIsLoading(true);
        try {
            const response = await productVariantService.updateProductVariant(variantId, data);
            setVariants((prev) =>
                prev.map((v) => (v.id === variantId ? response.data : v))
            );
            toast.success("Variante atualizada com sucesso!");
            setEditingVariantId(null);
            return true;
        } catch (error) {
            console.error(error);
            toast.error("Erro ao atualizar variante");
            return false;
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteVariant = async (variantId: string) => {
        setIsLoading(true);
        try {
            await productVariantService.deleteProductVariant(variantId);
            setVariants((prev) => prev.filter((v) => v.id !== variantId));
            toast.success("Variante removida com sucesso!");
            return true;
        } catch (error) {
            console.error(error);
            toast.error("Erro ao remover variante");
            return false;
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenVariantEdit = (variantId: string) => {
        setEditingVariantId(variantId);
    };

    const handleCloseVariantEdit = () => {
        setEditingVariantId(null);
    };

    return {
        variants,
        isLoading,
        editingVariantId,
        fetchVariants,
        handleAddVariant,
        handleUpdateVariant,
        handleDeleteVariant,
        handleOpenVariantEdit,
        handleCloseVariantEdit,
    };
};
