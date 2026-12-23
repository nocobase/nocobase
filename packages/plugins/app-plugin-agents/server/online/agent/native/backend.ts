import type { ConversationLinksInternal } from '../../../core/conversations/links.js';
import { isDeepStrictEqual } from 'node:util';
import type { OnlineTurnRecorder } from '../../../core/runs/online-turns.js';
import type { NativeExecutionRequest } from './types.js';
import type { OnlineAgentResendOptions } from '../../../../shared/resend.js';
import { resendOptions } from '../messages/resend.js';
import { validateWebSearch, type OnlineAgentWebSearch } from '../web-search.js';
import type { NativeFileInputs } from '../../files/service.js';
import type { OnlineAgentSandboxProvider } from '../../sandbox/types.js';
import { nativeInputParts } from '../messages/validation.js';
import {
  NativeRealtimeOnlineAgent,
  NativeBackgroundOnlineAgent,
} from './session.js';
import type {
  NativeSessionHost,
  OnlineAgentBackend,
  OnlineAgentSessionManager,
} from '../contracts.js';
import type { OnlineAgentUIStreams } from '../transport/streams.js';
import { NativeMessages } from '../messages/projection.js';
import { NativeOnlineAgent } from './execution.js';
import type {
  NativeApproval,
  OnlineAgentRealtimeOptions,
  OnlineAgentSendOptions,
  OnlineAgentBoundary,
  OnlineAgentInitialConfiguration,
  OnlineAgentConfiguration,
  OnlineAgentResult,
  OnlineAgentContext,
  OnlineAgentConfig,
  OnlineAgentConfigureOptions,
  OnlineAgentScopeModelSnapshot,
  OnlineAgentJson,
  OnlineAgentOutcome,
} from '../types.js';
import type { Schema, LanguageModel, ModelMessage } from 'ai';
import type { ServiceResolver } from '@nocobase/service-provider';
import { conflict, invalid } from '../../../kernel/errors.js';
import type { IdSource } from '../../../kernel/ids.js';
import type { ModelRef } from '../../../../shared/models.js';
import type { OnlineAgentConfigurator } from '../configuration.js';
import { jsonSafe } from '../messages/json.js';
import type { OnlineAgentSession } from '../persistence/types.js';
import type {
  Observation,
  OnlineAgentExecution,
  OnlineAgentAcceptance,
} from './types.js';

function acceptance(): OnlineAgentAcceptance {
  let resolve!: (seq: number) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<number>((done, failed) => {
    resolve = done;
    reject = failed;
  });
  return { promise, resolve, reject };
}

function publicConfiguration(
  config: OnlineAgentConfig,
  selectedModel: ModelRef,
): OnlineAgentConfiguration {
  const {
    modelFromScope: _modelFromScope,
    skillSources: _skillSources,
    ...snapshot
  } = config;
  return { ...snapshot, selectedModel };
}

export class NativeOnlineAgentBackend implements OnlineAgentBackend {
  readonly kind = 'native' as const;
  readonly configurator: OnlineAgentConfigurator;
  private stopping = false;
  private active = new Map<string, OnlineAgentExecution>();
  private gates = new Map<string, Promise<unknown>>();
  private native: NativeOnlineAgent;
  readonly uiStreams: OnlineAgentUIStreams;
  constructor(
    private deps: {
      sessions: OnlineAgentSessionManager;
      linkFirstMessage?: ConversationLinksInternal['linkFirstMessage'];
      configurator: OnlineAgentConfigurator;
      sandboxProvider?: OnlineAgentSandboxProvider;
      ids: IdSource;
      resolver?: ServiceResolver;
      webSearch?: OnlineAgentWebSearch;
      fileInputs?: NativeFileInputs;
      onlineTurns?: OnlineTurnRecorder;
      model(ref: ModelRef, sessionId: string): Promise<LanguageModel>;
      defaultModel(): Promise<ModelRef | null>;
      uiStreams: OnlineAgentUIStreams;
      onError(error: unknown): void;
    },
  ) {
    this.configurator = deps.configurator;
    this.uiStreams = deps.uiStreams;
    deps.sessions.native.messages = new NativeMessages(
      this.configurator,
      deps.resolver,
    );
    this.native = new NativeOnlineAgent({
      ...deps,
      configurator: this.configurator,
      finish: (execution) => {
        const current = [...this.active.values()].find(
          (value) => value === execution,
        );
        return current ? this.finish(current) : undefined;
      },
      complete: (id, execution, result) => {
        const current = this.active.get(id);
        if (current !== execution) return;
        this.active.delete(id);
        if (result && current) {
          try {
            this.notifyObservers(current, {
              result: this.result(
                result.outcome,
                result.data,
                result.outputInvalid,
              ),
            });
          } catch (error) {
            this.notifyObservers(current, { error });
          }
        }
      },
    });
  }
  async shutdown(): Promise<void> {
    this.stopping = true;
    const executions = [...this.active.values()];
    executions.forEach((execution) => execution.abort.abort());
    const results = await Promise.allSettled(
      executions.map(async (execution) => {
        await execution.task;
        await this.finish(execution);
      }),
    );
    const failures = results.flatMap((result) =>
      result.status === 'rejected' ? [result.reason as unknown] : [],
    );
    if (failures.length)
      console.warn(
        'OnlineAgent finalization failed during shutdown.',
        new AggregateError(failures),
      );
  }

