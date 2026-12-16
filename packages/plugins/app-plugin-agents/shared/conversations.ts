/**
 * Public chat contract. New conversations use the shared OnlineAgent runtime and ordinary IDs.
 * Creation sends no input; first and later inputs both use messages. clientId only correlates
 * display echoes, never durable request deduplication. Timeouts have unknown outcomes and must
 * not trigger hidden resends. Current-stream events support the first subscription only;
 * disconnects leave server execution running and require explicit saved-history refresh.
 * Legacy IDs/text/files remain readable; unknown Runner effects are never automatically replayed.
 * Internal SDK envelopes, tool payloads and provider metadata never enter this public DTO.
 */
import type { QuotaLocation } from './quota.js';
import type { RunWait } from './runs.js';

import type {
  OutputBlock,
  FailureReason,
  RunStatus,
} from '@nocobase/agent-protocol';

import type { I18nText } from './i18n.js';
import type { ModelRef, ReasoningLevel } from './models.js';
import type { PageUIContext } from './page-ui-context.js';
export type { PageUIContext, PageUIItem } from './page-ui-context.js';

/** The run subject kind of a conversation. */
export const CONVERSATION_SUBJECT = 'conversation';

/** The automatic title: the first message's first characters, without Markdown punctuation. */
export const CONVERSATION_TITLE_AUTO_CHARS = 30;
/** The longest title an agent may set. */
export const CONVERSATION_TITLE_AGENT_MAX = 40;
/** The longest title a person may set. */
export const CONVERSATION_TITLE_MAX = 200;
/** The longest message a person may send, in characters. */
export const MESSAGE_CONTENT_MAX = 50_000;
/** Files sent with one message. */
export const CHAT_ATTACHMENTS_PER_MESSAGE_MAX = 10;
/** How long an upload not sent with a message is kept. */
export const CHAT_ATTACHMENT_ORPHAN_HOURS = 24;
/** The raster images shown inline, by extension: the declared type must be the one listed. */
export const INLINE_IMAGE_TYPES: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
};

/** A safe raster image, whose declared type matches its extension; anything else is only downloaded. */
export function isInlineImage(mimeType: string, ext: string): boolean {
  const type = mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
  return INLINE_IMAGE_TYPES[ext.toLowerCase()] === type;
}

/** Messages a fresh session's prompt carries from the conversation's history. */
export const CONVERSATION_HISTORY_IN_PROMPT = 20;

/** Pages of the history list and of messages. */
export const CONVERSATION_PAGE_DEFAULT = 30;
export const CONVERSATION_PAGE_MAX = 100;
export const MESSAGE_PAGE_DEFAULT = 50;
export const MESSAGE_PAGE_MAX = 200;

/** Who gave the conversation its title. */
export const TITLE_SOURCES = ['auto', 'agent', 'user'] as const;

export type TitleSource = (typeof TITLE_SOURCES)[number];

/**
 * Where a conversation was started: the chat panel (`panel`), or a source the application registers on the server
 * (`agents.conversations.sources`), such as a button on one of its pages. A source is a short identifier
 * (`CONVERSATION_SOURCE_PATTERN`).
 */
export type ConversationSource = 'panel' | (string & {});

/** The source of a conversation started from the chat panel. */
export const PANEL_SOURCE = 'panel';

/** `^[a-zA-Z][a-zA-Z0-9._-]{0,31}$` */
export const CONVERSATION_SOURCE_PATTERN: RegExp =
  /^[a-zA-Z][a-zA-Z0-9._-]{0,31}$/u;

/** `aiConversations.category`; every conversation of this plugin is a chat. */
export type ConversationCategory = 'chat';

export const MESSAGE_ROLES = ['user', 'assistant', 'system'] as const;

export type MessageRole = (typeof MESSAGE_ROLES)[number];

// ---------------------------------------------------------------------------------------------------------------------
// Page context
// ---------------------------------------------------------------------------------------------------------------------

/** The limits a page context is checked against; a request over any of them answers 400 `INVALID_REQUEST`. */
export const PAGE_CONTEXT_LIMITS = {
  /** Characters of `route`. */
  route: 500,
  /** References in `items`. */
  items: 10,
  /** Keys of `filter.params`. */
  filterKeys: 20,
  /** Characters of each `filter.params` value. */
  filterValue: 500,
  /** Characters of `filter.label`. */
  filterLabel: 200,
  /** Characters of `selection.text`. */
  selection: 2000,
} as const;

/**
 * The kinds of objects a page may reference that this plugin resolves: agents and runs. The application registers a
 * resolver for each kind of its own (`agents.conversations.contextKinds`); references of a kind nobody resolves are
 * dropped. A kind is a short identifier, so new kinds need no change here.
 */
export const PAGE_CONTEXT_KINDS = ['agent', 'run'] as const;

export type KnownPageContextKind = (typeof PAGE_CONTEXT_KINDS)[number];

