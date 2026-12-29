/**
 * Claude Code adapter, built on the Claude Agent SDK.
 *
 * - The prompt is a streaming input, so `steer()` pushes another user
 *   message into the live session; Claude Code folds it into the running
 *   turn between tool rounds, or runs it as the next turn.
 * - The brief is appended to the `claude_code` system prompt preset; only
 *   user, project and local settings are loaded by Claude Code.
 * - The run's skills come as a local plugin (`plugins: [{ type: 'local' }]`,
 *   https://code.claude.com/docs/en/agent-sdk/plugins).
 * - Permissions: none. Claude Code runs in `bypassPermissions` mode with no
 *   runner-supplied hooks; native settings hooks and deny rules still apply. The
 *   runner is not a security boundary: run it as a dedicated user, in a
 *   container or in a VM. Claude Code refuses this mode as root.
 * - The executable is the `claude` on the runner's PATH, resolved to an
 *   absolute path and passed as `pathToClaudeCodeExecutable`. The SDK's
 *   bundled binary is never installed (its platform packages are left out),
 *   so a runner without a recent enough `claude` reports Claude Code
 *   unavailable and is offered no Claude runs.
 */
import { parseVersion, compareVersions } from './tool-version.ts';
import { boundedOutputText, StreamOutput } from './stream-output.ts';
import { programFingerprint } from './program-fingerprint.ts';
import { randomUUID } from 'node:crypto';
import { constants as fsConstants } from 'node:fs';
import { access, realpath, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

import { TOOL_EFFORTS, type ToolCapabilities } from '@nocobase/agent-protocol';
import { AbortError, query } from '@anthropic-ai/claude-agent-sdk';
import type {
  ModelInfo,
  Options,
  SDKMessage,
  SDKResultMessage,
  SDKUserMessage,
} from '@anthropic-ai/claude-agent-sdk';

import { classifyClaudeFailure, refusedForRoot } from './classify.ts';
import { ClaudeRunUsage } from './claude-usage.ts';
import { claudeQuota } from './quota.ts';
import { detectExec } from './detect-exec.ts';
import { withDetectionEnvironment } from './detection.ts';
import { boundedModels } from './models.ts';
import {
  requireRecoverableSession,
  sessionUnavailable,
  recoveryEvent,
  recoveryPrompt,
} from './session-recovery.ts';
import type { ClaudeFailureSignal } from './classify.ts';
import { MAX_EVENT_TEXT_BYTES } from './types.ts';
import type {
  AdapterEvent,
  AdapterHandle,
  AdapterResult,
  AdapterSession,
  AgentAdapter,
  RunnerFeature,
  ToolDetection,
} from './types.ts';

/**
 * Oldest Claude Code the adapter drives; an older `claude` counts as not
 * installed. Raise it when the adapter starts to rely on a newer CLI feature.
 */
export const DEFAULT_MIN_CLAUDE_VERSION = '2.1.200';

const ROOT_REFUSAL_DETAIL =
  'Claude Code refuses to run as root. Run the Runner as a regular user, or, only when this machine is an isolated sandbox, set IS_SANDBOX=1 for the Runner and pass it with --pass-env IS_SANDBOX. Then restart the Runner.';
const EFFORTS = new Set(TOOL_EFFORTS.claude);
const RESUMED_COST_STATE_VERSION = '2.1.277';
const STOP_GRACE_MS = 5000;
const STDERR_KEEP_LINES = 40;

export interface ExecResult {
  code: number;
  stdout: string;
  stderr?: string;
}

export type ExecFn = (
  file: string,
  args: string[],
  options?: { signal?: AbortSignal },
) => Promise<ExecResult>;

export interface ClaudeAdapterOptions {
  minVersion?: string;
  /** PATH searched for `claude`; defaults to the PATH of `env`. */
  searchPath?: string;
  /** What detection runs with (`detectionEnv`); the runner's own environment when absent. */
  env?: Record<string, string>;
  /** Runs a command for detection; replaceable in tests. */
  exec?: ExecFn;
  /** Whether the runner's user is root; replaceable in tests. */
  isRoot?: () => boolean;
  /**
   * Let Claude Code make its nonessential network requests (telemetry, update checks, error reports). Off by default:
   * one of them blocks its start by one to two seconds every turn. The runner's owner turns it on with
   * `NOCOBASE_RUNNER_CLAUDE_NONESSENTIAL_TRAFFIC=1`, and a run that sets `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`
   * itself keeps its own value.
   */
  nonessentialTraffic?: boolean;
}

/** `env` with Claude Code's nonessential traffic turned off, unless allowed or already decided in `env`. */
export function quietEnv(
  env: Record<string, string>,
  allowed: boolean | undefined,
): Record<string, string> {
  return allowed || 'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC' in env
    ? env
    : { ...env, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' };
}

/** The `claude` a run uses. */
export interface ResolvedExecutable {
  /** Absolute; passed as `pathToClaudeCodeExecutable`. */
  path: string;
  version: string;
}

// ---------------------------------------------------------------------------
// Detection
// ---------------------------------------------------------------------------

export { compareVersions };

async function findOnPath(
  name: string,
  searchPath: string,
): Promise<string | undefined> {
  for (const dir of searchPath.split(path.delimiter)) {
    // Only absolute entries: the path is handed to the SDK, which runs it from the run's working directory.
    if (!dir || !path.isAbsolute(dir)) continue;
    const candidate = path.join(dir, name);
    try {
      await access(candidate, fsConstants.X_OK);
      return candidate;
    } catch {
      // not here
    }
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Small async plumbing
// ---------------------------------------------------------------------------

/** An unbounded async queue that one consumer iterates. */
class Channel<T> implements AsyncIterable<T> {
  private items: T[] = [];
  private waiters: ((r: IteratorResult<T>) => void)[] = [];
  private closed = false;

  get isClosed(): boolean {
    return this.closed;
  }

  push(item: T): boolean {
    if (this.closed) return false;
    const waiter = this.waiters.shift();
    if (waiter) waiter({ value: item, done: false });
    else this.items.push(item);
    return true;
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    for (const waiter of this.waiters.splice(0))
      waiter({ value: undefined, done: true });
  }

  [Symbol.asyncIterator](): AsyncIterator<T> {
    return {
      next: () => {
        if (this.items.length > 0)
          return Promise.resolve({ value: this.items.shift()!, done: false });
        if (this.closed)
          return Promise.resolve({ value: undefined, done: true });
        return new Promise((resolve) => this.waiters.push(resolve));
      },
      return: () => {
        this.close();
        return Promise.resolve({ value: undefined, done: true });
      },
    };
  }
}

function capText(text: string): { text: string; truncated: boolean } {
  if (Buffer.byteLength(text, 'utf8') <= MAX_EVENT_TEXT_BYTES)
    return { text, truncated: false };
  return {
    text: Buffer.from(text, 'utf8')
      .subarray(0, MAX_EVENT_TEXT_BYTES)
      .toString('utf8'),
    truncated: true,
  };
}

function capInput(input: unknown): { input: unknown; truncated: boolean } {
  let json: string;
  try {
    json = JSON.stringify(input) ?? '';
  } catch {
    return { input: String(input), truncated: false };
  }
  if (Buffer.byteLength(json, 'utf8') <= MAX_EVENT_TEXT_BYTES)
    return { input, truncated: false };
  return { input: { preview: capText(json).text }, truncated: true };
}

function toolResultText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content))
    return content === undefined ? '' : JSON.stringify(content);
  return content
    .map((block: { type?: string; text?: string }) =>
      block?.type === 'text'
        ? (block.text ?? '')
        : `[${block?.type ?? 'content'}]`,
    )
    .join('\n');
}

// ---------------------------------------------------------------------------
// Adapter
// ---------------------------------------------------------------------------

export class ClaudeAdapter implements AgentAdapter {
  readonly kind = 'claude' as const;
  private readonly options: Required<
    Omit<ClaudeAdapterOptions, 'searchPath' | 'env' | 'nonessentialTraffic'>
  > & { searchPath: string };
  private readonly detectionEnv?: Record<string, string>;
  private readonly nonessentialTraffic: boolean;
  private detection?: Promise<{
    detection: ToolDetection;
    executable: ResolvedExecutable | undefined;
  }>;

  constructor(options: ClaudeAdapterOptions = {}) {
    this.detectionEnv = options.env;
    this.nonessentialTraffic = options.nonessentialTraffic ?? false;
    this.options = {
      minVersion: options.minVersion ?? DEFAULT_MIN_CLAUDE_VERSION,
      exec:
        options.exec ??
        detectExec(
          options.env && quietEnv(options.env, this.nonessentialTraffic),
        ),
      // Claude Code refuses by the effective user, which a setuid program may differ in.
      isRoot: options.isRoot ?? (() => process.geteuid?.() === 0),
      searchPath: options.searchPath ?? (options.env ?? process.env).PATH ?? '',
    };
  }

  private program(): Promise<string | undefined> {
    return findOnPath('claude', this.options.searchPath);
  }

  async fingerprint(): Promise<string> {
    return programFingerprint(await this.program());
  }

  features(): RunnerFeature[] {
    return ['steer'];
  }

  async detect(signal?: AbortSignal): Promise<ToolDetection> {
    return (await this.inspect(signal)).detection;
  }

  /** The `claude` `start()` runs; undefined when there is none recent enough. */
  async resolveExecutable(
    signal?: AbortSignal,
  ): Promise<ResolvedExecutable | undefined> {
    return (await this.inspect(signal)).executable;
  }

  /** Asks Claude Code for its models (`supportedModels()`) without sending a prompt. */
  async detectModels(signal: AbortSignal): Promise<ToolCapabilities> {
    const executable = await this.resolveExecutable(signal);
    if (!executable) return { modelsDetectionStatus: 'unsupported' };
    return withDetectionEnvironment(
      signal,
      async (cwd, env) => {
        const input = new Channel<SDKUserMessage>();
        const abortController = new AbortController();
        let onAbort: () => void = () => {};
        const aborted = new Promise<never>((_resolve, reject) => {
          onAbort = () => {
            abortController.abort();
            reject(new Error('Model detection timed out'));
          };
        });
        aborted.catch(() => {});
        signal.addEventListener('abort', onAbort, { once: true });
        if (signal.aborted) onAbort();
        const q = query({
          prompt: input,
          options: {
            cwd,
            env: quietEnv(env, this.nonessentialTraffic),
            // Read the user's provider/model configuration, never the probe directory's project settings.
            settingSources: ['user'],
            abortController,
            pathToClaudeCodeExecutable: executable.path,
            stderr: () => {},
          },
        });
        try {
          const models: ModelInfo[] = await Promise.race([
            q.supportedModels(),
            aborted,
          ]);
          if (!Array.isArray(models))
            return {
              modelsDetectionStatus: 'failed',
              modelsDetectionError: 'Invalid model listing response',
            };
          return {
            modelsDetectionStatus: 'detected',
            models: boundedModels(
              models.map((model) => ({
                // An alias row (`sonnet`) is reported by the model it resolves to.
                id: model.resolvedModel ?? model.value,
                efforts:
                  model.supportsEffort === false
                    ? []
                    : model.supportedEffortLevels,
              })),
            ),
          };
        } catch {
          return {
            modelsDetectionStatus: 'failed',
            modelsDetectionError: signal.aborted
              ? 'Model detection timed out'
              : 'Model detection failed',
            modelsDetectionDetail:
              'Claude Code did not complete supportedModels()',
          };
        } finally {
          signal.removeEventListener('abort', onAbort);
          input.close();
          q.close();
        }
      },
      this.detectionEnv,
    );
  }

  private inspect(signal?: AbortSignal): Promise<{
    detection: ToolDetection;
    executable: ResolvedExecutable | undefined;
  }> {
    this.detection ??= this.runDetection(signal);
    return this.detection;
  }

  private async runDetection(signal?: AbortSignal): Promise<{
    detection: ToolDetection;
    executable: ResolvedExecutable | undefined;
  }> {
    const { exec, isRoot, minVersion } = this.options;
    const found = await this.program();
    if (!found)
      return {
        detection: { installed: false, authenticated: false },
        executable: undefined,
      };
    const v = await exec(found, ['--version'], { signal });
    const version = v.code === 0 ? parseVersion(v.stdout) : undefined;
    const auth = await exec(found, ['auth', 'status', '--json'], { signal });
    let authenticated: boolean;
    try {
      authenticated = Boolean(
        (JSON.parse(auth.stdout) as { loggedIn?: boolean }).loggedIn,
      );
    } catch {
      authenticated = false;
    }
    // Too old (or not answering `--version`): reported with what was found, but not installed for the runner.
    const usable =
      version !== undefined && compareVersions(version, minVersion) >= 0;
    if (usable && isRoot() && (await this.refusesRoot(found, signal)))
      return {
        detection: {
          installed: true,
          version,
          path: found,
          authenticated: false,
          status: 'failed',
          statusReason: 'rootUser',
          statusDetail: ROOT_REFUSAL_DETAIL,
        },
        executable: { path: found, version },
      };
    return {
      detection: {
        installed: usable,
        ...(version ? { version } : {}),
        path: found,
        authenticated,
      },
      executable: usable ? { path: found, version } : undefined,
    };
  }

  /**
   * Whether Claude Code refuses root here. It allows root inside a sandbox it recognizes, by rules of its own that its
   * settings can change too, so it is asked instead of guessed: started in the mode a run uses and without a prompt, it
   * either names root or stops for want of input, before it contacts a model.
   */
  private async refusesRoot(
    file: string,
    signal?: AbortSignal,
  ): Promise<boolean> {
    const probe = await this.options.exec(
      file,
      ['--print', '--permission-mode', 'bypassPermissions'],
      { signal },
    );
    return (
      probe.code !== 0 &&
      refusedForRoot(`${probe.stdout}\n${probe.stderr ?? ''}`)
    );
  }

  start(session: AdapterSession): AdapterHandle {
    return new ClaudeRun(
      { ...session, env: quietEnv(session.env, this.nonessentialTraffic) },
      () => this.resolveExecutable(),
    ).handle();
  }
}

class ClaudeRun {
  private quotaRejected = false;
  private readonly events = new Channel<AdapterEvent>();
  private input = new Channel<SDKUserMessage>();
  private recovered = false;
  private readonly initialMessage: SDKUserMessage;
  private stderrTail = '';
  private readonly abortController = new AbortController();
  /** Steered inputs not yet seen by the agent, by message uuid. */
  private readonly pendingSteers = new Map<
    string,
    { text: string; inputId?: string; message: SDKUserMessage }
  >();
  private readonly toolNames = new Map<string, string>();
  private readonly reportedDecisions = new Set<string>();
  private readonly stderrLines: string[] = [];
  private sessionId?: string;
  private model?: string;
  private lastResult?: SDKResultMessage;
  private lastAssistantError?: string;
  private lastContext?: { model: string; used: number };
  private readonly usage = new ClaudeRunUsage();
  private stopping = false;
  private finished = false;
  private closeQuery?: () => void;
  private readonly done: Promise<AdapterResult>;
  private readonly session: AdapterSession;
  private readonly resolveExecutable: () => Promise<
    ResolvedExecutable | undefined
  >;

  constructor(
    session: AdapterSession,
    resolveExecutable: () => Promise<ResolvedExecutable | undefined>,
  ) {
    this.session = session;
    this.resolveExecutable = resolveExecutable;
    if (session.abort.aborted) this.stopping = true;
    session.abort.addEventListener('abort', () => void this.stop(), {
      once: true,
    });
    this.initialMessage = this.userMessage(session.prompt);
    this.input.push(this.initialMessage);
    this.done = this.run();
  }

  handle(): AdapterHandle {
    return {
      events: this.events,
      steer: (text, inputId) => this.steer(text, inputId),
      stop: () => this.stop(),
      result: this.done,
    };
  }

  private readonly streaming = new StreamOutput((event) => this.emit(event));

  private emit(event: Omit<AdapterEvent, 'at'>): void {
    this.events.push({ at: new Date().toISOString(), ...event });
  }

  private userMessage(text: string): SDKUserMessage {
    return {
      type: 'user',
      message: { role: 'user', content: text },
      parent_tool_use_id: null,
      uuid: randomUUID(),
    };
  }

  private steer(text: string, inputId?: string): Promise<boolean> {
    if (this.finished || this.stopping || this.input.isClosed)
      return Promise.resolve(false);
    const message = this.userMessage(text);
    this.pendingSteers.set(message.uuid!, { text, inputId, message });
    return Promise.resolve(this.input.push(message));
  }

  private async stop(): Promise<void> {
    if (!this.finished && !this.stopping) {
      this.stopping = true;
      this.input.close();
      this.abortController.abort();
      const timer = new Promise<'timeout'>((resolve) =>
        setTimeout(() => resolve('timeout'), STOP_GRACE_MS).unref(),
      );
      if ((await Promise.race([this.done, timer])) === 'timeout')
        this.closeQuery?.();
    }
    await this.done;
  }

  // -- permissions ----------------------------------------------------------

  /** A denial Claude Code decided itself (deny rules in settings); the runner denies nothing. */
  private report(
    tool: string,
    input: unknown,
    toolUseId: string | undefined,
    decision: { allow: boolean; reason?: string },
  ) {
    if (toolUseId) {
      if (this.reportedDecisions.has(toolUseId)) return;
      this.reportedDecisions.add(toolUseId);
    }
    const capped = capInput(input);
    this.emit({
      type: 'permission',
      tool,
      input: capped.input,
      meta: {
        decision: decision.allow ? 'allow' : 'deny',
        ...(decision.reason ? { reason: decision.reason } : {}),
        ...(toolUseId ? { toolUseId } : {}),
        ...(capped.truncated ? { truncated: true } : {}),
      },
    });
  }

  // -- the run --------------------------------------------------------------

  private buildOptions(executable: ResolvedExecutable): Options {
    const { session } = this;
    return {
      cwd: session.workDir,
      systemPrompt: {
        type: 'preset',
        preset: 'claude_code',
        append: session.systemPrompt,
      },
      settingSources: ['user', 'project', 'local'],
      permissionMode: 'bypassPermissions',
      allowDangerouslySkipPermissions: true,
      env: { ...session.env },
      abortController: this.abortController,
      includePartialMessages: session.outputBlocks === true,
      stderr: (data: string) => {
        this.stderrTail = (this.stderrTail + data).slice(-8192);
        this.stderrLines.push(...data.split('\n').filter(Boolean));
        this.stderrLines.splice(
          0,
          Math.max(0, this.stderrLines.length - STDERR_KEEP_LINES),
        );
      },
      pathToClaudeCodeExecutable: executable.path,
      ...(session.model ? { model: session.model } : {}),
      ...(session.effort && EFFORTS.has(session.effort)
        ? { effort: session.effort as Options['effort'] }
        : {}),
      ...(session.resumeSessionId ? { resume: session.resumeSessionId } : {}),
      ...(session.maxTurns ? { maxTurns: session.maxTurns } : {}),
      // The run's skills folder is a local plugin (`.claude-plugin/plugin.json` and `skills/`): its skills load as
      // `nocobase-runner:<slug>` without touching the repository's or the person's own `.claude/`.
      ...(session.skills
        ? { plugins: [{ type: 'local', path: session.skills.root }] }
        : {}),
    };
  }

  /** Mirrors the project key encoding in the installed Claude SDK (including long paths). */
  private async sessionTranscript(id: string): Promise<string | undefined> {
    if (!/^[a-zA-Z0-9_-]+$/.test(id))
      throw new Error('Invalid Claude session id');
    const cwd = await realpath(this.session.workDir).catch(() =>
      path.resolve(this.session.workDir),
    );
    let project = cwd.replace(/[^a-zA-Z0-9]/g, '-');
    if (project.length > 200) {
      let hash = 0;
      for (let i = 0; i < cwd.length; i += 1)
        hash = ((hash << 5) - hash + cwd.charCodeAt(i)) | 0;
      project = `${project.slice(0, 200)}-${Math.abs(hash).toString(36)}`;
    }
    const config =
      this.session.env.CLAUDE_CONFIG_DIR ||
      path.join(this.session.env.HOME ?? homedir(), '.claude');
    const file = path.join(
      config.normalize('NFC'),
      'projects',
      project,
      `${id}.jsonl`,
    );
    try {
      return (await stat(file)).isFile() ? file : undefined;
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        (error.code === 'ENOENT' || error.code === 'ENOTDIR')
      )
        return undefined;
      throw error;
    }
  }

  private async run(): Promise<AdapterResult> {
    let thrown: unknown;
    try {
      if (this.stopping) throw new Error('aborted before start');
      const executable = await this.resolveExecutable();
      if (!executable)
        throw new Error(
          `Claude Code ${DEFAULT_MIN_CLAUDE_VERSION} or later is not installed on this runner (no \`claude\` on its PATH).`,
        );
      const options = this.buildOptions(executable);
      if (options.resume) {
        const transcript = await this.sessionTranscript(options.resume);
        if (!transcript) {
          requireRecoverableSession(this.session);
          this.recovered = true;
          delete options.resume;
          this.initialMessage.message.content = recoveryPrompt(
            this.session.prompt,
            this.session.recoveryContext,
          );
          this.emit(recoveryEvent('claude'));
        } else if (
          compareVersions(executable.version, RESUMED_COST_STATE_VERSION) >= 0
        ) {
          await this.usage.resume(options.resume, transcript);
        }
      }
      if (this.stopping) throw new Error('aborted before start');
      const q = query({ prompt: this.input, options });
      this.closeQuery = () => q.close();
      try {
        for await (const message of q) this.onMessage(message);
      } finally {
        q.close();
        this.closeQuery = undefined;
      }
    } catch (error) {
      thrown = error;
    } finally {
      this.finished = true;
      this.input.close();
    }
    const result = sessionUnavailable(thrown) ?? this.outcome(thrown);
    if (this.session.outputBlocks)
      this.streaming.end(this.stopping && thrown instanceof AbortError);
    if (result.error)
      this.emit({
        type: 'error',
        content: result.error.message,
        meta: { reason: result.error.reason },
      });
    this.events.close();
    return result;
  }

  private outcome(thrown: unknown): AdapterResult {
    const usage = this.usage.totals;
    const base = {
      usage,
      ...(this.sessionId ? { sessionId: this.sessionId } : {}),
    };
    if (this.stopping) {
      return {
        ...base,
        exit: 'aborted',
        error: { reason: 'cancelled', message: 'Stopped by the runner' },
      };
    }
    const r = this.lastResult;
    const signal: ClaudeFailureSignal = {
      assistantError: this.lastAssistantError,
    };
    if (thrown !== undefined) {
      const stderr = this.stderrLines.slice(-5).join('\n');
      signal.error = thrown;
      if (stderr) signal.resultErrors = [stderr];
    } else if (!r) {
      signal.error = new Error('Claude Code process exited without a result');
    } else if (r.subtype !== 'success') {
      Object.assign(signal, {
        resultSubtype: r.subtype,
        resultErrors: r.errors,
        terminalReason: r.terminal_reason,
        startupFailureReason: r.startup_failure_reason,
      });
    } else if (r.is_error) {
      Object.assign(signal, {
        resultErrors: [r.result],
        terminalReason: r.terminal_reason,
        apiErrorStatus: r.api_error_status,
      });
    } else {
      return { ...base, exit: 'completed', summary: r.result };
    }
    return {
      ...base,
      exit: 'error',
      error: this.quotaRejected
        ? { reason: 'toolQuota', message: 'Claude account quota exhausted.' }
        : classifyClaudeFailure(signal),
    };
  }

  private acknowledge(uuids: readonly string[] | undefined): void {
    for (const uuid of uuids ?? []) {
      const steer = this.pendingSteers.get(uuid);
      if (!steer) continue;
      this.pendingSteers.delete(uuid);
      const capped = capText(steer.text);
      this.emit({
        type: 'input',
        content: capped.text,
        meta: {
          ...(steer.inputId ? { inputId: steer.inputId } : {}),
          ...(capped.truncated ? { truncated: true } : {}),
        },
      });
    }
  }

  private readonly partialMessages = new Map<
    string,
    {
      id: string;
      blocks: Map<
        number,
        { type: string; text: string; assigned: boolean; truncated: boolean }
      >;
    }
  >();
  private readonly completedEnvelopes = new Set<string>();
  private partialBlockCount = 0;
  private onPartial(
    message: Extract<SDKMessage, { type: 'stream_event' }>,
  ): void {
    const parent = message.parent_tool_use_id ?? '';
    const event = message.event;
    if (event.type === 'message_start') {
      if (!this.partialMessages.has(parent) && this.partialMessages.size >= 64)
        return;
      this.partialBlockCount -=
        this.partialMessages.get(parent)?.blocks.size ?? 0;
      this.partialMessages.set(parent, {
        id: event.message.id,
        blocks: new Map(),
      });
      return;
    }
    const state = this.partialMessages.get(parent);
    if (!state) return;
    const meta = parent ? { parentToolUseId: parent } : {};
    if (
      event.type === 'message_delta' &&
      event.delta.stop_reason === 'max_tokens'
    ) {
      for (const index of state.blocks.keys())
        this.streaming.finishPartial(`${parent}:${state.id}:${index}`);
      return;
    }
    if (
      (event.type === 'content_block_start' ||
        event.type === 'content_block_delta') &&
      !state.blocks.has(event.index) &&
      this.partialBlockCount >= 64
    )
      return;
    if (event.type === 'content_block_start') {
      const block = event.content_block;
      const text =
        block.type === 'text'
          ? block.text
          : block.type === 'thinking'
            ? block.thinking
            : '';
      if (!state.blocks.has(event.index)) this.partialBlockCount++;
      state.blocks.set(event.index, {
        type: block.type,
        text: boundedOutputText(text),
        truncated: Buffer.byteLength(text) > MAX_EVENT_TEXT_BYTES,
        assigned: false,
      });
      if (text && (block.type === 'text' || block.type === 'thinking'))
        this.streaming.delta(
          `${parent}:${state.id}:${event.index}`,
          block.type === 'text' ? 'text' : 'thinking',
          text,
          meta,
        );
    } else if (event.type === 'content_block_delta') {
      const delta = event.delta;
      if (delta.type !== 'text_delta' && delta.type !== 'thinking_delta')
        return;
      const type = delta.type === 'text_delta' ? 'text' : 'thinking';
      const text = delta.type === 'text_delta' ? delta.text : delta.thinking;
      const block = state.blocks.get(event.index) ?? {
        type,
        text: '',
        truncated: false,
        assigned: false,
      };
      if (!state.blocks.has(event.index)) this.partialBlockCount++;
      if (!block.truncated) {
        const candidate = block.text + text;
        block.text = boundedOutputText(candidate);
        block.truncated = block.text.length < candidate.length;
      }
      state.blocks.set(event.index, block);
      this.streaming.delta(
        `${parent}:${state.id}:${event.index}`,
        type,
        text,
        meta,
      );
    }
  }
  private completePartial(
    message: Extract<SDKMessage, { type: 'assistant' }>,
    block:
      { type: 'text'; text: string } | { type: 'thinking'; thinking: string },
  ): void {
    const parent = message.parent_tool_use_id ?? '';
    const text = block.type === 'text' ? block.text : block.thinking;
    const identity = `${message.uuid}:${message.message.content.indexOf(block as never)}`;
    if (this.completedEnvelopes.has(identity)) return;
    this.completedEnvelopes.add(identity);
    const state = this.partialMessages.get(parent);
    const candidates =
      state?.id === message.message.id
        ? [...state.blocks].filter(
            ([, item]) =>
              !item.assigned &&
              item.type === block.type &&
              text.startsWith(item.text),
          )
        : [];
    const found =
      candidates.find(([, item]) => item.text === text) ?? candidates[0];
    if (
      !found &&
      state?.id === message.message.id &&
      [...state.blocks.values()].some(
        (item) =>
          item.assigned &&
          item.type === block.type &&
          text.startsWith(item.text),
      )
    )
      return;
    if (found) found[1].assigned = true;
    const key = `${parent}:${message.message.id}:${found ? found[0] : message.uuid + ':' + message.message.content.indexOf(block as never)}`;
    this.streaming.complete(
      key,
      block.type === 'text' ? 'text' : 'thinking',
      text,
      parent ? { parentToolUseId: parent } : {},
    );
  }

  private onMessage(message: SDKMessage): void {
    switch (message.type) {
      case 'stream_event':
        if (this.session.outputBlocks) this.onPartial(message);
        return;
      case 'system':
        this.onSystem(message);
        return;
      case 'assistant': {
        if (message.error) this.lastAssistantError = message.error;
        // The main thread's latest request is what the conversation's context holds now.
        if (!message.parent_tool_use_id) {
          const u = message.message.usage;
          const used =
            (u?.input_tokens ?? 0) +
            (u?.cache_read_input_tokens ?? 0) +
            (u?.cache_creation_input_tokens ?? 0) +
            (u?.output_tokens ?? 0);
          if (used > 0)
            this.lastContext = { model: message.message.model, used };
        }
        this.acknowledge(
          message.user_message_uuids ??
            (message.user_message_uuid ? [message.user_message_uuid] : []),
        );
        const parent = message.parent_tool_use_id
          ? { parentToolUseId: message.parent_tool_use_id }
          : {};
        for (const block of message.message.content) {
          if (block.type === 'text') {
            if (this.session.outputBlocks) this.completePartial(message, block);
            else {
              const capped = capText(block.text);
              this.emit({
                type: 'text',
                content: capped.text,
                meta: {
                  ...parent,
                  ...(capped.truncated ? { truncated: true } : {}),
                },
              });
            }
          } else if (block.type === 'thinking') {
            if (this.session.outputBlocks) this.completePartial(message, block);
            else {
              const capped = capText(block.thinking);
              this.emit({
                type: 'thinking',
                content: capped.text,
                meta: {
                  ...parent,
                  ...(capped.truncated ? { truncated: true } : {}),
                },
              });
            }
          } else if (
            block.type === 'tool_use' ||
            block.type === 'server_tool_use' ||
            block.type === 'mcp_tool_use'
          ) {
            this.toolNames.set(block.id, block.name);
            const capped = capInput(block.input);
            this.emit({
              type: 'toolUse',
              tool: block.name,
              input: capped.input,
              meta: {
                toolUseId: block.id,
                ...parent,
                ...(capped.truncated ? { truncated: true } : {}),
              },
            });
          }
        }
        return;
      }
      case 'user': {
        const content = message.message.content;
        if (!Array.isArray(content)) return;
        const parent = message.parent_tool_use_id
          ? { parentToolUseId: message.parent_tool_use_id }
          : {};
        for (const block of content) {
          if (block.type !== 'tool_result') continue;
          const capped = capText(toolResultText(block.content));
          this.emit({
            type: 'toolResult',
            tool: this.toolNames.get(block.tool_use_id),
            output: capped.text,
            meta: {
              toolUseId: block.tool_use_id,
              isError: Boolean(block.is_error),
              ...parent,
              ...(capped.truncated ? { truncated: true } : {}),
            },
          });
        }
        return;
      }
      case 'result':
        this.onResult(message);
        return;
      case 'auth_status':
        if (message.error)
          this.emit({
            type: 'status',
            content: 'authError',
            meta: { message: message.error },
          });
        return;
      case 'rate_limit_event': {
        const quota = claudeQuota(
          message.rate_limit_info,
          this.model ?? this.session.model,
        );
        this.emit({ type: 'status', content: 'quota', meta: { quota } });
        if (
          message.rate_limit_info.status === 'rejected' &&
          !['allowed', 'allowed_warning'].includes(
            message.rate_limit_info.overageStatus ?? '',
          )
        )
          this.quotaRejected = true;
        return;
      }
      default:
        return;
    }
  }

  private onSystem(message: Extract<SDKMessage, { type: 'system' }>): void {
    switch (message.subtype) {
      case 'init':
        this.sessionId = message.session_id;
        this.model = message.model;
        this.emit({
          type: 'status',
          content: 'started',
          meta: {
            sessionId: message.session_id,
            model: message.model,
            claudeCodeVersion: message.claude_code_version,
            permissionMode: message.permissionMode,
            ...(this.session.resumeSessionId
              ? { resumed: !this.recovered }
              : {}),
            ...(this.recovered ? { sessionRecovery: true } : {}),
          },
        });
        return;
      case 'api_retry':
        this.lastAssistantError = message.error;
        this.emit({
          type: 'status',
          content: 'retrying',
          meta: {
            attempt: message.attempt,
            maxRetries: message.max_retries,
            delayMs: message.retry_delay_ms,
            errorStatus: message.error_status,
            error: message.error,
          },
        });
        return;
      case 'permission_denied':
        // Denials Claude Code decided itself (deny rules, mode); ours are reported already.
        this.report(
          this.toolNames.get(message.tool_use_id) ?? message.tool_name,
          undefined,
          message.tool_use_id,
          {
            allow: false,
            reason: message.decision_reason ?? message.message,
          },
        );
        return;
      case 'status':
        if (message.status === 'compacting')
          this.emit({ type: 'status', content: 'compacting' });
        return;
      case 'compact_boundary':
        this.emit({ type: 'status', content: 'compacted' });
        return;
      default:
        return;
    }
  }

  /** The context window of the model the main thread last used, from the result's per-model usage. */
  private contextWindow(message: SDKResultMessage): number | undefined {
    const usage = message.modelUsage ?? {};
    const own = this.lastContext?.model
      ? usage[this.lastContext.model]?.contextWindow
      : undefined;
    const windows = Object.values(usage)
      .map((entry) => entry.contextWindow)
      .filter((value) => typeof value === 'number' && value > 0);
    return own && own > 0
      ? own
      : windows.length
        ? Math.max(...windows)
        : undefined;
  }

  private onResult(message: SDKResultMessage): void {
    this.lastResult = message;
    this.sessionId = message.session_id;
    this.acknowledge(
      message.user_message_uuids ??
        (message.user_message_uuid ? [message.user_message_uuid] : []),
    );
    const costUsd = this.usage.record(
      message,
      this.lastContext?.model ?? this.model ?? this.session.model,
    );
    this.emit({
      type: 'status',
      content: 'turnCompleted',
      meta: {
        subtype: message.subtype,
        isError: message.is_error,
        numTurns: message.num_turns,
        durationMs: message.duration_ms,
        ...(costUsd !== undefined ? { costUsd } : {}),
        ...(message.terminal_reason
          ? { terminalReason: message.terminal_reason }
          : {}),
      },
    });
    this.emit({ type: 'usage', meta: { usage: this.usage.totals } });
    const size = this.contextWindow(message);
    if (this.lastContext && size)
      this.emit({
        type: 'status',
        content: 'context',
        meta: { context: { used: this.lastContext.used, size } },
      });

    // End the session once nothing more is queued: no steer awaiting the
    // agent and no further turn announced. Otherwise wait for the next result.
    const failed = message.subtype !== 'success' || message.is_error;
    if (
      failed ||
      (this.pendingSteers.size === 0 &&
        !(message.queued_turn_count && message.queued_turn_count > 0))
    ) {
      this.input.close();
    }
  }
}

export function createClaudeAdapter(
  options?: ClaudeAdapterOptions,
): ClaudeAdapter {
  return new ClaudeAdapter(options);
}
