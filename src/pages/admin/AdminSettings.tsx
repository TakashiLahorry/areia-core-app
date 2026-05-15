import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useAuth } from "@/contexts/AuthContext";
import { licenseService, storeConfigService, storeService, uploadService } from "@/service";
import { Loader2, Plus, Search, Upload } from "lucide-react";
import { THEME_PALETTES, ThemeColors, ThemePaletteName, themeColorsFromPalette } from "@/types/theme";
import type { StoreConfig } from "@/types/store-config";
import type { Store, UpdateStoreDto } from "@/types/store";
import type { License } from "@/types/license";
import { CrudDataTable } from "@/components/crud/CrudDataTable";
import {
  paymentFormTableActions,
  paymentFormTableSchema,
} from "@/schemas/payment-form.table.schema";
import { usePaymentForm } from "@/hooks/use-payment-form";
import { usePaymentPlan, PAYMENT_PLAN_TYPE_OPTIONS } from "@/hooks/use-payment-plan";
import {
  paymentPlanTableActions,
  paymentPlanTableSchema,
} from "@/schemas/payment-plan.table.schema";
import { PaymentFormType } from "@/types/payment-form";
import WhatsAppSection from "./whatsapp/WhatsAppSection";
import SettingsUsersTab from "./settings/SettingsUsersTab";
import SettingsStoresTab from "./settings/SettingsStoresTab";
import type { PrintTemplateModel } from "@/types/store-config";
import {
  formatPhoneStoreInput,
  formatWhatsappStoreInput,
  phoneStoreInputToPayload,
  whatsappStoreInputToPayload,
  phonePayloadToDigitsOnly,
  whatsappPayloadToDigitsOnly,
  digitsOnly,
} from "@/lib/brazil-contact";
import { getLicenseCalendarDaysRemaining } from "@/lib/license-dates";

const generateSlug = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

function hydrateGeneralFromStore(
  store: Store,
  setOpen: (o: boolean) => void,
  setLogoUrl: (u: string) => void,
  setCoverImageUrl: (u: string) => void,
  setFormData: React.Dispatch<React.SetStateAction<ReturnType<typeof emptyForm>>>,
) {
  setOpen(store.open);
  setLogoUrl(store.logoUrl ?? "");
  setCoverImageUrl(store.coverImageUrl ?? "");
  setFormData({
    name: store.name,
    slug: store.slug,
    hours: store.openingHours || "",
    description: store.description || "",
    whatsAppNumber: whatsappPayloadToDigitsOnly(store.whatsAppNumber),
    instagramLink: store.instagramLink || "",
    email: store.email || "",
    cellphone: phonePayloadToDigitsOnly(store.cellphone),
    zipCode: store.zipCode || "",
    address: store.address || "",
    city: store.city || "",
    state: store.state || "",
    deliveryFee: store.deliveryFee != null ? String(store.deliveryFee) : "",
    minimumOrderAmount:
      store.minimumOrderAmount != null ? String(store.minimumOrderAmount) : "",
    subdomain: store.subdomain || "",
    mpAccessToken: store.config?.mpAccessToken || "",
    mpPublicKey: store.config?.mpPublicKey || "",
  });
}

const emptyForm = () => ({
  name: "",
  slug: "",
  hours: "",
  description: "",
  whatsAppNumber: "",
  instagramLink: "",
  email: "",
  cellphone: "",
  zipCode: "",
  address: "",
  city: "",
  state: "",
  deliveryFee: "",
  minimumOrderAmount: "",
  subdomain: "",
  mpAccessToken: "",
  mpPublicKey: "",
});