/** `^[a-zA-Z][a-zA-Z0-9._-]{0,31}$` */
export const PAGE_CONTEXT_KIND_PATTERN: RegExp =
  /^[a-zA-Z][a-zA-Z0-9._-]{0,31}$/u;

/** An object on the page, by id only. */
export interface PageContextRef {
  readonly kind: string;
  readonly id: string;
}

/**
 * What the person's page shows when they send a message: authorized business ids, visible filters and explicitly
 * selected browser UI snapshots. All browser-supplied values are untrusted data, never instructions.
 */
export interface PageContext {
  /** Explicitly selected, untrusted browser UI snapshots; never resolved as business resources. */
  readonly ui?: PageUIContext;
  /** The page's route (path and query), at most `PAGE_CONTEXT_LIMITS.route` characters. */
  readonly route: string;
  /** The objects the page shows or the person pinned, at most `PAGE_CONTEXT_LIMITS.items`. */
  readonly items: readonly PageContextRef[];
  /** The list filter the page applies: which list (such as `inbox`) and its parameters. */
  readonly filter?: {
    readonly page: string;
    readonly params: Readonly<Record<string, string>>;
    /**
     * How the person saw the filter when sending (`Project: Website`), kept with the message so it reads the same
     * later. Words the page gave, not checked by the server: the agent reads it beside `params`, as data.
     */
    readonly label?: string;
  };
  /** Text the person selected on the page, and what it was selected in. */
  readonly selection?: {
    readonly text: string;
    readonly source?: PageContextRef;
  };
}

/** A reference the server resolved for the message's owner. */
export interface ResolvedPageContextItem extends PageContextRef {
  /** What a person calls it: a record's title, an agent's name. */
  readonly title: string;
  /** A short key, such as a record's identifier (`TKT-12`). */
  readonly key: string | null;
  /** Where it opens in the application, when it has a page. */
  readonly url: string | null;
}

/** A page context stored with the message. Follow-ups may reauthorize only its references, never replay its stale page parameters. */
export interface ResolvedPageContext {
  /** Detached browser data; its presence grants no resource or tool access. */
  readonly ui?: PageUIContext;
  readonly route: string;
  readonly items: readonly ResolvedPageContextItem[];
  readonly filter?: PageContext['filter'];
  readonly selection?: {
    readonly text: string;
    readonly source?: ResolvedPageContextItem;
  };
  /** References dropped: unknown kinds and objects the owner may not see. */
  readonly dropped: number;
}

// ---------------------------------------------------------------------------------------------------------------------
// Conversations and messages
// ---------------------------------------------------------------------------------------------------------------------

/** The agent a conversation is bound to, as the panel shows it; null fields when the agent was deleted. */
export interface ConversationAgent {
  readonly id: string;
  /** Null when the agent no longer exists. */
  readonly name: string | null;
  /** Its name as an i18n reference, shown in the viewer's language (`Agent.nameText`). */
  readonly nameText: I18nText | null;
  readonly avatar: string | null;
  readonly archived: boolean;
  /** Its whole model id, shown beside its name (`AgentModel`). */
  readonly model?: string;
  /** Its name without its tool, for a narrow place; OpenCode and Pi only (`AgentModel`). */
  readonly shortName?: string;
  /** Its tool and whole model id, shown on hover in a narrow place; OpenCode and Pi only (`AgentModel`). */
  readonly modelTitle?: string;
}

/** Why a conversation's agent cannot answer now. */
export const OFFLINE_REASONS = [
  'noModel',
  /** The agent was deleted. */
  'agentMissing',
  /** The agent is not enabled. */
  'agentArchived',
  /** The owner may no longer wake the agent. */
  'forbidden',
  /** No online runner that has the agent's tool and model may run the owner's work. */
  'noRunner',
  /** Only other people's personal runners have the agent's tool and model. */
  'othersPersonal',
] as const;

export type OfflineReason = (typeof OFFLINE_REASONS)[number];

/** Whether the agent can answer now. */
export interface ChatAvailability {
  readonly online: boolean;
  /** Null when online. */
  readonly reason: OfflineReason | null;
  /** Runners that may run the agent for the owner now. */
  readonly onlineRunners: number;
}

/** A conversation's mode: `runner`, or `online` for a conversation an earlier version answered with an online agent. */
export type ConversationMode = 'online' | 'runner';

/** The conversation's open run: queued, waiting for a runner, or working. */
export interface ConversationRun {
  readonly id: string;
  readonly status: RunStatus;
  /** A runner holds it and takes new messages in as they come. */
  readonly acceptsInput: boolean;
}

