/**
 * What the Agent page shows of an agent, worked out from its view: how it is reached, its status, its model as
 * `service / model` or `tool / model`, and whether a search finds it.
 */
import type { AgentView } from '../../../shared/agents.js';
import {
  agentModelOf,
  TOOL_DISPLAY_NAMES,
} from '../../../shared/model-catalog.js';
import type {
  DefaultModels,
  ModelServiceView,
} from '../../../shared/models.js';
import { BUILTIN_ONLINE_AGENT_ID } from '../../../shared/online-agents.js';
import type { Tone } from '../../components/ag-tag-tones.js';

export type AgentKind = 'online' | 'runner';

export const kindOf = (agent: AgentView): AgentKind =>
  agent.source === 'online' ? 'online' : 'runner';

export const isBuiltin = (agent: AgentView): boolean =>
  agent.id === BUILTIN_ONLINE_AGENT_ID;

/** The list's tabs. */
export const AGENT_TABS = ['all', 'online', 'runner', 'disabled'] as const;

export type AgentTab = (typeof AGENT_TABS)[number];

export function inTab(agent: AgentView, tab: AgentTab): boolean {
  if (tab === 'all') return true;
  if (tab === 'disabled') return agent.status === 'disabled';
  return kindOf(agent) === tab;
}

export type AgentStatusKey =
  'available' | 'unavailable' | 'online' | 'queued' | 'disabled';

export interface AgentStatus {
  readonly key: AgentStatusKey;
  readonly tone: Tone;
  /** The runtimes online, for `online`. */
  readonly count?: number;
}

/**
 * Disabled; an online agent available or not; a runner agent with its runtimes online, queued while none that has it
 * is online, or unavailable when none could take it at all.
 */
export function statusOf(agent: AgentView): AgentStatus {
  if (agent.status === 'disabled') return { key: 'disabled', tone: 'grey' };
  if (kindOf(agent) === 'online')
    return agent.unusable
      ? { key: 'unavailable', tone: 'red' }
      : { key: 'available', tone: 'green' };
  if (agent.unusable === 'noRunner') return { key: 'queued', tone: 'amber' };
  if (agent.unusable) return { key: 'unavailable', tone: 'red' };
  return {
    key: 'online',
    tone: 'green',
    count: agent.runners.team + agent.runners.personal,
  };
}

/** An enabled agent that cannot chat now, and why; null for every other. */
export function problemOf(agent: AgentView): string | null {
  return agent.status === 'enabled' && agent.unusable ? agent.unusable : null;
}

export interface AgentModelLabel {
  /** `Service / model`, `Tool / model`, or null when it follows the default chat model and there is none. */
  readonly label: string | null;
  /** It follows the default chat model. */
  readonly followsDefault: boolean;
}

/** An agent's model as the list shows it. */
export function modelLabelOf(
  agent: AgentView,
  services: readonly ModelServiceView[] | undefined,
  defaults: DefaultModels | undefined,
): AgentModelLabel {
  if (kindOf(agent) === 'runner') {
    const model = agentModelOf(agent).model ?? agent.model;
    const tool = agent.tool
      ? (TOOL_DISPLAY_NAMES[agent.tool] ?? agent.tool)
      : null;
    return {
      label: tool && model ? `${tool} / ${model}` : (model ?? null),
      followsDefault: false,
    };
  }
  const service = agent.online?.modelService ?? null;
  const model = agent.online?.model ?? null;
  if (service && model) {
    const title =
      services?.find((item) => item.name === service)?.title ?? service;
    return { label: `${title} / ${model}`, followsDefault: false };
  }
  const effective = defaults?.effectiveChat;
  return {
    label: effective ? `${effective.serviceTitle} / ${effective.model}` : null,
    followsDefault: true,
  };
}

/** Whether a search finds the agent: by its name, purpose or model. */
export function matchesSearch(
  agent: AgentView,
  name: string,
  model: string | null,
  q: string,
): boolean {
  const needle = q.trim().toLocaleLowerCase();
  if (!needle) return true;
  return [name, agent.description ?? '', model ?? '']
    .join('\n')
    .toLocaleLowerCase()
    .includes(needle);
}

/** The built-in assistant first, then online agents, then the agents on machines; each by name. */
export function ordered(agents: readonly AgentView[]): AgentView[] {
  const rank = (agent: AgentView) =>
    isBuiltin(agent) ? 0 : kindOf(agent) === 'online' ? 1 : 2;
  return [...agents].sort(
    (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name),
  );
}