  /** @internal Native process occupancy; no session lookup or authorization bypass. */
  hasLocalExecution(sessionId: string): boolean {
    return this.active.has(sessionId);
  }

  private async gate<T>(id: string, work: () => Promise<T>): Promise<T> {
    const previous = this.gates.get(id) ?? Promise.resolve();
    const next = previous.catch(() => {}).then(work);
    this.gates.set(id, next);
    try {
      return await next;
    } finally {
      if (this.gates.get(id) === next) this.gates.delete(id);
    }
  }
  private available(): void {
    if (this.stopping) throw conflict('OnlineAgent is stopping.');
  }
  async createRealtime(
    context: OnlineAgentContext,
    initial: OnlineAgentInitialConfiguration,
    options: OnlineAgentRealtimeOptions,
    boundary?: OnlineAgentBoundary,
  ): Promise<NativeRealtimeOnlineAgent> {
    const id = await this.create(context, 'realtime', initial, options);
    return this.restoreRealtime(context, { sessionId: id }, boundary);
  }
  async restoreRealtime(
    context: OnlineAgentContext,
    options: OnlineAgentRealtimeOptions & { sessionId: string },
    boundary?: OnlineAgentBoundary,
  ): Promise<NativeRealtimeOnlineAgent> {
    const loaded = await this.load(context, 'realtime', options);
    return new NativeRealtimeOnlineAgent(
      this.host(),
      context,
      loaded,
      options,
      boundary,
    );
  }
  async createBackground(
    context: OnlineAgentContext,
    initial: OnlineAgentInitialConfiguration,
    options: OnlineAgentRealtimeOptions,
    boundary?: OnlineAgentBoundary,
  ): Promise<NativeBackgroundOnlineAgent> {
    const id = await this.create(context, 'background', initial, options);
    return this.restoreBackground(context, { sessionId: id }, boundary);
  }
  async restoreBackground(
    context: OnlineAgentContext,
    options: OnlineAgentRealtimeOptions & { sessionId: string },
    boundary?: OnlineAgentBoundary,
  ): Promise<NativeBackgroundOnlineAgent> {
    const loaded = await this.load(context, 'background', options);
    return new NativeBackgroundOnlineAgent(
      this.host(),
      context,
      loaded,
      options,
      boundary,
    );
  }
  private async create(
    context: OnlineAgentContext,
    kind: OnlineAgentSession['kind'],
    initial: OnlineAgentInitialConfiguration,
    options: OnlineAgentRealtimeOptions,
  ): Promise<string> {
    this.available();
    if (options.projectId)
      throw invalid('Only Runner conversations can select a project.');
    const config = structuredClone(initial.config);
    if (config.agentId && config.agentId !== 'online')
      throw invalid('This configuration belongs to a Runner backend.');
    const model =
      options.selectedModel ??
      (config.model?.length
        ? this.firstModel(config.model)
        : (initial.defaultModel ?? (await this.deps.defaultModel())));
    if (!model)
      throw invalid('No enabled chat model is configured.', {
        reason: 'NO_CHAT_MODEL',
      });
    this.validateModel(config.model, model);
    await validateWebSearch(config, model, this.deps.webSearch);
    await this.deps.model(model, '');
    this.available();
    return this.deps.sessions.create(context.user.id, kind, config, model, {
      source: options.source,
      title: options.title,
      showInChatList: options.showInChatList,
    });
  }
  private async load(
    context: OnlineAgentContext,
    kind: OnlineAgentSession['kind'],
    options: OnlineAgentRealtimeOptions & { sessionId: string },
  ): Promise<OnlineAgentSession> {
    this.available();
    const loaded = await this.deps.sessions.load(
      context.user.id,
      options.sessionId,
    );
    if (loaded.kind !== kind)
      throw invalid('This session has a different execution kind.');
    if (
      options.agentId &&
      options.agentId !== (loaded.config.agentId ?? 'online')
    )
      throw conflict('Start a new conversation to choose another agent.');
    return loaded;
  }
  private async retryFinalization(
    context: OnlineAgentContext,
    id: string,
  ): Promise<void> {
    const current = await this.deps.sessions.load(context.user.id, id);
    const execution = this.active.get(id);
    if (execution) {
      await execution.task;
      await this.finish(execution);
    } else if (current.call?.state === 'running' || current.call?.closing) {
      throw conflict(
        'Finalization requires the live producer that owns its snapshot; reconcile history and execution.',
      );
    }
  }