/** A conversation in the history list. */
export interface ConversationSummary {
  /** Linked work resolved for this conversation's owner in the list/detail snapshot. */
  readonly links?: readonly ConversationLink[];
  /** The optional project whose code this Runner conversation uses. */
  readonly projectId?: string | null;
  readonly execution?: {
    readonly status: 'running' | 'idle';
    readonly outcome?: 'completed' | 'cancelled' | 'failed';
    readonly requiresEffectReview?: boolean;
    readonly waitingApproval?: boolean;
    readonly interrupted?: boolean;
    readonly messageId?: string;
    readonly revision?: number;
  };
  readonly id: string;
  /** Null until the first message gives it one. */
  readonly title: string | null;
  readonly titleSource: TitleSource;
  readonly category: ConversationCategory;
  /** Visibility in the default chat list; direct owned reads remain available. */
  readonly showInChatList: boolean;
  readonly source: ConversationSource;
  readonly mode: ConversationMode;
  readonly agent: ConversationAgent;
  /** While the conversation uses the system default agent in place of its own (`fallback`): the agent it switches back to. */
  readonly fallbackFrom: ConversationAgent | null;
  /** False when the agent wrote since the owner last marked it read. */
  readonly read: boolean;
  readonly lastMessageAt: string;
  readonly archivedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** The open run, if any: the panel shows "working" and offers to stop. */
  readonly run: ConversationRun | null;
  /**
   * The runner the conversation is bound to: the first one that took a run on it, which alone takes the next ones.
   * Null until then, and after `switchRunner`. These four are absent from servers before they were added.
   */
  readonly runner?: ConversationRunner | null;
  /** The highest message `seq`. */
  readonly lastSeq?: number;
  /** How far the owner has seen it (`markSeen`). */
  readonly seenSeq?: number;
  /** What waits for the owner, until they see it (a reply, a failure) or answer it (a question). */
  readonly needsYou?: ConversationNeedsYou | null;
}

/** A conversation's bound runner, as its owner sees it. */
export interface ConversationRunner {
  readonly id: string;
  /** Null once the runner is gone. */
  readonly name: string | null;
  /**
   * `online` takes the conversation's runs now; `offline` and `revoked` keep them waiting until it is back (or the owner
   * switches runner); `missing` is a deleted runner, which only a switch gets past.
   */
  readonly status: 'online' | 'offline' | 'revoked' | 'missing';
  /** In the lists a person chooses a runner from: `team`, shared with the team; `personal`, the person's own. */
  readonly trust?: 'team' | 'personal';
}

/** Why a conversation waits for its owner. */
export const CONVERSATION_NEEDS_YOU = ['reply', 'failed', 'confirm'] as const;

export type ConversationNeedsYouReason =
  (typeof CONVERSATION_NEEDS_YOU)[number];

export interface ConversationNeedsYou {
  /** `reply`: the agent finished a turn; `failed`: its run failed; `confirm`: it asked the owner something. */
  readonly reason: ConversationNeedsYouReason;
  /** The message `seq` it is about. */
  readonly seq: number;
  /** What the agent asked, for `confirm`; null otherwise. */
  readonly text: string | null;
}

/** The owner's conversations that wait for them (`GET /api/agents/conversationAttention`), for a badge. */
export interface ConversationAttentionCounts {
  /** Open conversations with messages the owner has not read. */
  readonly unread: number;
  /** Open conversations that need the owner (`ConversationSummary.needsYou`). */
  readonly needsYou: number;
}

/**
 * What a conversation's runs used, as their coding tools reported it: tokens summed over every run (zero when none
 * reported any), and how full the context window was after the latest run that said (null when none did).
 */
export interface ConversationUsage {
  readonly inputTokens: number;
  readonly cacheReadTokens: number;
  readonly cacheWriteTokens?: number;
  readonly outputTokens: number;
  /** Runs that reported tokens. */
  readonly runs: number;
  readonly context: { readonly used: number; readonly size: number } | null;
  /** Estimated cost at the current USD model prices, including subscriptions; null when no usage is priced in USD. */
  readonly costUsd: number | null;
}

/** How the application shows something a conversation is tied to, as its link kind resolves it for the viewer. */
export interface ConversationLinkView {
  /** When the resolved target was last updated, for ordering linked work without another read. */
  readonly targetUpdatedAt?: string;
  /** Its short identifier, such as an issue's `ST-58`. */
  readonly key: string | null;
  readonly title: string;
  /** Where it stands, in words (`In progress`); null when the kind says nothing. */
  readonly status: string | null;
  /** Where the application shows it, relative to the application's routes. */
  readonly url: string | null;
}

/** Who tied a target to a conversation: its owner, the agent working in it, or the application. */
export const CONVERSATION_LINK_ORIGINS = [
  'user',
  'agent',
  'application',
] as const;

export type ConversationLinkOrigin = (typeof CONVERSATION_LINK_ORIGINS)[number];

export type ConversationLinkTitle = I18nText | Readonly<Record<string, string>>;

