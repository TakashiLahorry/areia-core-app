import { useStore } from "@/contexts/StoreContext";
import { categoryService } from "@/service";
import { Category, CreateCategoryDto } from "@/types/category";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export const useCategory = () => {
    const { store } = useStore();

    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchParam, setSearchParam] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState<CreateCategoryDto>({
        name: "",
        isPromo: false,
        promoDiscount: 0
    });

    const fetchCategories = useCallback(async () => {
        setIsLoading(true);
        try {
            if (!store?.id) {
                toast.error("Loja não vinculada ao sistema!");
                return;
            }

            const response = await categoryService.findCategories(store.id);
            setCategories(response.data);
        } catch (error) {
            console.error(error);
            toast.error("Erro ao buscar categorias");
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
            const category = categories.find((c) => c.id === id);
            if (category) {
                setForm({
                    name: category.name,
                    isPromo: category.isPromo || false,
                    promoDiscount: category.promoDiscount || 0,
                });
                setEditingId(id);
            }
        } else {
            setForm({ name: "", isPromo: false, promoDiscount: 0 });
            setEditingId(null);
        }

        setIsOpen(true);
    };

    const handleSave = async () => {
        setIsLoading(true);
        if (!form.name.trim()) return;

        try {
            if (editingId) {
                await categoryService.updateCategory(editingId, form);
            } else {
                await categoryService.createCategory(store.id!, form);
            }

            fetchCategories();
            setEditingId(null);
            setForm({});
            setIsOpen(false);

            toast.success(`Cateogoria ${editingId ? 'atualizada' : 'criada'} com sucesso.`);
        } catch (error) {
            console.log(error)
            toast.error("Erro ao criar categoria");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            if (!id) {
                toast.error("Nenhuma categoria selecionada.");
            }

            await categoryService.deleteCategory(id);

            fetchCategories();
            toast.success(`Cateogoria removida com sucesso.`);
        } catch (error) {
            console.log(error)
            toast.error("Erro ao remover categoria");
        } finally {
            setIsLoading(false);
        }
    }

    const filtered = useMemo(() => {
        return categories.filter((c) => c.name.toLowerCase().includes(searchParam.toLowerCase()));
    }, [categories, searchParam]);


    useEffect(() => {
        if (store?.id) {
            void fetchCategories();
        }
    }, [store?.id, fetchCategories]);

    return {
        categories: filtered,
        isLoading,
        searchParam,
        isOpen,
        editingId,
        form,

        setIsOpen,
        setEditingId,
        setSearchParam,

        fetchCategories,
        handleInputChange,
        handleOpenDialog,
        handleSave,
        handleDelete
    }
}