import type { WebSearchBudget } from '../search/budget.js';
import type { OnlineAgentSandbox } from '../sandbox/types.js';
import type { Tool, ModelMessage, UIMessage, UIMessageChunk } from 'ai';
import type { AuthorizationContext } from '@nocobase/authorization/core';
import type { ServiceResolver } from '@nocobase/service-provider';
import type { ZodObject } from 'zod';
import type { ModelRef, ReasoningLevel } from '../../../shared/models.js';
import type { ModelFailureDetails } from '../../../shared/model-failure.js';
import type {
  PageContextRef,
  ResolvedPageContext,
} from '../../../shared/conversations.js';
import type {
  AppUIMessage,
  AppUIToolApprovalInput,
  AppUIMessageMetadata,
  AppUIData,
} from '../../../shared/online-agent.js';
import type { RedisOptions } from 'ioredis';

export type OnlineAgentContext = Readonly<{
  user: { id: string };
  authorization: AuthorizationContext;
  /** Full entry credentials remain in memory and are passed to the business service unchanged. */
  credentials: unknown;
  business?: OnlineAgentJson;
  variable?: OnlineAgentJson;
  systemPrompt?: string;
}>;
/** In-memory capabilities owned by the current execution, never model input or persisted state. */
export interface OnlineAgentToolExecution {
  readonly id: string;
  getSandbox(): Promise<OnlineAgentSandbox>;
  readSkill(name: string): Promise<{ ok: boolean; output: string }>;
}
export type OnlineAgentToolContext = OnlineAgentContext & {
  /** The executing session, supplied by the runtime rather than model or page input. */
  readonly sessionId: string;
  readonly signal: AbortSignal;
  readonly selectedModel?: Readonly<ModelRef>;
  readonly webSearchBudget?: WebSearchBudget;
  readonly execution: OnlineAgentToolExecution;
};
/**
 * A preset for new conversations: the prompt, tools, model and variables a conversation starts with. The result is
 * saved with the conversation, so later changes to the Scope or to permissions leave existing conversations as they are.
 *
 * It is not a permission scope and never protects a tool: every tool checks permission in its own `execute`.
 */
export type OnlineAgentScope = {
  agentId?: string;
  systemPromptTemplate?:
    | string
    | {
        variableSchema?: ZodObject;
        template(context: OnlineAgentContext): string;
      };
  context?: { variable?: OnlineAgentJson; systemPrompt?: string };
  tool?: string[];
  skill?: string[];
  /** Maximum model steps per native turn, set by trusted application code. Defaults to 20. */
  maxSteps?: number;
  model?: string[];
  /** The thinking level: a code scope's is the Agent's default, and what the conversation chooses comes after it. */
  thinking?: ReasoningLevel;
  webSearch?: boolean;
  /** Not supported: a Scope carries no permissions. Check permission in each tool's `execute`. */
  permissions?: never;
};
/**
 * A Scope computed for the current user, for a configuration that reads settings, depends on the user or limits who may
 * select it. Check permission first and throw to refuse creating a conversation with the Scope or switching to it.
 *
 * It does not run when a message is sent, so it cannot replace the permission check in each tool's `execute`. It may
 * run again without `context.business`, and more than once for one conversation: keep it free of side effects.
 */
export type OnlineAgentScopeProvider = (
  context: OnlineAgentContext,
) => OnlineAgentScope | Promise<OnlineAgentScope>;
export type OnlineAgentOptions = OnlineAgentScope & { scope?: string[] };
export type OnlineAgentConfigureOptions =
  (OnlineAgentOptions & { refreshModels?: never }) | { refreshModels: true };
export type OnlineAgentConfig = {
  agentId?: string;
  scope: string[];
  systemPrompt: string;
  variable?: OnlineAgentJson;
  tool: string[];
  skill?: string[];
  /** Maximum model steps per native turn, set by trusted application code. Defaults to 20. */
  maxSteps?: number;
  /** Private selection provenance for refreshing the providers of an existing conversation. */
  skillSources?: { global: string[]; explicit?: string[] };
  toolVersions: Record<string, string>;
  /** Missing and empty lists are unrestricted; preserve their distinct shapes. */
  model?: string[];
  /** True for a scoped list, false for a list known to be ineligible, absent when provenance was not recorded. */
  modelFromScope?: boolean;
  /**
   * The conversation's thinking level; the provider's default when absent. A configuration an earlier preview build
   * saved may hold another string: `assertRunnableThinking` refuses it where the saved configuration runs.
   */
  thinking?: ReasoningLevel;
  webSearch?: boolean;
};
/**
 * A tool the model can call: a business API endpoint exposed to the model. `execute` must check the current user's
 * permission with `context.authorization` on every call, because the framework checks none before running it.
 */
