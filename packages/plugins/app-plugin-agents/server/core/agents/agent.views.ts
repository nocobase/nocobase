/**
 * Agents as a person sees them: on the Agent page (`AgentView`, where each can run and why it cannot take the
 * person's work), and as the agents they may give work to (`AvailableAgent`, the roster a project manager picks from).
 */
import type { DatabaseConnection } from '@nocobase/db';

import {
  AGENT_UNREPORTED_AFTER_MS,
  effortsFor,
  type Agent,
  type AgentUnusableReason,
  type ChatServiceProblem,
  type AgentView,
  type AvailableAgent,
} from '../../../shared/agents.js';
import {
  REASONING_LEVELS,
  type ModelServiceView,
} from '../../../shared/models.js';
import type { AgentService } from './agent.service.js';
import { modelProviderOf } from '../../online/provider-registry.js';
import type { AgentAvailability, Availability } from '../runs/availability.js';

/** Whether a runner reported the agent's tool and model recently enough; an application's own agent always counts. */
export function isReported(agent: Agent, now: Date): boolean {
  if (agent.source !== 'runner') return true;
  return (
    agent.lastReportedAt !== null &&
    now.getTime() - Date.parse(agent.lastReportedAt) < AGENT_UNREPORTED_AFTER_MS
  );
}

/** Why a Chat Agent's model service cannot answer: deleted, turned off or without an API key; null when it can. */
export function chatServiceProblem(
  agent: Agent,
  services: readonly ModelServiceView[],
): ChatServiceProblem | null {
  const chat = agent.chat;
  if (!chat) return null;
  const service = services.find((item) => item.name === chat.modelService);
  if (!service) return 'gone';
  if (!service.enabled) return 'off';
  if (
    !service.apiKeySet &&
    (modelProviderOf(service.provider)?.keyRequired ?? true)
  )
    return 'noKey';
  return null;
}

/**
 * Why a Chat Agent cannot answer now: its model service is gone, off or has no API key (`serviceUnavailable`, which
 * `chatServiceProblem` tells apart), or no longer offers its model as a chat model (`modelUnavailable`); null when it
 * can.
 */
export function chatUnusableReason(
  agent: Agent,
  services: readonly ModelServiceView[],
): AgentUnusableReason | null {
  if (agent.status === 'disabled') return 'disabled';
  const chat = agent.chat;
  if (!chat) return 'notConfigured';
  if (chatServiceProblem(agent, services)) return 'serviceUnavailable';
  const service = services.find((item) => item.name === chat.modelService)!;
  return service.models.some(
    (model) => model.value === chat.model && model.kind === 'chat',
  )
    ? null
    : 'modelUnavailable';
}

/** Why the agent cannot take the work of the person `availability` was worked out for; null when it can. */
export function unusableReason(
  agent: Agent,
  availability: AgentAvailability | undefined,
  now: Date,
): AgentUnusableReason | null {
  if (agent.status === 'disabled') return 'disabled';
  if (agent.modelEntries.length === 0) return 'notConfigured';
  if (!isReported(agent, now)) return 'unreported';
  if (availability?.online) return null;
  return availability &&
    availability.runners.personal > availability.runners.mine &&
    availability.runners.team === 0
    ? 'othersPersonal'
    : 'noRunner';
}

/** Each agent as the Agent page shows it to `userId`. */
export async function agentViews(
  conn: DatabaseConnection,
  agents: readonly Agent[],
  options: {
    readonly availability: Availability;
    readonly userId: string;
    readonly canEdit: boolean;
    readonly suggestion: AgentService['suggestion'];
    readonly now: Date;
    /** The business actions an agent has, when the application does not keep them on each agent. */
    readonly actionsOf?: (agent: Agent) => readonly string[];
    /** The model services, for whether each Chat Agent can answer. */
    readonly modelServices?: readonly ModelServiceView[];
  },
): Promise<AgentView[]> {
  const availability = await options.availability(
    conn,
    agents.filter((agent) => agent.source !== 'service'),
    options.userId,
  );
  return agents.map((agent): AgentView => {
    const entry = agent.modelEntries[0];
    const load = availability.get(agent.id);
    if (agent.source === 'service')
      return {
        ...agent,
        actions: options.actionsOf?.(agent) ?? agent.actions,
        effort: agent.chat?.effort ?? null,
        efforts: [...REASONING_LEVELS],
        reported: true,
        runners: { team: 0, personal: 0, mine: 0, names: [] },
        quota: [],
        personalOnly: false,
        unusable: chatUnusableReason(agent, options.modelServices ?? []),
        serviceProblem: chatServiceProblem(agent, options.modelServices ?? []),
        busy: 0,
        suggestion: null,
        canEdit: options.canEdit,
        canDelete: options.canEdit,
        serviceTitle:
          options.modelServices?.find(
            (service) => service.name === agent.chat?.modelService,
          )?.title ?? null,
      };
    return {
      ...agent,
      actions: options.actionsOf?.(agent) ?? agent.actions,
      effort: entry?.effort ?? null,
      efforts: agent.source === 'runner' && entry ? effortsFor(entry) : [],
      reported: isReported(agent, options.now),
      runners: load?.runners ?? { team: 0, personal: 0, mine: 0, names: [] },
      quota: load?.quota ?? [],
      personalOnly: load?.personalOnly ?? false,
      unusable: unusableReason(agent, load, options.now),
      busy: load?.busy ?? 0,
      suggestion:
        agent.tool && agent.model
          ? options.suggestion(agent.tool, agent.model)
          : null,
      canEdit: options.canEdit && agent.source === 'runner',
      canDelete: false,
    };
  });
}

/**
 * The agents `userId` may give work to: enabled agents discovered from runners whose tool and model a runner reported
 * within `AGENT_UNREPORTED_AFTER_MS`, each with whether a runner would take the person's work now. The application's
 * own agents (a project manager) are not among them.
 */
export async function availableAgents(
  conn: DatabaseConnection,
  agents: readonly Agent[],
  options: {
    readonly availability: Availability;
    readonly userId: string;
    readonly now: Date;
  },
): Promise<AvailableAgent[]> {
  const offered = agents.filter(
    (agent) =>
      agent.source === 'runner' &&
      agent.status === 'enabled' &&
      agent.modelEntries.length > 0 &&
      isReported(agent, options.now),
  );
  const availability = await options.availability(
    conn,
    offered,
    options.userId,
  );
  return offered.map((agent): AvailableAgent => {
    const load = availability.get(agent.id);
    return {
      id: agent.id,
      name: agent.name,
      goodAt: agent.description ?? '',
      tool: agent.tool,
      model: agent.model,
      online: load?.online ?? false,
      runners: load?.runners ?? { team: 0, personal: 0, mine: 0, names: [] },
      quota: load?.quota ?? [],
      personalOnly: load?.personalOnly ?? false,
      busy: load?.busy ?? 0,
    };
  });
}
