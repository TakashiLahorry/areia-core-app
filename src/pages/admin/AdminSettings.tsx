import { useState } from "react";
import { tenants, CURRENT_TENANT_ID } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { applyThemeVariables, getTenantTheme, saveTenantTheme } from "@/lib/tenantTheme";

const colorPresets = [
  { h: 217, s: 33, l: 22, name: "Slate" },
  { h: 12, s: 65, l: 38, name: "Coral" },
  { h: 158, s: 45, l: 30, name: "Forest" },
  { h: 38, s: 35, l: 35, name: "Amber" },
  { h: 263, s: 50, l: 40, name: "Violet" },
  { h: 200, s: 70, l: 35, name: "Ocean" },
];

export default function AdminSettings() {
  const tenant = tenants.find((t) => t.id === CURRENT_TENANT_ID)!;
  const [theme, setTheme] = useState(getTenantTheme(tenant));
  const [open, setOpen] = useState(tenant.status === "open");
  
  const handleSaveSettings = () => {
    saveTenantTheme(tenant.id, theme);
    applyThemeVariables(theme);
    toast.success("Configurações salvas");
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
            <Input id="name" defaultValue={tenant.name} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="slug">URL pública</Label>
            <div className="flex rounded-md border border-input overflow-hidden">
              <span className="px-3 py-2 text-sm bg-muted text-muted-foreground border-r border-input font-mono">/loja/</span>
              <input id="slug" defaultValue={tenant.slug} className="flex-1 px-3 py-2 text-sm bg-background outline-none" />
            </div>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Logo</Label>
            <div className="flex items-center gap-3">
              <div className="grid h-14 w-14 place-items-center rounded-lg bg-secondary border border-border text-2xl">
                {tenant.logo}
              </div>
              <Button variant="outline" size="sm">Trocar imagem</Button>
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
          <Input id="hours" defaultValue={tenant.hours} />
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <Button variant="outline">Cancelar</Button>
        <Button onClick={handleSaveSettings}>Salvar alterações</Button>
      </div>
    </div>
  );
}
