import { useStore } from "@/contexts/StoreContext";
import { paymentFormService } from "@/service";
import { CreatePaymentFormDto, PaymentForm, PaymentFormType } from "@/types/payment-form";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getUserFacingApiMessage, normalizeAxiosApiError } from "@/lib/api-error";

export function usePaymentForm() {
  const { store } = useStore();
  const [paymentForms, setPaymentForms] = useState<PaymentForm[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CreatePaymentFormDto>({
    name: "",
    type: PaymentFormType.CASH,
    showInCheckout: true,
    isActive: true,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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
      toast.error(getUserFacingApiMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [store?.id]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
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
    setFieldErrors({});
    if (id) {
      const existing = paymentForms.find((pf) => pf.id === id);
      if (existing) {
        setForm({
          name: existing.name,
          type: existing.type,
          showInCheckout: existing.showInCheckout ?? true,
          isActive: existing.isActive,
        });
        setEditingId(id);
      }
    } else {
      setForm({
        name: "",
        type: PaymentFormType.CASH,
        showInCheckout: true,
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
    if (!form.type) {
      toast.error("Selecione o tipo da forma de pagamento.");
      return;
    }
    if (!store?.id) {
      toast.error("Loja não vinculada ao sistema!");
      return;
    }
    setFieldErrors({});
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
        type: PaymentFormType.CASH,
        showInCheckout: true,
        isActive: true,
      });
      setIsOpen(false);
      toast.success(wasEditing ? "Forma de pagamento atualizada." : "Forma criada.");
    } catch (error) {
      console.error(error);
      const norm = normalizeAxiosApiError(error);
      if (Object.keys(norm.fieldErrors).length > 0) {
        setFieldErrors(norm.fieldErrors);
      }
      toast.error(norm.message);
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
      toast.error(getUserFacingApiMessage(error));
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
    fieldErrors,
  };
}
