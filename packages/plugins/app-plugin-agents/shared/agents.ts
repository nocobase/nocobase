/**
 * Agents as the browser and the server's admin API exchange them.
 *
 * People add a runner agent from the live available models list, already enabled. Recommended tool and model
 * combinations are enabled automatically when a runner reports them. Other reported models stay out of the database
 * until someone adds them. The application may also keep agents of its own (`source: 'system'`).
 *
 * Which tool and model an agent works with, and with what reasoning effort, is an ordered list (`modelEntries`); a
 * runner takes a run with the first entry it reports. An agent discovered from runners has exactly one entry, its own
 * tool and model; only its default reasoning effort can be changed. The rest of what an agent is (its instructions,
 * the business actions it may perform, how many attempts a run gets) is the application's, the same for every agent.
 */
import type { QuotaLocation } from './quota.js';

import {
  TOOL_EFFORTS,
  type AgentTool,
  type ToolPolicy,
} from '@nocobase/agent-protocol';

import type { I18nText } from './i18n.js';

/**
 * Where an agent comes from: discovered from what runners report (a Coding Agent), kept by the application, or added
 * from a model service's chat model (`service`, a Chat Agent that answers through the service's API).
 */
export const AGENT_SOURCES = ['runner', 'system', 'service'] as const;

export type AgentSource = (typeof AGENT_SOURCES)[number];

/**
 * What kind of agent it is, as people choose one: a Chat Agent answers through a model service's API and key, in the
 * application, and cannot read or write code; a Coding Agent is a coding tool on a runner. The application's own
 * agents count as Coding Agents: they run on runners.
 */
export type AgentKind = 'chat' | 'coding';

export function agentKind(agent: { readonly source: AgentSource }): AgentKind {
  return agent.source === 'service' ? 'chat' : 'coding';
}

/**
 * What a Chat Agent answers with: a model service's chat model (`ModelRef`), its default thinking level (one of
 * `REASONING_LEVELS`; null for the provider's default) and whether it may search the web. Fixed when it is added:
 * another model is another Chat Agent.
 */
export interface ChatAgentModel {
  readonly modelService: string;
  readonly model: string;
  readonly effort: string | null;
  readonly webSearch: boolean;
}

/**
 * Whether an agent is offered work: `enabled` or `disabled`. Only enabled
 * agents are offered work, mentioned or chatted with.
 */
export const AGENT_STATUSES = ['enabled', 'disabled'] as const;

export type AgentStatus = (typeof AGENT_STATUSES)[number];

/**
 * How an agent's permitted business actions are bounded:
 * - `caller_business`: dynamically follows the waking user's non-settings, non-human-only business actions.
 * - `custom`: intersects the agent's saved `actions` list with the waking user's current permissions.
 */
export const AGENT_ACTION_SCOPES = ['caller_business', 'custom'] as const;

export type AgentActionScope = (typeof AGENT_ACTION_SCOPES)[number];

/** How long a tool and model may go unreported by every runner before its agent shows as having no runner. */
export const AGENT_UNREPORTED_AFTER_MS: number = 14 * 24 * 60 * 60_000;

/**
 * An entry of an agent's list: a coding tool, its model (null: the tool's default) and its reasoning effort, one of the
 * tool's (`TOOL_EFFORTS`; null or absent: the tool's default).
 */
export interface RunnerModelEntry {
  readonly tool: AgentTool;
  readonly model: string | null;
  readonly effort?: string | null;
}

/**
 * Every reasoning effort some coding tool takes, from least to most, for a person's own preference
 * (`ChatPreferences.effort`).
 */
export const PREFERRED_EFFORTS: readonly [string, ...string[]] = (() => {
  const known = new Set(Object.values(TOOL_EFFORTS).flat());
  const ordered = [
    'off',
    'minimal',
    'low',
    'medium',
    'high',
    'xhigh',
    'max',
    'ultra',
  ];
  const all = [
    ...ordered.filter((effort) => known.has(effort)),
    ...[...known].filter((effort) => !ordered.includes(effort)),
  ];
  return all as unknown as readonly [string, ...string[]];
})();

