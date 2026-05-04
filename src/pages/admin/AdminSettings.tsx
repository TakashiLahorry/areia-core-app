import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { applyThemeVariables, saveTenantTheme } from "@/lib/tenantTheme";
import { useStore } from "@/contexts/StoreContext";
import { useAuth } from "@/contexts/AuthContext";
import { storeService, uploadService } from "@/service";
import { Loader2, Upload } from "lucide-react";

const colorPresets = [
  { h: 217, s: 33, l: 22, name: "Slate" },
  { h: 12, s: 65, l: 38, name: "Coral" },
  { h: 158, s: 45, l: 30, name: "Forest" },
  { h: 38, s: 35, l: 35, name: "Amber" },
  { h: 263, s: 50, l: 40, name: "Violet" },
  { h: 200, s: 70, l: 35, name: "Ocean" },
];

export default function AdminSettings() {
  const { isLoading: authIsLoading } = useAuth();
  const { store, isLoading: storeIsLoading, error: storeError, refreshStore, setStore } =
    useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (authIsLoading || storeIsLoading || !store) {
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

  const defaultTheme = store.theme || { h: 217, s: 33, l: 22 };
  const [theme, setTheme] = useState(defaultTheme);
  const [open, setOpen] = useState(store.open);
  const [logoUrl, setLogoUrl] = useState<string>(store.logoUrl ?? "");
  const [formData, setFormData] = useState({
    name: store.name,
    slug: store.slug,
    hours: store.openingHours || "",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogoFile = async (file: File) => {
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const response: any = await uploadService.uploadImage(fd);
      const url = response?.data?.url;
      if (!url) {
        toast.error("Falha ao receber URL da imagem.");
        return;
      }
      setLogoUrl(url);
      // Atualização otimista no contexto
      setStore({ ...store, logoUrl: url });
      toast.success("Logo enviada. Lembre de salvar as alterações.");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao enviar imagem.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      saveTenantTheme(store.id, theme);
      applyThemeVariables(theme);

      await storeService.updateStore(store.id, {
        tenant: store.tenant?.id,
        name: formData.name,
        slug: formData.slug,
        openingHours: formData.hours,
        open,
        logoUrl,
        theme,
      });
      await refreshStore();
      toast.success("Configurações salvas");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao salvar configurações");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Configurações</h2>
        <p className="text-sm text-muted-foreground">Personalize a identidade e o funcionamento da sua loja.</p>
      </div>

      {/* Identidade */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div>
          <h3 className="font-semibold">Identidade</h3>
          <p className="text-sm text-muted-foreground">Nome, logo e descrição pública.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome da loja</Label>
            <Input id="name" name="name" value={formData.name} onChange={handleInputChange} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="slug">URL pública</Label>
            <div className="flex rounded-md border border-input overflow-hidden">
              <span className="px-3 py-2 text-sm bg-muted text-muted-foreground border-r border-input font-mono">/loja/</span>
              <input id="slug" name="slug" value={formData.slug} onChange={handleInputChange} className="flex-1 px-3 py-2 text-sm bg-background outline-none" />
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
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

      {/* Tema */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div>
          <h3 className="font-semibold">Cor primária</h3>
          <p className="text-sm text-muted-foreground">Customização leve — preserva a consistência da plataforma.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {colorPresets.map((c) => {
            const active = theme.h === c.h && theme.s === c.s && theme.l === c.l;
            return (
              <button
                key={c.name}
                onClick={() => setTheme({ h: c.h, s: c.s, l: c.l })}
                className={`group flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-all ${active ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground/40"}`}
              >
                <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: `hsl(${c.h} ${c.s}% ${c.l}%)` }} />
                {c.name}
              </button>
            );
          })}
        </div>
        <div className="rounded-lg border border-border p-4 bg-secondary/30">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Pré-visualização</div>
          <div className="flex items-center gap-3">
            <button
              className="rounded-md px-4 py-2 text-sm font-medium text-background"
              style={{ background: `hsl(${theme.h} ${theme.s}% ${theme.l}%)` }}
            >
              Botão primário
            </button>
            <span
              className="rounded-md px-3 py-1.5 text-xs font-medium"
              style={{ background: `hsl(${theme.h} ${theme.s}% ${theme.l}% / 0.12)`, color: `hsl(${theme.h} ${theme.s}% ${theme.l}%)` }}
            >
              Destaque
            </span>
          </div>
        </div>
      </section>

      {/* Operação */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div>
          <h3 className="font-semibold">Operação</h3>
          <p className="text-sm text-muted-foreground">Status e horários de atendimento.</p>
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
          <Input id="hours" name="hours" value={formData.hours} onChange={handleInputChange} />
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={isSaving}>Cancelar</Button>
        <Button onClick={handleSaveSettings} disabled={isSaving || isUploading}>
          {isSaving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              Salvando…
            </>
          ) : (
            "Salvar alterações"
          )}
        </Button>
      </div>
    </div>
  );
}
