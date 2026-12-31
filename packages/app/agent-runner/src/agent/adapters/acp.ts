import { StreamOutput } from './stream-output.ts';
/** Drives a catalog agent through the same ACP client used by personal sessions. */
import { execFile } from 'node:child_process';
import { z } from 'zod';
import { isDeepStrictEqual } from 'node:util';
import { AGENTS } from '@nocobase/acp-bridge/catalog';
import {
  requireRecoverableSession,
  sessionUnavailable,
} from './session-recovery.ts';
import type { AgentSpec } from '@nocobase/acp-bridge/catalog';
import type { ResolvedAgent } from '@nocobase/acp-bridge/client';
import {
  AgentProcess,
  configureSession,
  continueSession,
  errorMessage,
  isAuthRequired,
  ModelSelectionError,
  RequestError,
  methods,
  promptUsage,
  resolveAgent,
  sessionModels,
} from '@nocobase/acp-bridge/client';
import type { SessionNotification } from '@nocobase/acp-bridge/client';
import { antigravityQuota } from './quota.ts';
import { classifyAcpFailure } from './classify.ts';
import { programFingerprint } from './program-fingerprint.ts';
import { withDetectionEnvironment } from './detection.ts';
import { detectExec } from './detect-exec.ts';
import { DSH_KEY_NAME, inspectDshWebKey } from './dsh-credentials.ts';
import { EventQueue } from './echo.ts';
import { capInput, capText } from './codex/util.ts';
import type {
  AdapterEvent,
  AdapterHandle,
  AdapterResult,
  AdapterSession,
  AgentAdapter,
  ToolDetection,
  Usage,
} from './types.ts';
import {
  AcpToolModelSchema,
  MAX_EVENT_TOOL_LENGTH,
  MAX_TOOL_MODELS,
  MAX_STATUS_DETAIL_LENGTH,
  createRedactor,
  type ToolCapabilities,
  type AgentTool,
  type ToolStatusReason,
} from '../../protocol/index.ts';

const CLIENT = { name: 'nocobase-runner', version: '1' };

type ToolUpdate = Extract<
  SessionNotification['update'],
  { sessionUpdate: 'tool_call' | 'tool_call_update' }
>;

type ToolCall = Pick<
  ToolUpdate,
  'title' | 'kind' | 'locations' | 'rawInput'
> & {
  finished: boolean;
};

function callInput({ rawInput, title, kind, locations }: ToolCall): unknown {
  if (title == null && kind == null && locations == null) return rawInput;
  const fields =
    rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
      ? rawInput
      : rawInput == null
        ? {}
        : { rawInput };
  const display = {
    ...(kind == null ? {} : { kind }),
    ...(title == null ? {} : { title }),
    ...(locations == null
      ? {}
      : { locations: locations.map(({ path, line }) => ({ path, line })) }),
  };
  // Keep display fields first for bounded previews and prefer them over similarly named raw arguments.
  return { ...display, ...fields, ...display };
}

/** Some agents send the command as the title alone, which the event spool shortens. */
function toolInput(
  title: string | null | undefined,
  rawInput: unknown,
): unknown {
  if (rawInput == null && title != null && title.length > MAX_EVENT_TOOL_LENGTH)
    return { title };
  return rawInput;
}

/** `message`, redacted and with its control characters stripped; empty becomes absent. */
function sanitizeMessage(
  message: string,
  maxLength: number,
): string | undefined {
  const redacted = createRedactor()
    .text(message)
    // eslint-disable-next-line no-control-regex -- stripping the control characters the protocol schemas refuse.
    .replace(/[\u0000-\u001f\u007f]/gu, ' ')
    .trim();
  return redacted ? redacted.slice(0, maxLength) : undefined;
}

/** The tool's own words about a detection failure, cut to what `ToolInfo.statusDetail` accepts. */
export function statusDetailOf(message: string): string | undefined {
  return sanitizeMessage(message, MAX_STATUS_DETAIL_LENGTH);
}

/** How long a run failure's message may be: generous enough for an ACP error's own detail, far under `FailRequest.detail`. */
const MAX_RUN_FAILURE_MESSAGE_LENGTH = 2000;

