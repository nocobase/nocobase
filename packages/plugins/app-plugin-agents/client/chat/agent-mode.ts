/**
 * The chat's two kinds of agent as plain data. `online` is a Chat Agent, answering through a model service in the
 * application (offered while one is usable); `runner` is a Coding Agent, working on a runner. The catalog says which
 * each agent is (`ChatAgent.mode`). A panel shows one mode at a time, each with its own conversations, and offers a
 * switch only when both are configured.
 *
 * The agent last used for a new conversation is remembered in `localStorage` under a key the application scopes to
 * itself and the signed-in person; every access is guarded (private windows, blocked storage).
 */
import type {
  ChatAgent,
  ConversationMode,
} from '../../shared/conversations.js';

/** The id a Chat Agent conversation is created with, its Chat Agent's model as `selectedModel`. */
export const ONLINE_AGENT_ID = 'online';

/** Both modes, in the order a panel lists them. */
export const CHAT_AGENT_MODES: readonly ConversationMode[] = [
  'online',
  'runner',
];

/** The mode an agent of the catalog belongs to. */
export function chatAgentMode(agent: {
  readonly mode: ConversationMode;
}): ConversationMode {
  return agent.mode;
}

/** The agents of one mode. */
export function agentsOfMode(
  agents: readonly ChatAgent[],
  mode: ConversationMode,
): ChatAgent[] {
  return agents.filter((agent) => chatAgentMode(agent) === mode);
}

/**
 * The modes the catalog offers: `online` while the person can start a Chat Agent conversation (the catalog's
 * `chatAgentsAvailable`; without it, while it lists a Chat Agent), `runner` while it lists a Coding Agent.
 */
export function configuredChatModes(
  agents: readonly ChatAgent[] | undefined,
  chatAgentsAvailable?: boolean,
): readonly ConversationMode[] {
  if (!agents) return [];
  return CHAT_AGENT_MODES.filter((mode) =>
    mode === 'online' && chatAgentsAvailable !== undefined
      ? chatAgentsAvailable
      : agents.some((agent) => chatAgentMode(agent) === mode),
  );
}

export interface ChatAgentModeInput {
  readonly agents: readonly ChatAgent[] | undefined;
  /** Whether the person can start a Chat Agent conversation (the catalog's `chatAgentsAvailable`). */
  readonly chatAgentsAvailable?: boolean;
  /** The mode the person switched to; null when they have not. */
  readonly chosen?: ConversationMode | null;
  /** The open conversation's mode; it decides while a conversation is shown. */
  readonly conversationMode?: ConversationMode | null;
  /** The agent a new conversation was asked to go to. */
  readonly newAgentId?: string | null;
  readonly lastAgentId?: string | null;
}

/**
 * The mode a panel shows: the open conversation's, else the one chosen, else that of the agent a new conversation goes
 * to (asked for, last used, the person's default, the system default), else the first configured one. Null while the
 * catalog is loading and no conversation is open, or when no mode is configured.
 */
export function resolveChatAgentMode({
  agents,
  chatAgentsAvailable,
  chosen = null,
  conversationMode = null,
  newAgentId = null,
  lastAgentId = null,
}: ChatAgentModeInput): ConversationMode | null {
  if (conversationMode) return conversationMode;
  const modes = configuredChatModes(agents, chatAgentsAvailable);
  if (!agents || modes.length === 0) return null;
  if (chosen && modes.includes(chosen)) return chosen;
  const find = (id: string | null) =>
    id ? agents.find((agent) => agent.id === id) : undefined;
  const target =
    find(newAgentId) ??
    find(lastAgentId) ??
    agents.find((agent) => agent.isMyDefault) ??
    agents.find((agent) => agent.isSystemDefault);
  return target && modes.includes(chatAgentMode(target))
    ? chatAgentMode(target)
    : (modes[0] ?? null);
}

/** Where the last used agent is kept; the application's scope (its path and the person) follows it. */
export const CHAT_LAST_AGENT_STORAGE_KEY = 'nocobase:agents-chat:last-agent';

function localStorageOf(storage?: Storage | null): Storage | null {
  if (storage) return storage;
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** The storage key for one scope, such as the application's path and the signed-in person's id. */
export function lastAgentStorageKey(scope: string): string {
  return scope
    ? `${CHAT_LAST_AGENT_STORAGE_KEY}:${scope}`
    : CHAT_LAST_AGENT_STORAGE_KEY;
}

/** The agent last used for a new conversation in `scope`; null when none is remembered or storage is unavailable. */
export function readLastAgent(
  scope: string,
  storage?: Storage | null,
): string | null {
  try {
    const value = localStorageOf(storage)?.getItem(lastAgentStorageKey(scope));
    return value ? value : null;
  } catch {
    return null;
  }
}

export function rememberLastAgent(
  scope: string,
  agentId: string,
  storage?: Storage | null,
): void {
  try {
    localStorageOf(storage)?.setItem(lastAgentStorageKey(scope), agentId);
  } catch {
    // Not remembered; the next new conversation falls back to the defaults.
  }
}
