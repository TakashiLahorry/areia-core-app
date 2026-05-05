import { useStore } from "@/contexts/StoreContext";
import { productService, uploadService } from "@/service";
import { CreateProductDto, Product } from "@/types/product";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export const useProduct = () => {
    const { store } = useStore();

    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [searchParam, setSearchParam] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState<CreateProductDto>({
        category: "",
        name: "",
        description: "",
        barCode: "",
        price: 0,
        stock: 0,
        minimumStock: 0,
        active: true,
        imageUrl: "",
        imagePublicId: "",
        images: []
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
                    imageUrl: product.imageUrl || "",
                    imagePublicId: product.imagePublicId || "",
                    images: product.images || []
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
                imageUrl: "",
                imagePublicId: "",
                images: []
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
                imageUrl: "",
                imagePublicId: "",
                images: []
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

        setIsOpen,
        setEditingId,
        setSearchParam,

        fetchProducts,
        handleInputChange,
        handleOpenDialog,
        handleSave,
        handleDelete,
        handleUploadImage
    }
}