/** The tool's own words about a run failure, in place of a one-size-fits-all placeholder. */
export function runFailureMessage(error: unknown, fallback: string): string {
  return (
    sanitizeMessage(errorMessage(error), MAX_RUN_FAILURE_MESSAGE_LENGTH) ??
    fallback
  );
}

/** How the ACP handshake or first session failed, when `error` says enough to tell. */
export function classifyHandshakeFailure(error: unknown): {
  status: 'needsLogin' | 'failed';
  reason?: ToolStatusReason;
} {
  if (isAuthRequired(error))
    return { status: 'needsLogin', reason: 'notLoggedIn' };
  const message = error instanceof Error ? error.message : String(error);
  if (
    /did not answer within|detection cancelled|agent exited before/iu.test(
      message,
    )
  )
    return { status: 'failed', reason: 'timeout' };
  // A generic heuristic, not tool-specific wording confirmed against a real handshake failure (goose with no
  // provider set, for one): most agents name the missing piece when they refuse to start a session over it.
  if (
    /\bno (?:model|provider)\b|\bprovider\b.{0,20}\b(?:missing|not set|required)\b|\bnot configured\b/iu.test(
      message,
    )
  )
    return { status: 'failed', reason: 'notConfigured' };
  return { status: 'failed', reason: 'startFailed' };
}

/**
 * Whether `resolved` really is `spec`'s agent, when it declares `identify`: false when the program's own output to
 * the identify probe matches the reject pattern (another program of the same name). True when it declares none, or
 * the probe itself could not be run or timed out — an agent CLI that does not answer `identify.args` cleanly is for
 * its own handshake to fail on, not for this heuristic to guess about.
 */
export function identifyProgram(
  resolved: ResolvedAgent,
  spec: AgentSpec,
  env: Record<string, string>,
  signal: AbortSignal,
): Promise<boolean> {
  if (!spec.identify) return Promise.resolve(true);
  const { args, reject, timeoutMs = 5000 } = spec.identify;
  return new Promise((resolvePromise) => {
    const child = execFile(
      resolved.command,
      args,
      { env, timeout: timeoutMs, windowsHide: true },
      (_error, stdout, stderr) =>
        resolvePromise(!reject.test(`${stdout}${stderr}`)),
    );
    signal.addEventListener('abort', () => child.kill(), { once: true });
  });
}

export function createAcpAdapter(
  spec: AgentSpec,
  env: Record<string, string>,
): AgentAdapter {
  return {
    kind: spec.id as AgentTool,
    features: () => [],
    fingerprint: async () => {
      const resolved = await resolveAgent(spec, env);
      return programFingerprint(resolved?.command, resolved?.args);
    },
    detect: (signal) => inspect(spec, env, signal),
    start: (session) => start(spec, session),
  };
}

/** The version reported by dsh's CLI, preserving prerelease identifiers. */
async function dshVersion(
  command: string,
  env: Record<string, string>,
  signal: AbortSignal,
): Promise<string | undefined> {
  try {
    const result = await detectExec(env)(command, ['--version'], { signal });
    if (result.code !== 0) return undefined;
    return result.stdout.match(
      /(?:^|\s)v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?)(?:\s|$)/u,
    )?.[1];
  } catch {
    return undefined;
  }
}

/**
 * What detection reports when dsh has no key to use, or undefined when it has one. dsh takes its key from the
 * environment the runner passes it (`DEEPSEEK_API_KEY`) or from the one saved in its Web settings, in
 * `$DSH_HOME/.credentials.yaml`. Its handshake succeeds and lists models without either, and a paid test message is
 * not an option for a background probe, so the credential has to be looked for before the handshake. With the
 * variable set the file is not read at all.
 */
