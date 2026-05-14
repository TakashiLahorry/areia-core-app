import { apiClient } from "../api";
import { EvolutionInstanceService } from "./instance.service";
import { EvolutionMessageService } from "./message.service";

export const evolutionInstanceService = new EvolutionInstanceService(apiClient);
export const evolutionMessageService = new EvolutionMessageService(apiClient);
