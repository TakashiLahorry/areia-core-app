import { CreateInstancePayload, CreateInstanceResponse, EvolutionInstance, EvolutionQrCode, InstanceDeleteResponse, InstanceRestartResponse, ConnectionStateResponse } from "@/types/evolution/instance";
import { CRUDEvoService, EvolutionClient } from "./evo-api";

export class EvolutionInstanceService extends CRUDEvoService<CreateInstancePayload> {
    constructor(client: EvolutionClient) {
        super(client, "/instance");
    }

    async createInstance(id: string, instance: CreateInstancePayload): Promise<CreateInstanceResponse> {
        return this.client.post<CreateInstanceResponse>(`${this.endpoint}/create`, {
            body: instance,
        });
    }

    async restartInstance(instanceName: string): Promise<InstanceRestartResponse> {
        return this.client.post<InstanceRestartResponse>(`${this.endpoint}/restart/${instanceName}`);
    }

    async connectInstance(instanceName: string): Promise<EvolutionQrCode> {
        return this.client.get<EvolutionQrCode>(`${this.endpoint}/connect/${instanceName}`);
    }

    async deleteInstance(instanceName: string) {
        return this.client.delete<InstanceDeleteResponse>(`${this.endpoint}/delete/${instanceName}`);
    }

    async getConnectionState(instanceName: string): Promise<ConnectionStateResponse> {
        return this.client.get<ConnectionStateResponse>(`${this.endpoint}/connectionState/${instanceName}`);
    }
}