export default function AdminSettings() {
  const { isLoading: authIsLoading } = useAuth();
  const {
    store,
    isLoading: storeIsLoading,
    error: storeError,
    refreshStore,
    setStore,
  } = useStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverImageInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [coverImageUrl, setCoverImageUrl] = useState<string>("");
  const [formData, setFormData] = useState(() => emptyForm());

  const [storeCfgLoading, setStoreCfgLoading] = useState(false);
  const [savingStoreConfig, setSavingStoreConfig] = useState(false);
  const [preferStoreDefaultCustomer, setPreferStoreDefaultCustomer] =
    useState(false);
  const [onlyStoreCustomers, setOnlyStoreCustomers] = useState(false);
  const [offersDelivery, setOffersDelivery] = useState(false);
  const [storefrontNewOrderSound, setStorefrontNewOrderSound] = useState(true);
  const [cfgPaletteOverride, setCfgPaletteOverride] = useState<
    ThemePaletteName | ""
  >("");
  const [licenseInfo, setLicenseInfo] = useState<License | null>(null);
  const [licenseInfoLoading, setLicenseInfoLoading] = useState(false);
  const [interest, setInterest] = useState<string>("0");
  const [fine, setFine] = useState<string>("0");
  const [pixKey, setPixKey] = useState<string>("");
  const [mpAccessToken, setMpAccessToken] = useState<string>("");
  const [mpPublicKey, setMpPublicKey] = useState<string>("");
  const [templateOrderModel, setTemplateOrderModel] = useState<PrintTemplateModel>("a4");
  const [templateReceiptModel, setTemplateReceiptModel] = useState<PrintTemplateModel>("a4");

  const multiStoreEnabled = !!licenseInfo?.features?.multiStore;

  const pf = usePaymentForm();
  const paymentFormTypeOptions: Array<{ value: PaymentFormType; label: string }> = [
    { value: PaymentFormType.PIX, label: "Pix" },
    { value: PaymentFormType.CREDIT_CARD, label: "Cartao de credito" },
    { value: PaymentFormType.DEBIT_CARD, label: "Cartao de debito" },
    { value: PaymentFormType.CASH, label: "Dinheiro" },
    { value: PaymentFormType.BOLETO, label: "Boleto" },
  ];

  const pp = usePaymentPlan();
  const financialFeatureEnabled = licenseInfo?.features?.financial !== false;
  const planTypeOptionsForLicense = useMemo(
    () =>
      financialFeatureEnabled
        ? PAYMENT_PLAN_TYPE_OPTIONS
        : PAYMENT_PLAN_TYPE_OPTIONS.filter(
          (option) => option.value !== "boleto" && option.value !== "crediario",
        ),
    [financialFeatureEnabled],
  );

  useEffect(() => {
    if (financialFeatureEnabled) return;
    if (pp.form.type !== "boleto" && pp.form.type !== "crediario") return;
    pp.handleInputChange({
      target: { name: "type", type: "select-one", value: "a_vista" },
    } as React.ChangeEvent<HTMLSelectElement>);
  }, [financialFeatureEnabled, pp, pp.form.type]);

  const cfgPreviewColors = useMemo((): ThemeColors => {
    if (cfgPaletteOverride && cfgPaletteOverride in THEME_PALETTES) {
      return THEME_PALETTES[cfgPaletteOverride].colors;
    }
    const st = store?.theme;
    if (st && "colors" in st && st.colors) return st.colors;
    const p =
      st && "palette" in st && st.palette in THEME_PALETTES
        ? st.palette
        : ("light" as ThemePaletteName);
    return THEME_PALETTES[p].colors;
  }, [cfgPaletteOverride, store?.theme]);

  const lastHydratedStoreId = useRef<string | null>(null);
  useEffect(() => {
    if (!store) return;
    if (lastHydratedStoreId.current === store.id) return;
    lastHydratedStoreId.current = store.id;
    hydrateGeneralFromStore(store, setOpen, setLogoUrl, setCoverImageUrl, setFormData);
  }, [store]);

  useEffect(() => {
    let cancelled = false;
    if (!store?.id) return;
    void (async () => {
      setStoreCfgLoading(true);
      try {
        const res = await storeConfigService.findStoreConfig(store.id);
        if (cancelled) return;
        const cfg = res.data;

        setPreferStoreDefaultCustomer(!!cfg.preferStoreDefaultCustomer);
        setOnlyStoreCustomers(!!cfg.onlyStoreCustomers);
        setOffersDelivery(!!cfg.offersDelivery);
        setStorefrontNewOrderSound(cfg.storefrontNewOrderSound !== false);
        setCfgPaletteOverride(cfg.themePalette ?? "");
        setInterest(String(cfg.interest ?? 0));
        setFine(String(cfg.fine ?? 0));
        setPixKey(cfg.pixKey ?? "");
        setMpAccessToken(cfg.mpAccessToken ?? "");
        setMpPublicKey(cfg.mpPublicKey ?? "");
        setTemplateOrderModel(cfg.templateOrderModel ?? "a4");
        setTemplateReceiptModel(cfg.templateReceiptModel ?? "a4");
        if (!cancelled) {
          setStore((prev) => {
            if (!prev || prev.id !== store.id) return prev;
            return { ...prev, config: cfg };
          });
        }
      } catch {
        toast.error("Não foi possível carregar configurações internas da loja.");
      } finally {
        if (!cancelled) setStoreCfgLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [store?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!store?.tenant?.id) {
      setLicenseInfo(null);
      return;
    }

    const tenantLicense = store.tenant.license ?? null;
    if (tenantLicense) {
      setLicenseInfo(tenantLicense);
      return;
    }

    setLicenseInfoLoading(true);
    void (async () => {
      try {
        const res = await licenseService.findLicense(store.tenant.id);
        if (!cancelled) {
          setLicenseInfo(res.data ?? null);
        }
      } catch {
        if (!cancelled) {
          setLicenseInfo(null);
        }
      } finally {
        if (!cancelled) {
          setLicenseInfoLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store?.tenant?.id, store?.tenant?.license]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!store) return;
    const { name, value } = e.target;

    if (name === "name") {
      const newSlug = generateSlug(value);
      setFormData((prev) => ({
        ...prev,
        name: value,
        slug: newSlug,
        subdomain: newSlug,
      }));
    } else if (name === "cellphone") {
      const digitsValue = digitsOnly(value).slice(0, 11);
      setFormData((prev) => ({ ...prev, [name]: digitsValue }));
    } else if (name === "whatsAppNumber") {
      const digitsValue = digitsOnly(value).slice(0, 10);
      setFormData((prev) => ({ ...prev, [name]: digitsValue }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleLogoFile = async (file: File) => {
    if (!store) return;
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const response: { data?: { url?: string } } =
        await uploadService.uploadImage(fd);
      const url = response?.data?.url;
      if (!url) {
        toast.error("Falha ao receber URL da imagem.");
        return;
      }
      setLogoUrl(url);
      setStore({ ...store, logoUrl: url });
      toast.success("Logo enviada. Lembre de salvar as alterações.");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao enviar imagem.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleCoverImageFile = async (file: File) => {
    if (!store) return;
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const response: { data?: { url?: string } } =
        await uploadService.uploadImage(fd);
      const url = response?.data?.url;
      if (!url) {
        toast.error("Falha ao receber URL da imagem.");
        return;
      }
      setCoverImageUrl(url);
      setStore({ ...store, coverImageUrl: url });
      toast.success("Imagem de capa enviada. Lembre de salvar as alterações.");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao enviar imagem.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!store) return;
    setIsSaving(true);
    try {
      const normalizeOptionalText = (value: string) => {
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : undefined;
      };
      const normalizeOptionalNumber = (value: string) => {
        const trimmed = value.trim();
        if (!trimmed) return undefined;
        const parsed = Number(trimmed);
        return Number.isFinite(parsed) ? parsed : undefined;
      };

      const payload: UpdateStoreDto = {
        tenant: store.tenant?.id,
        name: formData.name,
        slug: formData.slug,
        open,
        logoUrl,
        coverImageUrl,
      };

      const optionalFields = {
        openingHours: normalizeOptionalText(formData.hours),
        description: normalizeOptionalText(formData.description),
        whatsAppNumber: formData.whatsAppNumber ? whatsappStoreInputToPayload(formData.whatsAppNumber) : undefined,
        instagramLink: normalizeOptionalText(formData.instagramLink),
        email: normalizeOptionalText(formData.email),
        cellphone: formData.cellphone ? phoneStoreInputToPayload(formData.cellphone) : undefined,
        zipCode: normalizeOptionalText(formData.zipCode),
        address: normalizeOptionalText(formData.address),
        city: normalizeOptionalText(formData.city),
        state: normalizeOptionalText(formData.state),
        deliveryFee: normalizeOptionalNumber(formData.deliveryFee),
        minimumOrderAmount: normalizeOptionalNumber(formData.minimumOrderAmount),
        subdomain: normalizeOptionalText(formData.subdomain),
      };

      Object.entries(optionalFields).forEach(([key, value]) => {
        if (value !== undefined) {
          (payload as unknown as Record<string, unknown>)[key] = value;
        }
      });

      await storeService.updateStore(store.id, payload);
      await refreshStore();
      toast.success("Configurações salvas.");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao salvar configurações.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveStoreConfig = async () => {
    if (!store) return;
    setSavingStoreConfig(true);
    try {
      const body: Record<string, unknown> = {
        preferStoreDefaultCustomer,
        onlyStoreCustomers,
        offersDelivery,
        storefrontNewOrderSound,
        interest: Number(interest || 0),
        fine: Number(fine || 0),
        pixKey: pixKey.trim() || null,
        mpAccessToken: mpAccessToken.trim() || null,
        mpPublicKey: mpPublicKey.trim() || null,
        templateOrderModel,
        templateReceiptModel,
      };
      if (cfgPaletteOverride && cfgPaletteOverride in THEME_PALETTES) {
        const palette = cfgPaletteOverride as ThemePaletteName;
        body.themePalette = palette;
        body.themeColors = themeColorsFromPalette(palette);
      } else {
        body.themePalette = null;
        body.themeColors = null;
      }
      const res = await storeConfigService.updateStoreConfig(store.id, body);
      if (res.data) {
        setStore((prev) => {
          if (!prev || prev.id !== store.id) return prev;
          return {
            ...prev,
            config: { ...(prev.config as StoreConfig | undefined), ...res.data } as StoreConfig,
          };
        });
      }
      toast.success("Configurações da loja salvas.");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao salvar configurações da loja.");
    } finally {
      setSavingStoreConfig(false);
    }
  };

  if (authIsLoading || (storeIsLoading && !store)) {
    return (
      <div className="flex items-center justify-center py-12">
        <span>
          {storeError
            ? `Erro: ${storeError}`
            : authIsLoading
              ? "Restaurando sessão..."
              : "Carregando loja..."}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full max-w-5xl">
      <div>
        <h2 className="text-3xl md:text-4xl font-normal tracking-tight mb-1">
          Configurações
        </h2>
        <p className="text-sm text-muted-foreground">
          Identidade da loja, preferências internas e formas de pagamento aceitas no PDV.
        </p>
      </div>

      <Tabs defaultValue="geral" className="w-full space-y-4">
        <TabsList className="flex-wrap h-auto gap-1 rounded-full p-1 border border-border/60 bg-card shadow-card">
          <TabsTrigger value="geral">Geral</TabsTrigger>
          <TabsTrigger value="interno">Preferências da loja</TabsTrigger>
          <TabsTrigger value="pagamentos">Formas de pagamento</TabsTrigger>
          <TabsTrigger value="planos-pagamento">Planos de pagamento</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
          {multiStoreEnabled ? (
            <TabsTrigger value="lojas">Lojas</TabsTrigger>
          ) : null}
          <TabsTrigger value="usuarios">Usuários da loja</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="space-y-6 max-w-3xl">
          <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
            <div>
              <h3 className="font-semibold">Identidade</h3>
              <p className="text-sm text-muted-foreground">
                Nome, logo e descrição pública.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Nome da loja</Label>
                <Input id="name" name="name" value={formData.name} onChange={handleInputChange} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slug">URL pública</Label>
                <div className="flex rounded-md border border-input overflow-hidden">
                  <span className="px-3 py-2 text-sm bg-muted text-muted-foreground border-r border-input font-mono">
                    /loja/
                  </span>
                  <input
                    id="slug"
                    name="slug"
                    value={formData.slug}
                    disabled
                    className="flex-1 px-3 py-2 text-sm bg-muted text-muted-foreground outline-none cursor-not-allowed"
                  />
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Logo</Label>
                <div className="flex items-center gap-3">
                  <div className="grid h-14 w-14 place-items-center rounded-lg bg-secondary border border-border overflow-hidden">
                    {logoUrl ? (
                      <img src={logoUrl} alt={store.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-2xl">{store.name.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleLogoFile(file);
                      e.target.value = "";
                    }}
                  />
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                    {isUploading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                        Enviando…
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5 mr-1.5" />
                        Trocar imagem
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Imagem de capa da loja</Label>
                <div className="flex items-center gap-3">
                  <div className="grid h-14 w-20 place-items-center rounded-lg bg-secondary border border-border overflow-hidden">
                    {coverImageUrl ? (
                      <img src={coverImageUrl} alt="Capa da loja" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs text-muted-foreground text-center px-1">Sem imagem</span>
                    )}
                  </div>
                  <input
                    ref={coverImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleCoverImageFile(file);
                      e.target.value = "";
                    }}
                  />
                  <Button variant="outline" size="sm" onClick={() => coverImageInputRef.current?.click()} disabled={isUploading}>
                    {isUploading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                        Enviando…
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5 mr-1.5" />
                        Trocar imagem
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
            <div>
              <h3 className="font-semibold">Contato e Redes Sociais</h3>
              <p className="text-sm text-muted-foreground">Informações de contato e links de redes sociais.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cellphone">Celular</Label>
                <Input
                  id="cellphone"
                  name="cellphone"
                  placeholder="(DD) 9 8176-0298"
                  value={formatPhoneStoreInput(formData.cellphone)}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="whatsAppNumber">WhatsApp</Label>
                <Input
                  id="whatsAppNumber"
                  name="whatsAppNumber"
                  placeholder="(DD) 8176-0298"
                  value={formatWhatsappStoreInput(formData.whatsAppNumber)}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="instagramLink">Instagram</Label>
                <Input id="instagramLink" name="instagramLink" value={formData.instagramLink} onChange={handleInputChange} />
              </div>
            </div>
          </section>

          <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
            <div>
              <h3 className="font-semibold">Endereço</h3>
              <p className="text-sm text-muted-foreground">Local de operação da loja.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">Endereço</Label>
              <Input id="address" name="address" value={formData.address} onChange={handleInputChange} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="zipCode">CEP</Label>
                <Input id="zipCode" name="zipCode" value={formData.zipCode} onChange={handleInputChange} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="city">Cidade</Label>
                <Input id="city" name="city" value={formData.city} onChange={handleInputChange} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="state">Estado</Label>
              <Input id="state" name="state" value={formData.state} onChange={handleInputChange} />
            </div>
          </section>

          <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
            <div>
              <h3 className="font-semibold">Descrição Pública</h3>
              <p className="text-sm text-muted-foreground">Descrição da loja exibida para clientes.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Descrição</Label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                className="flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Descreva sua loja..."
              />
            </div>
          </section>

          <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
            <div>
              <h3 className="font-semibold">Operação</h3>
              <p className="text-sm text-muted-foreground">Status, horários e políticas de entrega.</p>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <div>
                <div className="font-medium text-sm">Loja {open ? "aberta" : "fechada"}</div>
                <div className="text-xs text-muted-foreground">Quando fechada, os clientes não conseguem finalizar pedidos.</div>
              </div>
              <Switch checked={open} onCheckedChange={setOpen} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hours">Horário de funcionamento</Label>
              <Input id="hours" name="hours" value={formData.hours} onChange={handleInputChange} placeholder="Ex: 08:00 às 22:00" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="deliveryFee">Taxa de Entrega (R$)</Label>
                <Input
                  id="deliveryFee"
                  name="deliveryFee"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.deliveryFee}
                  onChange={(e) => setFormData((prev) => ({ ...prev, deliveryFee: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="minimumOrderAmount">Valor Mínimo do Pedido (R$)</Label>
                <Input
                  id="minimumOrderAmount"
                  name="minimumOrderAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.minimumOrderAmount}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, minimumOrderAmount: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="subdomain">Subdomínio (opcional)</Label>
              <Input id="subdomain" name="subdomain" value={formData.subdomain} disabled className="bg-muted text-muted-foreground cursor-not-allowed" />
            </div>
          </section>

          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={isSaving}>
              Cancelar
            </Button>
            <Button onClick={handleSaveSettings} disabled={isSaving || isUploading}>
              {isSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Salvando…
                </>
              ) : (
                "Salvar alterações gerais"
              )}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="interno" className="space-y-6 max-w-3xl">
          {storeCfgLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground text-sm py-12">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
            </div>
          ) : (
            <>
              <section className="rounded-bento border border-border/60 bg-card p-6 space-y-4 shadow-card">
                <h3 className="font-semibold">Licenciamento</h3>
                <p className="text-sm text-muted-foreground">
                  Informações da licença da loja.
                </p>
                {licenseInfoLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" /> Carregando licença...
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <div className="text-xs text-muted-foreground">Status</div>
                      <div>{licenseInfo?.active ? "Ativa" : "Inativa"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Tipo</div>
                      <div className="uppercase">{licenseInfo?.licenseType ?? "—"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Início</div>
                      <div>
                        {licenseInfo?.startDate
                          ? new Date(licenseInfo.startDate).toLocaleDateString("pt-BR")
                          : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Expiração</div>
                      <div>
                        {licenseInfo?.expirationDate
                          ? new Date(licenseInfo.expirationDate).toLocaleDateString("pt-BR")
                          : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Dias restantes</div>
                      <div>
                        {licenseInfo?.expirationDate
                          ? licenseInfo.daysRemaining !== undefined
                            ? licenseInfo.daysRemaining
                            : getLicenseCalendarDaysRemaining(licenseInfo)
                          : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Código de ativação usado</div>
                      <div>{licenseInfo?.activationUsed ? "Sim" : "Não"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Feature WhatsApp</div>
                      <div>{licenseInfo?.features?.whatsapp ? "Habilitada" : "Bloqueada"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Feature Financeiro</div>
                      <div>{licenseInfo?.features?.financial ? "Habilitada" : "Bloqueada"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Multi-loja</div>
                      <div>
                        {licenseInfo?.features?.multiStore
                          ? `Habilitada (máx. ${licenseInfo.features.maxStores ?? 1} lojas)`
                          : "Bloqueada"}
                      </div>
                    </div>

                  </div>
                )}
              </section>


              <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
                <h3 className="font-semibold">Modelos de impressão</h3>
                <p className="text-sm text-muted-foreground">
                  Layout dos PDFs de pedidos e recebimentos (diretos e parcelas).
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cfg-template-order">Pedidos</Label>
                    <select
                      id="cfg-template-order"
                      value={templateOrderModel}
                      onChange={(e) =>
                        setTemplateOrderModel(e.target.value as PrintTemplateModel)
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="a4">A4 (padrão)</option>
                      <option value="reduced">Reduzido</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cfg-template-receipt">Recebimentos</Label>
                    <select
                      id="cfg-template-receipt"
                      value={templateReceiptModel}
                      onChange={(e) =>
                        setTemplateReceiptModel(e.target.value as PrintTemplateModel)
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="a4">A4 (padrão)</option>
                      <option value="reduced">Reduzido</option>
                    </select>
                  </div>
                </div>
              </section>
              <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
                <h3 className="font-semibold">Clientes no PDV e catálogo</h3>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div>
                    <div className="font-medium text-sm">Preferir cliente padrão da loja</div>
                    <div className="text-xs text-muted-foreground">Ao abrir uma venda, priorizar automaticamente o cliente marcado como padrão nesta loja.</div>
                  </div>
                  <Switch checked={preferStoreDefaultCustomer} onCheckedChange={setPreferStoreDefaultCustomer} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div>
                    <div className="font-medium text-sm">Apenas clientes desta loja</div>
                    <div className="text-xs text-muted-foreground">Restringe cadastros utilizados apenas ao escopo configurado pela loja.</div>
                  </div>
                  <Switch checked={onlyStoreCustomers} onCheckedChange={setOnlyStoreCustomers} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div>
                    <div className="font-medium text-sm">Oferecer entrega no catálogo online</div>
                    <div className="text-xs text-muted-foreground">
                      Se ativado, o cliente pode escolher entrega (com taxa da loja) ou retirada na loja. Retirada na loja continua sempre disponível.
                    </div>
                  </div>
                  <Switch checked={offersDelivery} onCheckedChange={setOffersDelivery} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div>
                    <div className="font-medium text-sm">Som ao receber pedido online</div>
                    <div className="text-xs text-muted-foreground">
                      Toca um alerta no painel quando chegar um pedido novo pelo catálogo (polling ~30s).
                    </div>
                  </div>
                  <Switch checked={storefrontNewOrderSound} onCheckedChange={setStorefrontNewOrderSound} />
                </div>
              </section>

              <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
                <h3 className="font-semibold">Parâmetros financeiros</h3>
                <p className="text-sm text-muted-foreground">
                  Campos preparados para o módulo financeiro (juros e multa).
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cfg-interest">Juros (%)</Label>
                    <Input
                      id="cfg-interest"
                      type="number"
                      min="0"
                      step="0.01"
                      value={interest}
                      onChange={(e) => setInterest(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cfg-fine">Multa (%)</Label>
                    <Input
                      id="cfg-fine"
                      type="number"
                      min="0"
                      step="0.01"
                      value={fine}
                      onChange={(e) => setFine(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cfg-pix-key">Chave Pix da loja</Label>
                  <Input
                    id="cfg-pix-key"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="Opcional. Obrigatória para gerar parcelas com carnê."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cfg-mp-access-token">Mercado Pago Access Token</Label>
                  <Input
                    id="cfg-mp-access-token"
                    type="password"
                    value={mpAccessToken}
                    onChange={(e) => setMpAccessToken(e.target.value)}
                    placeholder="APP_USR-..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cfg-mp-public-key">Mercado Pago Public Key</Label>
                  <Input
                    id="cfg-mp-public-key"
                    value={mpPublicKey}
                    onChange={(e) => setMpPublicKey(e.target.value)}
                    placeholder="APP_USR-..."
                  />
                </div>
              </section>

              <section className="rounded-bento border border-border/60 bg-card p-6 space-y-5 shadow-card">
                <div>
                  <h3 className="font-semibold">Aparência do painel admin</h3>
                  <p className="text-sm text-muted-foreground">
                    A paleta é salva nas configurações internas da loja e aplicada neste painel (sidebar, botões e textos).
                    Em &quot;Padrão da loja&quot; usamos o tema público da loja, se existir; caso contrário, a paleta clara.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCfgPaletteOverride("")}
                    className={`rounded-full border px-3 py-1.5 text-sm ${!cfgPaletteOverride
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground"
                      }`}
                  >
                    Padrão da loja
                  </button>
                  {(Object.entries(THEME_PALETTES) as Array<[ThemePaletteName, { label: string; colors: ThemeColors }]>).map(
                    ([key, p]) => {
                      const active = cfgPaletteOverride === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setCfgPaletteOverride(key)}
                          className={`group flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-all ${active
                            ? "border-foreground bg-foreground text-background"
                            : "border-border hover:border-foreground/40"
                            }`}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ background: p.colors.primary }}
                          />
                          {p.label}
                        </button>
                      );
                    },
                  )}
                </div>
                <div className="rounded-lg border border-border p-4 bg-secondary/30">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Pré-visualização</div>
                  <div className="flex items-center gap-3 mb-3">
                    <button
                      type="button"
                      className="rounded-md px-4 py-2 text-sm font-medium text-background"
                      style={{
                        background: cfgPreviewColors.primary,
                        color: cfgPreviewColors.primaryForeground,
                      }}
                    >
                      Botão primário
                    </button>
                    <span
                      className="rounded-md px-3 py-1.5 text-xs font-medium"
                      style={{
                        background: cfgPreviewColors.secondary,
                        color: cfgPreviewColors.secondaryForeground,
                      }}
                    >
                      Destaque
                    </span>
                  </div>
                  <div
                    className="rounded-md border p-3"
                    style={{
                      background: cfgPreviewColors.sidebarBackground,
                      borderColor: cfgPreviewColors.sidebarBorder,
                    }}
                  >
                    <div className="text-sm font-medium" style={{ color: cfgPreviewColors.sidebarForeground }}>
                      Sidebar
                    </div>
                    <div
                      className="mt-2 inline-flex rounded px-2 py-1 text-xs"
                      style={{
                        background: cfgPreviewColors.sidebarPrimary,
                        color: cfgPreviewColors.sidebarPrimaryForeground,
                      }}
                    >
                      Item ativo
                    </div>
                  </div>
                </div>
              </section>

              <div className="flex justify-end">
                <Button onClick={() => void handleSaveStoreConfig()} disabled={savingStoreConfig}>
                  {savingStoreConfig ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                      Salvando…
                    </>
                  ) : (
                    "Salvar configurações da loja"
                  )}
                </Button>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="pagamentos" className="space-y-5 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{pf.paymentForms.length} formas no catálogo.</p>
            <Dialog open={pf.isOpen} onOpenChange={pf.setIsOpen}>
              <DialogTrigger asChild>
                <Button className="gap-1.5" onClick={() => pf.handleOpenDialog()}>
                  <Plus className="h-4 w-4" /> Nova forma de pagamento
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>{pf.editingId ? "Editar forma" : "Nova forma"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pf-name">Nome</Label>
                    <Input id="pf-name" name="name" value={pf.form.name ?? ""} onChange={pf.handleInputChange} placeholder="Ex.: Pix, Dinheiro" />
                    {pf.fieldErrors?.name ? (
                      <p className="text-xs text-destructive">{pf.fieldErrors.name}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pf-type">Tipo</Label>
                    <select
                      id="pf-type"
                      name="type"
                      value={pf.form.type ?? PaymentFormType.CASH}
                      onChange={pf.handleInputChange}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {paymentFormTypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                    <div>
                      <div className="text-sm font-medium">Ativa no PDV</div>
                      <div className="text-xs text-muted-foreground">Formas inativas não aparecerão nos recebimentos.</div>
                    </div>
                    <Switch checked={!!pf.form.isActive} onCheckedChange={pf.handleToggleActive} />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                    <div>
                      <div className="text-sm font-medium">Exibir no checkout</div>
                      <div className="text-xs text-muted-foreground">Mostra esta forma de pagamento no storefront da loja.</div>
                    </div>
                    <Switch
                      checked={!!pf.form.showInCheckout}
                      onCheckedChange={(checked) =>
                        pf.handleInputChange({
                          target: { name: "showInCheckout", type: "checkbox", checked },
                        } as React.ChangeEvent<HTMLInputElement>)
                      }
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <DialogClose asChild>
                    <Button variant="outline">Cancelar</Button>
                  </DialogClose>
                  <Button onClick={() => void pf.handleSave()}>{pf.editingId ? "Atualizar" : "Criar"}</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative ml-auto w-full min-w-[200px] max-w-sm flex-1 sm:flex-initial sm:max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={pf.searchParam}
                onChange={(e) => pf.setSearchParam(e.target.value)}
                placeholder="Buscar por nome"
                className="pl-8 h-10 rounded-full border-border/80 bg-card"
              />
            </div>
          </div>

          <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
            <CrudDataTable
              data={pf.paymentForms}
              schema={paymentFormTableSchema}
              getRowId={(row) => row.id}
              getActions={paymentFormTableActions(
                (id) => pf.handleOpenDialog(id),
                (id) => void pf.handleDelete(id),
              )}
              emptyMessage="Nenhuma forma de pagamento cadastrada"
              isLoading={pf.isLoading}
            />
          </div>
        </TabsContent>
        <TabsContent value="planos-pagamento" className="space-y-5 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{pp.paymentPlans.length} planos no catálogo.</p>
            <Dialog open={pp.isOpen} onOpenChange={pp.setIsOpen}>
              <DialogTrigger asChild>
                <Button className="gap-1.5" onClick={() => pp.handleOpenDialog()}>
                  <Plus className="h-4 w-4" /> Novo plano de pagamento
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>{pp.editingId ? "Editar plano" : "Novo plano"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pp-name">Nome</Label>
                    <Input id="pp-name" name="name" value={pp.form.name ?? ""} onChange={pp.handleInputChange} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pp-type">Tipo</Label>
                    <select
                      id="pp-type"
                      name="type"
                      value={pp.form.type ?? "a_vista"}
                      onChange={pp.handleInputChange}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {planTypeOptionsForLicense.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {financialFeatureEnabled && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="pp-qty">Qtd. parcelas</Label>
                          <Input
                            id="pp-qty"
                            name="quantityInstallments"
                            type="number"
                            min={1}
                            value={pp.form.quantityInstallments ?? 1}
                            onChange={pp.handleInputChange}
                            disabled={!pp.form.generateInstallments}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="pp-interval">Intervalo (dias)</Label>
                          <Input
                            id="pp-interval"
                            name="installmentInterval"
                            type="number"
                            min={0}
                            value={pp.form.installmentInterval ?? 0}
                            onChange={pp.handleInputChange}
                            disabled={!pp.form.generateInstallments}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                          <span className="text-sm">Gerar parcelas</span>
                          <Switch
                            checked={!!pp.form.generateInstallments}
                            onCheckedChange={(checked) =>
                              pp.handleInputChange({
                                target: { name: "generateInstallments", type: "checkbox", checked },
                              } as React.ChangeEvent<HTMLInputElement>)
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                          <span className="text-sm">Imprimir carnê</span>
                          <Switch
                            checked={!!pp.form.printsPaymentBooklet}
                            onCheckedChange={(checked) =>
                              pp.handleInputChange({
                                target: { name: "printsPaymentBooklet", type: "checkbox", checked },
                              } as React.ChangeEvent<HTMLInputElement>)
                            }
                          />
                        </div>
                      </div>
                    </>
                  )}
                  <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                    <div>
                      <div className="text-sm font-medium">Plano padrão do PDV</div>
                      <div className="text-xs text-muted-foreground">
                        Ao iniciar uma venda, este plano será selecionado automaticamente.
                      </div>
                    </div>
                    <Switch
                      checked={!!pp.form.isDefault}
                      onCheckedChange={(checked) =>
                        pp.handleInputChange({
                          target: { name: "isDefault", type: "checkbox", checked },
                        } as React.ChangeEvent<HTMLInputElement>)
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                    <span className="text-sm">Ativo no PDV</span>
                    <Switch
                      checked={!!pp.form.isActive}
                      onCheckedChange={(checked) =>
                        pp.handleInputChange({
                          target: { name: "isActive", type: "checkbox", checked },
                        } as React.ChangeEvent<HTMLInputElement>)
                      }
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <DialogClose asChild>
                    <Button variant="outline">Cancelar</Button>
                  </DialogClose>
                  <Button onClick={() => void pp.handleSave()}>{pp.editingId ? "Atualizar" : "Criar"}</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative ml-auto w-full min-w-[200px] max-w-sm flex-1 sm:flex-initial sm:max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={pp.searchParam}
                onChange={(e) => pp.setSearchParam(e.target.value)}
                placeholder="Buscar por nome ou tipo"
                className="pl-8 h-10 rounded-full border-border/80 bg-card"
              />
            </div>
          </div>

          <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
            <CrudDataTable
              data={pp.paymentPlans}
              schema={paymentPlanTableSchema}
              getRowId={(row) => row.id}
              getActions={paymentPlanTableActions(
                (id) => pp.handleOpenDialog(id),
                (id) => void pp.handleDelete(id),
              )}
              emptyMessage="Nenhum plano de pagamento cadastrado"
              isLoading={pp.isLoading}
            />
          </div>
        </TabsContent>
        <TabsContent value="lojas" className="space-y-5 max-w-3xl">
          <SettingsStoresTab />
        </TabsContent>

        <TabsContent value="whatsapp" className="space-y-5 max-w-3xl">
          <WhatsAppSection />
        </TabsContent>
        <TabsContent value="usuarios" className="space-y-5 w-full">
          <SettingsUsersTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
