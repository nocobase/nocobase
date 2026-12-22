import { WEB_SEARCH_RETRIEVAL_INSTRUCTIONS } from './search/prompts.js';
import { deepseekSearch } from './search/deepseek.js';
import { ollamaSearch } from './search/ollama.js';
import { WebSearchBudget } from './search/budget.js';
/**
 * The model gateway online agents' runs call (`ModelGateway`): the catalog of what the enabled model services offer,
 * a short check of one model, and one streaming model call with tools. It also serves the application's model calls
 * outside runs: embeddings (`embed`, over `embedMany`), reranking (`rerank`) and short utility texts (`generate`), each
 * recorded as it returns in `agModelUsage` with the caller's `source` (`reports/model-usage.ts`). It is implemented on
 * Vercel AI SDK Core (`streamText`, `generateText`, `embedMany`, `rerank`) over the services this plugin keeps
 * (`services.ts`) and their providers (`providers.ts`).
 *
 * `stream` is one model request: the tools are declared without an implementation, so the call ends with the tool
 * calls the model made. An online run's loop is the SDK's own (`ToolLoopAgent`, `executor.ts`), over the language model
 * `languageModel` hands it. Keys never leave the server: callers name a service and a model.
 *
 * Usage follows the agents protocol's `Usage`: the counts do not overlap, so each is priced at its own rate.
 * `inputTokens` excludes cached input (`cacheReadTokens`) and cache writes (`cacheWriteTokens`); `outputTokens`
 * includes reasoning, which `reasoningTokens` repeats for information.
 *
 * The SDK retries a failed request itself (`maxRetries`, 2 for a run, none for a check), so a person waiting on a reply
 * hears of a limit within seconds; longer back-off is the run queue's. A failure throws `ModelError` with a code.
 */
import {
  APICallError,
  embedMany,
  generateText,
  rerank as sdkRerank,
  jsonSchema,
  LoadAPIKeyError,
  NoSuchModelError,
  RetryError,
  ToolChoiceViolationError,
  streamText,
  tool,
  type LanguageModel,
  type LanguageModelUsage,
  type ModelMessage as SdkMessage,
  type SystemModelMessage,
  type ToolSet,
} from 'ai';
import { STATUS_CODES } from 'node:http';

import {
  type ModelCatalog,
  MODEL_PROVIDERS,
  type ModelCheck,
  type ModelCheckFailure,
  type ModelConnectionFailure,
  type ModelKind,
  type ModelRef,
  type ReasoningLevel,
} from '../../shared/models.js';
import {
  modelFailureDetailsSchema,
  type ModelFailureDetails,
  type ModelFailureReason,
} from '../../shared/model-failure.js';
import type {
  WebSearchItem,
  WebSearchResult,
} from '../../shared/web-search.js';
import { resolveModelCapabilities } from './search/capabilities.js';
import {
  searchItem,
  unverifiedSearchItem,
  WebSearchInputSchema,
} from './search/results.js';
import { WEB_SEARCH_LIMITS } from '../../shared/web-search.js';
import type { ModelUsageRecorder } from '../core/reports/model-usage.js';
import { CheckFailedError } from './check-failure.js';
import { modelProviderOf } from './provider-registry.js';
import {
  embeddingModel,
  httpStatusText,
  languageModel,
  RERANK_METADATA_KEY,
  rerankingModel,
  createSearchCall,
  type ModelConnection,
} from './providers.js';

/** A tool as the model is told of it. */
export interface ModelToolSpec {
  /** `^[a-zA-Z0-9_-]{1,64}$`. */
  readonly name: string;
  readonly description: string;
  /** A JSON Schema of an object. */
  readonly inputSchema: Readonly<Record<string, unknown>>;
}

export interface ModelToolCall {
  readonly id: string;
  readonly name: string;
  /** The arguments the model gave, parsed from JSON; whatever it sent when that failed. */
  readonly args: unknown;
}

export type ModelMessage =
  | {
      readonly role: 'system';
      readonly content: string;
      /**
       * Whether the provider should cache the prompt up to this message (Anthropic's `cacheControl`; OpenAI caches long
       * prefixes by itself).
       */
      readonly cache?: boolean;
    }
  | { readonly role: 'user'; readonly content: string }
  | {
      readonly role: 'assistant';
      readonly content: string;
      readonly toolCalls?: readonly ModelToolCall[];
    }
  | {
      readonly role: 'tool';
      readonly toolCallId: string;
      readonly content: string;
    };

/** What one model call used; the counts do not overlap (see above). */
export interface ModelUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadTokens?: number;
  readonly cacheWriteTokens?: number;
  readonly reasoningTokens?: number;
}

