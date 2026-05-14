import {
    EvolutionMediaMessageRequest,
    EvolutionMessageResponse,
    EvolutionTextMessageRequest,
} from "@/types/evolution/message";
import { ApiClient } from "../api";

export class EvolutionMessageService {
    constructor(private readonly api: ApiClient) {}

    sendText(storeId: string, instanceName: string, body: EvolutionTextMessageRequest) {
        return this.api
            .post<EvolutionMessageResponse>(
                `/stores/${storeId}/evolution/message/send-text/${encodeURIComponent(instanceName)}`,
                { body },
            )
            .then((r) => r.data as EvolutionMessageResponse);
    }

    sendMedia(storeId: string, instanceName: string, body: EvolutionMediaMessageRequest) {
        return this.api
            .post<EvolutionMessageResponse>(
                `/stores/${storeId}/evolution/message/send-media/${encodeURIComponent(instanceName)}`,
                { body },
            )
            .then((r) => r.data as EvolutionMessageResponse);
    }
}
