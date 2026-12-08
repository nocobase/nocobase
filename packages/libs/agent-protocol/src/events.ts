/**
 * What a run reports while it works (events), what it cost (usage) and why it stopped (failure reasons).
 */
import { z } from 'zod';

import { AgentToolSchema, type AgentTool } from './version.js';

export const RUN_EVENT_TYPES = [
  'text',
  'thinking',
  'toolUse',
  'toolResult',
  /** A tool call the runner's policy decided: `meta.decision` is `allow` or `deny`, `meta.reason` says why. */
  'permission',
  /** Input was delivered to the agent: `meta.inputIds`. */
  'input',
  'checkout',
  'status',
  'error',
  'usage',
] as const;

export type RunEventType = (typeof RUN_EVENT_TYPES)[number];

/** At most this many events in one `EventsRequest`. */
export const MAX_EVENTS_PER_BATCH = 200;
/** Maximum length of an event's tool title, measured in UTF-16 code units. */
export const MAX_EVENT_TOOL_LENGTH = 200;
/** `content` and `output` are cut to this many bytes, and `truncated` set. */
export const MAX_EVENT_CONTENT_BYTES = 65_536;

/** Identity of realtime deltas and the completed snapshot of one text/thinking block; ids are unique within a run. */
export interface OutputBlock {
  readonly blockId: string;
  readonly phase: 'delta' | 'end';
}
export const OutputBlockSchema: z.ZodType<OutputBlock> = z.strictObject({
  blockId: z.string().min(1).max(200),
  phase: z.enum(['delta', 'end']),
});
/** Legacy events have no block semantics. Never infer them from adjacent text. */
export function outputBlock(
  meta: Readonly<Record<string, unknown>> | undefined,
): OutputBlock | undefined {
  const parsed = OutputBlockSchema.safeParse(meta?.output);
  return parsed.success ? parsed.data : undefined;
}

/**
 * One thing that happened in a run. `seq` is the runner's counter for the run, from 1; the server stores each
 * `(runId, seq)` once, so a batch can be resent safely. Conversation preview deltas and content-less ends are
 * realtime-only: their separate sequence deduplicates transport delivery and never advances the durable counter.
 */
export interface RunEvent {
  readonly seq: number;
  /** ISO 8601. */
  readonly at: string;
  readonly type: RunEventType;
  readonly tool?: string;
  readonly content?: string;
  readonly input?: unknown;
  readonly output?: string;
  readonly truncated?: boolean;
  readonly meta?: Readonly<Record<string, unknown>>;
}

