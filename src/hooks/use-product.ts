import { useStore } from "@/contexts/StoreContext";
import { productService, uploadService } from "@/service";
import { CreateProductDto, Product } from "@/types/product";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";

type CreateManyResult = {
    success: boolean;
    created: number;
    updated: number;
    skipped: number;
    errors: number;
};

export const useProduct = () => {
    const { store } = useStore();
    const [searchParams] = useSearchParams();

    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [searchParam, setSearchParam] = useState(() => searchParams.get("q") ?? "");
    const [isOpen, setIsOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [isBulkCreating, setIsBulkCreating] = useState(false);
    const [form, setForm] = useState<CreateProductDto>({
        category: "",
        name: "",
        description: "",
        barCode: "",
        price: 0,
        stock: 0,
        minimumStock: 0,
        active: true,
        showPriceInCatalog: true,
        validateStock: true,
        imageUrl: "",
        imagePublicId: "",
        images: [],
        ean: null,
        supplierTaxId: null,
        supplierProductCode: null,
        ncm: null,
        commercialUnit: null,
        normalizedName: null,
        fiscalFingerprint: null,
    });

    const fetchProducts = useCallback(async () => {
        setIsLoading(true);
        try {
            if (!store?.id) {
                toast.error("Loja não vinculada ao sistema!");
                return;
            }

            const response = await productService.findProducts(store.id);
            setProducts(response.data);
        } catch (error) {
            console.error(error);
            toast.error("Erro ao buscar produtos");
        } finally {
            setIsLoading(false);
        }
    }, [store?.id]);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value, type } = e.target;

        const isCheckbox = type === "checkbox";
        const isNumber = type === "number";

        const checked = isCheckbox
            ? (e.target as HTMLInputElement).checked
            : undefined;

        setForm(prev => {
            let newValue: any = value;

            if (isCheckbox) newValue = checked;
            if (isNumber) newValue = value === "" ? 0 : Number(value);

            return {
                ...prev,
                [name]: newValue,
            };
        });
    };

    const handleOpenDialog = (id?: string) => {
        if (id) {
            const product = products.find((c) => c.id === id);
            if (product) {
                setForm({
                    category: product.category?.id || "",
                    name: product.name || "",
                    description: product.description || "",
                    barCode: product.barCode || "",
                    price: product.price || 0,
                    stock: product.stock || 0,
                    minimumStock: product.minimumStock || 0,
                    active: product.active || true,
                    showPriceInCatalog: product.showPriceInCatalog !== false,
                    validateStock: product.validateStock !== false,
                    imageUrl: product.imageUrl || "",
                    imagePublicId: product.imagePublicId || "",
                    images: product.images || [],
                    ean: product.ean ?? null,
                    supplierTaxId: product.supplierTaxId ?? null,
                    supplierProductCode: product.supplierProductCode ?? null,
                    ncm: product.ncm ?? null,
                    commercialUnit: product.commercialUnit ?? null,
                    normalizedName: product.normalizedName ?? null,
                    fiscalFingerprint: product.fiscalFingerprint ?? null,
                });
                setEditingId(id);
            }
        } else {
            setForm({
                category: "",
                name: "",
                description: "",
                barCode: "",
                price: 0,
                stock: 0,
                minimumStock: 0,
                active: true,
                showPriceInCatalog: true,
                validateStock: true,
                imageUrl: "",
                imagePublicId: "",
                images: [],
                ean: null,
                supplierTaxId: null,
                supplierProductCode: null,
                ncm: null,
                commercialUnit: null,
                normalizedName: null,
                fiscalFingerprint: null,
            });
            setEditingId(null);
        }

        setIsOpen(true);
    };

    const handleUploadImage = async (file: File) => {
        setIsUploadingImage(true);
        try {
            const formData = new FormData();
            formData.append("file", file);

            const response: any = await uploadService.uploadImage(formData)

            const imageUrl = response.data.url;
            const imagePublicId = response.data.public_id;
            setForm((prev) => ({
                ...prev,
                imageUrl,
                imagePublicId
            }));

            toast.success("Imagem enviada com sucesso!");
            return imageUrl;
        } catch (error) {
            console.error(error);
            toast.error("Erro ao fazer upload da imagem");
            return null;
        } finally {
            setIsUploadingImage(false);
        }
    };

    const handleSave = async (dataFromModal?: CreateProductDto) => {
        const dataToSave = {
            ...form,
            ...dataFromModal,
            imageUrl: dataFromModal?.imageUrl || form.imageUrl,
        };

        setIsLoading(true);
        if (!dataToSave.name?.trim()) return;

        console.log(dataToSave)

        try {
            if (editingId) {
                await productService.updateProduct(editingId, dataToSave);
            } else {
                await productService.createProduct(store.id!, dataToSave);
            }

            fetchProducts();
            setEditingId(null);
            setForm({
                category: "",
                name: "",
                description: "",
                barCode: "",
                price: 0,
                stock: 0,
                minimumStock: 0,
                active: true,
                showPriceInCatalog: true,
                validateStock: true,
                imageUrl: "",
                imagePublicId: "",
                images: [],
                ean: null,
                supplierTaxId: null,
                supplierProductCode: null,
                ncm: null,
                commercialUnit: null,
                normalizedName: null,
                fiscalFingerprint: null,
            });
            setIsOpen(false);

            toast.success(`Produto ${editingId ? 'atualizado' : 'criado'} com sucesso.`);
        } catch (error) {
            console.log(error)
            toast.error("Erro ao criar produto");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            if (!id) {
                toast.error("Nenhum produto selecionado.");
            }

            await productService.deleteProduct(id);

            fetchProducts();
            toast.success(`Produto removido com sucesso.`);
        } catch (error) {
            console.log(error)
            toast.error("Erro ao remover produto");
        } finally {
            setIsLoading(false);
        }
    }

    const handleCreateMany = async (items: CreateProductDto[]): Promise<CreateManyResult> => {
        if (!store?.id) {
            toast.error("Loja não vinculada ao sistema!");
            return { success: false, created: 0, updated: 0, skipped: 0, errors: 0 };
        }
        if (!items.length) {
            toast.error("Nenhum produto válido encontrado no XML.");
            return { success: false, created: 0, updated: 0, skipped: 0, errors: 0 };
        }

        setIsBulkCreating(true);
        try {
            const response = await productService.createManyProducts(store.id, items);
            const summary = response.data;
            await fetchProducts();
            toast.success(
                `Importação concluída: ${summary.created} criado(s), ${summary.updated} atualizado(s), ${summary.skipped} ignorado(s), ${summary.errors} erro(s).`,
            );
            return {
                success: true,
                created: summary.created ?? 0,
                updated: summary.updated ?? 0,
                skipped: summary.skipped ?? 0,
                errors: summary.errors ?? 0,
            };
        } catch (error) {
            console.error(error);
            toast.error("Erro ao criar produtos em lote.");
            return { success: false, created: 0, updated: 0, skipped: 0, errors: 0 };
        } finally {
            setIsBulkCreating(false);
        }
    };

    const filtered = useMemo(() => {
        return products.filter((c) => c.name.toLowerCase().includes(searchParam.toLowerCase()));
    }, [products, searchParam]);


    useEffect(() => {
        if (store?.id) {
            void fetchProducts();
        }
    }, [store?.id, fetchProducts]);

    return {
        products: filtered,
        isLoading,
        isUploadingImage,
        searchParam,
        isOpen,
        editingId,
        form,
        isBulkCreating,

        setIsOpen,
        setEditingId,
        setSearchParam,

        fetchProducts,
        handleInputChange,
        handleOpenDialog,
        handleSave,
        handleDelete,
        handleUploadImage,
        handleCreateMany,
    }
}