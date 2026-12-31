import {
  protectUpgradeWorkspace,
  registerWorkspaceUse,
  waitForWorkspaceCleanup,
} from './workspace-use.ts';
import { taskWorkDir } from './checkout.ts';
import { removeEmptyStderr } from '../lib/home.ts';
import { cleanupRunTemp } from './run-temp.ts';
import { finalizeRunWorktrees } from './run-worktrees.ts';
// Runs each claimed run in its own worker process and keeps a record of it on disk.
//
// A worker is spawned detached, so it leads a new process group. Stopping a run signals the whole group: SIGTERM, then
// SIGKILL after 5 s. Not everything the agent's tool starts stays in that group (Codex, OpenCode, and the shells and
// servers a tool starts may each lead a group of their own), so while a worker runs the supervisor notes every process
// group below it (process-tree.ts). Every process the worker's tool starts also carries the run's process tag in its
// environment, recorded with the run, which still finds what left both the tree and its group before anyone looked.
// When a worker exits, whatever it left in its group, in those groups and under its tag is killed.
//
// The record `<runsDir>/<runId>.json` exists from the spawn until the worker has reported the run's end. A record whose
// worker is gone, or whose worker outlived its daemon, is an orphan: on start the daemon kills the worker's group,
// replays its event spool, reports the run as failed with `leaseExpired` to the application it came from, and deletes
// its credentials file.
import { constants, openSync, closeSync, mkdirSync } from 'node:fs';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';

import {
  readJson,
  runLogPath,
  runRawLogPath,
  safeName,
  writeJsonAtomic,
  type RunnerPaths,
} from '../lib/home.ts';
import { delay, ApiError, type ApiClient } from '../lib/http.ts';
import {
  RUNNER_ROUTES,
  routePath,
  type AgentTool,
  type JobPayload,
  type RunPayload,
} from '../protocol/index.ts';
import { deleteRunCredentials } from '../agent/credentials.ts';
import { CANCEL_UPLOAD_MS, EventSpool, spoolPaths } from './events.ts';
import { LOST_CODES } from './lease.ts';
import {
  groupsBelow,
  killLeftovers,
  killTagged,
  listProcesses,
  newProcessTag,
  PROCESS_TAG_ENV,
} from './process-tree.ts';

export interface RunRecord {
  /** The run's id; for a job, `jobRecordKey(jobId)`. */
  runId: string;
  /** Set for a job (job-worker.ts); a run's record has none. */
  kind?: 'job';
  conversation?: boolean;
  jobId?: string;
  /** A job's command runs in a process group of its own: stopped with the worker's. */
  commandPgid?: number;
  /** The tag in the environment of every process the run starts (process-tree.ts): what carries it is killed with it. */
  processTag?: string;
  /** The registration (`apps/<key>.json`) the run was claimed through. */
  appKey: string;
  attempt: number;
  /** The first event `seq` of this attempt (`RunPayload.run.firstSeq`). */
  firstSeq: number;
  pid: number;
  startedAt: string;
  workDir?: string;
  privateDir?: string;
  /** The run's CLI credentials file, once written. */
  credentialsFile?: string;
  /** `spawned`, the name of the preparation step under way (prepare/index.ts), `running` or `reporting`. */
  phase: 'spawned' | 'running' | 'reporting' | (string & {});
  /** Set while the worker saves and removes its worktrees: shutdown waits rather than kill it halfway. */
  finalizing?: boolean;
  log: string;
}

export interface Timings {
  /** Initial delay before a standalone launcher retries a failed daemon. */
  launcherRetryBaseMs?: number;
  heartbeatIntervalMs?: number;
  pollTimeoutMs?: number;
  /** Maximum backoff for consecutive near-instant empty long polls. */
  pollFallbackMs?: number;
  /** With several applications, how long a round of claims that found no work waits before the next. */
  rotationIntervalMs?: number;
  leaseIntervalMs?: number;
  statusIntervalMs?: number;
  eventFlushMs?: number;
  /** How long a worker keeps retrying to deliver events and its final report. */
  reportTimeoutMs?: number;
  /** After a cancel reaches the daemon, how long the worker has to stop on its own. */
  cancelGraceMs?: number;
  /** SIGTERM to SIGKILL. */
  killGraceMs?: number;
  /** How often the daemon checks whether working directories are due for collection. */
  gcTickMs?: number;
  /** How often working directories are collected, unless an application asks for sooner. */
  collectIntervalMs?: number;
  /** How often the process groups below each worker are noted. */
  processScanMs?: number;
  /** Override the production cleanup wait in tests that drive the full claim path. */
  workspaceCleanupWaitMs?: number;
}