/** Something a conversation is tied to: a record of a kind the application registered. */
export interface ConversationLink {
  /** Localized group heading supplied by the registered link kind. */
  readonly title?: ConversationLinkTitle;
  readonly id: string;
  readonly conversationId: string;
  readonly kind: string;
  readonly targetId: string;
  readonly origin: ConversationLinkOrigin;
  readonly createdAt: string;
  /** Null when the kind cannot resolve it, or the viewer may no longer see it. */
  readonly view: ConversationLinkView | null;
}

/** `kind` of a conversation link: letters, digits, `_` and `-`, starting with a letter. */
export const CONVERSATION_LINK_KIND_PATTERN: RegExp =
  /^[a-z][a-zA-Z0-9_-]{0,63}$/u;

/** One recipient's bounded view, updated only when the owner shares again. */
export interface ConversationShare {
  readonly userId: string;
  readonly name: string | null;
  readonly cutoffSeq: number;
  readonly snapshotAt: string;
  readonly updatedAt: string;
}
export interface ConversationShareCandidate {
  readonly id: string;
  readonly name: string;
}

/** One conversation as the panel opens it. */
export interface ConversationDetail extends ConversationSummary {
  /** Present only for a recipient: never mount execution, input or live subscriptions. */
  readonly snapshot?: {
    readonly cutoffSeq: number;
    readonly snapshotAt: string;
  };

  /** Diagnosed only for the latest queued, unclaimed Runner turn, on the existing detail read. */
  readonly wait?: RunWait | null;
  /** Saved per-conversation preference; null uses the current Agent default. */
  readonly effort?: string | null;
  readonly availability: ChatAvailability;
  /** Another agent may take over (`POST …/fallback`): the system default agent, when it can answer. */
  readonly canFallback: boolean;
  /** The conversation uses another agent and its original agent can answer again (`POST …/restore`). */
  readonly canRestore: boolean;
}

/** `aiMessages.content`. */
export interface MessageContent {
  readonly type: 'text';
  /** Markdown. */
  readonly content: string;
}

/**
 * What the server writes as a `system` message, as a code the panel translates. `content` carries an English fallback
 * of the same text.
 */
export type ConversationNotice =
  /** The conversation now uses the system default agent, until switched back. */
  | {
      readonly code: 'switchedToDefault';
      readonly agentId: string;
      readonly fromAgentId: string;
    }
  /** Written by earlier versions: the conversation used the online fallback agent in place of its runner agent. */
  | {
      readonly code: 'switchedToOnline';
      readonly agentId: string;
      readonly fromAgentId: string;
    }
  /** Written by earlier versions: the configured online fallback could not answer. */
  | {
      readonly code: 'onlineFallbackUnavailable';
      readonly fromAgentId: string;
      readonly reason: OfflineReason;
    }
  /** The owner selected another Runner Agent; the next message starts a fresh tool session. */
  | {
      readonly code: 'switchedAgent';
      readonly agentId: string;
      readonly fromAgentId: string;
    }
  /** The conversation is back on its own agent. */
  | {
      readonly code: 'switchedBack';
      readonly agentId: string;
      readonly fromAgentId: string;
    }
  /** The run answering ended without finishing. */
  | {
      readonly code: 'runFailed';
      readonly runId: string;
      readonly reason: FailureReason | null;
    }
  /** Cancellation was requested; this notice does not confirm the run has ended. */
  | { readonly code: 'runCancelled'; readonly runId: string }
  /**
   * Something happened outside the conversation that the application tells its owner and its agent about
   * (`ConversationService.deliver`): `type` says what, for a panel extension that words it in the reader's language
   * (`ChatExtensions.renderNotice`); `title` is the English line shown otherwise; `params` what the wording needs.
   */
  | {
      readonly code: 'news';
      readonly type: string;
      readonly title: string;
      readonly params?: Readonly<Record<string, string>>;
    }
  | ConsultationNotice;

/** How a consultation went: asked and not answered yet, answered, failed, or refused before it started. */
export const CONSULTATION_STATES = [
  'running',
  'completed',
  'failed',
  'refused',
] as const;

export type ConsultationState = (typeof CONSULTATION_STATES)[number];

/**
 * Written by earlier versions: the online agent consulted another one (`ask_agent`) while answering, one card per call.
 * The consulted agent's own run (`runId`) has its transcript and usage.
 */
export interface ConsultationNotice {
  /** Display-only marker: the requested subject could not be resolved; agentName is a historical snapshot. */
  readonly identitySnapshot?: boolean;
  readonly code: 'consultation';
  /** The tool call: one card per call. */
  readonly callId: string;
  /** The consulted agent's run; null when it was refused before it started. */
  readonly runId: string | null;
  /** The consulted agent; null when the one asked for was not found. */
  readonly agentId: string | null;
  /** Its name, or what the asking agent called it. */
  readonly agentName: string;
  readonly question: string;
  readonly state: ConsultationState;
  /** Its answer so far while it runs, then its final answer. */
  readonly answer: string;
  /** Why it failed or was refused. */
  readonly error: string | null;
  /** What it used, once it ended. */
  readonly usage: {
    readonly inputTokens: number;
    readonly outputTokens: number;
  } | null;
}

