import { evolutionMessageService } from "@/service/evolution";
import { digitsOnly } from "@/lib/brazil-contact";

/** Instância Evolution da plataforma (ex.: VITE_SUPPORT_EVOLUTION_INSTANCE_ID=Areia). */
export function getPlatformEvolutionInstanceId(): string | null {
  const id = import.meta.env.VITE_SUPPORT_EVOLUTION_INSTANCE_ID?.trim();
  return id?.length ? id : null;
}

/**
 * Notifica o WhatsApp da loja usando a Evolution da plataforma (não a instância da loja no painel).
 * Retorna false se não houver instância/número ou se o envio falhar.
 */
export async function sendStoreOrderViaPlatformEvolution(
  storeWhatsApp: string | null | undefined,
  text: string,
): Promise<boolean> {
  const instanceId = getPlatformEvolutionInstanceId();
  const number = digitsOnly(storeWhatsApp ?? "");
  if (!instanceId || !number) return false;
  try {
    await evolutionMessageService.sendText(instanceId, { number, text });
    return true;
  } catch (e) {
    console.error("storefront-order-platform-notify:", e);
    return false;
  }
}
