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
import { chatAgentId } from './agent.service.js';
import type { AgentDefinitions } from './definitions.js';

/**
 * The conversation sources that are the chat panel's own chats: the ones Chat Agents govern. `POST conversations`
 * stores `panel` when a request names no source; an application's own conversations (`chat` when started through
 * the service without one) choose their model themselves.
 */
export const PANEL_CHAT_SOURCES: ReadonlySet<string> = new Set(['panel']);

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
              nameText: agent.nameText,
              description: agent.description,
              descriptionText: agent.descriptionText,
              effort: agent.chat.effort,
              webSearch: agent.chat.webSearch,
            },
          },
        ];
      }),
    }))
    .filter((service) => service.models.length > 0);
}

/** When a Chat Agent the configuration defines was "created": it was not, so the epoch. */
const NEVER = new Date(0).toISOString();

function chatAgent(fields: {
  readonly id: string;
  readonly name: string;
  readonly nameText: Agent['nameText'];
  readonly description: string | null;
  readonly descriptionText: Agent['descriptionText'];
  readonly modelService: string;
  readonly model: string;
  readonly effort: string | null;
  readonly webSearch: boolean;
  readonly chatRoles: readonly string[] | null;
  readonly enabled: boolean;
  readonly definedBy: 'config' | 'database';
}): Agent {
  return {
    id: fields.id,
    name: fields.name,
    nameText: fields.nameText,
    description: fields.description,
    descriptionText: fields.descriptionText,
    avatar: null,
    source: 'service',
    status: fields.enabled ? 'enabled' : 'disabled',
    chat: {
      modelService: fields.modelService,
      model: fields.model,
      effort: fields.effort,
      webSearch: fields.webSearch,
    },
    tool: null,
    model: fields.model,
    modelEntries: [],
    instructions: null,
    actions: [],
    maxConcurrentRuns: 100,
    maxAttempts: 1,
    toolPolicy: null,
    chatRoles: fields.chatRoles,
    lastReportedAt: null,
    revision: 1,
    createdAt: NEVER,
    updatedAt: NEVER,
    definedBy: fields.definedBy,
  };
}

/**
 * The Chat Agents: never stored. Each the configuration defines, then, while stored services are still read
 * (`legacyDatabase`), one for each chat model of a stored service the configuration does not already cover: named
 * after the service and model, open to every member, enabled.
 */
export interface ChatAgentRegistry {
  list(): Promise<Agent[]>;
  get(id: string): Promise<Agent | null>;
}

export function createChatAgentRegistry(deps: {
  readonly definitions: AgentDefinitions;
  /** Every service, configured and stored (`ModelServices.list`); empty when model services are off. */
  readonly services: () => Promise<readonly ModelServiceView[]>;
}): ChatAgentRegistry {
  const configured = deps.definitions.agents.flatMap((agent) =>
    agent.kind === 'chat'
      ? [
          chatAgent({
            ...agent,
            name: agent.name ?? '',
            definedBy: 'config',
          }),
        ]
      : [],
  );
  async function list(): Promise<Agent[]> {
    const services = await deps.services();
    const titles = new Map(services.map((item) => [item.name, item]));
    const named = configured.map((agent) =>
      agent.name
        ? agent
        : {
            ...agent,
            name: `${titles.get(agent.chat?.modelService ?? '')?.title ?? agent.chat?.modelService} · ${agent.chat?.model}`,
          },
    );
    if (!deps.definitions.legacyDatabase) return named;
    const covered = new Set(named.map((agent) => agent.id));
    const derived = services
      .filter((service) => service.source !== 'config' && service.enabled)
      .flatMap((service) =>
        service.models
          .filter((model) => model.kind === 'chat')
          .map((model) =>
            chatAgent({
              id: chatAgentId(service.name, model.value),
              name: `${service.title} · ${model.label || model.value}`.slice(
                0,
                200,
              ),
              nameText: null,
              description: null,
              descriptionText: null,
              modelService: service.name,
              model: model.value,
              effort: null,
              webSearch: true,
              chatRoles: null,
              enabled: true,
              definedBy: 'database',
            }),
          ),
      )
      .filter((agent) => !covered.has(agent.id));
    return [...named, ...derived];
  }
  return {
    list,
    async get(id) {
      return (await list()).find((agent) => agent.id === id) ?? null;
    },
  };
}
