import { useStore } from "@/contexts/StoreContext";
import { paymentFormService } from "@/service";
import { CreatePaymentFormDto, PaymentForm } from "@/types/payment-form";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export const PAYMENT_FORM_TYPE_OPTIONS = [
  { label: "A vista", value: "a_vista" },
  { label: "Cartão (crédito e débito)", value: "cartao" },
  { label: "Pix", value: "pix" },
  { label: "Dinheiro", value: "dinheiro" },
  { label: "Transferência", value: "transferencia" },
  { label: "Boleto", value: "boleto" },
  { label: "Crediário", value: "crediario" },
  { label: "Outros", value: "outros" },
] as const;

export function usePaymentForm() {
  const { store } = useStore();
  const [paymentForms, setPaymentForms] = useState<PaymentForm[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CreatePaymentFormDto>({
    name: "",
    type: "a_vista",
    generateInstallments: false,
    quantityInstallments: 1,
    isActive: true,
  });

  const fetchPaymentForms = useCallback(async () => {
    if (!store?.id) {
      toast.error("Loja não vinculada ao sistema!");
      return;
    }
    setIsLoading(true);
    try {
      const response = await paymentFormService.findPaymentForms(store.id);
      setPaymentForms(response.data ?? []);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao buscar formas de pagamento");
    } finally {
      setIsLoading(false);
    }
  }, [store?.id]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    const checked =
      type === "checkbox"
        ? (e.target as HTMLInputElement).checked
        : undefined;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleToggleActive = (checked: boolean) => {
    setForm((prev) => ({ ...prev, isActive: checked }));
  };

  const handleOpenDialog = (id?: string) => {
    if (id) {
      const existing = paymentForms.find((pf) => pf.id === id);
      if (existing) {
        setForm({
          name: existing.name,
          type: existing.type,
          generateInstallments: Boolean(existing.generateInstallments),
          quantityInstallments: Number(existing.quantityInstallments) || 1,
          isActive: existing.isActive,
        });
        setEditingId(id);
      }
    } else {
      setForm({
        name: "",
        type: "a_vista",
        generateInstallments: false,
        quantityInstallments: 1,
        isActive: true,
      });
      setEditingId(null);
    }
    setIsOpen(true);
  };

  const handleSave = async () => {
    if (!form.name?.trim()) {
      toast.error("Informe o nome.");
      return;
    }
    if (!form.type?.trim()) {
      toast.error("Selecione o tipo.");
      return;
    }
    if (!store?.id) {
      toast.error("Loja não vinculada ao sistema!");
      return;
    }
    const wasEditing = Boolean(editingId);
    setIsLoading(true);
    try {
      if (editingId) {
        await paymentFormService.updatePaymentForm(editingId, form);
      } else {
        await paymentFormService.createPaymentForm(store.id, form);
      }
      await fetchPaymentForms();
      setEditingId(null);
      setForm({
        name: "",
        type: "a_vista",
        generateInstallments: false,
        quantityInstallments: 1,
        isActive: true,
      });
      setIsOpen(false);
      toast.success(wasEditing ? "Forma de pagamento atualizada." : "Forma criada.");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao salvar forma de pagamento");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsLoading(true);
    try {
      await paymentFormService.deletePaymentForm(id);
      await fetchPaymentForms();
      toast.success("Forma removida.");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao remover forma de pagamento");
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = useMemo(
    () =>
      paymentForms.filter(
        (pf) =>
          pf.name.toLowerCase().includes(searchParam.toLowerCase()) ||
          pf.type.toLowerCase().includes(searchParam.toLowerCase()),
      ),
    [paymentForms, searchParam],
  );

  useEffect(() => {
    if (store?.id) void fetchPaymentForms();
  }, [store?.id, fetchPaymentForms]);

  return {
    paymentForms: filtered,
    isLoading,
    searchParam,
    isOpen,
    editingId,
    form,

    setIsOpen,
    setSearchParam,

    fetchPaymentForms,
    handleInputChange,
    handleToggleActive,
    handleOpenDialog,
    handleSave,
    handleDelete,
  };
}