/** What a worker reads from its stdin: a run, or a job (`kind: 'job'`). */
export type WorkerJob = { gzipRequests?: boolean } & (
  | {
      kind?: 'run';
      appKey: string;
      payload: RunPayload;
      timings: Timings;
      toolVersion?: string;
    }
  | { kind: 'job'; appKey: string; payload: JobPayload; timings: Timings }
);

/** The name of a job's record, spool and log on the runner: apart from run records. */
export function jobRecordKey(jobId: string): string {
  return `job-${jobId}`;
}

export function recordPath(paths: RunnerPaths, runId: string): string {
  return path.join(paths.runsDir, `${safeName(runId)}.json`);
}

export async function writeRecord(
  paths: RunnerPaths,
  record: RunRecord,
): Promise<void> {
  await writeJsonAtomic(recordPath(paths, record.runId), record);
}

export async function readRecords(paths: RunnerPaths): Promise<RunRecord[]> {
  const entries = await readdir(paths.runsDir).catch(() => [] as string[]);
  const records: RunRecord[] = [];
  for (const entry of entries) {
    if (!entry.endsWith('.json')) continue;
    const record = await readJson<RunRecord>(
      path.join(paths.runsDir, entry),
    ).catch(() => undefined);
    if (record?.runId !== undefined) records.push(record);
  }
  return records;
}

export async function removeRecord(
  paths: RunnerPaths,
  runId: string,
): Promise<void> {
  await rm(recordPath(paths, runId), { force: true });
}

// ---------------------------------------------------------------------------------------------------------------
// Processes

export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

