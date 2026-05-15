import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useLicense } from "@/contexts/LicenseContext";
import { useStore } from "@/contexts/StoreContext";
import { storeUsersService } from "@/service";
import type { Store } from "@/types/store";
import type { StoreUserDto } from "@/types/store-user";
import type { PanelFeatureKey, PanelPermissions, UserRole } from "@/types/panel-permissions";
import { PANEL_FEATURE_META } from "@/types/panel-permissions";
import { getUserFacingApiMessage, normalizeAxiosApiError } from "@/lib/api-error";
import { Plus, Search } from "lucide-react";
import { CrudDataTable, type CrudColumnSchema } from "@/components/crud/CrudDataTable";

const emptyPermissions = (): PanelPermissions => ({});

export default function SettingsUsersTab() {
  const { user: authUser } = useAuth();
  const { hasFeature } = useLicense();
  const { store, stores } = useStore();
  const [rows, setRows] = useState<StoreUserDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<StoreUserDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StoreUserDto | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("store_user");
  const [active, setActive] = useState(true);
  const [perms, setPerms] = useState<PanelPermissions>(emptyPermissions());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [searchFilter, setSearchFilter] = useState("");
  const [assignedStoreId, setAssignedStoreId] = useState("");

  const isTenantAdmin = authUser?.role === "tenant_admin" || !authUser?.role;
  const multiStoreEnabled = hasFeature("multiStore") && stores.length > 1;

  const load = useCallback(async () => {
    if (!store?.id) return;
    setLoading(true);
    try {
      const res = await storeUsersService.list(store.id);
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      toast.error(getUserFacingApiMessage(e));
    } finally {
      setLoading(false);
    }
  }, [store?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole("store_user");
    setActive(true);
    setPerms(emptyPermissions());
    setFieldErrors({});
    setEditing(null);
    setAssignedStoreId(store?.id ?? "");
  };

  const openCreate = () => {
    resetForm();
    setAssignedStoreId(store?.id ?? "");
    setDialogOpen(true);
  };

  const openEdit = (row: StoreUserDto) => {
    setEditing(row);
    setName(row.name);
    setEmail(row.email);
    setPassword("");
    setRole(row.role);
    setActive(row.active);
    setPerms(row.panelPermissions ? { ...row.panelPermissions } : emptyPermissions());
    setAssignedStoreId(row.storeId ?? store?.id ?? "");
    setFieldErrors({});
    setDialogOpen(true);
  };

  const togglePerm = (feature: PanelFeatureKey, action: "view" | "create" | "edit" | "delete", checked: boolean) => {
    setPerms((prev) => {
      const next = { ...prev };
      const block = { ...(next[feature] ?? {}) };
      block[action] = checked;
      next[feature] = block;
      return next;
    });
  };

  const handleSave = async () => {
    if (!store?.id) return;
    setFieldErrors({});
    try {
      if (editing) {
        const body: Parameters<typeof storeUsersService.update>[2] = {
          name: name.trim(),
          email: email.trim(),
          active,
          role,
        };
        if (password.trim().length >= 6) {
          body.password = password.trim();
        }
        if (role === "store_user" && isTenantAdmin) {
          body.panelPermissions = perms;
        }
        if (role === "tenant_admin") {
          body.panelPermissions = null;
        }
        if (role === "store_user" && multiStoreEnabled && isTenantAdmin && assignedStoreId) {
          body.storeId = assignedStoreId;
        }
        await storeUsersService.update(store.id, editing.id, body);
        toast.success("Usuário atualizado.");
      } else {
        const targetStoreId =
          role === "store_user" && multiStoreEnabled && isTenantAdmin && assignedStoreId
            ? assignedStoreId
            : store.id;
        await storeUsersService.create(targetStoreId, {
          name: name.trim(),
          email: email.trim(),
          password: password.trim() || undefined,
          role,
          active,
          storeId: role === "store_user" && multiStoreEnabled ? assignedStoreId : undefined,
          panelPermissions: role === "store_user" && isTenantAdmin ? perms : null,
        });
        toast.success("Usuário criado. Um e-mail foi enviado com o código de acesso e a senha.");
      }
      setDialogOpen(false);
      resetForm();
      await load();
    } catch (e) {
      console.error(e);
      const norm = normalizeAxiosApiError(e);
      if (Object.keys(norm.fieldErrors).length > 0) {
        setFieldErrors(norm.fieldErrors);
      }
      toast.error(norm.message);
    }
  };

  const handleDelete = async () => {
    if (!store?.id || !deleteTarget) return;
    try {
      await storeUsersService.delete(store.id, deleteTarget.id);
      toast.success("Usuário removido.");
      setDeleteTarget(null);
      await load();
    } catch (e) {
      console.error(e);
      toast.error(getUserFacingApiMessage(e));
    }
  };

  const filteredRows = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const name = (r.name ?? "").toLowerCase();
      const email = (r.email ?? "").toLowerCase();
      const code = String(r.accessCode ?? "").toLowerCase();
      return name.includes(q) || email.includes(q) || code.includes(q);
    });
  }, [rows, searchFilter]);

  const schema = useMemo((): CrudColumnSchema<StoreUserDto>[] => {
    return [
      { id: "name", header: "Nome", format: "strong", access: (r) => r.name, sortable: true },
      { id: "email", header: "E-mail", format: "plain", access: (r) => r.email, sortable: true },
      {
        id: "accessCode",
        header: "Código de acesso",
        align: "right",
        format: "custom",
        access: () => null,
        render: (r) => (
          <span className="font-mono text-xs tabular-nums">{r.accessCode}</span>
        ),
      },
      {
        id: "role",
        header: "Perfil",
        format: "plain",
        access: (r) => (r.role === "tenant_admin" ? "Administrador da conta" : "Usuário da loja"),
        sortable: true,
      },
      ...(multiStoreEnabled
        ? [
            {
              id: "storeId",
              header: "Loja",
              format: "plain" as const,
              access: (r: StoreUserDto) => {
                const label = stores.find((s: Store) => s.id === r.storeId)?.name;
                return label ?? (r.storeId ? "—" : "Todas (admin)");
              },
              sortable: true,
            },
          ]
        : []),
      {
        id: "active",
        header: "Ativo",
        align: "center",
        format: "plain",
        access: (r) => (r.active ? "Sim" : "Não"),
      },
    ];
  }, [multiStoreEnabled, stores]);

  if (!store?.id) {
    return null;
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Convide equipe para o painel. Administradores da conta não ficam presos a uma única loja.
        </p>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-1.5" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Novo usuário
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar usuário" : "Novo usuário"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="su-name">Nome</Label>
                <Input
                  id="su-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
                {fieldErrors.name ? (
                  <p className="text-xs text-destructive">{fieldErrors.name}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-email">E-mail</Label>
                <Input
                  id="su-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
                {fieldErrors.email ? (
                  <p className="text-xs text-destructive">{fieldErrors.email}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-password">
                  {editing ? "Nova senha (opcional)" : "Senha (opcional)"}
                </Label>
                <Input
                  id="su-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder={editing ? "Deixe em branco para manter" : "Gerada automaticamente se vazio"}
                />
                {fieldErrors.password ? (
                  <p className="text-xs text-destructive">{fieldErrors.password}</p>
                ) : null}
              </div>

              {isTenantAdmin ? (
                <div className="space-y-1.5">
                  <Label htmlFor="su-role">Perfil</Label>
                  <select
                    id="su-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="store_user">Usuário da loja</option>
                    <option value="tenant_admin">Administrador da conta</option>
                  </select>
                </div>
              ) : null}

              {isTenantAdmin && role === "store_user" && multiStoreEnabled ? (
                <div className="space-y-1.5">
                  <Label htmlFor="su-store">Loja</Label>
                  <select
                    id="su-store"
                    value={assignedStoreId}
                    onChange={(e) => setAssignedStoreId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                <span className="text-sm">Ativo</span>
                <Switch checked={active} onCheckedChange={setActive} />
              </div>

              {isTenantAdmin && role === "store_user" ? (
                <div className="space-y-2 rounded-lg border border-border p-3">
                  <p className="text-sm font-medium">Permissões no painel</p>
                  <p className="text-xs text-muted-foreground">
                    Marque o que este usuário pode ver e alterar. &quot;Ver&quot; é necessário para acessar a área.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border text-left text-muted-foreground">
                          <th className="py-2 pr-2">Área</th>
                          <th className="p-2">Ver</th>
                          <th className="p-2">Criar</th>
                          <th className="p-2">Editar</th>
                          <th className="p-2">Excluir</th>
                        </tr>
                      </thead>
                      <tbody>
                        {PANEL_FEATURE_META.map(({ key, label }) => (
                          <tr key={key} className="border-b border-border/60">
                            <td className="py-2 pr-2 whitespace-nowrap">{label}</td>
                            {(["view", "create", "edit", "delete"] as const).map((action) => (
                              <td key={action} className="p-1 text-center">
                                <input
                                  type="checkbox"
                                  className="h-3.5 w-3.5 accent-foreground"
                                  checked={perms[key]?.[action] === true}
                                  onChange={(e) => togglePerm(key, action, e.target.checked)}
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {fieldErrors.role ? (
                <p className="text-xs text-destructive">{fieldErrors.role}</p>
              ) : null}
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="button" onClick={() => void handleSave()}>
                {editing ? "Salvar" : "Criar"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative ml-auto w-full min-w-[200px] max-w-sm flex-1 sm:flex-initial sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Buscar por nome, e-mail ou código"
            className="pl-8 h-10 rounded-full border-border/80 bg-card"
          />
        </div>
      </div>

      <div className="rounded-bento border border-border/60 bg-card overflow-hidden shadow-card">
        <CrudDataTable
          data={filteredRows}
          schema={schema}
          getRowId={(r) => r.id}
          getActions={(r) => {
            const actions = [
              {
                label: "Editar",
                onClick: () => openEdit(r),
              },
            ];
            if (r.id !== authUser?.id) {
              actions.push({
                label: "Excluir",
                onClick: () => setDeleteTarget(r),
                destructive: true,
              });
            }
            return actions;
          }}
          emptyMessage="Nenhum usuário listado"
          isLoading={loading}
        />
      </div>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover usuário?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação remove o acesso de {deleteTarget?.name} ao painel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void handleDelete()}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
