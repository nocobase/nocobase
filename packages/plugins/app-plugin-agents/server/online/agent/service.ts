import { isOnlineAgentId } from '../../../shared/online-agents.js';
import type { ModelUsageRecorder } from '../../core/reports/model-usage.js';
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
  OnlineAgentProfile,
  OnlineAgentRealtimeOptions,
  OnlineAgentScope,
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
      runner?: OnlineAgentBackend;
      nativeEnabled?: boolean;
      configurator?: OnlineAgentConfigurator;
      sandboxProvider?: OnlineAgentSandboxProvider;
      ids: IdSource;
      resolver?: ServiceResolver;
      webSearch?: OnlineAgentWebSearch;
      fileInputs?: NativeFileInputs;
      modelUsage?: ModelUsageRecorder;
      model(ref: ModelRef, sessionId: string): Promise<LanguageModel>;
      defaultModel(): Promise<ModelRef | null>;
      /** An online agent's saved settings, or null when it does not exist (or was removed). */
      profile?(agentId: string): Promise<OnlineAgentProfile | null>;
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
    options: OnlineAgentOptions,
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
    const initial = await this.initial(context, options, boundary);
    if (
      options.effort !== undefined &&
      (!initial.config.agentId || isOnlineAgentId(initial.config.agentId))
    )
      throw invalid(
        'Online agents do not support conversation reasoning effort.',
        { reason: 'EFFORT_UNSUPPORTED' },
      );
    return this.selectedBackend(initial).createRealtime(
      context,
      initial,
      options,
      boundary,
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
    const profile = await this.profile(options.agentId);
    // Backend selection precedes Native model lookup and validation.
    const resolved = await this.configurator.resolveSelection(
      context,
      {
        ...options,
        scope: options.scope ?? defaults.scope,
      },
      undefined,
      boundary === 'http',
      profile ? agentLayer(profile) : undefined,
    );
    this.trusted(context);
    if (profile) {
      // What the agent may use travels with the conversation, as its model and tools do.
      resolved.config.appData = profile.settings.appData;
      if (!profile.settings.attachments) resolved.config.attachments = false;
    }
    return { ...resolved, defaultModel: defaults.model };
  }

  /** The online agent `agentId` names, refused when it is gone or disabled; null for any other agent. */
  private async profile(
    agentId: string | undefined,
  ): Promise<OnlineAgentProfile | null> {
    if (!agentId || !isOnlineAgentId(agentId) || !this.deps.profile)
      return null;
    const profile = await this.deps.profile(agentId);
    if (!profile)
      throw invalid('This agent no longer exists.', {
        reason: 'AGENT_NOT_FOUND',
      });
    if (!profile.enabled)
      throw invalid('This agent is disabled.', { reason: 'AGENT_DISABLED' });
    return profile;
  }

  private nativeBackend(): OnlineAgentBackend {
    if (this.deps.nativeEnabled === false)
      throw invalid('Model services are disabled.');
    return this.native;
  }

  private selectedBackend(
    initial: OnlineAgentInitialConfiguration,
  ): OnlineAgentBackend {
    if (!initial.config.agentId || isOnlineAgentId(initial.config.agentId))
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

/** An online agent's saved settings as the configuration layer its conversations start from. */
function agentLayer(profile: OnlineAgentProfile): OnlineAgentScope {
  const { settings } = profile;
  const own =
    settings.modelService && settings.model
      ? `${settings.modelService}/${settings.model}`
      : null;
  const instructions = profile.instructions?.trim();
  return {
    agentId: profile.id,
    ...(instructions
      ? {
          systemPromptTemplate: {
            template: ({ systemPrompt }) =>
              [systemPrompt, instructions].filter(Boolean).join('\n\n'),
          },
        }
      : {}),
    ...(settings.skills.length ? { skill: [...settings.skills] } : {}),
    ...(own
      ? {
          model: settings.allowModelSwitch
            ? [own, ...profile.serviceModels.filter((model) => model !== own)]
            : [own],
        }
      : {}),
    ...(settings.thinking ? { thinking: settings.thinking } : {}),
    // Off when it may not search; otherwise the conversation chooses, as before agents had settings.
    ...(settings.webSearch ? {} : { webSearch: false }),
  };
}