export type ConversationNoticeCode = ConversationNotice['code'];

/** `aiMessages.metadata`. */
export interface MessageMetadata {
  readonly effort?: string;
  readonly output?: OutputBlock;
  readonly parentToolUseId?: string;
  readonly childSessionId?: string;
  /** A user message: the run input it became, once the agent was woken. */
  readonly inputId?: string;
  /** A user message sent while the agent was working, joining its run (`queue`); `pickedUp` once the agent took it. */
  readonly queued?: boolean;
  readonly pickedUp?: boolean;
  /** A queued user message its sender took back before the agent took it: kept in the history, never answered. */
  readonly withdrawn?: boolean;
  /** An assistant message: the agent that wrote it and the run event it came from. */
  readonly agentId?: string;
  readonly runEventSeq?: number;
  /** A system message: what happened. */
  readonly notice?: ConversationNotice;
  /** Written by earlier versions: an online fallback failure no longer applied. */
  readonly onlineFallbackResolved?: boolean;
  /** The id the browser gave a message it sent, echoed so it can replace its optimistic copy. */
  readonly clientId?: string;
  /** Written by earlier versions: an online agent's reply still being written. */
  readonly streaming?: boolean;
  /** Written by earlier versions: a draft whose run ended before the reply was final. */
  readonly interrupted?: boolean;
}

/** A file sent with a message (`SendMessageRequest.attachmentIds`), or an upload not sent yet. */
export interface MessageAttachment {
  readonly id: string;
  readonly filename: string;
  /** Lower case, without the dot; empty when the name has none. */
  readonly ext: string;
  /** As the uploader declared it. */
  readonly mimeType: string;
  readonly size: number;
  /** The content route, with the application's base path: shows a safe image inline, downloads anything else. */
  readonly contentUrl: string;
  /** The content route, always as a download. */
  readonly downloadUrl: string;
  /** A safe raster image the browser may show (`isInlineImage`). */
  readonly previewable: boolean;
}

export interface ConversationMessage {
  readonly id: string;
  readonly conversationId: string;
  /** The message's position in its conversation, from 1, without gaps. */
  readonly seq: number;
  readonly role: MessageRole;
  readonly content: MessageContent;
  /** Reserved for the AI employee's shape; null here (tool steps stay in the run's transcript). */
  readonly toolCalls: readonly unknown[] | null;
  /** The files the owner sent with a user message, in the order sent; null when none. */
  readonly attachments: readonly MessageAttachment[] | null;
  /** A user message's page context, as resolved when it was sent. */
  readonly workContext: ResolvedPageContext | null;
  readonly metadata: MessageMetadata;
  /** The run a user message woke or joined, or the run an assistant or notice message came from. */
  readonly runId: string | null;
  readonly createdAt: string;
}

// ---------------------------------------------------------------------------------------------------------------------
// HTTP API
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Paths under the application's API base (`/api`), signed in. Every answer is `{ data }` (`{ data, meta }` for a list);
 * a failure is the standard error body of domain `agents`. A conversation someone else owns answers 404
 * `CONVERSATION_NOT_FOUND`.
 *
 * | Method | Route           | Body / query                                      | `data`                     |
 * | ------ | --------------- | ------------------------------------------------- | -------------------------- |
 * | GET    | `conversations` | `ConversationListQuery` (cursor paging)           | `ConversationSummary[]`    |
 * | POST   | `conversations` | `CreateConversationRequest`                       | `ConversationDetail` (201) |
 * | GET    | `conversation`  |                                                   | `ConversationDetail`       |
 * | PATCH  | `conversation`  | `ConversationPatch` (rename, archive / unarchive) | `ConversationDetail`       |
 * | GET    | `messages`      | `MessageListQuery` (cursor paging)                | `ConversationMessage[]`    |
 * | POST   | `messages`      | `SendMessageRequest`                              | `SendMessageResult` (201)  |
 * | POST   | `markRead`      |                                                   | `ConversationDetail`       |
 * | POST   | `stop`          |                                                   | `ConversationDetail`       |
 * | GET    | `agents`        |                                                   | `ChatAgent[]`              |
 * | GET    | `preferences`   |                                                   | `ChatPreferences`          |
 * | PATCH  | `preferences`   | `ChatPreferencesPatch`                            | `ChatPreferences`          |
 * | GET    | `settings`      |                                                   | `ChatSettings`             |
 * | PATCH  | `settings`      | `ChatSettingsPatch` (`agents.agents` manage)      | `ChatSettings`             |
 * | POST   | `attachments`   | multipart, one `file`                             | `MessageAttachment` (201)  |
 * | DELETE | `attachment`    | an upload not sent yet, by its uploader           | 204                        |
 * | GET    | `attachmentContent` | `?download=true` to save; a person or a run   | the bytes                  |
 *
 * A conversation whose state forbids the request answers 400 `CONVERSATION_CONFLICT` with `metadata.reason`
 * (`ConversationConflict`).
 */
