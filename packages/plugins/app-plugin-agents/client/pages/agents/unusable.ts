/**
 * Why an agent cannot chat now, and where that is fixed: a runner agent no online runtime takes (from the Agent list's
 * `unusable`), or a model API agent whose model service refused its key, is off or gone, or that relies on a default
 * chat model nobody set. Without React, so the list's summary and each agent's page read one answer.
 */
import type { AgentView } from '../../../shared/agents.js';
import type { ModelServiceView } from '../../../shared/models.js';
import type { ApiAgent } from './api-agent-name.js';

export type UnusableWhy =
  | {
      readonly kind: 'runner';
      readonly reason: 'noRunner' | 'othersPersonal' | 'unreported';
    }
  | {
      readonly kind: 'service';
      readonly reason: 'refused' | 'off' | 'missing';
      readonly service: string;
      readonly title: string;
      readonly message: string | null;
    }
  | { readonly kind: 'noDefault' };

export interface UnusableAgent {
  readonly id: string;
  readonly name: string;
  readonly why: UnusableWhy;
}

/** Why a runner agent that is on cannot take the caller's work now; null when it can, or is off. */
export function runnerWhy(agent: AgentView): UnusableWhy | null {
  if (agent.status !== 'enabled' || !agent.unusable) return null;
  if (agent.unusable === 'noRunner' || agent.unusable === 'othersPersonal')
    return { kind: 'runner', reason: agent.unusable };
  if (agent.unusable === 'unreported' || agent.unusable === 'notConfigured')
    return { kind: 'runner', reason: 'unreported' };
  return null;
}

/** Why a model API agent that is on cannot answer: its service as last checked, or no default chat model. */
export function apiWhy(
  agent: ApiAgent,
  services: readonly ModelServiceView[] | undefined,
  hasDefaultModel: boolean | undefined,
): UnusableWhy | null {
  if (agent.status !== 'enabled') return null;
  if (!agent.modelService)
    return hasDefaultModel === false ? { kind: 'noDefault' } : null;
  if (!services) return null;
  const service = services.find((item) => item.name === agent.modelService);
  const base = {
    kind: 'service' as const,
    service: agent.modelService,
    title: service?.title ?? agent.modelService,
    message: null,
  };
  if (!service) return { ...base, reason: 'missing' };
  if (!service.enabled) return { ...base, reason: 'off' };
  if (service.lastCheckError)
    return { ...base, reason: 'refused', message: service.lastCheckError };
  return null;
}

/** Where `why` is fixed, relative to the Agent page (`agents`), and the words of its link. */
export function fixOf(
  why: UnusableWhy,
  agentId: string,
): { readonly to: string; readonly label: string } {
  switch (why.kind) {
    case 'runner':
      return { to: 'runtimes', label: 'agents.why.fix.runtimes' };
    case 'noDefault':
      return { to: 'models', label: 'agents.why.fix.defaultModel' };
    case 'service':
      return why.reason === 'missing'
        ? {
            to: `agents/${encodeURIComponent(agentId)}`,
            label: 'agents.why.fix.chooseModel',
          }
        : {
            to: `models?edit=${encodeURIComponent(why.service)}`,
            label:
              why.reason === 'refused'
                ? 'agents.why.fix.replaceKey'
                : 'agents.why.fix.turnOn',
          };
  }
}

/** The locale key and values saying `why` in one sentence. */
export function whyText(why: UnusableWhy): {
  readonly key: string;
  readonly values: Record<string, string>;
} {
  switch (why.kind) {
    case 'runner':
      return { key: `agents.why.${why.reason}`, values: {} };
    case 'noDefault':
      return { key: 'agents.why.noDefault', values: {} };
    case 'service':
      return {
        key: `agents.why.service.${why.reason}`,
        values: { service: why.title, message: why.message ?? '' },
      };
  }
}
