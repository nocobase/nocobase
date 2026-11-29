/**
 * Agents reached over a model API (`source: 'online'`): a name, a purpose, instructions, a model of a model service and
 * what they may use in a conversation. The application runs them itself; no runner is involved.
 *
 * The built-in assistant keeps the id `online` every earlier version gave the one online agent, so its conversations,
 * the team default and every saved reference keep working. The others are `online-<id>`.
 */
import type { ReasoningLevel } from './models.js';

/** The built-in assistant's id: the id of the one online agent of earlier versions. */
export const BUILTIN_ONLINE_AGENT_ID = 'online';

/** The prefix of every other online agent's id. */
export const ONLINE_AGENT_ID_PREFIX = 'online-';

/** Whether an agent id names an online agent, the built-in one or another, without reading it. */
export function isOnlineAgentId(id: string | null | undefined): boolean {
  return (
    id === BUILTIN_ONLINE_AGENT_ID ||
    (typeof id === 'string' &&
      id.startsWith(ONLINE_AGENT_ID_PREFIX) &&
      id.length > ONLINE_AGENT_ID_PREFIX.length)
  );
}

/**
 * How an online agent reaches the application's data, through the application command line of its sandbox: not at
 * all, reading only, or reading and changing. Everything runs as the person chatting, within what they may do.
 */
export const ONLINE_APP_DATA_MODES = ['off', 'read', 'write'] as const;

export type OnlineAppDataMode = (typeof ONLINE_APP_DATA_MODES)[number];

/** The most opening examples an online agent offers. */
export const MAX_ONLINE_OPENERS = 3;

/** The longest opening example. */
export const MAX_ONLINE_OPENER_LENGTH = 200;

/** The longest instructions an online agent takes. */
export const MAX_ONLINE_INSTRUCTIONS = 8000;

/** The most skills an online agent loads. */
export const MAX_ONLINE_SKILLS = 20;

/** What an online agent works with and may use; part of its `Agent` (`Agent.online`). */
// A type rather than an interface, so a record of it is stored as a JSON object.
export type OnlineAgentSettings = {
  /** The built-in assistant: it cannot be removed and its settings can be restored. */
  readonly builtin: boolean;
  /** Its model service and model; both null to follow the application's default chat model. */
  readonly modelService: string | null;
  readonly model: string | null;
  /** Whether a person may change the model during a conversation, to another chat model of the same service. */
  readonly allowModelSwitch: boolean;
  /** Its thinking level; null for the provider's default. */
  readonly thinking: ReasoningLevel | null;
  /** Whether it may search the web. */
  readonly webSearch: boolean;
  /** Whether it reads the files people attach. */
  readonly attachments: boolean;
  /** How it reaches the application's data. */
  readonly appData: OnlineAppDataMode;
  /** The skills it loads when needed, by skill id. */
  readonly skills: readonly string[];
  /** Up to three example requests offered in a new conversation. */
  readonly openers: readonly string[];
};

/** The settings the built-in assistant starts with, and returns to when restored. */
export const BUILTIN_ONLINE_AGENT_SETTINGS: OnlineAgentSettings = {
  builtin: true,
  modelService: null,
  model: null,
  allowModelSwitch: true,
  thinking: null,
  webSearch: true,
  attachments: true,
  appData: 'write',
  skills: [],
  openers: [],
};

/** The settings a new online agent starts with before its form changes them. */
export const NEW_ONLINE_AGENT_SETTINGS: OnlineAgentSettings = {
  ...BUILTIN_ONLINE_AGENT_SETTINGS,
  builtin: false,
  allowModelSwitch: false,
  appData: 'read',
};

/** The changeable settings of an online agent, as a create or an update names them. */
export type OnlineAgentSettingsInput = Partial<
  Omit<OnlineAgentSettings, 'builtin'>
>;

/** Creates an online agent (`POST /api/agents`). */
export interface OnlineAgentCreateInput {
  readonly name: string;
  readonly description: string;
  readonly avatar?: string | null;
  readonly instructions?: string | null;
  readonly chatRoles?: readonly string[] | null;
  readonly enabled?: boolean;
  readonly online: OnlineAgentSettingsInput & {
    readonly modelService: string | null;
    readonly model: string | null;
  };
}

/**
 * One answer of an online agent with settings not saved yet (`POST /api/agents/preview`): its instructions and model,
 * without tools, skills or the application's data. Nothing is stored and no conversation is created.
 */
export interface OnlineAgentPreviewInput {
  readonly instructions?: string | null;
  /** Both null for the default chat model. */
  readonly modelService: string | null;
  readonly model: string | null;
  readonly prompt: string;
}

export interface OnlineAgentPreview {
  readonly text: string;
  readonly modelService: string;
  readonly model: string;
  readonly durationMs: number;
  readonly totalTokens: number | null;
}