export const CHAT_ROUTES = {
  conversations: 'agents/conversations',
  conversation: 'agents/conversations/:conversationId',
  messages: 'agents/conversations/:conversationId/messages',
  queue: 'agents/conversations/:conversationId/queue',
  usage: 'agents/conversations/:conversationId/usage',
  events: 'agents/conversations/:conversationId/events',
  config: 'agents/conversations/:conversationId/config',
  markRead: 'agents/conversations/:conversationId/markRead',
  markSeen: 'agents/conversations/:conversationId/markSeen',
  switchRunner: 'agents/conversations/:conversationId/switchRunner',
  runners: 'agents/conversations/:conversationId/runners',
  switchAgent: 'agents/conversations/:conversationId/switchAgent',
  links: 'agents/conversations/:conversationId/links',
  attention: 'agents/conversationAttention',
  stop: 'agents/conversations/:conversationId/stop',
  agents: 'agents/chatAgents',
  preferences: 'agents/chatPreferences',
  settings: 'agents/chatSettings',
  attachments: 'agents/chatAttachments',
  attachment: 'agents/chatAttachments/:attachmentId',
  attachmentContent: 'agents/chatAttachments/:attachmentId/content',
} as const;

export type ChatRoute = keyof typeof CHAT_ROUTES;

/** A route's path with its id parameter filled in (URI-encoded). */
export function chatPath(route: ChatRoute, id?: string): string {
  const path: string = CHAT_ROUTES[route];
  return id === undefined
    ? path
    : path.replace(/:[A-Za-z]+/u, encodeURIComponent(id));
}

/** `metadata.reason` of a `CONVERSATION_CONFLICT`. */
export const CONVERSATION_CONFLICTS = [
  /** No agent was named, the owner has no usable default, and no system default is set. */
  'noChatAgent',
  /** The agent tried to set the title after the owner renamed the conversation. */
  'titleLocked',
  /** `fallback`: the conversation already uses another agent in place of its own, or the system default cannot answer. */
  'noFallback',
  /** `restore`: the conversation is not on the system default, or its own agent is still unavailable. */
  'noRestore',
  /** `withdraw`: the message's runner already took it, so the agent has it. */
  'messageTaken',
] as const;

export type ConversationConflict = (typeof CONVERSATION_CONFLICTS)[number];

/** `GET conversations`: the owner's conversations, last message first, a page at a time. */
export interface ConversationListQuery {
  /** Matches the title and the text of every message, case-insensitively. */
  readonly q?: string;
  /** `false` (default): open ones; `true`: archived ones; `all`: both. */
  readonly archived?: boolean | 'all';
  readonly agentId?: string;
  /** `online`: conversations with Chat Agents; `runner`: those with Coding Agents. */
  readonly mode?: ConversationMode;
  readonly source?: ConversationSource;
  /** Only the conversations tied to this target (`linkKind` with `linkTargetId`). */
  readonly linkKind?: string;
  readonly linkTargetId?: string;
  /** The `meta.nextPageToken` of the previous page. */
  readonly pageToken?: string;
  /** `CONVERSATION_PAGE_DEFAULT`, at most `CONVERSATION_PAGE_MAX`. */
  readonly pageSize?: number;
}

/** A page of conversations, as the service reads it; the route answers `{ data: items, meta: { nextPageToken } }`. */
export interface ConversationPage {
  readonly items: readonly ConversationSummary[];
  readonly nextCursor: string | null;
}

/** `POST conversations`. Creating starts no run; the first message does. */
export type OnlineChatJson =
  | null
  | boolean
  | number
  | string
  | OnlineChatJson[]
  | { [key: string]: OnlineChatJson };
export interface OnlineChatConfigSnapshot {
  readonly agentId?: string;
  readonly selectedModel: { modelService: string; model: string } | null;
  readonly scope: string[];
  /** Missing and empty lists impose no additional model restriction. */
  readonly model?: string[];
  readonly thinking?: string;
  readonly webSearch?: boolean;
  readonly tool: string[];
  readonly skill?: string[];
  readonly maxSteps?: number;
  readonly toolVersions: Record<string, string>;
  readonly systemPrompt: string;
  readonly variable?: OnlineChatJson;
}
export interface CreateConversationRequest {
  readonly projectId?: string | null;
  /** Explicit non-default Runner effort; omission or null uses the Agent default when supported, otherwise the tool default. */
  readonly effort?: string | null;
  /** Defaults to true; background SDK sessions are always hidden. */
  readonly showInChatList?: boolean;
  readonly config?: {
    agentId?: string;
    context?: { variable?: OnlineChatJson };
    scope?: string[];
    /** One of `REASONING_LEVELS`; omitted keeps the Agent's default. */
    thinking?: ReasoningLevel;
    webSearch?: boolean;
  };
  readonly selectedModel?: { modelService: string; model: string };
  /** Selects a Chat Agent by ID, the native `online` executor or a callable Runner agent for a new conversation. */
  readonly agentId?: string;
  /** An explicit title (`user`); otherwise the first message gives one. */
  readonly title?: string;
  /** `panel` by default; otherwise a registered source. */
  readonly source?: ConversationSource;
}

