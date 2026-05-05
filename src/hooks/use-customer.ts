import { useStore } from "@/contexts/StoreContext";
import { customerService } from "@/service";
import { CreateCustomerDto, Customer } from "@/types/customer";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";
import {
  digitsOnly,
  isValidBrazilPhoneLength,
  isValidWhatsappTenDigits,
  normalizePhoneFromApi,
  normalizeWhatsappFromApi,
  phoneToNationalPayload,
  phoneDigitsToPayload,
  whatsappFromMobileToPayload,
  whatsappFromTenToPayload,
  mobileDigitsToWhatsappDisplayDigits,
} from "@/lib/brazil-contact";
import { fetchViaCep } from "@/lib/viacep";

export const useCustomer = () => {
  const { store } = useStore();
  const [searchParams] = useSearchParams();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParam, setSearchParam] = useState(() => searchParams.get("q") ?? "");
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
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
    isActive: true,
    status: "in_days",
    isDefault: false,
  });

  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    try {
      if (!store?.id) {
        toast.error("Loja não vinculada ao sistema!");
        return;
      }

      const response = await customerService.findCustomers(store.id);
      setCustomers(response.data ?? []);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao buscar clientes");
    } finally {
      setIsLoading(false);
    }
  }, [store?.id]);

  const handlePhoneInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const d = digitsOnly(e.target.value).slice(0, 11);
    setForm((prev) => {
      const next = { ...prev, phone: d };
      if (prev.phoneIsWhatsapp && d.length === 11 && d[2] === "9") {
        return { ...next, whatsapp: mobileDigitsToWhatsappDisplayDigits(d) };
      }
      return next;
    });
  }, []);

  const handleWhatsappInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const d = digitsOnly(e.target.value).slice(0, 10);
    setForm((prev) => ({ ...prev, whatsapp: d }));
  }, []);

  const handlePhoneIsWhatsappChange = useCallback((checked: boolean) => {
    setForm((prev) => {
      if (checked) {
        const p = phoneToNationalPayload(prev.phone || "");
        const wa =
          p.length === 11 && p[2] === "9" ? mobileDigitsToWhatsappDisplayDigits(p) : prev.whatsapp;
        return { ...prev, phoneIsWhatsapp: true, whatsapp: wa };
      }
      return { ...prev, phoneIsWhatsapp: false };
    });
  }, []);

  const handlePhoneBlur = useCallback(async () => {
    const d = phoneToNationalPayload(form.phone || "");
    if (d.length < 10) return;
    try {
      const res = await customerService.findCustomerByPhone(d);
      const c = res.data as Customer | null;
      if (!c?.id) return;
      setForm((prev) => ({
        ...prev,
        name: c.name || prev.name,
        email: c.email || prev.email,
        phone: normalizePhoneFromApi(c.phone),
        phoneIsWhatsapp: c.phoneIsWhatsapp ?? prev.phoneIsWhatsapp,
        whatsapp: c.phoneIsWhatsapp
          ? (() => {
            const pd = normalizePhoneFromApi(c.phone);
            return pd.length === 11 && pd[2] === "9"
              ? mobileDigitsToWhatsappDisplayDigits(pd)
              : normalizeWhatsappFromApi(c.whatsapp);
          })()
          : normalizeWhatsappFromApi(c.whatsapp),
        zipCode: digitsOnly(c.zipCode || "").slice(0, 8),
        address: c.address || prev.address,
        neighborhood: c.neighborhood || prev.neighborhood,
        city: c.city || prev.city,
        state: (c.state || "").slice(0, 2).toUpperCase(),
        isDefault: c.isDefault ?? prev.isDefault,
      }));
      toast.success("Cliente encontrado — dados preenchidos.");
    } catch { }
  }, [form.phone]);

  const handleZipBlur = useCallback(async () => {
    const cep = digitsOnly(form.zipCode || "").slice(0, 8);
    if (cep.length !== 8) return;
    const data = await fetchViaCep(cep);
    if (!data) {
      toast.error("CEP não encontrado.");
      return;
    }
    setForm((prev) => ({
      ...prev,
      address: data.logradouro || prev.address,
      neighborhood: data.bairro || prev.neighborhood,
      city: data.localidade || prev.city,
      state: (data.uf || prev.state || "").slice(0, 2).toUpperCase(),
    }));
  }, [form.zipCode]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    const isCheckbox = type === "checkbox";
    const isNumber = type === "number";
    const checked = isCheckbox ? (e.target as HTMLInputElement).checked : undefined;

    setForm((prev) => {
      let newValue: string | number | boolean | undefined = value;
      if (isCheckbox) newValue = checked;
      if (isNumber) newValue = value === "" ? 0 : Number(value);
      if (name === "zipCode" && typeof newValue === "string") {
        newValue = digitsOnly(newValue).slice(0, 8);
      }
      if (name === "state" && typeof newValue === "string") {
        newValue = newValue.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2);
      }
      return { ...prev, [name]: newValue };
    });
  };

  const handleOpenDialog = (id?: string) => {
    if (id) {
      const customer = customers.find((c) => c.id === id);
      if (customer) {
        const pd = normalizePhoneFromApi(customer.phone);
        setForm({
          name: customer.name,
          email: customer.email || "",
          phone: pd,
          phoneIsWhatsapp: customer.phoneIsWhatsapp || false,
          whatsapp: customer.phoneIsWhatsapp
            ? pd.length === 11 && pd[2] === "9"
              ? mobileDigitsToWhatsappDisplayDigits(pd)
              : normalizeWhatsappFromApi(customer.whatsapp)
            : normalizeWhatsappFromApi(customer.whatsapp),
          zipCode: digitsOnly(customer.zipCode || "").slice(0, 8),
          address: customer.address || "",
          neighborhood: customer.neighborhood || "",
          city: customer.city || "",
          state: (customer.state || "").slice(0, 2).toUpperCase(),
          isActive: customer.isActive ?? true,
          status: customer.status ?? "in_days",
          isDefault: customer.isDefault || false,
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
        isActive: true,
        status: "in_days",
        isDefault: false,
      });
      setEditingId(null);
    }

    setIsOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.warning("Nome é obrigatório");
      return;
    }

    const phoneDigits = phoneToNationalPayload(form.phone || "");
    if (!isValidBrazilPhoneLength(phoneDigits)) {
      toast.warning("Informe um telefone válido (10 ou 11 dígitos).");
      return;
    }

    let whatsappOut = "";
    if (form.phoneIsWhatsapp) {
      if (phoneDigits.length !== 11 || phoneDigits[2] !== "9") {
        toast.warning("Para «É WhatsApp», use celular com 11 dígitos (com o 9).");
        return;
      }
      whatsappOut = whatsappFromMobileToPayload(phoneDigits);
    } else {
      const w10 = digitsOnly(form.whatsapp || "").slice(0, 10);
      if (!isValidWhatsappTenDigits(w10)) {
        toast.warning("WhatsApp inválido: (DD) + 8 dígitos sem o 9 inicial do celular.");
        return;
      }
      whatsappOut = whatsappFromTenToPayload(w10);
    }

    const payload: CreateCustomerDto = {
      ...form,
      phone: phoneDigitsToPayload(phoneDigits),
      whatsapp: whatsappOut,
      zipCode: digitsOnly(form.zipCode || "").slice(0, 8),
    };

    const wasEditing = Boolean(editingId);

    setIsLoading(true);
    try {
      if (!store?.id) {
        toast.error("Loja não vinculada ao sistema!");
        return;
      }
      if (editingId) {
        await customerService.updateCustomer(editingId, payload);
      } else {
        await customerService.createCustomer(store.id, payload);
      }

      fetchCustomers();
      setEditingId(null);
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
        isActive: true,
        status: "in_days",
        isDefault: false,
      });
      setIsOpen(false);

      toast.success(`Cliente ${wasEditing ? "atualizado" : "criado"} com sucesso.`);
    } catch (error) {
      console.log(error);
      toast.error("Erro ao criar ou atualizar cliente");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      if (!id) {
        toast.error("Nenhum cliente selecionado.");
      }

      const target = customers.find((c) => c.id === id);
      if (target?.isSystem || !target.store) {
        toast.error("Não é possível deletar o cliente padrão ou cliente não vinculado a loja");
        return;
      }

      await customerService.deleteCustomer(id);

      fetchCustomers();
      toast.success("Cliente removido com sucesso.");
    } catch (error) {
      console.log(error);
      toast.error("Erro ao remover cliente");
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(searchParam.toLowerCase()) ||
        c.phone?.includes(searchParam) ||
        c.email?.toLowerCase().includes(searchParam.toLowerCase()),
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
    handlePhoneInputChange,
    handleWhatsappInputChange,
    handlePhoneBlur,
    handleZipBlur,
    handlePhoneIsWhatsappChange,
    handleOpenDialog,
    handleSave,
    handleDelete,
  };
};
