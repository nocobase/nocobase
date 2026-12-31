import type { ChatAgentModel } from '../../../shared/agents.js';
import { chatAgentOptions } from './chat-agent-scope.js';
import type { ConversationLinksInternal } from '../../core/conversations/links.js';
import type { OnlineTurnRecorder } from '../../core/runs/online-turns.js';
import {
  registerWebSearchTool,
  type OnlineAgentWebSearch,
} from './web-search.js';
import type { NativeFileInputs } from '../files/service.js';
import type { OnlineAgentSandboxProvider } from '../sandbox/types.js';
import type { LanguageModel } from 'ai';
import type { ServiceResolver } from '@nocobase/service-provider';
import type {
  BackgroundOnlineAgent,
  RealtimeOnlineAgent,
  OnlineAgentBackend,
  OnlineAgentSessionManager,
} from './contracts.js';
import type {
  OnlineAgentBoundary,
  OnlineAgentConfiguration,
  OnlineAgentInitialConfiguration,
  OnlineAgentContext,
  OnlineAgentOptions,
  OnlineAgentConfigureOptions,
  OnlineAgentScopeModelSnapshot,
  OnlineAgentRealtimeOptions,
} from './types.js';
import { NativeOnlineAgentBackend } from './native/backend.js';
import { OnlineAgentUIStreams } from './transport/streams.js';
import { OnlineAgentConfigurator } from './configuration.js';
import type { IdSource } from '../../kernel/ids.js';
import { conflict, invalid } from '../../kernel/errors.js';
import type { ModelRef } from '../../../shared/models.js';

/** Trusted application entry and backend orchestration; executions belong to their backend. */
export class OnlineAgentService {
  readonly configurator: OnlineAgentConfigurator;
  readonly uiStreams: OnlineAgentUIStreams;
  private readonly native: NativeOnlineAgentBackend;
  private stopping = false;

  constructor(
    private deps: {
      sessions: OnlineAgentSessionManager;
      chatAgent?: (
        context: OnlineAgentContext,
        agentId: string,
      ) => Promise<ChatAgentModel | null>;
      linkFirstMessage?: ConversationLinksInternal['linkFirstMessage'];
      runner?: OnlineAgentBackend;
      nativeEnabled?: boolean;
      configurator?: OnlineAgentConfigurator;
      sandboxProvider?: OnlineAgentSandboxProvider;
      ids: IdSource;
      resolver?: ServiceResolver;
      webSearch?: OnlineAgentWebSearch;
      fileInputs?: NativeFileInputs;
      onlineTurns?: OnlineTurnRecorder;
      model(ref: ModelRef, sessionId: string): Promise<LanguageModel>;
      defaultModel(): Promise<ModelRef | null>;
      uiStreams?: OnlineAgentUIStreams;
      onError(error: unknown): void;
    },
  ) {
    this.configurator = deps.configurator ?? new OnlineAgentConfigurator();
    registerWebSearchTool(this.configurator, deps.webSearch);
    this.uiStreams =
      deps.uiStreams ??
      new OnlineAgentUIStreams({ onError: (error) => deps.onError(error) });
    this.native = new NativeOnlineAgentBackend({
      ...deps,
      configurator: this.configurator,
      uiStreams: this.uiStreams,
    });
  }

  /** Only the owning Provider invokes startup recovery before serving requests. */
  async recoverAtStartup(): Promise<void> {
    await this.deps.sessions.recoverAtStartup();
  }

  async shutdown(): Promise<void> {
    this.stopping = true;
    // Both backends settle their work before the one owner closes their shared transport.
    const results = await Promise.allSettled([
      this.native.shutdown(),
      this.deps.runner?.shutdown(),
    ]);
    await this.uiStreams.shutdown();
    const errors = results.flatMap((result) =>
      result.status === 'rejected' ? [result.reason as unknown] : [],
    );
    if (errors.length)
      throw new AggregateError(
        errors,
        'OnlineAgent backends could not shut down.',
      );
  }

  get recovery(): 'shared' | 'live' {
    return this.uiStreams.enabled ? 'shared' : 'live';
  }

  /** Native status projection uses local occupancy even without a realtime output channel. */
  async producerAvailable(
    id: string,
    persistedRunning: boolean = true,
  ): Promise<boolean> {
    return (
      this.native.hasLocalExecution(id) ||
      (persistedRunning && (await this.uiStreams.producerAvailable(id)))
    );
  }

  async configure(
    context: OnlineAgentContext,
    id: string,
    options: OnlineAgentConfigureOptions,
    selectedModel?: ModelRef,
    boundary?: OnlineAgentBoundary,
  ): Promise<OnlineAgentConfiguration> {
    this.trusted(context);
    return (await this.persistedBackend(context, id)).configure(
      context,
      id,
      options,
      selectedModel,
      boundary,
    );
  }

  async configuration(
    context: OnlineAgentContext,
    id: string,
  ): Promise<OnlineAgentConfiguration> {
    this.trusted(context);
    return (await this.persistedBackend(context, id)).configuration(
      context,
      id,
    );
  }