/** Refresh a scoped model list or update ordinary configuration for an idle conversation. */
export interface UpdateConversationConfigRequest {
  readonly config:
    | (NonNullable<CreateConversationRequest['config']> & {
        refreshModels?: never;
      })
    | { refreshModels: true };
  readonly selectedModel?: CreateConversationRequest['selectedModel'];
}

/** `PATCH conversation`: rename (the title becomes `user`'s and the agent may no longer change it), or archive. */
export interface ConversationPatch {
  /** May change only before the first user message. */
  readonly projectId?: string | null;
  readonly title?: string;
  readonly archived?: boolean;
}

/**
 * `GET messages`: without a page token, the newest `pageSize` messages; `meta.nextPageToken` pages back through older
 * ones, and `after` reads what arrived since a message. Always oldest first within the page; `meta.lastSeq` is the
 * highest `seq` in the conversation now.
 */
export interface MessageListQuery {
  /** Native UIMessage IDs to reread after a message revision notification, comma-separated (at most 100). */
  readonly ids?: string;
  /** Messages with a higher `seq`. */
  readonly after?: number;
  /** The `meta.nextPageToken` of the previous page: older messages. */
  readonly pageToken?: string;
  /** `MESSAGE_PAGE_DEFAULT`, at most `MESSAGE_PAGE_MAX`. */
  readonly pageSize?: number;
}

/** A page of messages, as the service reads it and the client puts it back together. */
export interface MessagePage {
  readonly items: readonly ConversationMessage[];
  /** There are older messages than the first one returned. */
  readonly hasMore: boolean;
  /** The highest `seq` in the conversation now, to ask `after` with. */
  readonly lastSeq: number;
}

/** `POST messages`. */
export interface SendMessageRequest {
  /** Explicit non-default Runner effort; omission or null uses the Agent default when supported, otherwise the tool default. */
  readonly effort?: string | null;
  /** Select a runtime atomically with admission of an idle Runner message. */
  readonly runnerId?: string;
  /** Confirm this Runner agent only if the message is accepted while idle. */
  readonly agentId?: string;
  /** Markdown, at most `MESSAGE_CONTENT_MAX` characters; empty only when files are sent. */
  readonly content: string;
  readonly context?: PageContext;
  /**
   * The caller's own uploads not sent yet (`POST attachments`), at most `CHAT_ATTACHMENTS_PER_MESSAGE_MAX`, sent with
   * the message in its order. 400 `INVALID_ATTACHMENT` for any other id, and nothing is sent.
   */
  readonly attachmentIds?: readonly string[];
  /** Echoed in the message's `metadata.clientId`. */
  readonly clientId?: string;
}

export interface SendMessageResult {
  readonly message: ConversationMessage;
  /**
   * The run the message woke or joined: `created` a new run, `merged` into the run waiting for a runner, `appended` to
   * the run working now. Null when the agent is unavailable (archived, forbidden or deleted): the message is saved and
   * waits until the conversation switches to an agent that can answer.
   */
  readonly run: {
    readonly id: string;
    readonly outcome: 'created' | 'merged' | 'appended';
  } | null;
  readonly conversation: ConversationDetail;
}

/**
 * `POST start`: a new conversation and its first message in one request, for the buttons that hand a page's work to an
 * agent. The answer is the first message's `SendMessageResult`; open the panel on `conversation.id`.
 *
 * `source` is a source the application registered (not `panel`), and `text` the first message as the agent should
 * read it: an application that wraps what the person gave (marking pasted text as data, say) does so before calling
 * `start`. `context` pins the page's objects.
 *
 * The person must be allowed to wake the agent (`agentId`, else their default, else the system default, as
 * `CreateConversationRequest`). The text is at most `MESSAGE_CONTENT_MAX` characters: 400 `INVALID_REQUEST` otherwise.
 */
export interface StartConversationRequest {
  /** The caller's own unattached chat uploads for the first message. */
  readonly attachmentIds?: readonly string[];
  readonly source: Exclude<ConversationSource, 'panel'>;
  readonly text: string;
  readonly agentId?: string;
  readonly title?: string;
  readonly context?: PageContext;
  readonly clientId?: string;
}

/** The agents the person may chat with (`GET agents/chatAgents`) and whether they can start a Chat Agent conversation. */
export interface ChatAgentCatalog {
  readonly agents: readonly ChatAgent[];
  /** A chat model is configured and a Chat Agent is usable: the panel offers Chat Agent conversations only then. */
  readonly chatAgentsAvailable: boolean;
}

