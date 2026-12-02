/**
 * Chat Agents in chat: which a person may pick and talk to. A Chat Agent (`source: 'service'`) stands for one chat
 * model of a model service; the panel's online conversations still run on that model, so the agent decides which
 * models are offered (`chatAgentModels`) and which an online conversation may use (`usableChatAgent`).
 */
import {
  mayChat,
  type Agent,
  type ChatAudience,
} from '../../../shared/agents.js';
import type {
  ModelRef,
  ModelService,
  ModelServiceView,
} from '../../../shared/models.js';
import { chatUnusableReason } from './agent.views.js';

/**
 * The conversation sources that are the chat panel's own chats: the ones Chat Agents govern. `POST conversations`
 * stores `panel` when a request names no source; an application's own conversations (`chat` when started through
 * the service without one) choose their model themselves.
 */
export const PANEL_CHAT_SOURCES: ReadonlySet<string> = new Set([
  'panel',
]);

/** The Chat Agents `audience` may chat with that can answer now, by name. */
export function usableChatAgents(
  agents: readonly Agent[],
  services: readonly ModelServiceView[],
  audience: ChatAudience,
): Agent[] {
  return agents
    .filter(
      (agent) =>
        agent.source === 'service' &&
        agent.chat !== null &&
        chatUnusableReason(agent, services) === null &&
        mayChat(agent, audience),
    )
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/** The usable Chat Agent of a model, or null. */
export function usableChatAgent(
  usable: readonly Agent[],
  ref: ModelRef,
): Agent | null {
  return (
    usable.find(
      (agent) =>
        agent.chat?.modelService === ref.modelService &&
        agent.chat.model === ref.model,
    ) ?? null
  );
}

/**
 * The chat catalog narrowed to the models of `usable` Chat Agents, each labelled with its agent's name and carrying
 * the agent: what the chat panel offers.
 */
export function chatAgentModels(
  catalog: readonly ModelService[],
  usable: readonly Agent[],
): ModelService[] {
  return catalog
    .map((service) => ({
      ...service,
      models: service.models.flatMap((model) => {
        const agent = usableChatAgent(usable, {
          modelService: service.name,
          model: model.value,
        });
        if (!agent?.chat) return [];
        return [
          {
            ...model,
            label: agent.name,
            agent: {
              id: agent.id,
              description: agent.description,
              effort: agent.chat.effort,
              webSearch: agent.chat.webSearch,
            },
          },
        ];
      }),
    }))
    .filter((service) => service.models.length > 0);
}