async function dshMissingCredential(
  env: Record<string, string>,
  cwd: string,
  command: string,
): Promise<(ToolDetection & ToolCapabilities) | undefined> {
  if (env[DSH_KEY_NAME]?.trim()) return undefined;
  const web = await inspectDshWebKey(env, cwd);
  if (web.state === 'present') return undefined;
  const found = { installed: true, path: command, authenticated: false };
  if (web.state === 'absent')
    return {
      ...found,
      status: 'needsLogin',
      statusReason: 'notLoggedIn',
      statusDetail: statusDetailOf(
        `No DeepSeek API key found. Save one in the dsh Web as the account that runs the Runner (stored in ${web.file}), or set ${DSH_KEY_NAME} and pass it with --pass-env ${DSH_KEY_NAME}. Then detect again.`,
      ),
    };
  return {
    ...found,
    status: 'failed',
    statusReason: 'startFailed',
    statusDetail: statusDetailOf(
      web.state === 'unreadable'
        ? `Cannot read the dsh credential file ${web.file} (${web.cause}). Run the Runner as the account that saved the key, or fix the file's owner and mode (600), or pass ${DSH_KEY_NAME} with --pass-env ${DSH_KEY_NAME}. Then detect again.`
        : `The dsh credential file ${web.file} is not valid (${web.cause}). Save the key again in the dsh Web, or pass ${DSH_KEY_NAME} with --pass-env ${DSH_KEY_NAME}. Then detect again.`,
    ),
  };
}

async function inspect(
  spec: AgentSpec,
  env: Record<string, string>,
  stop?: AbortSignal,
): Promise<ToolDetection & ToolCapabilities> {
  const deadline = AbortSignal.timeout(30_000);
  const signal = stop ? AbortSignal.any([stop, deadline]) : deadline;
  signal.throwIfAborted();
  const resolved = await resolveAgent(spec, env);
  if (!resolved)
    return { installed: false, authenticated: false, status: 'notInstalled' };
  if (!(await identifyProgram(resolved, spec, env, signal)))
    return {
      installed: false,
      authenticated: false,
      status: 'notInstalled',
      statusReason: 'otherProgram',
      statusDetail: statusDetailOf(
        `${resolved.command} answers to ${spec.identify!.args.join(' ')} like a different program.`,
      ),
    };
  return withDetectionEnvironment(
    signal,
    async (cwd, guardedEnv) => {
      // Looked up from the directory dsh is started in, so a relative DSH_HOME means the same directory to both.
      if (spec.id === 'dsh') {
        const missing = await dshMissingCredential(
          guardedEnv,
          cwd,
          resolved.command,
        );
        if (missing) return missing;
      }
      const cliVersion =
        spec.id === 'dsh'
          ? await dshVersion(resolved.command, guardedEnv, signal)
          : undefined;
      let process: AgentProcess | undefined;
      let safeVersion: string | undefined;
      try {
        process = await AgentProcess.start(resolved, {
          cwd,
          env: guardedEnv,
          client: CLIENT,
          signal,
          initializeTimeoutMs: 30_000,
          permissionDefaults: false,
          handlers: {
            update: () => {},
            permission: () =>
              Promise.resolve({ outcome: { outcome: 'cancelled' } }),
          },
        });
        const version =
          spec.id === 'dsh'
            ? cliVersion
            : process.initialize.agentInfo?.version;
        safeVersion =
          version &&
          version.length <= 64 &&
          createRedactor().text(version) === version
            ? version
            : undefined;
        const opened = await process.agent.request(methods.agent.session.new, {
          cwd,
          mcpServers: [],
        });
        const models = spec.modelsAreNotModels
          ? undefined
          : sessionModels(opened);
        const safe =
          models === undefined
            ? undefined
            : [
                ...new Map(
                  models.slice(0, MAX_TOOL_MODELS).flatMap((model) => {
                    const base = AcpToolModelSchema.safeParse({ id: model.id });
                    if (!base.success) return [];
                    const named = AcpToolModelSchema.safeParse(model);
                    return [
                      [
                        model.id,
                        named.success ? named.data : base.data,
                      ] as const,
                    ];
                  }),
                ).values(),
              ];
        // Amp v0.9.0 initializes and opens sessions without checking credentials. Its authenticate implementation
        // acknowledges a configured adapter key, but AUTH_REQUIRED says nothing about the native CLI's accounts.
        // See https://github.com/tao12345666333/amp-acp/blob/v0.9.0/src/server.ts#L218 and src/index.ts#L171.
        // Never infer state from authMethods, including an empty list. Unknown implementations remain failed.
        if (spec.signInUnconfirmable) {
          const check = spec.authenticationCheck;
          const supported =
            check &&
            process.initialize.agentInfo?.name === check.agentName &&
            check.versions.includes(safeVersion ?? '');
          let confirmed = false;
          let detail = `${spec.name} ${safeVersion ?? '(release unknown)'} has no reviewed noninteractive authentication check. The handshake cannot confirm login; use an adapter with a supported authentication check, then detect again.`;
          if (supported) {
            try {
              await process.agent.request(methods.agent.authenticate, {
                methodId: check.methodId,
              });
              confirmed = true;
            } catch (error) {
              detail = isAuthRequired(error)
                ? check.unconfirmedDetail
                : `${spec.name}'s authentication check failed: ${errorMessage(error)}`;
            }
          }
          if (!confirmed)
            return {
              installed: true,
              path: resolved.command,
              version: safeVersion,
              authenticated: false,
              status: 'failed',
              statusReason: 'signInUnconfirmed',
              statusDetail: statusDetailOf(detail),
            };
        }
        return {
          installed: true,
          path: resolved.command,
          version: safeVersion,
          authenticated: true,
          status: 'ready',
          ...(safe ? { models: safe } : {}),
          modelsDetectionStatus:
            models === undefined
              ? 'unsupported'
              : models.length > 0 && !safe?.length
                ? 'failed'
                : 'detected',
          modelsDetectedAt: new Date().toISOString(),
        };
      } catch (error) {
        const classified = classifyHandshakeFailure(error);
        const detail = statusDetailOf(
          classified.status === 'needsLogin' &&
            (spec.id === 'antigravity' ||
              spec.id === 'command-code' ||
              spec.id === 'trae')
            ? `Run ${spec.signIn} on the runtime as the account that runs the Runner, then detect again.`
            : error instanceof Error
              ? error.message
              : String(error),
        );
        return {
          installed: true,
          path: resolved.command,
          ...(classified.status === 'needsLogin' && safeVersion
            ? { version: safeVersion }
            : {}),
          authenticated: false,
          status: classified.status,
          ...(classified.reason ? { statusReason: classified.reason } : {}),
          ...(detail ? { statusDetail: detail } : {}),
        };
      } finally {
        await process?.stop();
      }
    },
    env,
    { guardHostCli: true },
  );
}