/** The most entries an agent's list holds. */
export const MAX_MODEL_ENTRIES = 20;

/** The reasoning efforts `entry`'s tool takes. */
export function effortsFor(entry: {
  readonly tool: AgentTool;
}): readonly string[] {
  return TOOL_EFFORTS[entry.tool] ?? [];
}

/** The coding tools an agent's entries name, in order and once each. */
export function entryTools(agent: {
  readonly modelEntries: readonly RunnerModelEntry[];
}): AgentTool[] {
  return [...new Set(agent.modelEntries.map((entry) => entry.tool))];
}

/** Whether two entries name the same tool and model, whatever their efforts. */
export function sameEntry(a: RunnerModelEntry, b: RunnerModelEntry): boolean {
  return a.tool === b.tool && (a.model ?? null) === (b.model ?? null);
}

export interface Agent {
  readonly id: string;
  /** As the model catalog names it (`Claude · Opus 5.5`), or as the application named its own. */
  readonly name: string;
  /** What it is good at: the project manager hands it work by this. Null until someone writes it. */
  readonly description: string | null;
  /** An application's own agent's name as an i18n reference, shown in the viewer's language in place of `name`. */
  readonly nameText: I18nText | null;
  readonly descriptionText: I18nText | null;
  /** An image URL; null shows the bot icon. */
  readonly avatar: string | null;
  readonly source: AgentSource;
  readonly status: AgentStatus;
  /** For a Chat Agent (`source: 'service'`): its model service, model, thinking level and web search; null otherwise. */
  readonly chat: ChatAgentModel | null;
  /** For an agent discovered from runners: its coding tool and its model, normalized. Null for the application's own. */
  readonly tool: AgentTool | null;
  readonly model: string | null;
  /**
   * The tools and models it works with, each with its reasoning effort, in order; the first is its default. Exactly one
   * for an agent discovered from runners; an application's own agent may have none until it is configured.
   */
  readonly modelEntries: readonly RunnerModelEntry[];
  /** The application's built-in instructions, the last layer of the brief. */
  readonly instructions: string | null;
  /** How this agent's permitted business actions are bounded (`caller_business` or `custom`). */
  readonly actionScope: AgentActionScope;
  /** Business action keys the agent may perform when `actionScope` is `custom`, within what the person who woke it may do. */
  readonly actions: readonly string[];
  readonly maxConcurrentRuns: number;
  readonly maxAttempts: number;
  /** Overrides of the default tool policy (`DEFAULT_TOOL_POLICY`). */
  readonly toolPolicy: Partial<ToolPolicy> | null;
  /**
   * Who may chat with it (`mayChat`): null for every signed-in person, else the keys of the permission sets (roles)
   * whose members may. Only an unrestricted identity (root) always may. Work given to it otherwise (assignments,
   * delegation) ignores it.
   */
  readonly chatRoles: readonly string[] | null;
  /** When a runner last reported its tool and model; null for the application's own. */
  readonly lastReportedAt: string | null;
  /**
   * Raised by every change (its good-at, its effort, enabling or disabling it). An edit names the revision it was made
   * against (`AgentPatch.expectedRevision`) and is refused with 409 when the agent changed since.
   */
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/**
 * Why an agent cannot take the caller's work now: `disabled` (not enabled), `unreported` (no runner
 * reported its tool and model for `AGENT_UNREPORTED_AFTER_MS`), `notConfigured` (an application's own agent with no
 * tool and model yet), `noRunner` (no runner online that has it and would take the caller's work), `othersPersonal`
 * (only other people's personal runners have it).
 */
export const AGENT_UNUSABLE_REASONS = [
  'disabled',
  'unreported',
  'notConfigured',
  'noRunner',
  'othersPersonal',
  // A Chat Agent whose model service is gone, turned off or has no API key.
  'serviceUnavailable',
  // A Chat Agent whose model its service no longer offers.
  'modelUnavailable',
] as const;

export type AgentUnusableReason = (typeof AGENT_UNUSABLE_REASONS)[number];

/**
 * Why a Chat Agent's model service cannot answer (`unusable: 'serviceUnavailable'`): it was deleted (`gone`), is turned
 * off (`off`) or has no API key (`noKey`).
 */
export const CHAT_SERVICE_PROBLEMS = ['gone', 'off', 'noKey'] as const;

export type ChatServiceProblem = (typeof CHAT_SERVICE_PROBLEMS)[number];

/** Where an agent can run now: the online runners that have its tool and model signed in and take its work. */
export interface AgentRunners {
  /** Online shared runners: they take anyone's work. */
  readonly team: number;
  /** Online personal runners: each takes only its owner's work. */
  readonly personal: number;
  /** Of `personal`, the caller's own. */
  readonly mine: number;
  /** A few of their names, shared runners first. */
  readonly names: readonly string[];
}

/** An agent as the Agent page lists it (`GET /api/agents`), for the caller. */
export interface AgentView extends Agent {
  readonly quota?: readonly QuotaLocation[];
  /** Its default reasoning effort: its first entry's. */
  readonly effort: string | null;
  /** The efforts its tool takes, weakest first; empty for an application's own agent. */
  readonly efforts: readonly string[];
  /** A runner reported its tool and model within `AGENT_UNREPORTED_AFTER_MS`, or it is the application's own. */
  readonly reported: boolean;
  readonly runners: AgentRunners;
  /** Only personal runners have it: it takes the work of their owners only. */
  readonly personalOnly: boolean;
  /** Null when it could take the caller's work now; otherwise why not. */
  readonly unusable: AgentUnusableReason | null;
  /** Its runs that have not finished. */
  readonly busy: number;
  /** What the model catalog says it is good at, to start from when enabling it; null for a model it does not know. */
  readonly suggestion: { readonly en: string; readonly zh: string } | null;
  /** Whether the caller may change it: good-at, effort, enabled. */
  readonly canEdit: boolean;
  /** Whether the caller may remove it: only a Chat Agent is removed; a Coding Agent is disabled instead. */
  readonly canDelete?: boolean;
  /** A Chat Agent's model service title, null when the service is gone; absent for other agents. */
  readonly serviceTitle?: string | null;
  /** Why a Chat Agent's model service cannot answer, when `unusable` is `serviceUnavailable`; null otherwise, absent for other agents. */
  readonly serviceProblem?: ChatServiceProblem | null;
}

/** An agent's name (`GET /api/agents/agentNames`): every agent there has been, for the runs that name it. */
export interface AgentName {
  readonly id: string;
  readonly name: string;
  readonly nameText: I18nText | null;
  /** A Chat Agent (`chat`, answered through a model service) or a Coding Agent (`coding`, run by a runner). */
  readonly type: 'chat' | 'coding';
  /** Removed: its runs still name it, but it has no page any more. */
  readonly deleted: boolean;
  /**
   * Whether it is an agent of its own, with a page; false for a model service's model an application's assistant
   * chatted with directly, which only its usage names.
   */
  readonly hasPage: boolean;
}

/** An agent the caller may give work to: what it is good at, and whether it can take work now. */
export interface AvailableAgent {
  readonly quota?: readonly QuotaLocation[];
  readonly runners?: AgentRunners;
  readonly id: string;
  readonly name: string;
  /** Its description. */
  readonly goodAt: string;
  /** Its coding tool and model. */
  readonly tool: AgentTool | null;
  readonly model: string | null;
  /** Whether it could start the caller's work now: an online runner that has it and would take the work. */
  readonly online: boolean;
  /** Only personal runners have it: it takes the work of their owners only. */
  readonly personalOnly: boolean;
  /** Its runs that have not finished. */
  readonly busy: number;
}

/**
 * What changing an agent takes (`PATCH /api/agents/:agentId`): what it is good at, its default reasoning effort and
 * whether it is enabled, with the revision the edit was made against. What it is good at is optional.
 */
export interface AgentPatch {
  readonly actionScope?: AgentActionScope;
  readonly actions?: readonly string[];
  /** Its name; the generated one when it is cleared. */
  readonly name?: string;
  readonly description?: string | null;
  readonly effort?: string | null;
  readonly enabled?: boolean;
  /** Who may chat with it: null (or an empty list) for everyone, else permission set keys. */
  readonly chatRoles?: readonly string[] | null;
  /** A Chat Agent: whether it may search the web. */
  readonly webSearch?: boolean;
  /** A Coding Agent: how far its coding tool may go (`plan` reads only, `acceptEdits` edits, `bypass` unrestricted). */
  readonly permissionMode?: 'plan' | 'acceptEdits' | 'bypass';
  readonly expectedRevision: number;
}

/**
 * What adding Chat Agents takes (`POST /api/agents/chatAgents`): a model service and, for each of its chat models to
 * add, what it is good at, its thinking level, who may chat with it and whether it starts enabled.
 */
export interface ChatAgentCreateInput {
  readonly modelService: string;
  readonly agents: readonly {
    readonly model: string;
    readonly description?: string | null;
    readonly effort?: string | null;
    readonly chatRoles?: readonly string[] | null;
    readonly actionScope?: AgentActionScope;
    readonly actions?: readonly string[];
    readonly enabled?: boolean;
  }[];
}

/**
 * A new Chat Agent for a chat model, as adding one by checking its model makes it: no description or effort of its
 * own, open to everyone, enabled.
 */
export function newChatAgent(
  model: string,
): ChatAgentCreateInput['agents'][number] {
  return {
    model,
    description: null,
    effort: null,
    chatRoles: null,
    enabled: true,
  };
}

/**
 * Whether a tool's models can be created into agents right now, computed per model from the online runners currently
 * offering it (never an offline one, never another model's runner): `available` when at least one does; otherwise the
 * most actionable reason none does, read from their own reports (`ToolStatusReason`, bucketed: `notLoggedIn`,
 * `notConfigured` and the handshake-only `signInUnconfirmed` to `needsSetup`; `versionTooOld` unchanged; everything
 * else — `rootUser`, `otherProgram`, `timeout`, `startFailed`, a legacy report with neither a reason nor a recognized status, or
 * no reason at all — to `failed`). A legacy runner's plain `status: 'needsLogin'`, reported before this field existed,
 * still buckets to `needsSetup`.
 */
export const MODEL_AVAILABILITY_STATUSES = [
  'available',
  'needsSetup',
  'versionTooOld',
  'failed',
] as const;

export type ModelAvailabilityStatus =
  (typeof MODEL_AVAILABILITY_STATUSES)[number];

/** How many of a group's or a row's runners can run it now, and a few of their names. */
export interface AvailableModelRunners {
  readonly ready: number;
  readonly total: number;
  readonly names: readonly string[];
}

/**
 * One coding tool in the enable dialog (`GET /api/agents/availableModels` without `tool`): how many models it has and
 * how many runners have it selected, its aggregated availability and, when unavailable, why — grouped so a tool with
 * hundreds of models (the discovery bug this replaced) reads as one row until someone opens it.
 */
export interface AvailableModelGroup {
  readonly tool: AgentTool;
  readonly modelCount: number;
  readonly runnerCount: number;
  readonly status: ModelAvailabilityStatus;
  /** The reason behind `status`, when it is not `available` and a runner gave one (protocol 13). */
  readonly statusReason?: string;
  /** A runner's own words about `statusReason`, redacted and bounded. */
  readonly statusDetail?: string;
  readonly recommendedCount: number;
}

/**
 * A tool and model a runner has reported, whether or not an agent exists for it yet (`GET /api/agents/availableModels`
 * with `tool`, replacing the discovery list a runner's report used to create one pending agent per combination for):
 * the enable dialog groups these by tool and lets someone create an agent from one that has none, instead of a
 * runner's report creating one for every model it lists.
 */
export interface AvailableModel {
  readonly tool: AgentTool;
  /** Normalized; empty for a tool that cannot list models (one entry stands for the whole tool). */
  readonly model: string;
  /** As the tool names it, when known and different from `model`. */
  readonly displayModel?: string;
  /** The agent already kept for this tool and model, if any. */
  readonly agentId: string | null;
  readonly status: AgentStatus | null;
  /** In the application's recommended list: a runner reporting it signed in creates and enables it on its own. */
  readonly recommended: boolean;
  /** What the model catalog or the application's own list says it is good at; null for a model neither knows. */
  readonly suggestion: { readonly en: string; readonly zh: string } | null;
  /** Its group's availability (`AvailableModelGroup.status`); unselectable to create unless `available`. */
  readonly availability: ModelAvailabilityStatus;
  /** The runners currently offering this exact model. */
  readonly runners: AvailableModelRunners;
}

/** What creating an agent from an available model takes (`POST /api/agents/runnerAgents`). */
export interface RunnerAgentCreateInput {
  readonly tool: AgentTool;
  readonly model: string;
  /** As the tool names it (`AvailableModel.displayModel`), for the agent's name; `model` itself when absent. */
  readonly displayModel?: string;
  /** What it is good at; optional, empty or absent for none. */
  readonly description?: string | null;
  /** Its default reasoning effort, one of its tool's; the tool's default (`medium` when it takes one) when absent. */
  readonly effort?: string | null;
  /** How its permitted business actions are bounded; `caller_business` when absent (or `custom` if `actions` is passed). */
  readonly actionScope?: AgentActionScope;
  /** Initial business action keys when `actionScope` is `custom`. */
  readonly actions?: readonly string[];
}

/** Paging for available-model rows. */
export interface ListPageMeta {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

/** `GET /api/agents/availableModels` without `tool`. */
export interface AvailableModelGroupsPage {
  readonly data: readonly AvailableModelGroup[];
  readonly meta: ListPageMeta;
}

/** `GET /api/agents/availableModels` with `tool`. */
export interface AvailableModelsPage {
  readonly data: readonly AvailableModel[];
  readonly meta: ListPageMeta;
}

/**
 * What the application keeps of an agent of its own (`AgentService.ensureSystem`): its fixed id, name, description,
 * instructions, actions and the tools and models it runs with (none until it is configured).
 */
export interface SystemAgentInput {
  readonly id: string;
  readonly name: string;
  readonly nameText?: I18nText | null;
  readonly description: string | null;
  readonly instructions: string | null;
  readonly actions: readonly string[];
  readonly modelEntries: readonly RunnerModelEntry[];
}

/** What a change to an agent was. */
export const AGENT_CHANGE_ACTIONS = [
  'created',
  'updated',
  'enabled',
  'disabled',
  'variables',
  // Recorded by earlier versions, which kept agents people configured.
  'archived',
  'restored',
] as const;

export type AgentChangeAction = (typeof AGENT_CHANGE_ACTIONS)[number];

/** The fields of an agent whose changes its history records, in the order the history shows them. */
export const AGENT_HISTORY_FIELDS = [
  'name',
  'description',
  'status',
  'modelEntries',
  'chat',
  'toolPolicy',
  'instructions',
  'actionScope',
  'actions',
  'chatRoles',
] as const;

export type AgentHistoryField = (typeof AGENT_HISTORY_FIELDS)[number];

/**
 * One field that changed. A variable is a secret: it is named (`name`) with what happened to it (`change`), never with
 * its value. Entries recorded by earlier versions may name fields no longer listed here.
 */
export type AgentFieldChange =
  | {
      readonly field: string;
      readonly before: unknown;
      readonly after: unknown;
    }
  | {
      readonly field: 'variable';
      readonly name: string;
      readonly change: 'added' | 'changed' | 'removed';
    };

/** An entry of an agent's history (`GET /api/agents/:agentId/history`), newest first. */
export interface AgentChange {
  readonly id: string;
  readonly agentId: string;
  /** The agent's revision after the change. */
  readonly revision: number;
  readonly action: AgentChangeAction;
  readonly actorUserId: string | null;
  readonly actorName: string | null;
  readonly changes: readonly AgentFieldChange[];
  readonly createdAt: string;
}

/**
 * A business action the application lets agents perform (`GET /api/agents/actions`): the key its commands name, and
 * how it is shown.
 */
export interface AgentActionOption {
  readonly surface?: string;
  readonly risk?: 'high' | 'sensitive';
  /** The business action key the server stores, such as `crm.deals/comment`. */
  readonly key: string;
  /** What groups it, such as `crm.deals`. */
  readonly group: string;
  /** The label; the key when absent. */
  readonly title?: I18nText;
  /** The group's heading; the group when absent. */
  readonly groupTitle?: I18nText;
  /** One line saying what it lets the agent do. */
  readonly description?: I18nText;
  /** Given to every agent the runners report. */
  readonly defaultOn?: boolean;
  /** False for an action listed only to show where the boundary is: it is never granted. Grantable when absent. */
  readonly grantable?: boolean;
  /** Why it can never be granted to an agent, for a `grantable: false` action. */
  readonly reason?: I18nText;
  /** The ids of the pages its resource is used on (`usedOn`), so the editor lists it under the page that uses it. */
  readonly pages?: readonly string[];
}

/**
 * What an agent would hold were a person to wake it (`GET /api/agents/{agentId}/reach`): of the actions the application
 * offers, those the agent has and the person holds. A run also holds the plugin's own universal actions, not listed.
 */
export interface AgentReach {
  readonly userId: string;
  readonly actions: readonly string[];
}

/** A person, as pickers and audit lines show them (`GET /api/agents/users`). */
export interface UserRef {
  readonly id: string;
  readonly name: string;
}

/** The tool policy every agent runs with; an agent's `toolPolicy` overrides fields of it. */
export const DEFAULT_TOOL_POLICY: ToolPolicy = {
  permissionMode: 'acceptEdits',
  allowedCommands: [
    '^(cd|git|ls|cat|head|tail|grep|rg|find|wc|diff|sed|awk|sort|uniq|echo|printf|pwd|which|mkdir|touch|cp|mv)\\b',
    '^(node|npm|npx|pnpm|yarn|tsc|vitest|jest|eslint|prettier|python3?|pip3?|pytest|go|cargo|make)\\b',
  ],
  deniedPatterns: [
    '\\brm\\s+-[a-z]*r[a-z]*f?\\s+/(\\s|$)',
    '\\bsudo\\b',
    '\\bcurl\\b[^|]*\\|\\s*(sh|bash|zsh)\\b',
    '\\bgit\\s+push\\b[^\\n]*--force\\b',
    '\\bchmod\\s+-R\\s+777\\b',
  ],
  idleTimeoutMs: 30 * 60_000,
};

/** Who is asking to chat: every agent for an unrestricted identity such as root (`all`), else the keys of their permission sets. */
export type ChatAudience = 'all' | ReadonlySet<string>;

/** The audience of a person holding `sets`: every agent when one of them is unrestricted (root), else their keys. */
export function chatAudienceOf(
  sets: readonly { readonly key: string }[],
  unrestricted: (key: string) => boolean,
): ChatAudience {
  if (sets.some((set) => unrestricted(set.key))) return 'all';
  return new Set(sets.map((set) => set.key));
}

/** Whether `audience` may chat with `agent`: an agent open to everyone, or one of the roles it names. */
export function mayChat(
  agent: Pick<Agent, 'chatRoles'>,
  audience: ChatAudience,
): boolean {
  if (!agent.chatRoles?.length || audience === 'all') return true;
  return agent.chatRoles.some((role) => audience.has(role));
}

/** The stored form of a list of roles: trimmed, unique and sorted, or null for everyone. */
export function normalizeChatRoles(
  roles: readonly string[] | null | undefined,
): readonly string[] | null {
  const unique = [
    ...new Set((roles ?? []).map((role) => role.trim()).filter(Boolean)),
  ].sort();
  return unique.length ? unique : null;
}

/** A role an agent's chat may be limited to (`GET /api/agents/chatRoles`): a permission set's key and title. */
export interface ChatRole {
  readonly key: string;
  /** Its title as written, or an i18n reference; null when it has none (show the key). */
  readonly title: string | I18nText | null;
}