  private async abort(
    context: OnlineAgentContext,
    id: string,
    kind: OnlineAgentSession['kind'],
  ): Promise<void> {
    if (kind === 'background') {
      await this.deps.sessions.load(context.user.id, id);
      const execution = await this.gate(id, async () => {
        const current = this.active.get(id);
        current?.abort.abort();
        return current;
      });
      if (execution) {
        await execution.task;
        await this.finish(execution);
      }
      return;
    }
    // The facade was authorized when opened. Signal before asynchronous reads.
    const execution = this.active.get(id);
    if (execution) {
      execution.abort.abort();
      await execution.task;
      await this.finish(execution);
      return;
    }
    const current = await this.deps.sessions.load(context.user.id, id);
    if (current.call?.state === 'waitingApproval') {
      await this.deps.sessions.native.stop(context.user.id, id);
      return;
    }
    if (current.call?.state === 'running' && !this.active.has(id)) {
      if (
        current.call.executionId &&
        (await this.uiStreams.requestStop(
          context.user.id,
          id,
          current.call.executionId,
        ))
      )
        return;
      throw conflict(
        'The producer is unavailable; stopping has not been confirmed.',
      );
    }
    await this.deps.sessions.load(context.user.id, id);
  }

  private host(): NativeSessionHost {
    return {
      sessions: this.deps.sessions,
      native: this.native,
      uiStreams: this.uiStreams,
      isActive: (id) => this.hasLocalExecution(id),
      abort: (...args) => this.abort(...args),
      retryFinalization: (...args) => this.retryFinalization(...args),
      start: (...args) => this.start(...args),
      resend: (...args) => this.resend(...args),
      approve: (...args) => this.approve(...args),
      observe: (...args) => this.observe(...args),
    };
  }
  async configure(
    context: OnlineAgentContext,
    id: string,
    options: OnlineAgentConfigureOptions,
    selectedModel?: ModelRef,
    boundary?: 'http',
  ): Promise<OnlineAgentConfiguration> {
    this.available();
    return this.gate(id, async () => {
      this.available();
      if (this.active.has(id)) throw conflict('This conversation is busy.');
      const session = await this.deps.sessions.load(context.user.id, id);
      const refresh = options.refreshModels;
      const config = refresh
        ? await this.configurator.refreshModels(context, session.config)
        : await this.configurator.resolve(
            context,
            options,
            session.config,
            boundary === 'http',
          );
      if ((config.agentId ?? 'online') !== (session.config.agentId ?? 'online'))
        throw conflict('Start a new conversation to choose another agent.');
      const allowed = config.model;
      const replaceSelection = refresh
        ? !allowed?.includes(
            `${session.model.modelService}/${session.model.model}`,
          )
        : options.model !== undefined ||
          JSON.stringify(allowed) !== JSON.stringify(session.config.model);
      const model =
        selectedModel ??
        (allowed?.length && replaceSelection
          ? this.firstModel(allowed)
          : session.model);
      this.validateModel(allowed, model);
      const changed =
        model.modelService !== session.model.modelService ||
        model.model !== session.model.model;
      await validateWebSearch(
        config,
        model,
        this.deps.webSearch,
        !refresh && changed && options.webSearch === undefined,
      );
      await this.deps.model(model, id);
      this.available();
      await this.deps.sessions.configure(
        context.user.id,
        id,
        config,
        model,
        refresh ? session : undefined,
      );
      return publicConfiguration(config, model);
    });
  }
  async configuration(
    context: OnlineAgentContext,
    id: string,
  ): Promise<OnlineAgentConfiguration> {
    this.available();
    const session = await this.deps.sessions.load(context.user.id, id);
    return publicConfiguration(session.config, session.model);
  }

