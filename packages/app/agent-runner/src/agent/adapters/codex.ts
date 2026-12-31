/**
 * Codex adapter, built on `codex app-server` (JSON-RPC over stdio).
 *
 * - One app-server process per attempt, in its own process group. The run is a
 *   thread (`thread/start`, or `thread/resume` with `resumeSessionId`) and
 *   the prompt its first turn. The brief is passed as developer
 *   instructions, so the repository's AGENTS.md still applies.
 * - `steer()` appends input to the active turn with `turn/steer`. Input that
 *   cannot join the active turn (none is running yet, or it just ended) is
 *   started as the next turn; the run ends when a turn completes with
 *   nothing left to deliver.
 * - Permissions: none. The thread runs with approval policy `never` and the
 *   `dangerFullAccess` sandbox, and any approval request Codex still sends is
 *   accepted. The runner is not a security boundary: run it as a dedicated
 *   user, in a container or in a VM.
 * - `stop()` interrupts the turn, then ends the process group: within five
 *   seconds in all.
 */
import { StreamOutput } from './stream-output.ts';
import { programFingerprint } from './program-fingerprint.ts';
import { randomUUID } from 'node:crypto';
import { constants as fsConstants } from 'node:fs';
import { access } from 'node:fs/promises';
import path from 'node:path';

import { TOOL_EFFORTS } from '@nocobase/agent-protocol';
import {
  MAX_TOOL_MODELS,
  type ToolCapabilities,
} from '@nocobase/agent-protocol';
import { boundedModels } from './models.ts';
import {
  requireRecoverableSession,
  sessionUnavailable,
  recoveryEvent,
  recoveryPrompt,
} from './session-recovery.ts';
import { withDetectionEnvironment } from './detection.ts';
import { classifyCodexFailure } from './codex/classify.ts';
import { codexQuota } from './quota.ts';
import type { CodexFailureSignal } from './codex/classify.ts';
import { OPTED_OUT_NOTIFICATIONS } from './codex/protocol.ts';
import { detectExec } from './detect-exec.ts';
import type {
  InitializeResponse,
  PermissionsApprovalParams,
  SandboxPolicy,
  ThreadItem,
  ThreadResponse,
  ThreadTokenUsage,
  TokenUsageBreakdown,
  Turn,
  TurnError,
  UserTextInput,
} from './codex/protocol.ts';
import {
  RpcConnection,
  RpcError,
  RpcTimeoutError,
  spawnCodexProcess,
} from './codex/rpc.ts';
import type { CodexExit, CodexProcess, SpawnCodex } from './codex/rpc.ts';
import {
  Channel,
  capInput,
  capText,
  compareVersions,
  parseVersion,
  unwrapShell,
} from './codex/util.ts';
import type {
  AdapterEvent,
  AdapterHandle,
  AdapterResult,
  AdapterSession,
  AgentAdapter,
  RunnerFeature,
  ToolDetection,
  Usage,
} from './types.ts';

/**
 * Oldest Codex CLI the adapter drives (the app-server protocol it was
 * written and recorded against). Older installs are reported as not
 * installed.
 */
export const DEFAULT_MIN_CODEX_VERSION = '0.158.0';

const EFFORTS = new Set(TOOL_EFFORTS.codex);
const HANDSHAKE_TIMEOUT_MS = 30_000;
const HANDSHAKE_RETRIES = 1;
/** How long a stop waits for the interrupted turn before ending the process. */
const INTERRUPT_GRACE_MS = 1500;
/** Shutdown steps: stdin closed, then SIGTERM, then SIGKILL. */
const EXIT_WAIT_MS = 1000;
const TERM_WAIT_MS = 1500;
const STDERR_KEEP_LINES = 40;
const CLIENT_INFO = {
  name: 'nocobase_runner',
  title: 'NocoBase runner',
  version: '1',
};

interface ModelListPage {
  data: {
    model: string;
    supportedReasoningEfforts?: { reasoningEffort: string }[];
  }[];
  nextCursor?: string | null;
}

export interface ExecResult {
  code: number;
  stdout: string;
}

export type ExecFn = (
  file: string,
  args: string[],
  options?: { signal?: AbortSignal },
) => Promise<ExecResult>;

export interface CodexAdapterOptions {
  minVersion?: string;
  /** PATH searched for `codex`; defaults to the PATH of `env`. */
  searchPath?: string;
  /** What detection runs with (`detectionEnv`); the runner's own environment when absent. */
  env?: Record<string, string>;
  /** Runs a command for detection; replaceable in tests. */
  exec?: ExecFn;
  /** Starts the app-server; replaceable in tests. */
  spawn?: SpawnCodex;
  /** Deadline for each startup RPC response, including the first turn/start. */
  handshakeTimeoutMs?: number;
}

// ---------------------------------------------------------------------------
// Detection
// ---------------------------------------------------------------------------