/** How long a run of same-typed text/thinking chunks may accumulate before it becomes one event. */
const MERGE_FLUSH_MS = 1000;
/** How large the accumulated text of one merged event may grow before it flushes early. */
const MERGE_FLUSH_BYTES = 4 * 1024;

const tokens = z.number().int().nonnegative();
const turnUsage = z.object({
  turnUsage: z.object({
    inputTokens: tokens,
    outputTokens: tokens,
    cachedReadTokens: tokens.nullish(),
    cachedWriteTokens: tokens.nullish(),
    thoughtTokens: tokens.nullish(),
  }),
});

function addUsage(
  total: Usage,
  delta: z.infer<typeof turnUsage>['turnUsage'],
): void {
  total.inputTokens += delta.inputTokens;
  // Antigravity already includes thoughts in output.
  total.outputTokens += delta.outputTokens;
  if (delta.cachedReadTokens != null)
    total.cacheReadTokens =
      (total.cacheReadTokens ?? 0) + delta.cachedReadTokens;
  if (delta.cachedWriteTokens != null)
    total.cacheWriteTokens =
      (total.cacheWriteTokens ?? 0) + delta.cachedWriteTokens;
  if (delta.thoughtTokens != null)
    total.reasoningTokens = (total.reasoningTokens ?? 0) + delta.thoughtTokens;
}

// Use error fields only. RPC data can also contain the original prompt or unrelated provider metadata.
const rpcDetail = z.object({
  code: z.union([z.string(), z.number()]).optional(),
  status: z.union([z.string(), z.number()]).optional(),
  reason: z.string().optional(),
  message: z.string().optional(),
});
function classifyRequest(error: unknown) {
  const rpc = error instanceof RequestError ? error : undefined;
  const data = rpc?.data;
  const detail = rpcDetail.safeParse(
    data && typeof data === 'object' && 'error' in data ? data.error : data,
  );
  const fields = detail.success ? detail.data : {};
  const status =
    typeof fields.status === 'number'
      ? fields.status
      : typeof fields.code === 'number'
        ? fields.code
        : rpc?.code;
  return classifyAcpFailure(
    [
      errorMessage(error),
      fields.message,
      fields.status,
      fields.reason,
      fields.code,
    ].join(' '),
    status,
  );
}

