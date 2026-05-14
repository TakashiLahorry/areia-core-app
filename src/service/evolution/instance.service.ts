import {
    CreateInstancePayload,
    CreateInstanceResponse,
    EvolutionQrCode,
    InstanceDeleteResponse,
    InstanceRestartResponse,
    ConnectionStateResponse,
} from "@/types/evolution/instance";
import { ApiClient } from "../api";

export class EvolutionInstanceService {
    constructor(private readonly api: ApiClient) {}

    async createInstance(
        storeId: string,
        body: CreateInstancePayload,
    ): Promise<CreateInstanceResponse> {
        const res = await this.api.post<CreateInstanceResponse>(
            `/stores/${storeId}/evolution/instance/create`,
            {
                body: {
                    number: body.number,
                    qrcode: body.qrcode,
                },
            },
        );
        return res.data as CreateInstanceResponse;
    }

    async restartInstance(
        storeId: string,
        instanceName: string,
    ): Promise<InstanceRestartResponse> {
        const res = await this.api.post<InstanceRestartResponse>(
            `/stores/${storeId}/evolution/instance/restart/${encodeURIComponent(instanceName)}`,
        );
        return res.data as InstanceRestartResponse;
    }

    async connectInstance(storeId: string, instanceName: string): Promise<EvolutionQrCode> {
        const res = await this.api.get<EvolutionQrCode>(
            `/stores/${storeId}/evolution/instance/connect/${encodeURIComponent(instanceName)}`,
        );
        return res.data as EvolutionQrCode;
    }

    async deleteInstance(
        storeId: string,
        instanceName: string,
    ): Promise<InstanceDeleteResponse> {
        const res = await this.api.delete<InstanceDeleteResponse>(
            `/stores/${storeId}/evolution/instance/delete/${encodeURIComponent(instanceName)}`,
        );
        return res.data as InstanceDeleteResponse;
    }

    async getConnectionState(
        storeId: string,
        instanceName: string,
    ): Promise<ConnectionStateResponse> {
        const res = await this.api.get<ConnectionStateResponse>(
            `/stores/${storeId}/evolution/instance/connection-state/${encodeURIComponent(instanceName)}`,
        );
        return res.data as ConnectionStateResponse;
    }
}