  /** Records provenance supplied by trusted application code for an owned historical conversation. */
  async confirmScopeModelSource(
    context: OnlineAgentContext,
    id: string,
    expected: OnlineAgentScopeModelSnapshot,
  ): Promise<void> {
    this.trusted(context);
    return this.nativeBackend().confirmScopeModelSource(context, id, expected);
  }

  async realtime(
    context: OnlineAgentContext,
    options: OnlineAgentRealtimeOptions = {},
    boundary?: OnlineAgentBoundary,
  ): Promise<RealtimeOnlineAgent> {
    this.trusted(context);
    if (options.sessionId) {
      const backend = await this.persistedBackend(context, options.sessionId);
      return backend.restoreRealtime(
        context,
        { ...options, sessionId: options.sessionId },
        boundary,
      );
    }
    // HTTP has already checked the caller and expanded a named Chat Agent at the route.
    if (
      boundary !== 'http' &&
      options.agentId &&
      options.agentId !== 'online'
    ) {
      const chat = await this.deps.chatAgent?.(context, options.agentId);
      if (chat) options = chatAgentOptions(options, chat);
    }
    const initial = await this.initial(context, options, boundary);
    if (
      options.effort !== undefined &&
      (!initial.config.agentId || initial.config.agentId === 'online')
    )
      throw invalid(
        'Chat Agents do not support conversation reasoning effort.',
        { reason: 'EFFORT_UNSUPPORTED' },
      );
    return this.selectedBackend(initial).createRealtime(
      context,
      initial,
      options,
      boundary,
    );
  }

  /**
   * Whether a new conversation with these options would have its models given by a scope (the resolved `model`
   * list), so that the caller's own model choice does not apply. Resolves the configuration as `realtime` would,
   * without creating anything.
   */
  async scopesModel(
    context: OnlineAgentContext,
    options: OnlineAgentRealtimeOptions = {},
    boundary?: OnlineAgentBoundary,
  ): Promise<boolean> {
    this.trusted(context);
    return Boolean(
      (await this.initial(context, options, boundary)).config.model?.length,
    );
  }

  async background(
    context: OnlineAgentContext,
    options: OnlineAgentOptions & {
      sessionId?: string;
      selectedModel?: ModelRef;
      source?: string;
      title?: string;
    } = {},
    boundary?: OnlineAgentBoundary,
  ): Promise<BackgroundOnlineAgent> {
    this.trusted(context);
    if (options.sessionId) {
      const backend = await this.persistedBackend(context, options.sessionId);
      return backend.restoreBackground(
        context,
        { ...options, sessionId: options.sessionId },
        boundary,
      );
    }
    const initial = await this.initial(context, options, boundary);
    return this.selectedBackend(initial).createBackground(
      context,
      initial,
      options,
      boundary,
    );
  }

  private async initial(
    context: OnlineAgentContext,
    options: OnlineAgentRealtimeOptions,
    boundary?: OnlineAgentBoundary,
  ): Promise<OnlineAgentInitialConfiguration> {
    const defaults = await this.deps.sessions.defaults(context.user.id);
    const { extraScope: requested, ...selected } = options;
    const scope = selected.scope ?? defaults.scope;
    // A trusted caller's extra scopes apply where they are registered; an application may leave them out.
    const extraScope = requested?.filter(
      (name) =>
        this.configurator.hasScope(name) && !(scope ?? []).includes(name),
    );
    // Backend selection precedes Native model lookup and validation.
    const resolved = await this.configurator.resolveSelection(
      context,
      {
        ...selected,
        scope: extraScope?.length ? [...(scope ?? []), ...extraScope] : scope,
      },
      undefined,
      boundary === 'http',
    );
    this.trusted(context);
    return { ...resolved, defaultModel: defaults.model };
  }

  private nativeBackend(): NativeOnlineAgentBackend {
    if (this.deps.nativeEnabled === false)
      throw invalid('Model services are disabled.');
    return this.native;
  }

  private selectedBackend(
    initial: OnlineAgentInitialConfiguration,
  ): OnlineAgentBackend {
    if (!initial.config.agentId || initial.config.agentId === 'online')
      return this.nativeBackend();
    if (!this.deps.runner) throw invalid('Runner execution is unavailable.');
    return this.deps.runner;
  }

  private async persistedBackend(
    context: OnlineAgentContext,
    id: string,
  ): Promise<OnlineAgentBackend> {
    const identity = await this.deps.sessions.identify(context.user.id, id);
    if (identity.backend === 'native') return this.nativeBackend();
    if (!this.deps.runner) throw invalid('Runner execution is unavailable.');
    return this.deps.runner;
  }

  private trusted(context: OnlineAgentContext): void {
    if (
      !context.user.id ||
      !context.authorization ||
      context.credentials === undefined ||
      context.credentials === null ||
      context.authorization.identity.principal?.type !== 'user' ||
      context.authorization.identity.principal.id !== context.user.id
    )
      throw invalid(
        'A trusted user, authorization and full entry credentials are required.',
      );
    if (this.stopping) throw conflict('OnlineAgent is stopping.');
  }
}
