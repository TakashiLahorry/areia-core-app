import type { ApiClient, ApiResponse } from "./api";
import type { ReplicationPhase, ReplicationPhaseResult } from "@/types/store-replication";

export interface RunReplicationPhasePayload {
  sourceStoreId: string;
  destinationStoreId: string;
  phase: ReplicationPhase;
}

export class StoreReplicationService {
  constructor(private readonly client: ApiClient) {}

  async runPhase(
    payload: RunReplicationPhasePayload,
  ): Promise<ApiResponse<ReplicationPhaseResult>> {
    return this.client.post<ReplicationPhaseResult>("/stores/replication/run", {
      body: payload,
    });
  }
}
