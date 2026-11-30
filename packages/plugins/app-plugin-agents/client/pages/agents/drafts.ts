/**
 * The drafts an agent's settings are edited in: an online agent's and an agent on machines', what they start from, what
 * is missing before saving, and what the server takes to save them.
 */
import type { AgentPatch, AgentView } from '../../../shared/agents.js';
import type {
  ModelServiceView,
  ReasoningLevel,
} from '../../../shared/models.js';
import {
  MAX_ONLINE_OPENERS,
  NEW_ONLINE_AGENT_SETTINGS,
  type OnlineAgentCreateInput,
  type OnlineAppDataMode,
} from '../../../shared/online-agents.js';

export interface OnlineDraft {
  readonly name: string;
  readonly description: string;
  readonly openers: readonly string[];
  /** Both null to follow the default chat model. */
  readonly modelService: string | null;
  readonly model: string | null;
  readonly allowModelSwitch: boolean;
  readonly thinking: ReasoningLevel | null;
  readonly instructions: string;
  readonly appData: OnlineAppDataMode;
  readonly webSearch: boolean;
  readonly attachments: boolean;
  readonly skills: readonly string[];
  readonly audience: 'everyone' | 'roles';
  readonly chatRoles: readonly string[];
}

/** Stable keys of the opening example fields. */
export const OPENER_KEYS: readonly string[] = ['first', 'second', 'third'];

const padded = (openers: readonly string[]): string[] =>
  Array.from(
    { length: MAX_ONLINE_OPENERS },
    (_, index) => openers[index] ?? '',
  );

/** The draft an agent's saved settings start; a new agent's when there is none. */
export function draftOf(
  agent: AgentView | null,
  name: string,
  description: string,
): OnlineDraft {
  const online = agent?.online ?? NEW_ONLINE_AGENT_SETTINGS;
  return {
    name,
    description,
    openers: padded(online.openers),
    modelService: online.modelService,
    model: online.model,
    allowModelSwitch: online.allowModelSwitch,
    thinking: online.thinking,
    instructions: agent?.instructions ?? '',
    appData: online.appData,
    webSearch: online.webSearch,
    attachments: online.attachments,
    skills: [...online.skills],
    audience: agent?.chatRoles?.length ? 'roles' : 'everyone',
    chatRoles: [...(agent?.chatRoles ?? [])],
  };
}

export const sameDraft = (a: OnlineDraft, b: OnlineDraft): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** What is missing before the draft can be saved, by field. */
export function problemsOf(draft: OnlineDraft): {
  readonly name?: true;
  readonly description?: true;
  readonly chatRoles?: true;
} {
  return {
    ...(draft.name.trim() ? {} : { name: true as const }),
    ...(draft.description.trim() ? {} : { description: true as const }),
    ...(draft.audience === 'roles' && draft.chatRoles.length === 0
      ? { chatRoles: true as const }
      : {}),
  };
}

const settingsOf = (draft: OnlineDraft) => ({
  modelService: draft.modelService,
  model: draft.model,
  allowModelSwitch: draft.allowModelSwitch,
  thinking: draft.thinking,
  appData: draft.appData,
  webSearch: draft.webSearch,
  attachments: draft.attachments,
  skills: [...draft.skills],
  openers: draft.openers.map((opener) => opener.trim()).filter(Boolean),
});

export function createInputOf(draft: OnlineDraft): OnlineAgentCreateInput {
  return {
    name: draft.name.trim(),
    description: draft.description.trim(),
    instructions: draft.instructions.trim() || null,
    chatRoles: draft.audience === 'roles' ? [...draft.chatRoles] : null,
    online: settingsOf(draft),
  };
}

/** What changes the saved agent into the draft; a name left as the built-in assistant's translation is kept. */
export function patchOf(
  draft: OnlineDraft,
  saved: OnlineDraft,
  revision: number,
): AgentPatch {
  return {
    expectedRevision: revision,
    ...(draft.name !== saved.name ? { name: draft.name.trim() } : {}),
    ...(draft.description !== saved.description
      ? { description: draft.description.trim() }
      : {}),
    instructions: draft.instructions.trim() || null,
    chatRoles: draft.audience === 'roles' ? [...draft.chatRoles] : null,
    online: settingsOf(draft),
  };
}

/** The enabled services that offer chat models, with those models. */
export function chatServicesOf(
  services: readonly ModelServiceView[] | undefined,
): {
  readonly service: ModelServiceView;
  readonly models: readonly string[];
}[] {
  return (services ?? []).flatMap((service) => {
    const models = service.models
      .filter((model) => model.kind === 'chat')
      .map((model) => model.value);
    return service.enabled && models.length > 0 ? [{ service, models }] : [];
  });
}

export interface RunnerDraft {
  readonly description: string;
  readonly effort: string | null;
  readonly audience: 'everyone' | 'roles';
  readonly chatRoles: readonly string[];
}

export function runnerDraftOf(agent: AgentView): RunnerDraft {
  return {
    description: agent.description ?? '',
    effort: agent.effort,
    audience: agent.chatRoles?.length ? 'roles' : 'everyone',
    chatRoles: [...(agent.chatRoles ?? [])],
  };
}

export function runnerProblemsOf(
  agent: AgentView,
  draft: RunnerDraft,
): { readonly description?: true; readonly chatRoles?: true } {
  return {
    // An enabled agent needs a description; the server refuses one without it too.
    ...(agent.status === 'enabled' && !draft.description.trim()
      ? { description: true as const }
      : {}),
    ...(draft.audience === 'roles' && draft.chatRoles.length === 0
      ? { chatRoles: true as const }
      : {}),
  };
}

export function runnerPatchOf(
  agent: AgentView,
  draft: RunnerDraft,
): AgentPatch {
  return {
    expectedRevision: agent.revision,
    description: draft.description.trim() || null,
    effort: draft.effort,
    chatRoles: draft.audience === 'roles' ? [...draft.chatRoles] : null,
  };
}
