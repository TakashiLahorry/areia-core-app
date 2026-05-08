import { useStore } from "@/contexts/StoreContext";
import { paymentPlanService } from "@/service";
import { CreatePaymentPlanDto, PaymentPlan } from "@/types/payment-plan";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export const PAYMENT_PLAN_TYPE_OPTIONS = [
  { label: "A vista", value: "a_vista" },
  { label: "Crediário", value: "crediario" },
  { label: "Cartão de crédito", value: "credito" },
  { label: "Cartão de débito", value: "debito" },
  { label: "Pix", value: "pix" },
  { label: "Boleto", value: "boleto" },
  { label: "Outros", value: "outros" },
] as const;

const defaultForm: CreatePaymentPlanDto = {
  name: "",
  type: "a_vista",
  requiresDownPayment: false,
  downPayment: 0,
  maximumDiscount: 0,
  minimumPurchase: 0,
  installmentInterval: 30,
  generateInstallments: false,
  printsPaymentBooklet: false,
  quantityInstallments: 1,
  isDefault: false,
  isActive: true,
};

export function usePaymentPlan() {
  const { store } = useStore();
  const [paymentPlans, setPaymentPlans] = useState<PaymentPlan[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CreatePaymentPlanDto>(defaultForm);

  const fetchPaymentPlans = useCallback(async () => {
    if (!store?.id) return;
    setIsLoading(true);
    try {
      const response = await paymentPlanService.findPaymentPlans(store.id);
      setPaymentPlans(response.data ?? []);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao buscar planos de pagamento");
    } finally {
      setIsLoading(false);
    }
  }, [store?.id]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    const checked = type === "checkbox" ? (e.target as HTMLInputElement).checked : undefined;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "number" ? Number(value) : value,
    }));
  };

  const handleOpenDialog = (id?: string) => {
    if (id) {
      const existing = paymentPlans.find((pf) => pf.id === id);
      if (existing) {
        setForm({
          name: existing.name,
          type: existing.type,
          requiresDownPayment: existing.requiresDownPayment,
          downPayment: Number(existing.downPayment ?? 0),
          maximumDiscount: Number(existing.maximumDiscount ?? 0),
          minimumPurchase: Number(existing.minimumPurchase ?? 0),
          installmentInterval: Number(existing.installmentInterval ?? 0),
          generateInstallments: existing.generateInstallments,
          printsPaymentBooklet: existing.printsPaymentBooklet,
          quantityInstallments: Number(existing.quantityInstallments ?? 1),
          isDefault: existing.isDefault,
          isActive: existing.isActive,
        });
        setEditingId(id);
      }
    } else {
      setForm(defaultForm);
      setEditingId(null);
    }
    setIsOpen(true);
  };

  const handleSave = async () => {
    if (!store?.id) return;
    if (!form.name?.trim()) {
      toast.error("Informe o nome do plano.");
      return;
    }
    setIsLoading(true);
    try {
      if (editingId) {
        await paymentPlanService.updatePaymentPlan(editingId, form);
      } else {
        await paymentPlanService.createPaymentPlan(store.id, form);
      }
      await fetchPaymentPlans();
      setIsOpen(false);
      setEditingId(null);
      setForm(defaultForm);
      toast.success(editingId ? "Plano atualizado." : "Plano criado.");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao salvar plano de pagamento");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsLoading(true);
    try {
      await paymentPlanService.deletePaymentPlan(id);
      await fetchPaymentPlans();
      toast.success("Plano removido.");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao remover plano");
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = useMemo(
    () =>
      paymentPlans.filter(
        (plan) =>
          plan.name.toLowerCase().includes(searchParam.toLowerCase()) ||
          plan.type.toLowerCase().includes(searchParam.toLowerCase()),
      ),
    [paymentPlans, searchParam],
  );

  useEffect(() => {
    if (store?.id) void fetchPaymentPlans();
  }, [store?.id, fetchPaymentPlans]);

  return {
    paymentPlans: filtered,
    isLoading,
    searchParam,
    isOpen,
    editingId,
    form,
    setIsOpen,
    setSearchParam,
    fetchPaymentPlans,
    handleInputChange,
    handleOpenDialog,
    handleSave,
    handleDelete,
  };
}
