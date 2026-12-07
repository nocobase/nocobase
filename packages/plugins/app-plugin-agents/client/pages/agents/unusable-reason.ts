/**
 * Why an enabled agent is unavailable now, in words: the short form the Source column and the settings show, and the
 * hint the "Unavailable now" tag's tooltip gives, which also says where to fix it. Both name the same reason.
 */
import type { AgentView } from '../../../shared/agents.js';

/** A translation key and its values. */
export interface ReasonText {
  readonly key: string;
  readonly values: Readonly<Record<string, string>>;
}

export interface UnusableReasonText {
  /** The Source column's words; null where the column shows the agent's runtimes instead (a Coding Agent). */
  readonly short: ReasonText | null;
  /** The tooltip of "Unavailable now". */
  readonly hint: ReasonText;
}

/** The reason `agent` cannot answer now, or null when it can (or is turned off, which its state already says). */
export function unusableReasonText(
  agent: AgentView,
  service: string,
): UnusableReasonText | null {
  if (agent.chat) {
    const model = agent.chat.model;
    if (agent.serviceTitle === null || agent.serviceProblem === 'gone')
      return {
        short: { key: 'agents.source.gone', values: {} },
        hint: { key: 'agents.unusable.serviceGone', values: {} },
      };
    if (agent.serviceProblem === 'off')
      return {
        short: { key: 'agents.source.serviceOff', values: { service } },
        hint: { key: 'agents.unusable.serviceOff', values: { service } },
      };
    if (agent.serviceProblem === 'noKey')
      return {
        short: { key: 'agents.source.serviceNoKey', values: { service } },
        hint: { key: 'agents.unusable.serviceNoKey', values: { service } },
      };
    if (agent.unusable === 'serviceUnavailable') {
      // A server that does not tell the service's problems apart.
      const text = {
        key: 'agents.source.serviceUnavailable',
        values: { service },
      };
      return { short: text, hint: text };
    }
    if (agent.unusable === 'modelUnavailable')
      return {
        short: { key: 'agents.source.modelUnavailable', values: { service } },
        hint: {
          key: 'agents.unusable.modelUnavailable',
          values: { service, model },
        },
      };
    return null;
  }
  switch (agent.unusable) {
    case 'othersPersonal':
      return {
        short: null,
        hint: { key: 'agents.enable.personalOnly', values: {} },
      };
    case 'noRunner':
    case 'unreported':
      return {
        short: null,
        hint: { key: 'agents.enable.noRunnerNow', values: {} },
      };
    case null:
    case 'disabled':
      return null;
    default:
      return {
        short: null,
        hint: { key: 'agents.unavailableNow', values: {} },
      };
  }
}