async function readAntigravityUsage(
  command: string,
  session: AdapterSession,
): Promise<unknown> {
  try {
    const signal = AbortSignal.any([session.abort, AbortSignal.timeout(6000)]);
    const result = await detectExec(session.env)(command, ['usage', '--json'], {
      signal,
    });
    if (result.code === 0) return JSON.parse(result.stdout);
  } catch {
    // Optional telemetry must never change the prompt outcome.
  }
}

function start(spec: AgentSpec, session: AdapterSession): AdapterHandle {
  const events = new EventQueue<AdapterEvent>();
  let process: AgentProcess | undefined;
  let sessionId: string | undefined;
  let replaying = false;
  let cancelled = false;
  let finished = false;
  let summary = '';
  // The raw end of the text stream, without the blank lines `summary` adds between passages.
  let textTail = '';
  // A step ran since the last text, so the next text starts a new passage.
  let stepSinceText = false;
  let command: string | undefined;
  let defaultModel = '';
  const usage: Usage[] = [];
  const newUsage = (): Usage => ({
    tool: spec.id as AgentTool,
    ...(session.model ? { model: session.model } : {}),
    inputTokens: 0,
    outputTokens: 0,
  });
  let rejectPrompt: ((error: Error) => void) | undefined;
  const opening = new AbortController();
  const toolCalls = new Map<string, ToolCall>();
  const emit = (event: Omit<AdapterEvent, 'at'>): void => {
    if (replaying || finished) return;
    const content =
      event.content === undefined || event.meta?.output
        ? undefined
        : capText(event.content);
    const output =
      event.output === undefined ? undefined : capText(event.output);
    const input = event.input === undefined ? undefined : capInput(event.input);
    events.push({
      ...event,
      ...(content ? { content: content.text } : {}),
      ...(output ? { output: output.text } : {}),
      ...(input ? { input: input.input } : {}),
      meta: {
        ...event.meta,
        ...(content?.truncated || output?.truncated || input?.truncated
          ? { truncated: true }
          : {}),
      },
      at: new Date().toISOString(),
    });
  };
  const streaming = new StreamOutput(emit);
  let chunkId = 0;
  let chunkType: 'text' | 'thinking' | undefined;
  let streamPieces: string[] = [];
  const flushStreamChunk = (interrupted = false): void => {
    if (chunkType) {
      if (interrupted) streaming.close(String(chunkId));
      else
        streaming.complete(String(chunkId), chunkType, streamPieces.join(''));
    }
    streamPieces = [];
    chunkType = undefined;
  };
  const emitStreamChunk = (type: 'text' | 'thinking', text: string): void => {
    if (replaying || finished) return;
    if (chunkType !== type) {
      flushStreamChunk();
      chunkType = type;
      chunkId++;
    }
    streamPieces.push(text);
    streaming.delta(String(chunkId), type, text);
  };
  // Zed-style agents stream a text or thinking turn as dozens of small chunks, one `session/update` each. Buffering
  // consecutive same-typed chunks into one event cuts that to about one a second, in the order they arrived; anything
  // else (a tool call, the run ending) flushes what is pending first, so order never changes.
  let pendingChunk: { type: 'text' | 'thinking'; content: string } | undefined;
  let pendingTimer: ReturnType<typeof setTimeout> | undefined;
  const flushLegacyChunk = (): void => {
    if (pendingTimer !== undefined) {
      clearTimeout(pendingTimer);
      pendingTimer = undefined;
    }
    if (!pendingChunk) return;
    const chunk = pendingChunk;
    pendingChunk = undefined;
    emit({ type: chunk.type, content: chunk.content });
  };
  const emitLegacyChunk = (type: 'text' | 'thinking', text: string): void => {
    if (replaying || finished) return;
    pendingChunk =
      pendingChunk && pendingChunk.type === type
        ? { type, content: pendingChunk.content + text }
        : (flushLegacyChunk(), { type, content: text });
    if (pendingChunk.content.length >= MERGE_FLUSH_BYTES) {
      flushLegacyChunk();
      return;
    }
    pendingTimer ??= setTimeout(flushPendingChunk, MERGE_FLUSH_MS);
  };
  const flushPendingChunk = () =>
    session.outputBlocks ? flushStreamChunk() : flushLegacyChunk();
  const emitChunk = (type: 'text' | 'thinking', text: string) =>
    session.outputBlocks
      ? emitStreamChunk(type, text)
      : emitLegacyChunk(type, text);
  const reportQuota = async (exhausted: boolean): Promise<void> => {
    const quota =
      spec.id === 'antigravity'
        ? antigravityQuota(
            command ? await readAntigravityUsage(command, session) : undefined,
            session.model ?? '',
            exhausted,
            defaultModel,
          )
        : exhausted
          ? {
              windows: [
                {
                  scope: 'tool',
                  target: '',
                  window: 'account',
                  exhausted: true,
                  resetsAt: null,
                },
              ],
            }
          : undefined;
    if (quota) emit({ type: 'status', content: 'quota', meta: { quota } });
  };
  const update = ({ update }: SessionNotification): void => {
    if (replaying) return;
    if (
      rejectPrompt &&
      update.sessionUpdate === 'notice' &&
      update.severity === 'error'
    ) {
      const message = [update.title, update.description].join(' ');
      if (classifyAcpFailure(message) === 'toolQuota')
        rejectPrompt(new Error(message));
    }
    if (
      (update.sessionUpdate === 'agent_message_chunk' ||
        update.sessionUpdate === 'agent_thought_chunk') &&
      update.content.type === 'text'
    ) {
      const text = update.content.text;
      if (update.sessionUpdate === 'agent_message_chunk') {
        if (text) {
          // Chunks of one passage join as they are. Text after a step is a new passage: without a blank line, a
          // heading, table or list that opens it would run into the previous sentence and lose its formatting.
          if (stepSinceText && summary)
            summary += '\n'.repeat(
              Math.max(
                0,
                2 -
                  /\n*$/u.exec(summary)![0].length -
                  /^\n*/u.exec(text)![0].length,
              ),
            );
          stepSinceText = false;
          summary = (summary + text).slice(-64 * 1024);
          textTail = (textTail + text).slice(-512);
        }
        // agy 1.5 can stream its terminal warning as assistant text and then return end_turn.
        // Never apply generic quota wording to arbitrary model output.
        if (
          spec.id === 'antigravity' &&
          rejectPrompt &&
          /(?:^|\n)\s*⚠\uFE0F?\s*Individual quota reached\.\s*Please upgrade your subscription to increase your limits\.\s*Resets in \d+[dhms]/u.test(
            textTail,
          )
        ) {
          rejectPrompt(new Error('Individual quota reached.'));
          return;
        }
      } else if (text) stepSinceText = true;
      emitChunk(
        update.sessionUpdate === 'agent_message_chunk' ? 'text' : 'thinking',
        text,
      );
    } else if (
      update.sessionUpdate === 'tool_call' ||
      update.sessionUpdate === 'tool_call_update'
    ) {
      flushPendingChunk();
      const previous = toolCalls.get(update.toolCallId);
      if (previous?.finished) return;
      // Only a new call: an earlier one can report progress while the agent is in the middle of a sentence.
      if (!previous) stepSinceText = true;
      const call: ToolCall = {
        title: update.title ?? previous?.title,
        kind: update.kind ?? previous?.kind,
        locations: update.locations ?? previous?.locations,
        rawInput: update.rawInput ?? previous?.rawInput,
        finished: false,
      };
      const name = call.title ?? 'Tool';
      // Updates may fill in display details after the call starts. Keep the same call id.
      if (!previous || !isDeepStrictEqual(previous, call))
        emit({
          type: 'toolUse',
          tool: name,
          input: callInput(call),
          meta: { toolUseId: update.toolCallId },
        });
      if (update.status === 'completed' || update.status === 'failed') {
        call.finished = true;
        const output =
          update.rawOutput === undefined
            ? JSON.stringify(update.content ?? [])
            : typeof update.rawOutput === 'string'
              ? update.rawOutput
              : JSON.stringify(update.rawOutput);
        emit({
          type: 'toolResult',
          tool: name,
          output,
          meta: {
            toolUseId: update.toolCallId,
            isError: update.status === 'failed',
          },
        });
      }
      toolCalls.set(update.toolCallId, call);
    } else if (update.sessionUpdate === 'plan') {
      stepSinceText = true;
      flushPendingChunk();
      emit({
        type: 'status',
        content: 'plan',
        meta: { plan: capInput(update.entries).input },
      });
    } else if (
      ['config_option_update', 'current_mode_update', 'usage_update'].includes(
        update.sessionUpdate,
      )
    ) {
      flushPendingChunk();
      emit({
        type: 'status',
        content: update.sessionUpdate,
        meta: { update: capInput(update).input },
      });
      if (
        spec.id === 'antigravity' &&
        rejectPrompt &&
        update.sessionUpdate === 'usage_update'
      ) {
        const sample = turnUsage.safeParse(update._meta?.antigravity);
        if (sample.success)
          addUsage((usage[0] ??= newUsage()), sample.data.turnUsage);
      }
      // How full the context window is, the same event every runner reports it as.
      if (
        update.sessionUpdate === 'usage_update' &&
        typeof (update as { used?: unknown }).used === 'number' &&
        typeof (update as { size?: unknown }).size === 'number' &&
        (update as { size: number }).size > 0
      )
        emit({
          type: 'status',
          content: 'context',
          meta: {
            context: {
              used: (update as { used: number }).used,
              size: (update as { size: number }).size,
            },
          },
        });
    }
  };
  let stopping: Promise<void> | undefined;
  const stop = (): Promise<void> =>
    (stopping ??= (async () => {
      cancelled = true;
      if (process && sessionId) {
        // Cancellation is a notification, followed by a bounded grace period for the turn to settle.
        void process.agent
          .notify(methods.agent.session.cancel, { sessionId })
          .catch(() => {});
        await Promise.race([
          result.then(() => {}),
          new Promise<void>((resolve) => setTimeout(resolve, 1500)),
        ]);
      }
      opening.abort();
      await process?.stop();
    })());
  const aborted = (): void => {
    void stop();
  };
  session.abort.addEventListener('abort', aborted, { once: true });
  const result: Promise<AdapterResult> = (async () => {
    try {
      session.abort.throwIfAborted();
      const resolved = await resolveAgent(spec, session.env);
      if (!resolved)
        throw new Error('The selected coding tool is not installed.');
      command = resolved.command;
      process = await AgentProcess.start(resolved, {
        cwd: session.workDir,
        env: session.env,
        client: CLIENT,
        signal: opening.signal,
        handlers: {
          update,
          permission: async (request, signal) => {
            if (cancelled || signal.aborted)
              return { outcome: { outcome: 'cancelled' } };
            const decision = await session.permission(
              request.toolCall.title ?? 'Tool',
              { input: request.toolCall.rawInput },
            );
            if (cancelled || signal.aborted)
              return { outcome: { outcome: 'cancelled' } };
            flushPendingChunk();
            const option =
              decision === 'allow'
                ? (request.options.find(
                    (item) => item.kind === 'allow_always',
                  ) ??
                  request.options.find((item) => item.kind === 'allow_once'))
                : (request.options.find(
                    (item) => item.kind === 'reject_once',
                  ) ??
                  request.options.find(
                    (item) => item.kind === 'reject_always',
                  ));
            emit({
              type: 'permission',
              tool: request.toolCall.title ?? 'Tool',
              input: toolInput(
                request.toolCall.title,
                request.toolCall.rawInput,
              ),
              meta: { decision: decision === 'allow' ? 'allow' : 'deny' },
            });
            return {
              outcome: option
                ? { outcome: 'selected', optionId: option.optionId }
                : { outcome: 'cancelled' },
            };
          },
        },
      });
      const resumed = session.resumeSessionId
        ? await continueSession(
            process,
            session.resumeSessionId,
            session.workDir,
            (active) => {
              replaying = active;
            },
          )
        : undefined;
      if (session.resumeSessionId && !resumed)
        requireRecoverableSession(session);
      const opened =
        resumed ??
        (await process.agent.request(methods.agent.session.new, {
          cwd: session.workDir,
          mcpServers: [],
        }));
      sessionId = resumed
        ? session.resumeSessionId
        : 'sessionId' in opened
          ? String(opened.sessionId)
          : undefined;
      if (!sessionId) throw new Error('The agent did not return a session id.');
      if (session.resumeSessionId && !resumed) {
        flushPendingChunk();
        emit({
          type: 'status',
          content: 'sessionRecovery',
          meta: { reason: 'The agent could not continue the earlier session.' },
        });
      }
      await configureSession(process, sessionId, opened, spec, session.model);
      if (cancelled) return { exit: 'aborted', usage: [], sessionId };
      const selected = opened.configOptions?.find(
        (option) => option.category === 'model',
      );
      if (selected?.type === 'select') defaultModel = selected.currentValue;
      else if ('models' in opened)
        defaultModel = opened.models?.currentModelId ?? '';
      const failure = new Promise<never>((_, reject) => {
        rejectPrompt = reject;
      });
      const response = await Promise.race([
        failure,
        process.agent.request(methods.agent.session.prompt, {
          sessionId,
          prompt: [
            { type: 'text', text: session.systemPrompt },
            ...(session.skills
              ? [
                  {
                    type: 'text' as const,
                    text: `Read the provided skills in ${session.skills.dir}: ${session.skills.slugs.join(', ')}.`,
                  },
                ]
              : []),
            { type: 'text', text: session.prompt },
          ],
        }),
      ]);
      rejectPrompt = undefined;
      const reported = promptUsage(response);
      if (reported) {
        usage[0] = newUsage();
        addUsage(usage[0], reported);
      }
      if (session.outputBlocks) flushStreamChunk();
      else flushLegacyChunk();
      if (usage.length) emit({ type: 'usage', meta: { usage } });
      if (cancelled || response.stopReason === 'cancelled')
        return { exit: 'aborted', usage, sessionId };
      if (response.stopReason !== 'end_turn')
        return {
          exit: 'error',
          usage,
          sessionId,
          error: {
            reason:
              response.stopReason === 'max_tokens'
                ? 'contextOverflow'
                : 'toolProcess',
            message: `The agent stopped: ${response.stopReason}.`,
          },
        };
      if (spec.id === 'antigravity') await reportQuota(false);
      return { exit: 'completed', usage, sessionId, summary };
    } catch (error) {
      const unavailable = sessionUnavailable(error);
      if (unavailable) return unavailable;
      if (session.outputBlocks && cancelled) flushStreamChunk();
      const providerError =
        error instanceof ModelSelectionError ? (error.cause ?? error) : error;
      rejectPrompt = undefined;
      const reason = isAuthRequired(error)
        ? 'toolAuth'
        : (classifyRequest(providerError) ??
          (error instanceof ModelSelectionError
            ? 'modelUnavailable'
            : 'toolProcess'));
      if (usage.length) emit({ type: 'usage', meta: { usage } });
      if (!cancelled && reason === 'toolQuota') await reportQuota(true);
      return {
        exit: cancelled ? 'aborted' : 'error',
        usage,
        ...(sessionId ? { sessionId } : {}),
        error: {
          reason,
          message:
            reason === 'toolAuth'
              ? `${spec.name} requires login on the runner. Run ${spec.signIn} there, then detect again. (${runFailureMessage(error, 'no further detail from the tool.')})`
              : runFailureMessage(
                  providerError,
                  'The ACP agent could not complete the request.',
                ),
        },
      };
    } finally {
      if (session.outputBlocks) flushStreamChunk(true);
      else flushLegacyChunk();
      session.abort.removeEventListener('abort', aborted);
      await process?.stop();
      finished = true;
      events.close();
    }
  })();
  return { events, result, steer: () => Promise.resolve(false), stop };
}

export function acpSpec(id: string): AgentSpec | undefined {
  return AGENTS.find((spec) => spec.id === id);
}
