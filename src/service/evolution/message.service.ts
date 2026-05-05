import {
    EvolutionMediaMessageRequest,
    EvolutionMessageResponse,
    EvolutionTextMessageRequest,
} from "@/types/evolution/message";
import { EvolutionClient } from "./evo-api";

export class EvolutionMessageService {
    constructor(private client: EvolutionClient) { }

    sendText(instanceName: string, body: EvolutionTextMessageRequest) {
        return this.client.post<EvolutionMessageResponse>(
            `/message/sendText/${instanceName}`,
            { body },
        );
    }

    sendMedia(instanceName: string, body: EvolutionMediaMessageRequest) {
        return this.client.post<EvolutionMessageResponse>(
            `/message/sendMedia/${instanceName}`,
            { body },
        );
    }
}