export const RunEventSchema: z.ZodType<RunEvent> = z
  .object({
    seq: z.number().int().positive(),
    at: z.string().min(1),
    type: z.enum(RUN_EVENT_TYPES),
    tool: z.string().max(MAX_EVENT_TOOL_LENGTH).optional(),
    content: z.string().optional(),
    input: z.unknown().optional(),
    output: z.string().optional(),
    truncated: z.boolean().optional(),
    meta: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((event, context) => {
    if (event.meta?.output === undefined) return;
    if (
      !['text', 'thinking'].includes(event.type) ||
      !OutputBlockSchema.safeParse(event.meta.output).success
    )
      context.addIssue({
        code: 'custom',
        path: ['meta', 'output'],
        message: 'Expected output block metadata on a text or thinking event',
      });
  });

/**
 * Tokens one model used; the columns match the platform's AI usage records. The counts do not overlap, so each is
 * priced at its own rate: `inputTokens` excludes cached input (`cacheReadTokens`) and cache writes
 * (`cacheWriteTokens`), and `outputTokens` includes the reasoning tokens, which `reasoningTokens` reports again for
 * information only.
 */
export interface Usage {
  readonly tool: AgentTool;
  readonly model?: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadTokens?: number;
  readonly cacheWriteTokens?: number;
  readonly reasoningTokens?: number;
}

const tokens = z.number().int().nonnegative();

export const UsageSchema: z.ZodType<Usage> = z.object({
  tool: AgentToolSchema,
  model: z.string().max(200).optional(),
  inputTokens: tokens,
  outputTokens: tokens,
  cacheReadTokens: tokens.optional(),
  cacheWriteTokens: tokens.optional(),
  reasoningTokens: tokens.optional(),
});

export const FAILURE_REASONS = [
  'runnerOffline',
  /** The runtime went offline before starting; requeue without consuming the failure budget. */
  'runnerOfflineBeforeStart',
  /** The execution machine ran out of disk space. Reassignment is decided by the project manager. */
  'runnerDiskFull',
  'leaseExpired',
  'startTimeout',
  'cancelled',
  'idleTimeout',
  'setupFailed',
  'checkoutFailed',
  /** The application's CLI (`RunPayload.cli`) could not be installed or found. */
  'cliUnavailable',
  'toolAuth',
  'toolQuota',
  'sessionUnavailable',
  'toolRateLimit',
  'toolNetwork',
  'toolProcess',
  'contextOverflow',
  /** Never claimed: the run waited in the queue longer than its subject allows (the server's sweeper decides). */
  'queuedExpired',
  /** Server-withdrawn manager delegation that never started; not an implementation failure. */
  'delegatedQueueTimeout',
  /**
   * The run's model is not available: on a runner, the coding tool does not know it or its account may not use it
   * (`RunTool.model`); in an online run (on the server, no runner), the model service or model is gone, disabled or
   * unknown to its provider. `toolAuth`, `toolQuota`, `toolRateLimit`, `toolNetwork` and `contextOverflow` name the model service's
   * failures of those kinds too.
   */
  'modelUnavailable',
  /** An online run called tools for more model steps than a run may take, without answering. */
  'stepLimit',
  /**
   * The runner's local policy (`RunnerPolicy`) does not let it take this work (protocol 7). Retried: the server, told
   * the policy, gives it to another runner.
   */
  'policyRefused',
  /**
   * Preparing the run's working directories failed on the network (a TLS handshake cut off, a connection reset or timed
   * out, a name that did not resolve, an HTTP 5xx or 429) after the runner retried it locally. Retried: the run goes
   * back to the queue. A runner sends it only to an application that announces it (`RunHeader.acceptedFailures`), and
   * `checkoutFailed` otherwise.
   */
  'prepareNetwork',
  /** A workspace cleanup or repository cache lock remains held. Requeued with backoff when announced; older applications receive checkoutFailed. */
  'workspaceBusy',
  /** The runner interrupted the attempt to install an update; retry without consuming the failure budget. */
  'runnerUpgrade',
  /**
   * A repository's credential could not be had for the run's checkout because the application's code host is
   * unavailable or slow just now (protocol 9, `REPO_ACCESS_UNAVAILABLE`). Retried.
   */
  'repoAccessUnavailable',
  /** The application will not issue a credential for one of the run's repositories (`REPO_ACCESS_DENIED`). */
  'repoAccessDenied',
  'unknown',
] as const;

export type FailureReason = (typeof FAILURE_REASONS)[number];

export const FailureReasonSchema: z.ZodType<FailureReason> =
  z.enum(FAILURE_REASONS);

/** Failures worth another attempt: the run goes back to the queue while attempts remain. */
export const RETRYABLE_FAILURES: readonly FailureReason[] = [
  'runnerOffline',
  'runnerOfflineBeforeStart',
  'policyRefused',
  'leaseExpired',
  'startTimeout',
  'cliUnavailable',
  'toolNetwork',
  'toolRateLimit',
  'prepareNetwork',
  'workspaceBusy',
  'runnerUpgrade',
  'repoAccessUnavailable',
];

export function isRetryable(reason: FailureReason): boolean {
  return RETRYABLE_FAILURES.includes(reason);
}

/**
 * Failure reasons added within protocol 7, each with the reason a runner reports instead to an application that does
 * not announce it in `RunHeader.acceptedFailures`.
 */
export const ANNOUNCED_FAILURES: Readonly<
  Partial<Record<FailureReason, FailureReason>>
> = {
  sessionUnavailable: 'toolProcess',
  prepareNetwork: 'checkoutFailed',
  workspaceBusy: 'checkoutFailed',
};

/** `reason` if the application accepts it (`accepted`, from `RunHeader.acceptedFailures`), else its fallback. */
export function acceptedFailure(
  reason: FailureReason,
  accepted: readonly string[] | undefined,
): FailureReason {
  const fallback = ANNOUNCED_FAILURES[reason];
  if (fallback === undefined || accepted?.includes(reason) === true)
    return reason;
  return fallback;
}
