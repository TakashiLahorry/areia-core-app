export interface EvolutionTextMessageRequest {
    number: string;
    text: string;
}

export type EvolutionMediaType = "image" | "document" | "video" | "audio";

export interface EvolutionMediaMessageRequest {
    number: string;
    mediatype: EvolutionMediaType;
    mimetype: string;
    media: string; // URL ou base64
    fileName?: string;
    caption?: string;
}

export interface EvolutionMessageResponse {
    key?: {
        remoteJid?: string;
        fromMe?: boolean;
        id?: string;
    };
    messageTimestamp?: string;
    status?: string;
}
