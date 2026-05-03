import { useStore } from "@/contexts/StoreContext";
import { customerService } from "@/service";
import { CreateCustomerDto, Customer } from "@/types/customer";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export const useCustomer = () => {
    const { store } = useStore();

    const [customers, setCustomers] = useState<Customer[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchParam, setSearchParam] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState<CreateCustomerDto>({
        name: "",
        email: "",
        phone: "",
        phoneIsWhatsapp: false,
        whatsapp: "",
        zipCode: "",
        address: "",
        neighborhood: "",
        city: "",
        state: "",
        isDefault: false
    });

    const fetchCustomers = useCallback(async () => {
        setIsLoading(true);
        try {
            if (!store?.id) {
                toast.error("Loja não vinculada ao sistema!");
                return;
            }

            const response = await customerService.findCustomers(store.id);
            setCustomers(response.data);
        } catch (error) {
            console.error(error);
            toast.error("Erro ao buscar clientes");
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
            const customer = customers.find((c) => c.id === id);
            if (customer) {
                setForm({
                    name: customer.name,
                    email: customer.email || "",
                    phone: customer.phone || "",
                    phoneIsWhatsapp: customer.phoneIsWhatsapp || false,
                    whatsapp: customer.whatsapp || "",
                    zipCode: customer.zipCode || "",
                    address: customer.address || "",
                    neighborhood: customer.neighborhood || "",
                    city: customer.city || "",
                    state: customer.state || "",
                    isDefault: customer.isDefault || false
                });
                setEditingId(id);
            }
        } else {
            setForm({
                name: "",
                email: "",
                phone: "",
                phoneIsWhatsapp: false,
                whatsapp: "",
                zipCode: "",
                address: "",
                neighborhood: "",
                city: "",
                state: "",
                isDefault: false
            });
            setEditingId(null);
        }

        setIsOpen(true);
    };

    const handleSave = async () => {
        setIsLoading(true);
        if (!form.name.trim()) {
            toast.warning("Nome é obrigatorio");
            return;
        }

        try {
            if (editingId) {
                await customerService.updateCustomer(editingId, form);
            } else {
                await customerService.createCustomer(store.id!, form);
            }

            fetchCustomers();
            setEditingId(null);
            setForm({});
            setIsOpen(false);

            toast.success(`Cliente ${editingId ? 'atualizado' : 'criado'} com sucesso.`);
        } catch (error) {
            console.log(error)
            toast.error("Erro ao criar ou atualizar cliente");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            if (!id) {
                toast.error("Nenhuma cliente selecionado.");
            }

            const target = customers.find((c) => c.id === id);
            if (target?.isSystem) {
                toast.error("Não é possível deletar o cliente padrão");
                return;
            }

            await customerService.deleteCustomer(id);

            fetchCustomers();
            toast.success(`Cliente removido com sucesso.`);
        } catch (error) {
            console.log(error)
            toast.error("Erro ao remover cliente");
        } finally {
            setIsLoading(false);
        }
    }

    const filtered = useMemo(() => {
        return customers.filter((c) =>
            c.name.toLowerCase().includes(searchParam.toLowerCase()) ||
            c.phone?.includes(searchParam) ||
            c.email?.toLowerCase().includes(searchParam.toLowerCase())
        );
    }, [customers, searchParam]);

    useEffect(() => {
        if (store?.id) {
            void fetchCustomers();
        }
    }, [store?.id, fetchCustomers]);

    return {
        customers: filtered,
        isLoading,
        searchParam,
        isOpen,
        editingId,
        form,

        setIsOpen,
        setEditingId,
        setSearchParam,

        fetchCustomers,
        handleInputChange,
        handleOpenDialog,
        handleSave,
        handleDelete
    }
}