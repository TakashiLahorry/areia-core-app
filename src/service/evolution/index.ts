import { evolutionClient } from "./evo-api";
import { EvolutionInstanceService } from "./instance.service";
import { EvolutionMessageService } from "./message.service";

export const evolutionInstanceService = new EvolutionInstanceService(evolutionClient);
export const evolutionMessageService = new EvolutionMessageService(evolutionClient);

export { evolutionClient };
