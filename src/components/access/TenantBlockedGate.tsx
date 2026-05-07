import { ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface TenantBlockedGateProps {
  storeName?: string;
}

export function TenantBlockedGate({ storeName }: TenantBlockedGateProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-secondary/30">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle>Acesso bloqueado</CardTitle>
          <CardDescription>
            Esta loja está temporariamente bloqueada e não pode ser acessada no momento.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3 text-sm text-destructive flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
            <span>
              Entre em contato com o suporte para reativar o tenant e liberar novamente o acesso ao painel e ao catálogo.
            </span>
          </div>
          {storeName ? (
            <p className="text-sm text-muted-foreground mt-4">
              Loja: <strong>{storeName}</strong>
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
