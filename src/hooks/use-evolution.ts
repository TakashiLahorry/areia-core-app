import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLicense } from "@/contexts/LicenseContext";
import {
    evolutionInstanceService,
    evolutionMessageService,
} from "@/service/evolution";
import { storeConfigService } from "@/service";
import {
    CreateInstanceResponse,
    EvolutionQrCode,
} from "@/types/evolution/instance";
import {
    EvolutionMediaMessageRequest,
    EvolutionTextMessageRequest,
} from "@/types/evolution/message";
import { digitsOnly } from "@/lib/brazil-contact";

const WHATSAPP_INTEGRATION = "WHATSAPP-BAILEYS";

const normalizeNumber = (raw?: string): string | null => {
    if (!raw) return null;
    let d = digitsOnly(raw);
    if (!d) return null;
    if (!d.startsWith("55")) d = `55${d}`;
    if (d.length < 12) return null;
    return d;
};

export const useEvolution = () => {
    const { store, setStore, refreshStore } = useStore();
    const { hasFeature } = useLicense();

    const config = store?.config;
    const instanceName = config?.evolutionInstanceName ?? store?.slug ?? null;

    const [isCreating, setIsCreating] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [isCheckingStatus, setIsCheckingStatus] = useState(false);
    const [isRestarting, setIsRestarting] = useState(false);
    const [qrCode, setQrCode] = useState<EvolutionQrCode | null>(null);
    const [qrOpen, setQrOpen] = useState(false);

    const isConfigured = !!config?.evolutionInstanceId;
    const status = config?.evolutionInstanceStatus ?? null;
    const canUseWhatsapp = hasFeature("whatsapp");

    const blockByFeature = useCallback(() => {
        if (canUseWhatsapp) return false;
        toast.error("Seu plano atual não inclui integração com WhatsApp.");
        return true;
    }, [canUseWhatsapp]);

    const persistInstance = useCallback(
        async (data: { name: string; id: string; status: string }) => {
            if (!store?.id) return;
            try {
                const res = await storeConfigService.updateStoreConfig(store.id, {
                    evolutionInstanceName: data.name,
                    evolutionInstanceId: data.id,
                    evolutionInstanceStatus: data.status,
                });
                if (res.data) {
                    setStore((prev) =>
                        prev && prev.id === store.id
                            ? { ...prev, config: { ...(prev.config ?? {}), ...res.data } as typeof prev.config }
                            : prev,
                    );
                }
            } catch (e) {
                console.error(e);
            }
        },
        [store?.id, setStore],
    );

    const createInstance = useCallback(async () => {
        if (blockByFeature()) return;
        if (!store) return;
        const number = normalizeNumber(store.whatsAppNumber);
        if (!number) {
            toast.error("Cadastre o WhatsApp da loja antes de conectar.");
            return;
        }
        setIsCreating(true);
        try {
            const res: CreateInstanceResponse =
                await evolutionInstanceService.createInstance(store.id, {
                    instanceName: store.slug,
                    integration: WHATSAPP_INTEGRATION,
                    qrcode: true,
                    number,
                });
            await persistInstance({
                name: res.instance.instanceName,
                id: res.instance.instanceId,
                status: res.instance.status,
            });
            setQrCode(res.qrcode ?? null);
            setQrOpen(true);
            toast.success("Instância criada. Escaneie o QR code.");
        } catch (e: unknown) {
            console.error(e);
            const msg = e instanceof Error ? e.message : "Falha ao criar instância";
            toast.error(msg);
        } finally {
            setIsCreating(false);
        }
    }, [store, persistInstance, blockByFeature]);

    const reconnect = useCallback(async () => {
        if (blockByFeature()) return;
        if (!store?.id) return;
        if (!instanceName) {
            toast.error("Nenhuma instância configurada.");
            return;
        }
        setIsConnecting(true);
        try {
            const qr = await evolutionInstanceService.connectInstance(store.id, instanceName);
            setQrCode(qr);
            setQrOpen(true);
        } catch (e) {
            console.error(e);
            toast.error("Falha ao gerar QR code.");
        } finally {
            setIsConnecting(false);
        }
    }, [instanceName, store?.id, blockByFeature]);

    const restart = useCallback(async () => {
        if (blockByFeature()) return;
        if (!store?.id) return;
        if (!instanceName) {
            toast.error("Nenhuma instância configurada.");
            return;
        }
        setIsRestarting(true);
        try {
            const res = await evolutionInstanceService.restartInstance(store.id, instanceName);
            const nextInstanceName = res.instanceName || instanceName;
            await persistInstance({
                name: nextInstanceName,
                id: config?.evolutionInstanceId ?? nextInstanceName,
                status: res.state,
            });
            toast.success("Instância reiniciada.");
        } catch (e) {
            console.error(e);
            toast.error("Falha ao reiniciar instância.");
        } finally {
            setIsRestarting(false);
        }
    }, [instanceName, store?.id, config?.evolutionInstanceId, persistInstance, blockByFeature]);

    const removeInstance = useCallback(async () => {
        if (blockByFeature()) return;
        if (!instanceName || !store?.id) return;
        setIsDeleting(true);
        try {
            await evolutionInstanceService.deleteInstance(store.id, instanceName);
            await storeConfigService.updateStoreConfig(store.id, {
                evolutionInstanceName: null as unknown as string,
                evolutionInstanceId: null as unknown as string,
                evolutionInstanceStatus: null as unknown as string,
            });
            await refreshStore();
            setQrCode(null);
            setQrOpen(false);
            toast.success("Instância removida.");
        } catch (e) {
            console.error(e);
            toast.error("Falha ao remover instância.");
        } finally {
            setIsDeleting(false);
        }
    }, [instanceName, store?.id, refreshStore, blockByFeature]);

    const sendText = useCallback(
        async (rawNumber: string, text: string) => {
            if (blockByFeature()) return false;
            if (!store?.id || !instanceName) {
                toast.error("WhatsApp da loja não está conectado.");
                return false;
            }
            const number = normalizeNumber(rawNumber);
            if (!number) {
                toast.error("Número de WhatsApp do cliente inválido.");
                return false;
            }
            setIsSending(true);
            try {
                const payload: EvolutionTextMessageRequest = { number, text };
                await evolutionMessageService.sendText(store.id, instanceName, payload);
                return true;
            } catch (e) {
                console.error(e);
                toast.error("Falha ao enviar mensagem.");
                return false;
            } finally {
                setIsSending(false);
            }
        },
        [instanceName, store?.id, blockByFeature],
    );

    const sendMedia = useCallback(
        async (
            rawNumber: string,
            payload: Omit<EvolutionMediaMessageRequest, "number">,
        ) => {
            if (blockByFeature()) return false;
            if (!store?.id || !instanceName) {
                toast.error("WhatsApp da loja não está conectado.");
                return false;
            }
            const number = normalizeNumber(rawNumber);
            if (!number) {
                toast.error("Número de WhatsApp do cliente inválido.");
                return false;
            }
            setIsSending(true);
            try {
                await evolutionMessageService.sendMedia(store.id, instanceName, {
                    number,
                    ...payload,
                });
                return true;
            } catch (e) {
                console.error(e);
                toast.error("Falha ao enviar arquivo.");
                return false;
            } finally {
                setIsSending(false);
            }
        },
        [instanceName, store?.id, blockByFeature],
    );

    const checkConnectionStatus = useCallback(async () => {
        if (blockByFeature()) return;
        if (!store?.id || !instanceName || !config?.evolutionInstanceId) {
            toast.error("Nenhuma instância configurada.");
            return;
        }
        setIsCheckingStatus(true);
        try {
            const res = await evolutionInstanceService.getConnectionState(store.id, instanceName);
            const newStatus = res.instance.state;
            await persistInstance({
                name: instanceName,
                id: config.evolutionInstanceId,
                status: newStatus,
            });
            const statusLabel = newStatus === "open" ? "Conectado" : newStatus;
            toast.success(`Status atualizado: ${statusLabel}`);
        } catch (e) {
            console.error(e);
            toast.error("Falha ao verificar status da conexão.");
        } finally {
            setIsCheckingStatus(false);
        }
    }, [instanceName, store?.id, config?.evolutionInstanceId, persistInstance, blockByFeature]);

    return useMemo(
        () => ({
            instanceName,
            instanceId: config?.evolutionInstanceId ?? null,
            status,
            isConfigured,
            isCreating,
            isConnecting,
            isDeleting,
            isSending,
            isCheckingStatus,
            isRestarting,
            qrCode,
            qrOpen,
            setQrOpen,
            createInstance,
            reconnect,
            restart,
            removeInstance,
            sendText,
            sendMedia,
            checkConnectionStatus,
        }),
        [
            instanceName,
            config?.evolutionInstanceId,
            status,
            isConfigured,
            isCreating,
            isConnecting,
            isDeleting,
            isSending,
            isCheckingStatus,
            isRestarting,
            qrCode,
            qrOpen,
            createInstance,
            reconnect,
            restart,
            removeInstance,
            sendText,
            sendMedia,
            checkConnectionStatus,
        ],
    );
};
