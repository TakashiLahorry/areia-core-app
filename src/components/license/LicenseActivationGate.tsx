import { useState } from "react";
import { useStore } from "@/contexts/StoreContext";
import { useLicense } from "@/contexts/LicenseContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, ShieldAlert } from "lucide-react";

export function LicenseActivationGate() {
  const { store } = useStore();
  const { activate, isActivationLoading, licenseBlockedReason } = useLicense();
  const [activationCode, setActivationCode] = useState("");

  const handleActivate = async () => {
    const success = await activate(activationCode);
    if (success) setActivationCode("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-secondary/30">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle>Ative a sua licença</CardTitle>
          <CardDescription>
            O painel está bloqueado até a licença da loja estar ativa e válida.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Licença inválida ou inativa</AlertTitle>
            <AlertDescription>
              {licenseBlockedReason || "Não encontramos uma licença ativa para este CNPJ/CPF."}
            </AlertDescription>
          </Alert>

          <div className="space-y-1.5 text-sm">
            <div>
              <span className="text-muted-foreground">Loja:</span>{" "}
              <strong>{store?.name ?? "-"}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">Documento:</span>{" "}
              <strong>{store?.tenant?.document ?? "-"}</strong>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="activation-code">Código de ativação</Label>
            <Input
              id="activation-code"
              placeholder="Ex.: 46M3LFJHAXL9"
              value={activationCode}
              onChange={(event) =>
                setActivationCode(event.target.value.replace(/\s+/g, "").toUpperCase())
              }
            />
          </div>

          <Button
            onClick={() => void handleActivate()}
            disabled={isActivationLoading || !activationCode.trim()}
            className="w-full"
          >
            {isActivationLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Ativando licença...
              </>
            ) : (
              "Ativar licença"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