  async confirmScopeModelSource(
    context: OnlineAgentContext,
    id: string,
    expected: OnlineAgentScopeModelSnapshot,
  ): Promise<void> {
    this.available();
    await this.gate(id, async () => {
      this.available();
      if (this.active.has(id)) throw conflict('This conversation is busy.');
      const session = await this.deps.sessions.load(context.user.id, id);
      const { config } = session;
      if (!config.model?.length || config.modelFromScope === false)
        throw invalid(
          'This conversation has no eligible model list to confirm.',
        );
      if (
        !isDeepStrictEqual(config.scope, expected.scope) ||
        !isDeepStrictEqual(config.model, expected.model)
      )
        throw conflict('The conversation model list or scopes have changed.');
      if (config.modelFromScope === true) return;
      this.available();
      await this.deps.sessions.configure(
        context.user.id,
        id,
        { ...config, modelFromScope: true },
        session.model,
        session,
      );
    });
  }

  private firstModel(models: string[]): ModelRef {
    const value = models[0];
    if (!value)
      throw invalid('No enabled chat model is configured.', {
        reason: 'NO_CHAT_MODEL',
      });
    const separator = value?.indexOf('/') ?? -1;
    if (separator < 1 || separator === value.length - 1)
      throw invalid('The selected model is outside this configuration.');
    return {
      modelService: value.slice(0, separator),
      model: value.slice(separator + 1),
    };
  }
  private validateModel(allowed: string[] | undefined, model: ModelRef) {
    if (
      allowed?.length &&
      !allowed.includes(`${model.modelService}/${model.model}`)
    )
      throw invalid('The selected model is outside this configuration.');
  }
  private notifyObservers(
    execution: OnlineAgentExecution,
    value: Observation,
  ): void {
    execution.observation = value;
    for (const observer of execution.observers) observer(value);
    execution.observers.clear();
  }
  private async observe(
    userId: string,
    id: string,
    wait?: number,
  ): Promise<OnlineAgentResult> {
    // Capture before the ownership read: an earlier waiter must never follow a later turn.
    const execution = this.active.get(id);
    const admitted = execution?.admitted;
    const started = performance.now();
    const row = await (execution
      ? this.deps.sessions.load(userId, id)
      : this.gate(id, async () => {
          if (this.active.has(id))
            throw conflict(
              'The execution changed while reading its result. Read again.',
            );
          return this.deps.sessions.load(userId, id);
        }));
    let observed: Observation;
    if (execution) {
      if (!admitted) throw conflict('No accepted execution is available.');
      if (execution.observation) observed = execution.observation;
      else {
        const remaining =
          wait === undefined
            ? undefined
            : Math.max(0, wait - (performance.now() - started));
        if (remaining === 0) return { ok: false, reason: 'pending' };
        observed = await new Promise<Observation>((resolve) => {
          let timer: ReturnType<typeof setTimeout> | undefined;
          const done = (value: Observation) => {
            clearTimeout(timer);
            execution.observers.delete(done);
            resolve(value);
          };
          execution.observers.add(done);
          if (remaining !== undefined) {
            // Avoid Node's overflow-to-1ms behavior for valid large budgets.
            const deadline = performance.now() + remaining;
            const expire = () => {
              const left = deadline - performance.now();
              if (left <= 0) done({ result: { ok: false, reason: 'pending' } });
              else timer = setTimeout(expire, Math.min(left, 2_147_483_647));
            };
            timer = setTimeout(expire, Math.min(remaining, 2_147_483_647));
          }
        });
      }
    } else {
      if (!row.call) throw conflict('No accepted execution is available.');
      if (row.call.state === 'running' || row.call.closing)
        throw conflict(
          'This execution is not owned by the current server process.',
        );
      observed = { result: this.result(row.call.outcome, row.call.result) };
    }
    if ('error' in observed) throw observed.error;
    // Each observer owns its returned value; mutations cannot affect other waiters.
    return observed.result.ok
      ? { ok: true, data: jsonSafe(observed.result.data) }
      : {
          ...observed.result,
          ...(observed.result.reason === 'pending'
            ? {}
            : { error: { ...observed.result.error } }),
        };
  }
  private result(
    outcome: OnlineAgentOutcome | undefined,
    data?: OnlineAgentJson,
    outputInvalid = false,
  ): OnlineAgentResult {
    if (outcome === 'completed' && data !== undefined)
      return { ok: true, data };
    if (outcome === 'cancelled')
      return {
        ok: false,
        reason: 'cancelled',
        error: {
          code: 'EXECUTION_CANCELLED',
          message: 'The execution was cancelled.',
        },
      };
    if (outcome === 'failed')
      return {
        ok: false,
        reason: 'failed',
        error: {
          code: outputInvalid ? 'OUTPUT_INVALID' : 'EXECUTION_FAILED',
          message: outputInvalid
            ? 'The model output does not match the JSON Schema.'
            : 'The execution failed.',
        },
      };
    throw conflict('No successful structured result is available.');
  }
  private finish(execution: OnlineAgentExecution) {
    if (!execution.finalizing && execution.finalize) {
      execution.observation = undefined;
      execution.finalizing = execution
        .finalize()
        .catch((error: unknown) => {
          this.notifyObservers(execution, {
            error: conflict(
              'The execution could not be finalized. Retry finalization before reading its result.',
            ),
          });
          throw error;
        })
        .finally(() => {
          execution.finalizing = undefined;
        });
    }
    return execution.finalizing;
  }
  private async approve(
    context: OnlineAgentContext,
    id: string,
    input: NativeApproval,
    onExecution?: (execution: OnlineAgentExecution) => void,
  ): Promise<number> {
    return this.launch(
      context,
      id,
      { kind: 'approval', approval: input },
      onExecution,
    );
  }
  private async start(
    context: OnlineAgentContext,
    id: string,
    messages: ModelMessage[],
    input?: OnlineAgentSendOptions & { boundary?: OnlineAgentBoundary },
    schema?: Schema<OnlineAgentJson>,
    onExecution?: (execution: OnlineAgentExecution) => void,
  ): Promise<number> {
    if (!messages.length || messages.some((message) => message.role !== 'user'))
      throw invalid('Input must contain user messages.');
    // Normalize URL/binary SDK inputs before reserving occupancy; unsupported inputs leave no live producer.
    const inputs = structuredClone(
      messages.map((message, index) => ({
        id:
          index === 0 && input?.messageId
            ? input.messageId
            : this.deps.ids.next(),
        parts: nativeInputParts(message),
        attachments: input?.attachmentIds?.[index] ?? [],
        clientId: input?.clientId,
        workContext: input?.workContext,
        ...(message.providerOptions
          ? {
              providerOptions: jsonSafe(message.providerOptions) as NonNullable<
                typeof message.providerOptions
              >,
            }
          : {}),
      })),
    );
    const seq = await this.launch(
      context,
      id,
      { kind: 'append', inputs, input, schema },
      onExecution,
    );
    const items = input?.linkItems ?? input?.workContext?.items;
    if (items?.length)
      this.deps.linkFirstMessage?.(
        context.user.id,
        id,
        seq - inputs.length + 1,
        items,
      );
    return seq;
  }

  private resend(
    context: OnlineAgentContext,
    id: string,
    options: OnlineAgentResendOptions,
    input: Parameters<NativeSessionHost['resend']>[3],
    onExecution?: (execution: OnlineAgentExecution) => void,
  ): Promise<number> {
    return this.launch(
      context,
      id,
      { kind: 'resend', options: resendOptions(options), input },
      onExecution,
    );
  }

  private async launch(
    context: OnlineAgentContext,
    id: string,
    request: NativeExecutionRequest,
    onExecution?: (execution: OnlineAgentExecution) => void,
  ): Promise<number> {
    await this.deps.sessions.load(context.user.id, id);
    this.available();
    const execution: OnlineAgentExecution = {
      abort: new AbortController(),
      observers: new Set(),
    };
    const accepted = acceptance();
    await this.gate(id, async () => {
      this.available();
      if (this.active.has(id)) throw conflict('This conversation is busy.');
      if (this.active.size >= 1024)
        throw conflict('OnlineAgent execution limit exceeded.');
      this.active.set(id, execution);
      execution.task = this.native.run(
        context,
        id,
        request,
        execution,
        accepted,
      );
    });
    const seq = await accepted.promise;
    onExecution?.(execution);
    return seq;
  }
}