async function findOnPath(
  name: string,
  searchPath: string,
): Promise<string | undefined> {
  for (const dir of searchPath.split(path.delimiter)) {
    if (!dir) continue;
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

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function textInput(text: string): UserTextInput {
  return { type: 'text', text, text_elements: [] };
}

function mcpResultText(
  item: Extract<ThreadItem, { type: 'mcpToolCall' }>,
): string {
  if (item.error) return item.error.message;
  return (item.result?.content ?? [])
    .map((block) => {
      const b = block as { type?: string; text?: string };
      return b?.type === 'text' ? (b.text ?? '') : `[${b?.type ?? 'content'}]`;
    })
    .join('\n');
}

// ---------------------------------------------------------------------------
// Adapter
// ---------------------------------------------------------------------------

export class CodexAdapter implements AgentAdapter {
  readonly kind = 'codex' as const;
  private readonly options: Required<
    Omit<CodexAdapterOptions, 'searchPath' | 'env'>
  > & {
    searchPath: string;
    env: NodeJS.ProcessEnv;
  };
  private readonly detectionEnv?: Record<string, string>;
  private detection?: Promise<ToolDetection>;

  constructor(options: CodexAdapterOptions = {}) {
    const env = options.env ?? process.env;
    this.detectionEnv = options.env;
    this.options = {
      minVersion: options.minVersion ?? DEFAULT_MIN_CODEX_VERSION,
      exec: options.exec ?? detectExec(options.env),
      spawn: options.spawn ?? spawnCodexProcess,
      handshakeTimeoutMs: options.handshakeTimeoutMs ?? HANDSHAKE_TIMEOUT_MS,
      searchPath: options.searchPath ?? env.PATH ?? '',
      env,
    };
  }

  private program(): Promise<string | undefined> {
    return findOnPath('codex', this.options.searchPath);
  }

  async fingerprint(): Promise<string> {
    return programFingerprint(await this.program());
  }

  features(): RunnerFeature[] {
    return ['steer'];
  }

  detect(signal?: AbortSignal): Promise<ToolDetection> {
    this.detection ??= this.runDetection(signal);
    return this.detection;
  }

  async detectModels(signal: AbortSignal): Promise<ToolCapabilities> {
    const detection = await this.detect(signal);
    if (!detection.path) return { modelsDetectionStatus: 'unsupported' };
    const binary = detection.path;
    return withDetectionEnvironment(
      signal,
      async (cwd, env) => {
        const proc = this.options.spawn({
          command: binary,
          args: [
            '-c',
            'allow_login_shell=false',
            'app-server',
            '--listen',
            'stdio://',
          ],
          cwd,
          env,
        });
        const rpc = new RpcConnection(proc, {
          notification() {},
          request: () => Promise.resolve({}),
        });
        const exited = new Promise<void>((resolve) => {
          proc.onExit(() => {
            rpc.close(new Error('Model detection failed'));
            resolve();
          });
        });
        const abort = () => {
          rpc.close(new Error('Model detection timed out'));
          proc.kill('SIGKILL');
        };
        signal.addEventListener('abort', abort, { once: true });
        if (signal.aborted) abort();
        let method = 'initialize';
        try {
          await rpc.request('initialize', {
            clientInfo: CLIENT_INFO,
            capabilities: { experimentalApi: false },
          });
          rpc.notify('initialized');
          method = 'model/list';
          const models: { id: unknown; efforts?: unknown[] }[] = [];
          let cursor: string | null = null;
          const cursors = new Set<string>();
          do {
            // https://github.com/openai/codex/tree/main/codex-rs/app-server-protocol
            const page: ModelListPage = await rpc.request<ModelListPage>(
              'model/list',
              { cursor, limit: 100, includeHidden: false },
            );
            if (!Array.isArray(page.data))
              return {
                modelsDetectionStatus: 'failed',
                modelsDetectionError: 'Invalid model listing response',
              };
            models.push(
              ...page.data.map((model) => ({
                id: model.model,
                efforts: model.supportedReasoningEfforts?.map(
                  (effort) => effort.reasoningEffort,
                ),
              })),
            );
            cursor = page.nextCursor ?? null;
            if (cursor && cursors.has(cursor))
              return {
                modelsDetectionStatus: 'failed',
                modelsDetectionError: 'Invalid model listing response',
              };
            if (cursor) cursors.add(cursor);
          } while (cursor && models.length < MAX_TOOL_MODELS);
          return {
            modelsDetectionStatus: 'detected',
            models: boundedModels(models),
          };
        } catch (error) {
          return error instanceof RpcError && error.code === -32601
            ? { modelsDetectionStatus: 'unsupported' }
            : {
                modelsDetectionStatus: 'failed',
                modelsDetectionError: signal.aborted
                  ? 'Model detection timed out'
                  : 'Model detection failed',
                modelsDetectionDetail:
                  error instanceof RpcError
                    ? `Codex ${method} returned RPC error ${error.code}`
                    : `Codex app-server did not complete ${method}`,
              };
        } finally {
          signal.removeEventListener('abort', abort);
          rpc.close(new Error('Model discovery finished'));
          proc.end();
          proc.kill('SIGKILL');
          await exited;
        }
      },
      this.detectionEnv,
    );
  }

  private async runDetection(signal?: AbortSignal): Promise<ToolDetection> {
    const { exec, minVersion, env } = this.options;
    const found = await this.program();
    if (!found) {
      return {
        installed: false,
        authenticated: Boolean(env.OPENAI_API_KEY || env.CODEX_API_KEY),
      };
    }
    const v = await exec(found, ['--version'], { signal });
    const version = v.code === 0 ? parseVersion(v.stdout) : undefined;
    // Exit status 0 means logged in (ChatGPT or API key).
    const auth = await exec(found, ['login', 'status'], { signal });
    const installed = Boolean(
      version && compareVersions(version, minVersion) >= 0,
    );
    return {
      installed,
      ...(version ? { version } : {}),
      path: found,
      authenticated: auth.code === 0,
    };
  }

  start(session: AdapterSession): AdapterHandle {
    return new CodexRun(
      session,
      () => this.detect(),
      this.options.spawn,
      this.options.handshakeTimeoutMs,
    ).handle();
  }
}

interface Steer {
  clientId: string;
  text: string;
  inputId?: string;
  /** The run's prompt, which is not reported as an input. */
  prompt?: boolean;
}

class CodexRun {
  private readonly events = new Channel<AdapterEvent>();
  private readonly session: AdapterSession;
  private readonly detect: () => Promise<ToolDetection>;
  private readonly spawn: SpawnCodex;
  private readonly handshakeTimeoutMs: number;
  private proc?: CodexProcess;
  private rpc?: RpcConnection;
  private exitInfo?: CodexExit;
  private exited?: Promise<CodexExit>;
  private readonly stderrLines: string[] = [];

  private threadId?: string;
  private model?: string;
  private activeTurnId?: string;
  private turnRunning = false;
  private lastTurn?: Turn;
  private lastError?: TurnError;
  private rateLimits: unknown;
  private turnSummary?: string;
  private summary?: string;

  /** Delivered to Codex, waiting for the agent to pick them up. */
  private readonly pendingSteers = new Map<string, Steer>();
  /** Not yet delivered; sent to the active turn or started as the next one. */
  private carry: Steer[] = [];
  private steersInFlight = 0;

  private readonly items = new Map<string, ThreadItem>();
  private earlyUsageTurnId?: string;
  private usageBaseline?: TokenUsageBreakdown;
  private usageTotal?: TokenUsageBreakdown;
  private context?: { used: number; size: number };

  private stopping = false;
  private interruptTimer?: NodeJS.Timeout;
  private finished = false;
  /** Set once the run is ending; no input is accepted after it. */
  private ending = false;
  private resolveEnded!: () => void;
  private readonly ended = new Promise<void>((resolve) => {
    this.resolveEnded = resolve;
  });
  private readonly done: Promise<AdapterResult>;

  constructor(
    session: AdapterSession,
    detect: () => Promise<ToolDetection>,
    spawn: SpawnCodex,
    handshakeTimeoutMs: number,
  ) {
    this.session = session;
    this.detect = detect;
    this.spawn = spawn;
    this.handshakeTimeoutMs = handshakeTimeoutMs;
    if (session.abort.aborted) this.stopping = true;
    session.abort.addEventListener('abort', () => void this.stop(), {
      once: true,
    });
    this.done = this.run();
  }

  private endRun(): void {
    this.ending = true;
    this.resolveEnded();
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

  // -- steering -------------------------------------------------------------

  private async steer(text: string, inputId?: string): Promise<boolean> {
    if (this.finished || this.stopping || this.ending) return false;
    const steer: Steer = { clientId: randomUUID(), text, inputId };
    if (!this.turnRunning || !this.activeTurnId || !this.rpc) {
      this.carry.push(steer);
      return true;
    }
    this.steersInFlight += 1;
    this.pendingSteers.set(steer.clientId, steer);
    try {
      await this.rpc.request('turn/steer', {
        threadId: this.threadId,
        input: [textInput(text)],
        clientUserMessageId: steer.clientId,
        expectedTurnId: this.activeTurnId,
      });
      return true;
    } catch {
      // The turn ended (or cannot be steered): deliver it as the next turn.
      this.pendingSteers.delete(steer.clientId);
      if (this.finished || this.stopping || this.ending) return false;
      this.carry.push(steer);
      return true;
    } finally {
      this.steersInFlight -= 1;
      this.afterTurn();
    }
  }

  /** Sends inputs that arrived before the turn had an id. */
  private flushCarry(): void {
    if (!this.activeTurnId || this.carry.length === 0) return;
    const queued = this.carry;
    this.carry = [];
    for (const steer of queued) void this.steer(steer.text, steer.inputId);
  }

  private acknowledge(clientId: string | null | undefined): void {
    if (!clientId) return;
    const steer = this.pendingSteers.get(clientId);
    if (!steer) return;
    this.pendingSteers.delete(clientId);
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

  /**
   * Decides what follows a finished turn, once no steer is in flight: the
   * next turn with the undelivered inputs, or the end of the run.
   */
  private afterTurn(): void {
    if (this.turnRunning || this.steersInFlight > 0 || this.finished) return;
    if (!this.lastTurn) return;
    if (this.stopping || this.lastTurn.status !== 'completed') {
      this.endRun();
      return;
    }
    // Inputs Codex accepted but the turn ended without: deliver them again.
    const next = [...this.pendingSteers.values(), ...this.carry];
    this.pendingSteers.clear();
    this.carry = [];
    if (next.length === 0) {
      this.endRun();
      return;
    }
    void this.startTurn(next).catch((error: unknown) => {
      this.lastError = {
        message: errorMessage(error),
        codexErrorInfo: null,
        additionalDetails: null,
      };
      this.lastTurn = undefined;
      this.endRun();
    });
  }

  private async startTurn(inputs: Steer[]): Promise<void> {
    const { session } = this;
    const first = inputs[0];
    for (const steer of inputs)
      if (!steer.prompt) this.pendingSteers.set(steer.clientId, steer);
    this.turnRunning = true;
    this.turnSummary = undefined;
    const effort = session.effort || undefined;
    const sandboxPolicy: SandboxPolicy = { type: 'dangerFullAccess' };
    const response = await this.rpc!.request<{ turn: Turn }>(
      'turn/start',
      {
        threadId: this.threadId,
        input: inputs.map((steer) => textInput(steer.text)),
        clientUserMessageId: first.clientId,
        approvalPolicy: 'never',
        sandboxPolicy,
        ...(this.session.outputBlocks ? { summary: 'auto' as const } : {}),
        ...(effort && EFFORTS.has(effort) ? { effort } : {}),
      },
      first.prompt ? this.handshakeTimeoutMs : undefined,
    );
    if (effort && EFFORTS.has(effort))
      this.emit({
        type: 'status',
        tool: 'codex',
        content: 'executionSettings',
        // turn/start does not return the resolved effort. Its request cannot stand in for a report.
        meta: { execution: { effort: null, source: 'codex.turn/start' } },
      });
    // The first input of a turn is its user message; the rest ride along.
    for (const steer of inputs.slice(1)) this.acknowledge(steer.clientId);
    if (this.turnRunning && !this.activeTurnId) {
      this.activeTurnId = response.turn.id;
      this.resolveEarlyUsage(response.turn.id);
      this.flushCarry();
    }
  }

  // -- stopping -------------------------------------------------------------

  private async stop(): Promise<void> {
    if (!this.finished && !this.stopping) {
      this.stopping = true;
      if (this.rpc && this.threadId && this.activeTurnId) {
        this.rpc
          .request('turn/interrupt', {
            threadId: this.threadId,
            turnId: this.activeTurnId,
          })
          .catch(() => {
            // The process may be gone already.
          });
        this.interruptTimer = setTimeout(
          () => this.endRun(),
          INTERRUPT_GRACE_MS,
        ).unref();
      } else {
        this.endRun();
      }
    }
    await this.done;
  }

  private async shutdown(force: boolean): Promise<void> {
    const proc = this.proc;
    const exited = this.exited;
    if (!proc || !exited) return;
    // Detach before signaling: this process exiting must not end a retry.
    this.proc = undefined;
    this.rpc?.close(new Error('Codex app-server stopped'));
    this.rpc = undefined;
    const wait = async (ms: number) => {
      let timer: NodeJS.Timeout | undefined;
      try {
        return await Promise.race([
          exited.then(() => true),
          new Promise<false>((resolve) => {
            timer = setTimeout(() => resolve(false), ms).unref();
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    };
    proc.end();
    if (force) {
      proc.kill('SIGKILL');
      await wait(EXIT_WAIT_MS);
      return;
    }
    if (!(await wait(EXIT_WAIT_MS))) {
      proc.kill('SIGTERM');
      if (!(await wait(TERM_WAIT_MS))) {
        proc.kill('SIGKILL');
        await wait(EXIT_WAIT_MS);
      }
    }
    // Commands the app-server started may outlive it in its group.
    proc.kill('SIGKILL');
  }

  // -- tool calls as reported ----------------------------------------------

  private commandInput(
    command: string,
    cwd: string | null | undefined,
  ): Record<string, unknown> {
    return { command: unwrapShell(command), ...(cwd ? { cwd } : {}) };
  }

  private changeList(itemId: string): { path: string; kind: string }[] {
    const item = this.items.get(itemId);
    if (item?.type !== 'fileChange' || !('changes' in item)) return [];
    return item.changes.map((change) => ({
      path: change.path,
      kind: change.kind.type,
    }));
  }

  // -- requests -------------------------------------------------------------

  /**
   * Codex runs with approval policy `never`, so it should not ask; whatever it still asks is accepted, except while the
   * run is stopping, which starts nothing new. Questions nobody can answer during a run are declined or left empty.
   */
  private readonly onRequest = async (
    method: string,
    params: unknown,
  ): Promise<unknown> => {
    switch (method) {
      case 'item/commandExecution/requestApproval':
      case 'item/fileChange/requestApproval':
        return { decision: this.stopping ? 'cancel' : 'accept' };
      case 'item/permissions/requestApproval': {
        const p = params as PermissionsApprovalParams;
        return { permissions: p.permissions ?? {}, scope: 'turn' };
      }
      case 'mcpServer/elicitation/request':
        return { action: 'decline', content: null, _meta: null };
      case 'item/tool/requestUserInput':
        // Nobody can answer during a run; the agent proceeds without answers.
        return { answers: {} };
      case 'execCommandApproval':
      case 'applyPatchApproval':
        return { decision: this.stopping ? 'abort' : 'approved' };
      default:
        throw new Error(`Unsupported request: ${method}`);
    }
  };

  // -- notifications --------------------------------------------------------

  private readonly onNotification = (method: string, params: unknown): void => {
    const p = (params ?? {}) as Record<string, unknown>;
    if (p.threadId && this.threadId && p.threadId !== this.threadId) return;
    switch (method) {
      case 'account/rateLimits/updated':
        this.rateLimits = p.rateLimits;
        this.emit({
          type: 'status',
          content: 'quota',
          meta: { quota: codexQuota(this.rateLimits) },
        });
        return;
      case 'turn/started': {
        const turn = p.turn as Turn;
        this.turnRunning = true;
        this.activeTurnId = turn.id;
        this.resolveEarlyUsage(turn.id);
        this.flushCarry();
        return;
      }
      case 'turn/completed':
        this.onTurnCompleted(p.turn as Turn);
        return;
      case 'turn/plan/updated': {
        // The plan the agent keeps for the turn (`update_plan`), reported the way ACP agents report theirs.
        const steps = Array.isArray(p.plan) ? (p.plan as unknown[]) : [];
        const plan = steps.flatMap((step) => {
          const { step: content, status } = (step ?? {}) as Record<
            string,
            unknown
          >;
          return typeof content === 'string'
            ? [
                {
                  content,
                  status:
                    status === 'completed'
                      ? 'completed'
                      : status === 'inProgress' || status === 'in_progress'
                        ? 'in_progress'
                        : 'pending',
                },
              ]
            : [];
        });
        this.emit({ type: 'status', content: 'plan', meta: { plan } });
        return;
      }
      case 'item/agentMessage/delta':
        if (!this.session.outputBlocks) return;
        this.streaming.delta(
          `${String(p.itemId)}:text`,
          'text',
          p.delta as string,
        );
        return;
      case 'item/reasoning/summaryTextDelta':
        if (!this.session.outputBlocks) return;
        this.streaming.delta(
          `${String(p.itemId)}:summary:${Number(p.summaryIndex)}`,
          'thinking',
          p.delta as string,
        );
        return;
      case 'item/started':
        this.onItemStarted(p.item as ThreadItem);
        return;
      case 'item/completed':
        this.onItemCompleted(p.item as ThreadItem);
        return;
      case 'thread/tokenUsage/updated': {
        const usage = p.tokenUsage as ThreadTokenUsage;
        // What the conversation holds now against the model's window, when Codex says how large that is.
        if (
          typeof usage.modelContextWindow === 'number' &&
          usage.modelContextWindow > 0
        )
          this.context = {
            used: usage.last.totalTokens,
            size: usage.modelContextWindow,
          };
        this.onUsage(usage.total, usage.last, p.turnId);
        return;
      }
      case 'error': {
        const error = p.error as TurnError;
        if (p.willRetry) {
          this.emit({
            type: 'status',
            content: 'retrying',
            meta: {
              message: error.message,
              ...(error.codexErrorInfo
                ? { codexErrorInfo: error.codexErrorInfo }
                : {}),
            },
          });
        } else {
          this.lastError = error;
        }
        return;
      }
      case 'thread/compacted':
        this.emit({ type: 'status', content: 'compacted' });
        return;
      case 'model/rerouted':
        this.emit({ type: 'status', content: 'modelRerouted', meta: p });
        return;
      default:
        return;
    }
  };

  // A resume can replay usage before turn/start resolves. Once the first turn
  // is identified, only a different turn's cumulative total is the baseline.
  private resolveEarlyUsage(turnId: string): void {
    if (this.earlyUsageTurnId && this.earlyUsageTurnId !== turnId) {
      this.usageBaseline = this.usageTotal;
      this.usageTotal = undefined;
    }
    this.earlyUsageTurnId = undefined;
  }

  private onTurnCompleted(turn: Turn): void {
    this.resolveEarlyUsage(turn.id);
    if (this.session.outputBlocks && turn.status === 'interrupted')
      this.streaming.end(true);
    this.lastTurn = turn;
    this.turnRunning = false;
    this.activeTurnId = undefined;
    if (turn.status === 'completed' && this.turnSummary !== undefined)
      this.summary = this.turnSummary;
    if (turn.error) this.lastError = turn.error;
    this.emit({
      type: 'status',
      content: 'turnCompleted',
      meta: {
        status: turn.status,
        ...(turn.durationMs != null ? { durationMs: turn.durationMs } : {}),
        ...(turn.error ? { error: turn.error.message } : {}),
      },
    });
    this.emit({ type: 'usage', meta: { usage: this.usage() } });
    if (this.context)
      this.emit({
        type: 'status',
        content: 'context',
        meta: { context: this.context },
      });
    this.afterTurn();
  }

  private onItemStarted(item: ThreadItem): void {
    this.items.set(item.id, item);
    switch (item.type) {
      case 'userMessage':
        if ('clientId' in item) this.acknowledge(item.clientId);
        return;
      case 'commandExecution':
        if ('command' in item)
          this.toolUse(
            'shell',
            this.commandInput(item.command, item.cwd),
            item.id,
          );
        return;
      case 'fileChange':
        this.toolUse('edit', { changes: this.changeList(item.id) }, item.id);
        return;
      case 'mcpToolCall':
        if ('server' in item)
          this.toolUse(
            `mcp__${item.server}__${item.tool}`,
            item.arguments,
            item.id,
          );
        return;
      case 'dynamicToolCall':
        if ('arguments' in item)
          this.toolUse(item.tool, item.arguments, item.id);
        return;
      case 'collabAgentToolCall':
        if ('prompt' in item)
          this.toolUse(`agent:${item.tool}`, { prompt: item.prompt }, item.id);
        return;
      case 'contextCompaction':
        this.emit({ type: 'status', content: 'compacting' });
        return;
      default:
        return;
    }
  }

  private onItemCompleted(item: ThreadItem): void {
    switch (item.type) {
      case 'userMessage':
        if ('clientId' in item) this.acknowledge(item.clientId);
        break;
      case 'agentMessage':
        if ('text' in item) {
          this.turnSummary = item.text;
          if (this.session.outputBlocks)
            this.streaming.complete(`${item.id}:text`, 'text', item.text);
          else this.text('text', item.text);
        }
        break;
      case 'reasoning':
        if (!this.session.outputBlocks) {
          if ('summary' in item) {
            const text = [...item.summary, ...item.content].join('\n\n');
            if (text) this.text('thinking', text);
          }
        } else {
          if ('summary' in item) {
            for (const [index, text] of item.summary.entries())
              this.streaming.complete(
                `${item.id}:summary:${index}`,
                'thinking',
                text,
              );
          }
          if ('content' in item && item.content.length)
            this.streaming.complete(
              `${item.id}:reasoning-content`,
              'thinking',
              item.content.join('\n\n'),
            );
        }
        break;
      case 'commandExecution':
        if ('command' in item) {
          this.toolResult('shell', item.aggregatedOutput ?? '', item.id, {
            isError: item.status !== 'completed' || (item.exitCode ?? 0) !== 0,
            status: item.status,
            ...(item.exitCode !== null ? { exitCode: item.exitCode } : {}),
          });
        }
        break;
      case 'fileChange':
        if ('changes' in item) {
          this.items.set(item.id, item);
          this.toolResult(
            'edit',
            item.changes.map((c) => `${c.kind.type} ${c.path}`).join('\n'),
            item.id,
            { isError: item.status !== 'completed', status: item.status },
          );
        }
        break;
      case 'mcpToolCall':
        if ('server' in item)
          this.toolResult(
            `mcp__${item.server}__${item.tool}`,
            mcpResultText(item),
            item.id,
            {
              isError: item.status !== 'completed' || item.error !== null,
            },
          );
        break;
      case 'dynamicToolCall':
        if ('arguments' in item)
          this.toolResult(
            item.tool,
            JSON.stringify(item.contentItems ?? []),
            item.id,
            {
              isError: item.success === false,
            },
          );
        break;
      case 'collabAgentToolCall':
        if ('prompt' in item)
          this.toolResult(`agent:${item.tool}`, item.status, item.id, {
            isError: item.status === 'failed',
          });
        break;
      case 'webSearch':
        if ('query' in item) {
          this.toolUse('webSearch', { query: item.query }, item.id);
          this.toolResult('webSearch', '', item.id, { isError: false });
        }
        break;
      case 'imageView':
        if ('path' in item) {
          this.toolUse('viewImage', { path: item.path }, item.id);
          this.toolResult('viewImage', '', item.id, { isError: false });
        }
        break;
      default:
        break;
    }
    this.items.delete(item.id);
  }

  private text(type: 'text' | 'thinking', content: string): void {
    const capped = capText(content);
    this.emit({
      type,
      content: capped.text,
      ...(capped.truncated ? { meta: { truncated: true } } : {}),
    });
  }

  private toolUse(tool: string, input: unknown, id: string): void {
    const capped = capInput(input);
    this.emit({
      type: 'toolUse',
      tool,
      input: capped.input,
      meta: { toolUseId: id, ...(capped.truncated ? { truncated: true } : {}) },
    });
  }

  private toolResult(
    tool: string,
    output: string,
    id: string,
    meta: Record<string, unknown>,
  ): void {
    const capped = capText(output);
    this.emit({
      type: 'toolResult',
      tool,
      output: capped.text,
      meta: {
        toolUseId: id,
        ...meta,
        ...(capped.truncated ? { truncated: true } : {}),
      },
    });
  }

  // -- usage ----------------------------------------------------------------

  /**
   * Thread usage is cumulative over the thread's life, so a resumed thread
   * also carries earlier runs: the total before this run's first model call
   * is the baseline.
   */
  private onUsage(
    total: TokenUsageBreakdown,
    last: TokenUsageBreakdown,
    turnId: unknown,
  ): void {
    if (
      this.session.resumeSessionId &&
      !this.lastTurn &&
      typeof turnId === 'string'
    ) {
      if (this.activeTurnId && turnId !== this.activeTurnId) {
        if (!this.usageTotal) this.usageBaseline = total;
        return;
      }
      if (!this.activeTurnId) this.earlyUsageTurnId = turnId;
    }
    this.usageBaseline ??= {
      totalTokens: total.totalTokens - last.totalTokens,
      inputTokens: total.inputTokens - last.inputTokens,
      cachedInputTokens: total.cachedInputTokens - last.cachedInputTokens,
      cacheWriteInputTokens:
        (total.cacheWriteInputTokens ?? 0) - (last.cacheWriteInputTokens ?? 0),
      outputTokens: total.outputTokens - last.outputTokens,
      reasoningOutputTokens:
        total.reasoningOutputTokens - last.reasoningOutputTokens,
    };
    this.usageTotal = total;
  }

  private usage(): Usage[] {
    if (this.earlyUsageTurnId && !this.lastTurn) return [];
    const total = this.usageTotal;
    const base = this.usageBaseline;
    if (!total || !base) return [];
    const input = total.inputTokens - base.inputTokens;
    const cached = total.cachedInputTokens - base.cachedInputTokens;
    const cacheWrite =
      (total.cacheWriteInputTokens ?? 0) - (base.cacheWriteInputTokens ?? 0);
    return [
      {
        tool: 'codex',
        ...(this.model ? { model: this.model } : {}),
        // OpenAI counts cached input and cache writes inside input tokens; Usage keeps them apart. Its output tokens
        // already include the reasoning tokens.
        inputTokens: Math.max(0, input - cached - Math.max(0, cacheWrite)),
        outputTokens: total.outputTokens - base.outputTokens,
        cacheReadTokens: cached,
        ...(cacheWrite > 0 ? { cacheWriteTokens: cacheWrite } : {}),
        reasoningTokens:
          total.reasoningOutputTokens - base.reasoningOutputTokens,
      },
    ];
  }

  // -- the run --------------------------------------------------------------

  private async run(): Promise<AdapterResult> {
    let thrown: unknown;
    let processFailed = false;
    try {
      if (this.stopping) throw new Error('aborted before start');
      const detection = await this.detect();
      if (!detection.installed) {
        processFailed = true;
        throw new Error(
          detection.version
            ? `Codex ${detection.version} is older than the oldest supported version`
            : 'Codex is not installed (codex executable not found)',
        );
      }
      for (let attempt = 0; !this.stopping; attempt++) {
        try {
          await Promise.race([
            this.connect(detection.path ?? 'codex'),
            this.ended,
          ]);
          break;
        } catch (error) {
          // Once the prompt was sent, a missing reply cannot rule out side effects.
          if (
            !(error instanceof RpcTimeoutError) ||
            this.threadId ||
            attempt >= HANDSHAKE_RETRIES
          )
            throw error;
          await this.shutdown(true);
          if (this.stopping) break;
          this.stderrLines.length = 0;
          this.emit({
            type: 'status',
            tool: 'codex',
            content: 'retrying',
            meta: { message: error.message },
          });
        }
      }
      await this.ended;
    } catch (error) {
      thrown = error;
    } finally {
      this.finished = true;
      clearTimeout(this.interruptTimer);
      if (this.exitInfo && !this.stopping && !this.lastTurnEnded())
        processFailed = true;
      await this.shutdown(
        thrown instanceof RpcTimeoutError ||
          (this.stopping && !this.activeTurnId && !this.lastTurn),
      );
    }
    const result =
      sessionUnavailable(thrown) ?? this.outcome(thrown, processFailed);
    if (this.session.outputBlocks) this.streaming.end();
    if (result.error)
      this.emit({
        type: 'error',
        content: result.error.message,
        meta: { reason: result.error.reason },
      });
    this.events.close();
    return result;
  }

  private lastTurnEnded(): boolean {
    return Boolean(this.lastTurn && !this.turnRunning);
  }

  /**
   * The run's skills folder as an extra skills root of this app-server process (`skills/extraRoots/set`, not persisted;
   * https://learn.chatgpt.com/docs/app-server). A Codex without the method still finds the skills through the folder
   * the system prompt names, so a refusal is reported and the run goes on.
   */
  private async registerSkills(
    rpc: RpcConnection,
    skillsDir: string,
  ): Promise<void> {
    try {
      await rpc.request(
        'skills/extraRoots/set',
        { extraRoots: [skillsDir] },
        this.handshakeTimeoutMs,
      );
    } catch (error) {
      if (!(error instanceof RpcError)) throw error;
      this.emit({
        type: 'status',
        content: 'skillsNotRegistered',
        meta: {
          reason: error.message,
        },
      });
    }
  }

  private async connect(command: string): Promise<void> {
    const { session } = this;
    const proc = this.spawn({
      command,
      // A login shell would run the system profile (macOS `path_helper`), which puts system directories ahead of the
      // run's PATH: the agent's commands could then find another node than the runner's, or miss the app CLI shim.
      args: [
        '-c',
        'allow_login_shell=false',
        'app-server',
        '--listen',
        'stdio://',
      ],
      cwd: session.workDir,
      env: { ...session.env },
    });
    this.proc = proc;
    this.exited = new Promise((resolve) => proc.onExit(resolve));
    proc.onStderr((line) => {
      if (this.proc !== proc) return;
      this.stderrLines.push(line);
      this.stderrLines.splice(
        0,
        Math.max(0, this.stderrLines.length - STDERR_KEEP_LINES),
      );
    });
    void this.exited.then((exit) => {
      if (this.proc !== proc) return;
      this.exitInfo = exit;
      this.rpc?.close(this.exitError(exit));
      this.endRun();
    });
    const rpc = new RpcConnection(proc, {
      notification: this.onNotification,
      request: this.onRequest,
    });
    this.rpc = rpc;

    await rpc.request<InitializeResponse>(
      'initialize',
      {
        clientInfo: CLIENT_INFO,
        capabilities: {
          experimentalApi: false,
          requestAttestation: false,
          optOutNotificationMethods: session.outputBlocks
            ? OPTED_OUT_NOTIFICATIONS
            : [
                ...OPTED_OUT_NOTIFICATIONS,
                'item/agentMessage/delta',
                'item/reasoning/summaryTextDelta',
              ],
        },
      },
      this.handshakeTimeoutMs,
    );
    rpc.notify('initialized');
    if (session.skills) await this.registerSkills(rpc, session.skills.dir);
    const threadParams = {
      cwd: session.workDir,
      approvalPolicy: 'never',
      sandbox: 'danger-full-access',
      developerInstructions: session.systemPrompt,
      ...(session.model ? { model: session.model } : {}),
    };
    let recovered = false;
    let thread: ThreadResponse | undefined;
    if (this.stopping) return;
    if (session.resumeSessionId) {
      try {
        thread = await rpc.request<ThreadResponse>(
          'thread/resume',
          {
            threadId: session.resumeSessionId,
            ...threadParams,
            excludeTurns: true,
          },
          this.handshakeTimeoutMs,
        );
      } catch (error) {
        if (
          !(error instanceof RpcError) ||
          !/no rollout found for thread id/i.test(error.message) ||
          this.stopping
        )
          throw error;
        requireRecoverableSession(session);
        recovered = true;
        this.emit(recoveryEvent('codex'));
      }
    }
    if (this.stopping) return;
    thread ??= await rpc.request<ThreadResponse>(
      'thread/start',
      {
        ...threadParams,
        serviceName: 'nocobase-runner',
      },
      this.handshakeTimeoutMs,
    );
    this.threadId = thread.thread.id;
    this.model = thread.model;
    this.emit({
      type: 'status',
      content: 'started',
      meta: {
        sessionId: thread.thread.id,
        model: thread.model,
        ...(thread.reasoningEffort ? { effort: thread.reasoningEffort } : {}),
        execution: {
          effort: thread.reasoningEffort ?? null,
          source:
            session.resumeSessionId && !recovered
              ? 'codex.thread/resume'
              : 'codex.thread/start',
        },
        ...(session.resumeSessionId ? { resumed: !recovered } : {}),
        ...(recovered ? { sessionRecovery: true } : {}),
      },
      tool: 'codex',
    });
    if (this.stopping) return;
    const prompt: Steer = {
      clientId: randomUUID(),
      text: recovered
        ? recoveryPrompt(session.prompt, session.recoveryContext)
        : session.prompt,
      prompt: true,
    };
    const early = this.carry;
    this.carry = [];
    await this.startTurn([prompt, ...early]);
  }

  private exitError(exit: CodexExit): Error {
    if (exit.error) return exit.error;
    const stderr = this.stderrLines.slice(-5).join('\n');
    return new Error(
      `codex app-server exited (${exit.signal ? `signal ${exit.signal}` : `code ${exit.code}`})${stderr ? `: ${stderr}` : ''}`,
    );
  }

  private outcome(thrown: unknown, processFailed: boolean): AdapterResult {
    const base = {
      usage: this.usage(),
      ...(this.threadId ? { sessionId: this.threadId } : {}),
    };
    if (this.stopping) {
      return {
        ...base,
        exit: 'aborted',
        error: { reason: 'cancelled', message: 'Stopped by the runner' },
      };
    }
    if (thrown instanceof RpcTimeoutError)
      return {
        ...base,
        exit: 'error',
        error: { reason: 'toolProcess', message: thrown.message },
      };
    const turn = this.lastTurn;
    if (
      thrown === undefined &&
      turn?.status === 'completed' &&
      !this.turnRunning
    ) {
      return {
        ...base,
        exit: 'completed',
        ...(this.summary !== undefined ? { summary: this.summary } : {}),
      };
    }
    const signal: CodexFailureSignal = { processFailed };
    if (thrown !== undefined) {
      const stderr = this.stderrLines.slice(-5).join('\n');
      signal.message = [errorMessage(thrown), stderr]
        .filter(Boolean)
        .join('; ');
      signal.codexErrorInfo = this.lastError?.codexErrorInfo;
    } else if (turn && turn.status !== 'completed' && !this.turnRunning) {
      const error = turn.error ?? this.lastError;
      signal.message =
        error?.message ??
        (turn.status === 'interrupted'
          ? 'The Codex turn was interrupted'
          : 'The Codex turn failed');
      signal.codexErrorInfo = error?.codexErrorInfo;
    } else {
      signal.processFailed = true;
      signal.message = this.exitInfo
        ? this.exitError(this.exitInfo).message
        : 'codex app-server ended without completing the turn';
      signal.codexErrorInfo = this.lastError?.codexErrorInfo;
      if (this.lastError)
        signal.message = `${this.lastError.message}; ${signal.message}`;
    }
    const info = signal.codexErrorInfo;
    const key =
      typeof info === 'string' ? info : info ? Object.keys(info)[0] : undefined;
    if (key === 'usageLimitExceeded')
      this.emit({
        type: 'status',
        content: 'quota',
        meta: { quota: codexQuota(this.rateLimits, true, info) },
      });
    return { ...base, exit: 'error', error: classifyCodexFailure(signal) };
  }
}

export function createCodexAdapter(
  options?: CodexAdapterOptions,
): CodexAdapter {
  return new CodexAdapter(options);
}