export type ModelEvent =
  | { readonly type: 'text'; readonly delta: string }
  | { readonly type: 'reasoning'; readonly delta: string }
  | { readonly type: 'toolCall'; readonly call: ModelToolCall }
  | {
      readonly type: 'finish';
      readonly reason: 'stop' | 'toolCalls' | 'length' | 'filtered';
      /** The model that answered, as its provider names it. */
      readonly model: string;
      readonly usage: ModelUsage;
    };

export interface ModelRequest {
  /** With the thinking level, passed to the SDK's `reasoning` unchanged; `provider-default` when absent. */
  readonly model: ModelRef & { readonly reasoning?: ReasoningLevel };
  readonly messages: readonly ModelMessage[];
  readonly tools?: readonly ModelToolSpec[];
  readonly signal?: AbortSignal;
}

/**
 * Why a model call failed:
 *
 * | code              | means                                                                  | worth retrying |
 * | ----------------- | ---------------------------------------------------------------------- | -------------- |
 * | `config`          | the service or model is not there (unknown, disabled, deleted)         | no             |
 * | `auth`            | the service's credentials were refused, or it has none                 | no             |
 * | `quota`           | the account is out of credit or quota                                  | no             |
 * | `rateLimit`       | too many requests now                                                  | yes, later     |
 * | `network`         | the provider could not be reached, or failed on its side (5xx)          | yes            |
 * | `contextOverflow` | the request is longer than the model takes                             | no             |
 * | `filtered`        | the provider's content filter stopped it                               | no             |
 * | `badResponse`     | any other refusal of the request (400)                                 | no             |
 * | `aborted`         | the caller's signal aborted it                                         | no             |
 * | `unknown`         | anything else                                                          | no             |
 */
export const MODEL_ERRORS = [
  'config',
  'auth',
  'quota',
  'rateLimit',
  'network',
  'contextOverflow',
  'filtered',
  'badResponse',
  'aborted',
  'unknown',
] as const;

export type ModelErrorCode = (typeof MODEL_ERRORS)[number];

/** What a failed model call throws. */
export class ModelError extends Error {
  public override readonly name: string = 'ModelError';
  public readonly code: ModelErrorCode;
  /** The provider's HTTP status, when it answered with one. */
  public readonly status: number | null;

