export interface CreateInstancePayload {
    instanceName: string;
    integration: string; // Default WHATSAPP-BAILEYS
    qrcode: boolean; // Default true
    number: string; // Number whatsapp store
}

export interface CreateInstanceResponse {
    instance: EvolutionInstance;
    qrcode: EvolutionQrCode;
}

export interface EvolutionInstance {
    instanceName: string;
    instanceId: string;
    integration: string;
    status: string;
}

export interface EvolutionQrCode {
    pairingCode: string;
    code: string;
    base64: string;
}

export interface InstanceRestartResponse {
    instanceName: string;
    state: string;
}

export interface InstanceDeleteResponse {
    status: string;
    error: boolean
    response: {
        message: string;
    }
}

export interface ConnectionStateResponse {
    instance: {
        instanceName: string;
        state: string;
    };
}