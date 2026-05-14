import { digitsOnly } from "@/lib/brazil-contact";

export type StoreEvolutionWhatsappRelayParams = {
  storeEvolutionInstanceId: string | null | undefined;
  storeEvolutionStatus: string | null | undefined;
  storeIntegrationWhatsApp: string | null | undefined;
};

/** Mesma regra do aviso de pedido: instância Evolution da loja configurada, conexão aberta e WhatsApp da loja válido. */
export function isStoreEvolutionWhatsappRelayReady(params: StoreEvolutionWhatsappRelayParams): boolean {
  const instanceConfigured = params.storeEvolutionInstanceId?.trim();
  const connected = params.storeEvolutionStatus === "open";
  const destDigits = digitsOnly(params.storeIntegrationWhatsApp ?? "");
  return !!(instanceConfigured && connected && destDigits.length >= 10);
}