export function groupAlive(pgid: number): boolean {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

function signalGroup(pgid: number, signal: NodeJS.Signals): void {
  try {
    process.kill(-pgid, signal);
  } catch {
    // Already gone.
  }
}

/**
 * SIGTERM to the group, SIGKILL after `graceMs` if anything in it is left; with no grace, SIGKILL only. Resolves once
 * the group is gone.
 */
export async function killGroup(pgid: number, graceMs = 5_000): Promise<void> {
  if (!groupAlive(pgid)) return;
  if (graceMs > 0) signalGroup(pgid, 'SIGTERM');
  const deadline = Date.now() + graceMs;
  while (groupAlive(pgid) && Date.now() < deadline) await delay(100);
  if (!groupAlive(pgid)) return;
  signalGroup(pgid, 'SIGKILL');
  const hardDeadline = Date.now() + 5_000;
  while (groupAlive(pgid) && Date.now() < hardDeadline) await delay(50);
}

/** The marker on a worker's command line, which tells it apart from an unrelated process that reused its pid. */
export function workerMarker(runId: string): string {
  return `--nocobase-runner-run=${runId}`;
}

export function isOurWorker(pid: number, runId: string): boolean {
  try {
    const command = execFileSync('ps', ['-o', 'command=', '-p', String(pid)], {
      encoding: 'utf8',
    });
    return command.includes(workerMarker(runId));
  } catch {
    return false;
  }
}

/** The worker script, with the resolve hooks the command itself runs with (this package's bin/source-hooks.js). */
export function workerEntry(): string[] {
  const extension = import.meta.filename.endsWith('.ts') ? 'ts' : 'js';
  return [
    '--import',
    path.resolve(import.meta.dirname, '../../bin/source-hooks.js'),
    path.join(import.meta.dirname, `worker-main.${extension}`),
  ];
}

// ---------------------------------------------------------------------------------------------------------------
// The supervisor

/** How many runs' process tags a supervisor keeps to sweep again when it stops. */
const MAX_TAGS = 1_000;

export interface SupervisedRun {
  /** Shutdown must not interrupt this worker while it removes its disposable checkout. */
  readOnly?: boolean;
  /** The record key: the run's id, or `jobRecordKey(jobId)`. */
  runId: string;
  /** Set for a job. */
  jobId?: string;
  /** The coding tool a run runs with; none for a job, or for a run recovered from an earlier daemon. */
  tool?: AgentTool;
  appKey: string;
  pid: number;
  startedAt: string;
  child: ChildProcess;
  exited: Promise<void>;
  cancelSeenAt?: number;
  upgradeInterrupted?: boolean;
  /** The process groups seen below the worker, besides its own: stopped when it exits. */
  groups: Set<number>;
}

export interface SupervisorOptions {
  paths: RunnerPaths;
  /** The client of a registration, by its key. */
  clientFor: (appKey: string) => ApiClient | undefined;
  timings: Timings;
  log: (message: string) => void;
  /** Called when a worker exits and its slot is free again. */
  onExit?: (runId: string) => void;
}

function runDirectories(
  paths: RunnerPaths,
  appKey: string,
  payload: RunPayload,
): string[] {
  return [
    taskWorkDir(paths, appKey, payload.workspace.key ?? payload.subject.key),
    ...payload.workspace.dirs
      .filter((dir) => dir.kind === 'directory')
      .map((dir) => path.resolve(dir.path)),
  ];
}

export class Supervisor {
  private readonly options: SupervisorOptions;
  readonly runs: Map<string, SupervisedRun> = new Map();
  /** The process tags of the runs it started, the latest `MAX_TAGS`: swept once more when it stops. */
  private readonly tags = new Set<string>();
  private scanTimer: NodeJS.Timeout | undefined;

  constructor(options: SupervisorOptions) {
    this.options = options;
  }

  /** Notes the process groups below every worker now. */
  async scanGroups(): Promise<void> {
    if (this.runs.size === 0) return;
    const processes = await listProcesses();
    for (const run of this.runs.values())
      for (const group of groupsBelow(run.pid, processes))
        run.groups.add(group);
  }

  private watchGroups(): void {
    if (this.scanTimer !== undefined) return;
    this.scanTimer = setInterval(() => {
      if (this.runs.size === 0) {
        clearInterval(this.scanTimer);
        this.scanTimer = undefined;
        return;
      }
      void this.scanGroups();
    }, this.options.timings.processScanMs ?? 5_000);
    this.scanTimer.unref();
  }

  get size(): number {
    return this.runs.size;
  }

  async spawn(
    appKey: string,
    payload: RunPayload,
    toolVersion?: string,
  ): Promise<SupervisedRun> {
    const dirs = runDirectories(this.options.paths, appKey, payload);
    const releases: (() => Promise<void>)[] = [];
    try {
      for (const dir of dirs) {
        releases.push(
          await registerWorkspaceUse(this.options.paths, dir, payload.run.id),
        );
        await waitForWorkspaceCleanup(dir, {
          timeoutMs: this.options.timings.workspaceCleanupWaitMs,
        });
      }
      const supervised = await this.start(
        {
          runId: payload.run.id,
          appKey,
          attempt: payload.run.attempt,
          firstSeq: payload.run.firstSeq,
        },
        {
          appKey,
          payload,
          timings: this.options.timings,
          ...(toolVersion === undefined ? {} : { toolVersion }),
        },
      );
      supervised.tool = payload.tool.kind;
      void supervised.exited
        // oxlint-disable-next-line typescript/no-misused-promises -- Promise.finally waits for the cleanup promise.
        .finally(() => Promise.all(releases.map((release) => release())))
        .catch((error: unknown) => this.options.log(String(error)));
      return supervised;
    } catch (error) {
      await Promise.all(releases.map((release) => release()));
      throw error;
    }
  }

  /** How many runs of `tool` it supervises now. */
  heldOf(tool: AgentTool): number {
    let count = 0;
    for (const run of this.runs.values()) if (run.tool === tool) count += 1;
    return count;
  }

  /** Runs a claimed job in a worker of its own, like a run. */
  spawnJob(appKey: string, payload: JobPayload): Promise<SupervisedRun> {
    return this.start(
      {
        runId: jobRecordKey(payload.job.id),
        kind: 'job',
        jobId: payload.job.id,
        appKey,
        attempt: payload.job.attempt,
        firstSeq: payload.job.firstSeq,
      },
      { kind: 'job', appKey, payload, timings: this.options.timings },
    );
  }

  private async start(
    record: Pick<
      RunRecord,
      'runId' | 'kind' | 'jobId' | 'appKey' | 'attempt' | 'firstSeq'
    >,
    job: WorkerJob,
  ): Promise<SupervisedRun> {
    const { paths, log } = this.options;
    const { runId, appKey } = record;
    const noun = record.kind === 'job' ? 'job' : 'run';
    const label = record.jobId ?? runId;
    const logFile = runLogPath(paths, runId);
    const processTag = newProcessTag();
    this.tags.add(processTag);
    if (this.tags.size > MAX_TAGS)
      this.tags.delete(this.tags.values().next().value!);
    const rawFile = runRawLogPath(paths, runId);
    mkdirSync(path.dirname(rawFile), { recursive: true, mode: 0o700 });
    const raw = openSync(
      rawFile,
      constants.O_CREAT |
        constants.O_APPEND |
        constants.O_WRONLY |
        constants.O_NOFOLLOW,
      0o600,
    );
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(process.execPath, [...workerEntry(), workerMarker(runId)], {
        detached: true,
        stdio: ['pipe', raw, raw],
        env: {
          ...process.env,
          NOCOBASE_RUNNER_HOME: paths.home,
          NOCOBASE_RUNNER_LOG_ID: runId,
          NOCOBASE_RUNNER_WORK_ROOT: paths.workRoot,
          // The worker hands it to the tool's environment (env.ts).
          [PROCESS_TAG_ENV]: processTag,
        },
      });
    } finally {
      closeSync(raw);
    }
    const pid = child.pid;
    if (pid === undefined)
      throw new Error(`Could not start a worker for ${noun} ${label}`);
    const startedAt = new Date().toISOString();
    // The record exists before the worker reads its job, so it can never finish before it is recorded.
    await writeRecord(paths, {
      ...record,
      ...(job.kind !== 'job' && job.payload.outputBlocks
        ? { conversation: true }
        : {}),
      pid,
      startedAt,
      processTag,
      phase: 'spawned',
      log: logFile,
    });
    // A worker can outlive this daemon. Its own PID protects startup even before its preparation steps run.
    const startupUses: (() => Promise<void>)[] = [];
    try {
      if (job.kind !== 'job')
        for (const dir of runDirectories(paths, appKey, job.payload))
          startupUses.push(await registerWorkspaceUse(paths, dir, runId, pid));
    } catch (error) {
      child.stdin?.destroy();
      await killGroup(pid, 0);
      await Promise.all(startupUses.map((release) => release()));
      throw error;
    }
    const exited = new Promise<void>((resolve) => {
      child.on('exit', (code, signal) => {
        log(`${noun} ${label}: worker ${pid} exited (${signal ?? code})`);
        // Whatever the worker left in its group, in the groups seen below it and under its tag goes with it.
        const groups = this.runs.get(runId)?.groups ?? new Set<number>();
        void Promise.all([
          killGroup(pid, 0),
          killLeftovers(pid, { groups, graceMs: 0, below: false }).then(
            ({ groups: left }) => {
              if (left > 0)
                log(
                  `${noun} ${label}: killed ${left} process group(s) the worker left behind`,
                );
            },
          ),
        ])
          .then(() => killTagged([processTag]))
          .then((left) => {
            if (left > 0)
              log(
                `${noun} ${label}: killed ${left} process(es) the run left behind`,
              );
          })
          // oxlint-disable-next-line typescript/no-misused-promises -- Promise.finally waits for the cleanup promise.
          .finally(async () => {
            if (code === 0 && signal === null)
              await removeEmptyStderr(rawFile).catch((error: unknown) =>
                log('Empty crash log cleanup failed: ' + String(error)),
              );
            const cancelled = this.runs.get(runId)?.cancelSeenAt !== undefined;
            const upgrade = this.runs.get(runId)?.upgradeInterrupted === true;
            await this.afterExit(runId, cancelled, upgrade);
            await Promise.all(startupUses.map((release) => release()));
            this.runs.delete(runId);
            this.options.onExit?.(runId);
            resolve();
          });
      });
    });
    child.stdin?.on('error', () => undefined);
    const gzipRequests = this.options.clientFor(appKey)?.gzipRequests === true;
    child.stdin?.end(
      JSON.stringify({ ...job, gzipRequests } satisfies WorkerJob),
    );
    const supervised: SupervisedRun = {
      readOnly: job.kind !== 'job' && job.payload.workspace.readOnly === true,
      runId,
      ...(record.jobId === undefined ? {} : { jobId: record.jobId }),
      appKey,
      pid,
      startedAt,
      child,
      exited,
      groups: new Set(),
    };
    this.runs.set(runId, supervised);
    this.watchGroups();
    log(`${noun} ${label}: worker ${pid} started`);
    return supervised;
  }

  /**
   * A worker that exits without having reported its run is handled like an orphan; one killed after a cancel has its
   * cancel acknowledged instead.
   */
  private async afterExit(
    runId: string,
    cancelled: boolean,
    upgrade: boolean,
  ): Promise<void> {
    const record = await readJson<RunRecord>(
      recordPath(this.options.paths, runId),
    ).catch(() => undefined);
    if (record === undefined) return;
    const noun = record.kind === 'job' ? 'job' : 'run';
    await recoverRun(record, {
      ...this.options,
      reason: upgrade
        ? 'runnerUpgrade'
        : cancelled
          ? 'cancelled'
          : 'leaseExpired',
      detail: upgrade
        ? 'The runner interrupted this attempt to install an update; the supervisor stopped the worker and preserved local work.'
        : cancelled
          ? `The ${noun} worker did not stop after the cancel and was killed.`
          : `The ${noun} worker exited without reporting the ${noun}.`,
    });
  }

  /**
   * The server asked to cancel: wake the worker so it notices now, and kill its group if it has not stopped on its own
   * after the grace period.
   */
  async enforceCancel(runId: string, upgrade: boolean = false): Promise<void> {
    const run = this.runs.get(runId);
    if (run === undefined || run.cancelSeenAt !== undefined) return;
    // The upgrade signal must not reach a worker before it installs its handlers.
    if (upgrade) {
      while (
        this.runs.has(runId) &&
        (
          await readJson<RunRecord>(
            recordPath(this.options.paths, runId),
          ).catch(() => undefined)
        )?.phase === 'spawned'
      )
        await delay(20);
      if (!this.runs.has(runId) || run.cancelSeenAt !== undefined) return;
    }
    run.cancelSeenAt = Date.now();
    run.upgradeInterrupted = upgrade;
    try {
      process.kill(run.pid, upgrade ? 'SIGUSR1' : 'SIGUSR2');
    } catch {
      return;
    }
    const grace = this.options.timings.cancelGraceMs ?? 8_000;
    const stopped = await Promise.race([
      run.exited.then(() => true),
      delay(grace).then(() => false),
    ]);
    if (stopped) return;
    if (
      (
        await readJson<RunRecord>(recordPath(this.options.paths, runId)).catch(
          () => undefined,
        )
      )?.finalizing
    ) {
      await run.exited;
      return;
    }
    this.options.log(
      `run ${runId}: worker did not stop within ${grace} ms of the cancel; killing its process group`,
    );
    if (upgrade) {
      signalGroup(run.pid, 'SIGTERM');
      const deadline = Date.now() + (this.options.timings.killGraceMs ?? 5_000);
      while (groupAlive(run.pid) && Date.now() < deadline) {
        if (
          (
            await readJson<RunRecord>(
              recordPath(this.options.paths, runId),
            ).catch(() => undefined)
          )?.finalizing
        ) {
          await run.exited;
          return;
        }
        await delay(100);
      }
      if (
        (
          await readJson<RunRecord>(
            recordPath(this.options.paths, runId),
          ).catch(() => undefined)
        )?.finalizing
      ) {
        await run.exited;
        return;
      }
      await killGroup(run.pid, 0);
      await run.exited;
      return;
    }
    await killGroup(run.pid, this.options.timings.killGraceMs ?? 5_000);
    await run.exited;
  }

  /** The server no longer gives this runner the run (it ended, or went back to the queue): stop it, report nothing. */
  async release(runId: string): Promise<void> {
    const run = this.runs.get(runId);
    if (run === undefined) return;
    this.options.log(
      `run ${runId}: released by the server; stopping its worker`,
    );
    await killGroup(run.pid, this.options.timings.killGraceMs ?? 5_000);
    await run.exited;
  }

  /** Stops every worker: each reports its run as failed with `runnerOffline` so the server can requeue it. */
  async stopAll(timeoutMs = 10_000): Promise<void> {
    const runs = [...this.runs.values()];
    for (const run of runs) {
      try {
        process.kill(run.pid, 'SIGTERM');
      } catch {
        // Already gone.
      }
    }
    await Promise.all(
      runs.map(async (run) => {
        const stopped = await Promise.race([
          run.exited.then(() => true),
          delay(timeoutMs).then(() => false),
        ]);
        if (!stopped) {
          const finalizing = async (): Promise<boolean> =>
            run.readOnly === true ||
            (
              await readJson<RunRecord>(
                recordPath(this.options.paths, run.runId),
              ).catch(() => undefined)
            )?.finalizing === true;
          const waitForCleanup = async (): Promise<void> => {
            this.options.log(
              `run ${run.runId}: waiting for worktree cleanup before shutdown`,
            );
            await run.exited;
          };
          if (await finalizing()) return waitForCleanup();
          signalGroup(run.pid, 'SIGTERM');
          const deadline =
            Date.now() + (this.options.timings.killGraceMs ?? 5_000);
          while (groupAlive(run.pid) && Date.now() < deadline) {
            if (await finalizing()) return waitForCleanup();
            await delay(100);
          }
          if (await finalizing()) return waitForCleanup();
          await killGroup(run.pid, 0);
          await run.exited;
        }
      }),
    );
    // Once more for every run it started: what a leftover started after its run's sweep goes too.
    const left = await killTagged([...this.tags]);
    if (left > 0)
      this.options.log(`killed ${left} process(es) runs left behind`);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Orphans

export interface RecoverOptions {
  paths: RunnerPaths;
  clientFor: (appKey: string) => ApiClient | undefined;
  timings: Timings;
  log: (message: string) => void;
  /** `cancelled` acknowledges the cancel instead of failing the run. */
  reason: 'leaseExpired' | 'runnerOffline' | 'cancelled' | 'runnerUpgrade';
  detail: string;
}

/**
 * Ends a run whose worker is gone or no longer supervised: kills what is left of its process group, delivers the
 * events it spooled, reports the run as failed, and removes its credentials, spool and record.
 */
export async function recoverRun(
  record: RunRecord,
  options: RecoverOptions,
): Promise<void> {
  const { paths, log } = options;
  const { runId } = record;
  if (
    groupAlive(record.pid) &&
    (isOurWorker(record.pid, runId) || !isAlive(record.pid))
  ) {
    // SIGKILL straight away: a worker given SIGTERM would report the run itself, as runnerOffline.
    log(`run ${runId}: killing orphaned process group ${record.pid}`);
    await killGroup(record.pid, 0);
  }
  if (record.processTag !== undefined) {
    const killed = await killTagged([record.processTag]);
    if (killed > 0)
      log(`${runId}: killed ${killed} process(es) the run left behind`);
  }
  if (record.commandPgid !== undefined && groupAlive(record.commandPgid)) {
    log(`${runId}: killing the job's command group ${record.commandPgid}`);
    await killGroup(record.commandPgid, 0);
  }
  const detail = options.detail;
  if (record.kind !== 'job' && record.workDir !== undefined) {
    if (options.reason === 'runnerUpgrade')
      await protectUpgradeWorkspace(paths, record.workDir, runId);
    // New task directories are permanent. Legacy attempts retain their recovery path.
    if (record.privateDir === undefined) {
      await finalizeRunWorktrees(paths, record.workDir, log, {
        unsafeReason: 'Legacy attempt retained after worker exit.',
      });
    }
    await cleanupRunTemp(paths, record.privateDir ?? record.workDir).catch(
      (error: unknown) => log(String(error)),
    );
    if (record.privateDir !== undefined)
      await rm(record.privateDir, { recursive: true, force: true });
  }

  if (record.credentialsFile !== undefined)
    await deleteRunCredentials(record.credentialsFile);
  // A job's directory is its own and goes with it.
  if (record.kind === 'job' && record.workDir !== undefined)
    await rm(record.workDir, { recursive: true, force: true }).catch(
      () => undefined,
    );
  const job = record.kind === 'job' && record.jobId !== undefined;
  const routes = job
    ? {
        events: routePath(RUNNER_ROUTES.jobEvents, { jobId: record.jobId! }),
        fail: routePath(RUNNER_ROUTES.jobFail, { jobId: record.jobId! }),
        cancelAck: routePath(RUNNER_ROUTES.jobCancelAck, {
          jobId: record.jobId!,
        }),
      }
    : {
        events: routePath(RUNNER_ROUTES.events, { runId }),
        fail: routePath(RUNNER_ROUTES.fail, { runId }),
        cancelAck: routePath(RUNNER_ROUTES.cancelAck, { runId }),
      };
  const client = options.clientFor(record.appKey);
  if (client === undefined) {
    // The registration is gone: nobody to report to.
    log(`run ${runId}: its application is no longer registered; dropping it`);
    const files = spoolPaths(paths.runsDir, runId);
    await rm(files.spool, { force: true });
    await rm(files.ack, { force: true });
    await removeRecord(paths, runId);
    return;
  }
  const cancellingConversation =
    !job && record.conversation && options.reason === 'cancelled';
  const budget = options.timings.reportTimeoutMs ?? 30_000;
  const replaySignal = cancellingConversation
    ? AbortSignal.timeout(Math.min(CANCEL_UPLOAD_MS, budget))
    : undefined;
  const spool = EventSpool.open<{
    seq: number;
    at: string;
    type: string;
    content?: string;
    stream?: string;
    meta?: Record<string, unknown>;
  }>({
    runsDir: paths.runsDir,
    runId,
    route: routes.events,
    replaySignal,
    client,
    firstSeq: record.firstSeq,
    log,
  });
  spool.push(
    job
      ? { type: 'log', stream: 'runner', content: detail }
      : { type: 'status', content: detail, meta: { orphaned: true } },
  );
  const delivered = await spool.drain(budget, replaySignal);
  try {
    if (options.reason === 'cancelled')
      await client.request('POST', routes.cancelAck, {});
    else
      await client.request('POST', routes.fail, {
        reason: options.reason,
        detail,
      });
    log(`run ${runId}: reported as failed (${options.reason})`);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (LOST_CODES.has(error.reason) || error.status === 404)
    ) {
      log(`run ${runId}: already ended on the server (${error.reason})`);
    } else {
      // Leave the record for the next start to try again.
      log(
        `run ${runId}: could not report the orphan: ${error instanceof Error ? error.message : String(error)}`,
      );
      return;
    }
  }
  if (cancellingConversation || delivered || spool.failure !== undefined)
    await spool.remove();
  // Reporting establishes the server's interruption time, potentially after a slow event drain.
  if (
    options.reason === 'runnerUpgrade' &&
    record.kind !== 'job' &&
    record.workDir !== undefined
  )
    await protectUpgradeWorkspace(paths, record.workDir, runId);
  await removeRecord(paths, runId);
  const files = spoolPaths(paths.runsDir, runId);
  if (!delivered && spool.failure === undefined)
    log(`run ${runId}: undelivered events kept in ${files.spool}`);
}

export async function recoverOrphans(
  options: Omit<RecoverOptions, 'reason' | 'detail'>,
): Promise<string[]> {
  const records = await readRecords(options.paths);
  const recovered: string[] = [];
  for (const record of records) {
    await recoverRun(record, {
      ...options,
      reason: 'leaseExpired',
      detail:
        record.kind === 'job'
          ? 'The runner restarted; the job it left behind was stopped.'
          : 'The runner restarted; the run it left behind was stopped.',
    });
    recovered.push(record.runId);
  }
  return recovered;
}