export type OnlineAgentToolDefinition<
  I,
  O extends OnlineAgentJson,
  C = OnlineAgentToolContext,
> = Tool<I, O, C> & {
  execute: NonNullable<Tool<I, O, C>['execute']>;
  /** Not supported: the framework enforces no declared permissions. Check permission inside `execute`. */
  permissions?: never;
  /** Explicit public projections; omitted tools remain private model evidence. */
  public?: {
    input(value: I): OnlineAgentJson;
    output(value: O): OnlineAgentJson;
  };
};
export type OnlineAgentRegisteredTool = {
  version: string;
  resolve(
    resolver?: ServiceResolver,
  ): OnlineAgentToolDefinition<
    unknown,
    OnlineAgentJson,
    OnlineAgentToolContext
  >;
};

export type OnlineAgentBackendKind = 'native' | 'runner';
export interface OnlineAgentScopeModelSnapshot {
  readonly scope: readonly string[];
  readonly model: readonly string[];
}
export type OnlineAgentBoundary = 'http' | undefined;
export type OnlineAgentConfiguration = Omit<
  OnlineAgentConfig,
  'modelFromScope' | 'skillSources'
> & {
  selectedModel: ModelRef | null;
};
export type OnlineAgentInitialConfiguration = {
  config: OnlineAgentConfig;
  hasModel: boolean;
  defaultModel?: ModelRef;
};

export type OnlineAgentSendOptions = {
  effort?: string | null;
  /** Pending Runner selection, committed atomically with message admission. */
  agentId?: string;
  /** Pending runtime selection, committed only when the message is admitted. */
  runnerId?: string;
  attachmentIds?: string[][];
  clientId?: string;
  messageId?: string;
  /** Unresolved references only for link visibility checks. Never part of model or stored message context. */
  linkItems?: readonly PageContextRef[];
  workContext?: ResolvedPageContext;
  overrides?: OnlineAgentOptions;
  selectedModel?: ModelRef;
};
export type OnlineAgentRealtimeOptions = OnlineAgentOptions & {
  /**
   * Registered scopes the application adds after the selected ones (or the defaults), from code only: the chat panel
   * adds a Chat Agent's (`agents.chatAgent`). Never taken from a request.
   */
  extraScope?: string[];
  projectId?: string | null;
  effort?: string | null;
  sessionId?: string;
  selectedModel?: ModelRef;
  source?: string;
  title?: string;
  showInChatList?: boolean;
};
export type OnlineAgentJson =
  | null
  | boolean
  | number
  | string
  | OnlineAgentJson[]
  | { [key: string]: OnlineAgentJson };

export type OnlineAgentOutcome = 'completed' | 'cancelled' | 'failed';
export type OnlineAgentResult =
  | { ok: true; data: OnlineAgentJson }
  | { ok: false; reason: 'pending' }
  | { ok: false; reason: 'failed' | 'cancelled'; error: OnlineAgentSafeError };

export type OnlineAgentSafeError = {
  code: 'EXECUTION_FAILED' | 'EXECUTION_CANCELLED' | 'OUTPUT_INVALID';
  message: string;
};

export type NativeApproval = AppUIToolApprovalInput;
export type NativeSnapshot = {
  message: NativeMessage;
  modelFailureDetails?: ModelFailureDetails;
};
export type NativeHistoryQuery = {
  ids?: string[];
  before?: number;
  after?: number;
  limit: number;
};
export type NativeHistoryPage = {
  items: AppUIMessage[];
  lastSeq: number;
  hasMore: boolean;
  nextAfter?: number;
};

export type NativeInput = {
  id: string;
  parts: NativeMessage['parts'];
  attachments: string[];
  clientId?: string;
  workContext?: ResolvedPageContext;
  providerOptions?: ModelMessage['providerOptions'];
};

/** The one persisted SDK message: raw tool results and provider/approval evidence stay here. */
export type NativeMessage = UIMessage<
  AppUIMessageMetadata & {
    inputProviderOptions?: ModelMessage['providerOptions'];
    inputFiles?: number[];
  }
>;
export type NativeToolPart = Extract<
  UIMessage['parts'][number],
  { toolCallId: string }
>;
export type NativePublicPart = AppUIMessage['parts'][number];
export type NativeUIChunk = UIMessageChunk<AppUIMessageMetadata, AppUIData>;
/** Plugin-owned connections: the host cache interface does not expose Redis pub/sub. */
export type OnlineAgentRecoveryConfig = {
  redis: RedisOptions;
  namespace: string;
};
export type UIStreamAssociation = {
  streamId: string;
  executionId: string;
  backend: 'native' | 'runner';
};