  public constructor(
    code: ModelErrorCode,
    message: string,
    options: { readonly status?: number | null; readonly cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.code = code;
    this.status = options.status ?? null;
  }
}

/** `ModelGateway.embed`: texts to turn into vectors, by an embedding model; `source` names the caller in usage. */
export interface EmbedRequest {
  readonly model: ModelRef;
  /** Server-owned opt-in for a fixed model ID not listed by the selected service. */
  readonly allowUnlistedModel?: boolean;
  readonly values: readonly string[];
  readonly source: string;
  readonly signal?: AbortSignal;
}

export interface EmbedResult {
  /** One vector per value, in order. */
  readonly embeddings: number[][];
  /** The vectors' size. */
  readonly dimension: number;
  /** The model that answered, as the service names it. */
  readonly model: string;
  readonly tokens: number;
}

/** `ModelGateway.rerank`: documents to order by how well they answer `query`, by a rerank model. */
export interface RerankRequest {
  readonly model: ModelRef;
  readonly query: string;
  readonly documents: readonly string[];
  /** At most this many, best first; all of them when absent. */
  readonly topN?: number;
  readonly source: string;
  readonly signal?: AbortSignal;
}

export interface RerankResult {
  /** Best first: each document's place in `documents` and its relevance (higher is better). */
  readonly ranking: { index: number; score: number }[];
}

/** Isolated retrieval using the exact model reference selected by the Native execution. */
export interface WebSearchRequest {
  readonly model: ModelRef;
  readonly queries: readonly string[];
  readonly sessionId: string;
  readonly signal: AbortSignal;
  readonly source: 'agents.webSearch';
  readonly budget?: WebSearchBudget;
}

/** `ModelGateway.generate`: one short text from a chat model, without tools, for utility work. */
export interface GenerateRequest {
  readonly model: ModelRef;
  readonly system?: string;
  readonly prompt: string;
  readonly maxOutputTokens?: number;
  readonly source: string;
  readonly signal?: AbortSignal;
}

/** `ModelGateway.languageModel`'s options. */
export interface LanguageModelOptions {
  /** The session id its calls send; a new one for the model when absent. */
  readonly session?: string | null;
}

/** Where models come from: online agents' runs and the application's own model calls. */
export interface ModelGateway {
  /** The enabled services that offer at least one model of `kind` (`chat` by default), with those models. */
  catalog(kind?: ModelKind): Promise<ModelCatalog>;
  /** Asks the chat model a short question; never throws. */
  check(ref: ModelRef): Promise<ModelCheck>;
  /** One model call, streamed; throws `ModelError`. */
  stream(request: ModelRequest): AsyncIterable<ModelEvent>;
  /**
   * The chat model of an enabled service, for an online run's agent loop (`executor.ts`); throws `ModelError`. Every
   * call it makes sends `session` under the service's session header, if it names one: the run's conversation's.
   */
  languageModel(
    ref: ModelRef,
    options?: LanguageModelOptions,
  ): Promise<LanguageModel>;
  /** Embeds texts with an embedding model; throws `ModelError`. Recorded as `embedding` use. */
  embed(request: EmbedRequest): Promise<EmbedResult>;
  /** Orders documents with a rerank model; throws `ModelError`. Recorded as `rerank` use. */
  rerank(request: RerankRequest): Promise<RerankResult>;
  /** One short text from a chat model; throws `ModelError`. Recorded as `text` use. */
  generate(request: GenerateRequest): Promise<{ text: string }>;
  /** Native retrieval evidence only; never creates an Agent or writes a message. */
  search(request: WebSearchRequest): Promise<WebSearchResult>;
}

/** A service's connection and what it says of one of its models. */
export interface ModelEndpoint {
  readonly connection: ModelConnection;
  /** An embedding model's requested vector size; null for the model's own or another kind. */
  readonly dimensions: number | null;
}

/** What the gateway reads of the services (`ModelServices`). */
export interface ModelSource {
  catalog(kind?: ModelKind): Promise<ModelCatalog>;
  /**
   * The connection of an enabled service that offers `model` as a model of `kind` (`chat` by default); throws
   * `ModelError` `config` or `auth` otherwise.
   */
  connectionFor(ref: ModelRef, kind?: ModelKind): Promise<ModelConnection>;
  /** As `connectionFor`; an explicit server opt-in may allow an unlisted embedding model. */
  endpointFor(
    ref: ModelRef,
    kind: ModelKind,
    options?: { readonly allowUnlistedModel?: boolean },
  ): Promise<ModelEndpoint>;
}

/** A check, with the code of its failure for the server to reason about; `ModelCheck` itself never carries it. */
export type CheckResult = ModelCheck & { readonly code?: ModelErrorCode };

/** A check as answered: without its failure's code. */
export const answered = ({
  ok,
  message,
  failure,
  looksLike,
  reason,
}: CheckResult): ModelCheck => ({
  ok,
  message,
  ...(failure === undefined ? {} : { failure }),
  ...(looksLike === undefined ? {} : { looksLike }),
  ...(reason === undefined ? {} : { reason }),
});

/** How long a check may take. */
export const CHECK_TIMEOUT_MS = 20_000;
const MESSAGE_MAX = 500;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

/** The error's code and type as the provider's JSON body names them. */
function bodyCodes(body: string | undefined): {
  code: string;
  type: string;
} {
  try {
    const parsed = JSON.parse(body ?? '') as unknown;
    const error =
      isRecord(parsed) && isRecord(parsed.error) ? parsed.error : {};
    return {
      code: text(error.code) || text(error.status),
      type: text(error.type),
    };
  } catch {
    return { code: '', type: '' };
  }
}

const NETWORK_CODES = [
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EAI_AGAIN',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_SOCKET',
];

/** A failure of the SDK or the provider as a `ModelError`. */
export function classify(error: unknown, signal?: AbortSignal): ModelError {
  if (error instanceof ModelError) return error;
  if (signal?.aborted)
    return new ModelError('aborted', 'The call was stopped.', {
      cause: error,
    });
  if (RetryError.isInstance(error) && error.lastError !== undefined)
    return classify(error.lastError, signal);
  const message = error instanceof Error ? error.message : String(error);
  const of = (code: ModelErrorCode, status: number | null = null) =>
    new ModelError(code, message, { status, cause: error });
  if (NoSuchModelError.isInstance(error)) return of('config');
  if (LoadAPIKeyError.isInstance(error)) return of('auth');
  const lower = message.toLowerCase();
  if (APICallError.isInstance(error)) {
    const status = error.statusCode ?? null;
    const { code, type } = bodyCodes(error.responseBody);
    if (
      code === 'context_length_exceeded' ||
      lower.includes('maximum context length') ||
      lower.includes('context window') ||
      lower.includes('too many tokens')
    )
      return of('contextOverflow', status);
    if (
      code === 'insufficient_quota' ||
      type === 'insufficient_quota' ||
      status === 402
    )
      return of('quota', status);
    if (status === 401 || status === 403) return of('auth', status);
    if (status === 429) return of('rateLimit', status);
    if (status === 404 || code === 'model_not_found')
      return of('config', status);
    if (code === 'content_filter' || lower.includes('content filter'))
      return of('filtered', status);
    if (status === null || status >= 500) return of('network', status);
    if (status === 400) return of('badResponse', status);
    return of('unknown', status);
  }
  if (!isRecord(error)) return of('unknown');
  const name = text(error.name);
  const cause = isRecord(error.cause) ? error.cause : {};
  const code = text(error.code) || text(cause.code);
  if (name === 'AbortError') return of('aborted');
  if (
    name === 'TimeoutError' ||
    NETWORK_CODES.includes(code) ||
    lower.includes('fetch failed')
  )
    return of('network');
  return of('unknown');
}

/**
 * The failure of a check or a model list as this application names it; undefined when the provider said why, whose
 * words are then shown as they are.
 */
export function checkFailureOf(
  error: unknown,
  provider: string,
): ModelCheckFailure | undefined {
  if (error instanceof CheckFailedError) return error.failure;
  if (error instanceof ModelError && error.cause !== undefined)
    return checkFailureOf(error.cause, provider);
  if (RetryError.isInstance(error) && error.lastError !== undefined)
    return checkFailureOf(error.lastError, provider);
  if (LoadAPIKeyError.isInstance(error)) return { reason: 'noApiKey' };
  if (APICallError.isInstance(error)) {
    const status = error.statusCode;
    if (status === undefined) return { reason: 'unreachable' };
    // Answered, but not with what the request asks for.
    if (status < 400) return { reason: 'badResponse' };
    // The SDK gives the status line when the provider gave no reason.
    return ['', STATUS_CODES[status], httpStatusText(status)].includes(
      error.message.trim(),
    )
      ? { reason: 'httpStatus', status }
      : undefined;
  }
  if (isRecord(error) && text(error.name) === 'TimeoutError')
    return { reason: 'timeout' };
  if (classify(error).code === 'network') return { reason: 'unreachable' };
  // Another plugin's provider words its own errors; anything else here is the SDK's or this server's.
  return MODEL_PROVIDERS.some((builtIn) => builtIn.name === provider)
    ? { reason: 'unexpected' }
    : undefined;
}

/** A `ModelError` this application words itself. */
const named = (
  code: ModelErrorCode,
  message: string,
  failure: ModelCheckFailure,
): ModelError =>
  new ModelError(code, message, {
    cause: new CheckFailedError(message, failure),
  });

/**
 * Why a request over a connection being set up failed, as its form is told. The API key is named only when the provider
 * refused it: a 403 may as well be the region or the account, and Google answers a wrong key with a 400.
 */
export function connectionAnswer(
  failure: ModelError,
  provider: string,
): {
  readonly ok: false;
  readonly message: string;
  readonly failure?: ModelCheckFailure;
  readonly reason?: ModelConnectionFailure;
} {
  const cause = failure.cause;
  const worded = checkFailureOf(failure, provider);
  const words = worded ? { failure: worded } : {};
  if (failure.code === 'network' && failure.status === null) {
    // Node reports every failure to connect as "fetch failed"; the code under it says which one it was.
    const under = isRecord(cause) && isRecord(cause.cause) ? cause.cause : {};
    const code = text(under.code);
    const message =
      code && !failure.message.includes(code)
        ? `${failure.message} (${code})`
        : failure.message;
    return {
      ok: false,
      message: message.slice(0, MESSAGE_MAX),
      ...words,
      reason: 'network',
    };
  }
  const refused =
    (failure.code === 'auth' && failure.status !== 403) ||
    (APICallError.isInstance(cause) &&
      (cause.responseBody ?? '').includes('API_KEY_INVALID'));
  return {
    ok: false,
    message: failure.message.slice(0, MESSAGE_MAX),
    ...words,
    ...(refused ? { reason: 'auth' as const } : {}),
  };
}

/** What a request over a connection being set up answers when it threw or ran out of time. */
export function failedConnection(
  error: unknown,
  signal: AbortSignal,
  provider: string,
): ReturnType<typeof connectionAnswer> & { readonly code: ModelErrorCode } {
  const failure = signal.aborted
    ? named('network', 'The model did not answer in time.', {
        reason: 'timeout',
      })
    : classify(error);
  return { code: failure.code, ...connectionAnswer(failure, provider) };
}

/** Safe to save in conversation history. Never copy a provider's free-form error text or response body. */
export function modelFailureDiagnostic(error: unknown):
  | {
      reason: ModelFailureReason;
      details?: ModelFailureDetails;
    }
  | undefined {
  const failure = classify(error);
  const cause: unknown = failure.cause ?? error;
  if (failure.code === 'unknown' && !APICallError.isInstance(cause))
    return undefined;
  const { code, type } = APICallError.isInstance(cause)
    ? bodyCodes(cause.responseBody)
    : { code: '', type: '' };
  const approvedCode = modelFailureDetailsSchema.safeParse({
    code: code || type,
  });
  const status = modelFailureDetailsSchema.safeParse({
    status: failure.status ?? undefined,
  });
  const details = {
    ...(approvedCode.success ? approvedCode.data : {}),
    ...(status.success ? status.data : {}),
  };
  const transportCode = isRecord(cause)
    ? text(cause.code) || (isRecord(cause.cause) ? text(cause.cause.code) : '')
    : '';
  let reason: ModelFailureReason = 'unavailable';
  if (failure.code === 'contextOverflow') reason = 'contextOverflow';
  else if (failure.code === 'quota') reason = 'quota';
  else if (
    failure.code === 'auth' ||
    [
      'invalid_api_key',
      'authentication_error',
      'permission_error',
      'UNAUTHENTICATED',
      'PERMISSION_DENIED',
    ].includes(code || type)
  )
    reason = 'authentication';
  else if (
    failure.code === 'rateLimit' ||
    ['rate_limit_exceeded', 'rate_limit_error', 'RESOURCE_EXHAUSTED'].includes(
      code || type,
    )
  )
    reason = 'rateLimit';
  else if (
    failure.status === 408 ||
    failure.status === 504 ||
    (cause instanceof Error && cause.name === 'TimeoutError') ||
    [
      'ETIMEDOUT',
      'UND_ERR_CONNECT_TIMEOUT',
      'UND_ERR_HEADERS_TIMEOUT',
      'UND_ERR_BODY_TIMEOUT',
    ].includes(transportCode) ||
    ['request_timeout', 'timeout_error', 'DEADLINE_EXCEEDED'].includes(
      code || type,
    )
  )
    reason = 'timeout';
  return { reason, ...(details.code || details.status ? { details } : {}) };
}

/**
 * The messages as the SDK reads them: the system messages are its instructions, the rest its messages, a tool result
 * naming its tool from the call it answers.
 */
export function toPrompt(messages: readonly ModelMessage[]): {
  instructions: SystemModelMessage[];
  messages: SdkMessage[];
} {
  const names = new Map<string, string>();
  const instructions: SystemModelMessage[] = [];
  const rest: SdkMessage[] = [];
  for (const message of messages) {
    if (message.role === 'system')
      instructions.push({
        role: 'system',
        content: message.content,
        ...(message.cache
          ? {
              providerOptions: {
                anthropic: { cacheControl: { type: 'ephemeral' } },
              },
            }
          : {}),
      });
    else rest.push(toSdkMessage(message, names));
  }
  return { instructions, messages: rest };
}

function toSdkMessage(
  message: Exclude<ModelMessage, { role: 'system' }>,
  names: Map<string, string>,
): SdkMessage {
  switch (message.role) {
    case 'user':
      return { role: 'user', content: message.content };
    case 'assistant':
      for (const call of message.toolCalls ?? []) names.set(call.id, call.name);
      return {
        role: 'assistant',
        content: [
          ...(message.content
            ? [{ type: 'text' as const, text: message.content }]
            : []),
          ...(message.toolCalls ?? []).map((call) => ({
            type: 'tool-call' as const,
            toolCallId: call.id,
            toolName: call.name,
            input: isRecord(call.args) ? call.args : {},
          })),
        ],
      };
    case 'tool':
      return {
        role: 'tool',
        content: [
          {
            type: 'tool-result',
            toolCallId: message.toolCallId,
            toolName: names.get(message.toolCallId) ?? '',
            output: { type: 'text', value: message.content },
          },
        ],
      };
  }
}

/** The tools as the SDK declares them: a JSON Schema each, and no implementation, so the call ends at the calls. */
function toolsOf(specs: readonly ModelToolSpec[] = []): ToolSet {
  return Object.fromEntries(
    specs.map((spec) => [
      spec.name,
      tool({
        description: spec.description,
        inputSchema: jsonSchema(spec.inputSchema),
      }),
    ]),
  );
}

/** What a model call used, as the agents protocol counts it (see above). */
export function usageOf(usage: LanguageModelUsage | undefined): ModelUsage {
  const cacheRead = usage?.inputTokenDetails.cacheReadTokens ?? 0;
  const cacheWrite = usage?.inputTokenDetails.cacheWriteTokens ?? 0;
  const reasoning = usage?.outputTokenDetails.reasoningTokens ?? 0;
  return {
    inputTokens: Math.max(
      0,
      (usage?.inputTokens ?? 0) - cacheRead - cacheWrite,
    ),
    outputTokens: usage?.outputTokens ?? 0,
    ...(cacheRead > 0 ? { cacheReadTokens: cacheRead } : {}),
    ...(cacheWrite > 0 ? { cacheWriteTokens: cacheWrite } : {}),
    ...(reasoning > 0 ? { reasoningTokens: reasoning } : {}),
  };
}

/** The model usage ledger keeps inclusive totals alongside the token breakdown. */
export function textTokensOf(usage: LanguageModelUsage): Required<ModelUsage> {
  const {
    inputTokens,
    outputTokens,
    cacheReadTokens = 0,
    cacheWriteTokens = 0,
    reasoningTokens = 0,
  } = usageOf(usage);
  return {
    inputTokens: inputTokens + cacheReadTokens + cacheWriteTokens,
    outputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    reasoningTokens,
  };
}

function finishOf(
  reason: string | undefined,
  calls: number,
): 'stop' | 'toolCalls' | 'length' | 'filtered' {
  if (reason === 'length') return 'length';
  if (reason === 'content-filter') return 'filtered';
  return calls > 0 ? 'toolCalls' : 'stop';
}

/** Whether `model` answers a short request over the connection, within `CHECK_TIMEOUT_MS`; never throws. */
export async function checkModel(
  connection: ModelConnection,
  model: string,
): Promise<CheckResult> {
  const signal = AbortSignal.timeout(CHECK_TIMEOUT_MS);
  try {
    if (!connection.apiKey && modelProviderOf(connection.provider)?.keyRequired)
      throw named('auth', 'The service has no API key.', {
        reason: 'noApiKey',
      });
    await generateText({
      model: languageModel(connection, model),
      prompt: 'Answer with one word: ok.',
      maxRetries: 0,
      abortSignal: signal,
    });
    return { ok: true, message: null };
  } catch (error) {
    return failedConnection(error, signal, connection.provider);
  }
}

/** Whether the embedding model embeds a short text over the connection, within `CHECK_TIMEOUT_MS`; never throws. */
export async function checkEmbedding(
  connection: ModelConnection,
  model: string,
  dimensions: number | null,
): Promise<CheckResult> {
  return checked(connection, async (signal) => {
    const call = embeddingModel(connection, model, dimensions);
    const { embeddings } = await embedMany({
      model: call.model,
      values: ['ok'],
      providerOptions: call.providerOptions,
      maxRetries: 0,
      abortSignal: signal,
    });
    const size = embeddings[0]?.length ?? 0;
    if (size === 0)
      throw named('badResponse', 'The model answered no vector.', {
        reason: 'noVector',
      });
    if (dimensions && size !== dimensions)
      throw named(
        'badResponse',
        `The model answered vectors of ${size} dimensions, not ${dimensions}.`,
        { reason: 'wrongDimensions', size, dimensions },
      );
  });
}

/** Whether the rerank model orders two short documents over the connection; never throws. */
export async function checkRerank(
  connection: ModelConnection,
  model: string,
): Promise<CheckResult> {
  return checked(connection, async (signal) => {
    await sdkRerank({
      model: rerankingModel(connection, model),
      query: 'ok',
      documents: ['ok', 'no'],
      maxRetries: 0,
      abortSignal: signal,
    });
  });
}

async function checked(
  connection: ModelConnection,
  attempt: (signal: AbortSignal) => Promise<void>,
): Promise<CheckResult> {
  const signal = AbortSignal.timeout(CHECK_TIMEOUT_MS);
  try {
    if (!connection.apiKey && modelProviderOf(connection.provider)?.keyRequired)
      throw named('auth', 'The service has no API key.', {
        reason: 'noApiKey',
      });
    await attempt(signal);
    return { ok: true, message: null };
  } catch (error) {
    return failedConnection(error, signal, connection.provider);
  }
}

/** How many texts one embedding request carries at most; `embedMany` splits further where a provider takes fewer. */
const EMBED_PARALLEL_CALLS = 2;

const unsupported = (error: unknown): ModelError =>
  new ModelError(
    'config',
    error instanceof Error ? error.message : String(error),
    { cause: error },
  );

export function createModelGateway(
  source: ModelSource,
  options: {
    readonly maxRetries?: number;
    /** Where model calls outside runs are recorded; nowhere without it. */
    readonly usage?: ModelUsageRecorder;
    readonly onError?: (message: string, error: unknown) => void;
  } = {},
): ModelGateway {
  const maxRetries = options.maxRetries ?? 2;
  const record = async (
    entry: Parameters<ModelUsageRecorder['record']>[0],
  ): Promise<void> => {
    if (!options.usage) return;
    try {
      await options.usage.record(entry);
    } catch (error) {
      (options.onError ?? ((message, cause) => console.error(message, cause)))(
        'Agents could not record a model call.',
        error,
      );
    }
  };

  async function* stream(
    request: ModelRequest,
  ): AsyncGenerator<ModelEvent, void, undefined> {
    const { reasoning = 'provider-default' } = request.model;
    const connection = await source.connectionFor(request.model);
    const { signal } = request;
    const calls: ModelToolCall[] = [];
    let answered = request.model.model;
    let reason: string | undefined;
    let usage: LanguageModelUsage | undefined;
    try {
      const result = streamText({
        model: languageModel(connection, request.model.model),
        ...toPrompt(request.messages),
        tools: toolsOf(request.tools),
        reasoning,
        maxRetries,
        ...(signal ? { abortSignal: signal } : {}),
        // Failures arrive as `error` parts below; the SDK would also log them.
        onError: () => undefined,
      });
      for await (const part of result.fullStream)
        switch (part.type) {
          case 'text-delta':
            if (part.text) yield { type: 'text', delta: part.text };
            break;
          case 'reasoning-delta':
            if (part.text) yield { type: 'reasoning', delta: part.text };
            break;
          case 'tool-call':
            calls.push({
              id: part.toolCallId,
              name: part.toolName,
              args: part.input,
            });
            break;
          case 'finish-step':
            if (part.response.modelId) answered = part.response.modelId;
            break;
          case 'finish':
            reason = part.finishReason;
            usage = part.totalUsage;
            break;
          case 'error':
            throw part.error;
          case 'abort':
            throw new ModelError('aborted', 'The call was stopped.');
          default:
            break;
        }
    } catch (error) {
      throw classify(error, signal);
    }
    for (const call of calls) yield { type: 'toolCall', call };
    yield {
      type: 'finish',
      reason: finishOf(reason, calls.length),
      model: answered,
      usage: usageOf(usage),
    };
  }

  async function embed(request: EmbedRequest): Promise<EmbedResult> {
    const { signal } = request;
    const { connection, dimensions } = await source.endpointFor(
      request.model,
      'embedding',
      { allowUnlistedModel: request.allowUnlistedModel === true },
    );
    if (request.values.length === 0)
      return {
        embeddings: [],
        dimension: dimensions ?? 0,
        model: request.model.model,
        tokens: 0,
      };
    let call: ReturnType<typeof embeddingModel>;
    try {
      call = embeddingModel(connection, request.model.model, dimensions);
    } catch (error) {
      throw unsupported(error);
    }
    try {
      const result = await embedMany({
        model: call.model,
        values: [...request.values],
        providerOptions: call.providerOptions,
        maxParallelCalls: EMBED_PARALLEL_CALLS,
        maxRetries,
        ...(signal ? { abortSignal: signal } : {}),
      });
      const embeddings = result.embeddings.map((vector) => [...vector]);
      const tokens = result.usage.tokens;
      await record({
        purpose: 'embedding',
        source: request.source,
        modelService: request.model.modelService,
        model: request.model.model,
        inputTokens: tokens,
        outputTokens: 0,
        units: request.values.length,
      });
      return {
        embeddings,
        dimension: embeddings[0]?.length ?? 0,
        model: request.model.model,
        tokens,
      };
    } catch (error) {
      throw classify(error, signal);
    }
  }

  async function rerank(request: RerankRequest): Promise<RerankResult> {
    const { signal } = request;
    const connection = await source.connectionFor(request.model, 'rerank');
    if (request.documents.length === 0) return { ranking: [] };
    let model: ReturnType<typeof rerankingModel>;
    try {
      model = rerankingModel(connection, request.model.model);
    } catch (error) {
      throw unsupported(error);
    }
    try {
      const result = await sdkRerank({
        model,
        query: request.query,
        documents: [...request.documents],
        ...(request.topN === undefined ? {} : { topN: request.topN }),
        maxRetries,
        ...(signal ? { abortSignal: signal } : {}),
      });
      const metadata = result.providerMetadata?.[RERANK_METADATA_KEY];
      const tokens =
        isRecord(metadata) && typeof metadata.totalTokens === 'number'
          ? metadata.totalTokens
          : 0;
      await record({
        purpose: 'rerank',
        source: request.source,
        modelService: request.model.modelService,
        model: request.model.model,
        inputTokens: tokens,
        outputTokens: 0,
        units: request.documents.length,
      });
      return {
        ranking: result.ranking.map((item) => ({
          index: item.originalIndex,
          score: item.score,
        })),
      };
    } catch (error) {
      throw classify(error, signal);
    }
  }

  async function search(request: WebSearchRequest): Promise<WebSearchResult> {
    const { signal } = request;
    signal.throwIfAborted();
    const { queries } = WebSearchInputSchema.parse({
      queries: request.queries,
    });
    const connection = await source.connectionFor(request.model, 'chat');
    signal.throwIfAborted();
    if (!resolveModelCapabilities(connection, request.model.model).webSearch)
      throw new ModelError(
        'config',
        'Web search is unavailable for the selected model or endpoint.',
      );
    const budget = request.budget ?? new WebSearchBudget();
    const deadline = new AbortController();
    const failed = new AbortController();
    const timer = setTimeout(
      () => deadline.abort(),
      WEB_SEARCH_LIMITS.totalTimeoutMs,
    );
    const group = AbortSignal.any([signal, deadline.signal, failed.signal]);
    const results: WebSearchItem[] = queries.map((query) => ({
      query,
      status: 'failed',
      reason: 'unavailable',
    }));
    let next = 0;
    let hasFailure = false;
    let failure: unknown;
    const worker = async (): Promise<void> => {
      try {
        while (next < queries.length) {
          group.throwIfAborted();
          const index = next++;
          const query = queries[index];
          if (query === undefined) return;
          results[index] = await budget.run(group, async () => {
            group.throwIfAborted();
            const timeout = new AbortController();
            const queryTimer = setTimeout(
              () => timeout.abort(),
              WEB_SEARCH_LIMITS.queryTimeoutMs,
            );
            const querySignal = AbortSignal.any([group, timeout.signal]);
            try {
              if (connection.provider === 'deepseek')
                return await deepseekSearch(connection, query, querySignal);
              if (connection.provider === 'ollama')
                return await ollamaSearch(connection, query, querySignal);
              const { evidence: evidenceOf, ...call } = createSearchCall(
                connection,
                request.model.model,
                request.sessionId,
              );
              const result = await generateText({
                ...call,
                instructions: WEB_SEARCH_RETRIEVAL_INSTRUCTIONS,
                prompt: query,
                maxRetries: 0,
                abortSignal: querySignal,
              });
              await record({
                purpose: 'text',
                source: 'agents.webSearch',
                modelService: request.model.modelService,
                model: request.model.model,
                ...textTokensOf(result.totalUsage),
                units: 1,
              });
              querySignal.throwIfAborted();
              if (connection.provider === 'alibaba')
                return unverifiedSearchItem(query, result.text);
              const evidence = evidenceOf(result.response.body);
              return searchItem(
                query,
                result.text,
                [
                  ...result.sources.flatMap((item) =>
                    item.sourceType === 'url'
                      ? [{ title: item.title, url: item.url }]
                      : [],
                  ),
                  ...evidence.sources,
                ],
                evidence.executed,
              );
            } catch (error) {
              group.throwIfAborted();
              if (ToolChoiceViolationError.isInstance(error))
                return { query, status: 'failed', reason: 'noEvidence' };
              const classified = classify(error, querySignal);
              if (classified.code === 'auth' || classified.code === 'config')
                throw new ModelError(
                  classified.code,
                  'Web search model configuration or credentials are unavailable.',
                );
              return {
                query,
                status: 'failed',
                reason: timeout.signal.aborted ? 'timeout' : 'unavailable',
              };
            } finally {
              clearTimeout(queryTimer);
            }
          });
        }
      } catch (error) {
        if (!hasFailure) {
          hasFailure = true;
          failure = error;
          failed.abort(error);
        }
      }
    };
    try {
      await Promise.all(
        Array.from(
          { length: Math.min(WEB_SEARCH_LIMITS.concurrency, queries.length) },
          worker,
        ),
      );
      signal.throwIfAborted();
      if (deadline.signal.aborted)
        throw new ModelError(
          'network',
          'Web search exceeded its total deadline.',
        );
      if (hasFailure) throw failure;
      return { results };
    } finally {
      clearTimeout(timer);
    }
  }

  async function generate(request: GenerateRequest): Promise<{ text: string }> {
    const { signal } = request;
    const connection = await source.connectionFor(request.model, 'chat');
    try {
      const result = await generateText({
        model: languageModel(connection, request.model.model),
        ...(request.system ? { instructions: request.system } : {}),
        prompt: request.prompt,
        ...(request.maxOutputTokens
          ? { maxOutputTokens: request.maxOutputTokens }
          : {}),
        maxRetries,
        ...(signal ? { abortSignal: signal } : {}),
      });
      await record({
        purpose: 'text',
        source: request.source,
        modelService: request.model.modelService,
        model: result.response.modelId || request.model.model,
        ...textTokensOf(result.totalUsage),
        units: 1,
      });
      return { text: result.text };
    } catch (error) {
      throw classify(error, signal);
    }
  }

  return {
    catalog: (kind) => source.catalog(kind),
    embed,
    rerank,
    generate,
    search,
    async check(ref) {
      try {
        return answered(
          await checkModel(await source.connectionFor(ref), ref.model),
        );
      } catch (error) {
        return { ok: false, message: classify(error).message };
      }
    },
    stream,
    async languageModel(ref, options) {
      const connection = await source.connectionFor(ref);
      try {
        return languageModel(connection, ref.model, options?.session);
      } catch (error) {
        throw classify(error);
      }
    },
  };
}