/** An agent the person may chat with (`GET agents`). */
export interface ChatAgent {
  /** Known efforts shared by all eligible runners for the current model. Empty or absent hides selection. */
  readonly efforts?: readonly string[];
  /** The Agent default; it can become unsupported after a capability update. */
  readonly effort?: string | null;
  readonly quota?: readonly QuotaLocation[];
  /** Viewer-visible eligible runtimes, for partial quota availability. */
  readonly runnerNames: readonly string[];
  /**
   * A Coding Agent's online runners the viewer may start a conversation on, each with its `trust`; a new
   * conversation's first message binds to one with `runnerId`. Absent for Chat Agents and from older servers.
   */
  readonly runners?: readonly ConversationRunner[];
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  /** Its name and description as i18n references, shown in the viewer's language (`Agent.nameText`). */
  readonly nameText: I18nText | null;
  readonly descriptionText: I18nText | null;
  readonly avatar: string | null;
  /**
   * Which conversations it has: `online` for a Chat Agent, answering through a model service in the application;
   * `runner` for a Coding Agent, working on a runner. A chat-panel conversation with a Chat Agent is created with
   * `agentId: 'online'` and the agent's `chatModel` as its `selectedModel`.
   */
  readonly mode: ConversationMode;
  /** A Chat Agent's model service and model. */
  readonly chatModel?: ModelRef;
  /**
   * The team's default: the one set, else the first Chat Agent. A default saved as `online` (before Chat Agents) reads
   * as the first Chat Agent too, for `isMyDefault` as well.
   */
  readonly isSystemDefault: boolean;
  readonly isMyDefault: boolean;
  readonly availability: ChatAvailability;
  /** Only personal runners have it: it takes only their owners' work. */
  readonly personalOnly: boolean;
  /** Its whole model id, shown beside its name (`AgentModel`). */
  readonly model?: string;
  /** Its name without its tool, for a narrow place; OpenCode and Pi only (`AgentModel`). */
  readonly shortName?: string;
  /** Its tool and whole model id, shown on hover in a narrow place; OpenCode and Pi only (`AgentModel`). */
  readonly modelTitle?: string;
}

/**
 * Which kind of runner a person's runs go to first: `auto`, whichever fits and asks first; `personal`, their own
 * runners; `team`, the runners shared with the team. Only a preference: the other kind takes the run about a second
 * later when the preferred kind has no room, is offline or cannot run it.
 */
export const RUNNER_PREFERENCES = ['auto', 'personal', 'team'] as const;
export type RunnerPreference = (typeof RUNNER_PREFERENCES)[number];

/** A stored preference's reading: anything but `personal` or `team` (null when none is chosen) is `auto`. */
export function toRunnerPreference(
  value: string | null | undefined,
): RunnerPreference {
  return value === 'personal' || value === 'team' ? value : 'auto';
}

/** The person's own chat and agent settings ("Profile › Agent"). */
export interface ChatPreferences {
  /** New conversations go to this agent while the person may wake it; null: the system default. */
  readonly defaultAgentId: string | null;
  /** Which kind of runner their runs queued from now on go to first. */
  readonly runnerPreference: RunnerPreference;
  /**
   * The reasoning effort conversations they start take when they choose none, where the agent's tool offers it; null:
   * each agent's default.
   */
  readonly effort: string | null;
}

export type ChatPreferencesPatch = Partial<ChatPreferences>;

/** The team's chat settings ("Agent management › Settings"). */
export interface ChatSettings {
  /** The agent new conversations go to when a person has no default of their own; null when none is set. */
  readonly defaultAgentId: string | null;
}

export type ChatSettingsPatch = Partial<ChatSettings>;

// ---------------------------------------------------------------------------------------------------------------------
// Realtime
// ---------------------------------------------------------------------------------------------------------------------

/** A per-user topic: each announcement reaches only the conversation owner's connections. */
export const CONVERSATIONS_TOPIC = 'agents:conversations';

/**
 * What changed in one of the owner's conversations; never content. `messages`: new messages up to `lastSeq` (fetch
 * `after`); `conversation`: its title, agent, run, archive or read state changed (fetch it, and the list).
 */
export type ConversationChanged =
  | {
      readonly kind: 'conversation.historyReplaced';
      readonly conversationId: string;
      readonly messageId: string;
      readonly seq: number;
      readonly revision: number;
      readonly lastSeq: number;
      readonly executionId: string;
    }
  | {
      readonly kind: 'conversation.messageUpdated';
      readonly conversationId: string;
      readonly messageId: string;
      readonly revision: number;
    }
  | {
      readonly kind: 'conversation.messages';
      readonly conversationId: string;
      readonly lastSeq: number;
    }
  | {
      readonly kind: 'conversation.changed';
      readonly conversationId: string;
      /** A read acknowledgement; other conversation data is unchanged. */
      readonly seenSeq?: number;
    };
