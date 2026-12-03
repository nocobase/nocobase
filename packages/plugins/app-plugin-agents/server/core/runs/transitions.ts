/**
 * The moves every part of the runs domain shares: ending a run and sending it back to the queue. Each is a guarded
 * update (it changes the run only while it is still in the state the caller saw), so concurrent callers, such as a
 * runner reporting while the sweeper reclaims, cannot both win.
 */
import type { FailureReason, RunStatus } from '@nocobase/agent-protocol';
import {
  isPreStartInterruption,
  PRE_START_INTERRUPTION_LIMIT,
  consecutivePreStartInterruptions,
} from '../../../shared/runs.js';

import { later, type Clock } from '../../kernel/clock.js';
import type { Tx } from '../../kernel/tx.js';
import type { SubjectRegistry } from './ports.js';
import {
  retryDelayMs,
  WORKSPACE_WAIT_LIMIT_MS,
  workspaceBusyDelayMs,
} from './policy.js';
import { endExecution } from './execution.js';
import {
  findRunRecord,
  runsRepo,
  tokensRepo,
  toExecutions,
  toRun,
  type RunRecord,
} from './run.store.js';

export interface TransitionDeps {
  readonly clock: Clock;
  readonly subjects: SubjectRegistry;
  /** The first back-off of a failed attempt (`retryDelayMs`); 30 seconds when left out. */
  readonly retryBaseDelayMs?: number;
}

export interface FinishOutcome {
  readonly quota?: import('@nocobase/agent-protocol').QuotaReport;
  readonly status: 'completed' | 'failed' | 'cancelled';
  readonly reason?: FailureReason | null;
  readonly detail?: string;
  readonly failureParams?: Readonly<Record<string, unknown>> | null;
  readonly summary?: string;
  readonly sessionId?: string;
  readonly cancelledById?: string | null;
  readonly failureSource?: 'sweeper';
}

/** Revokes every live token of the run. */
export async function revokeTokens(
  tx: Tx,
  runId: string,
  now: string,
): Promise<void> {
  await tokensRepo(tx.conn).updateMany({
    filter: (f) =>
      f.and([f.string('runId').eq(runId), f.date('revokedAt').empty()]),
    values: { revokedAt: now },
  });
}

/**
 * Ends `run` if it is still in `run.status` (and, when held, still held by the same runner). Returns the ended run,
 * or null when someone else moved it first.
 */
export async function finishRun(
  tx: Tx,
  deps: TransitionDeps,
  run: RunRecord,
  outcome: FinishOutcome,
  versioned = false,
  afterGuard?: () => Promise<void>,
): Promise<RunRecord | null> {
  const now = deps.clock.now().toISOString();
  const values: Record<string, unknown> = {
    status: outcome.status,
    finishedAt: now,
    durationMs: run.startedAt
      ? Math.max(0, Date.parse(now) - Date.parse(run.startedAt))
      : null,
    leaseExpiresAt: null,
    availableAt: null,
    updatedAt: now,
  };
  if (outcome.status === 'completed') {
    values.failureReason = null;
    values.failureDetail = null;
    values.failureParams = null;
  } else if (outcome.reason !== undefined) {
    values.failureReason = outcome.reason;
    values.failureDetail = outcome.detail?.slice(0, 10_000) ?? null;
  } else if (outcome.detail !== undefined)
    values.failureDetail = outcome.detail.slice(0, 10_000);
  if (outcome.failureParams !== undefined)
    values.failureParams = outcome.failureParams;
  else if (
    outcome.reason !== undefined &&
    outcome.reason !== 'repoAccessDenied' &&
    outcome.reason !== 'repoAccessUnavailable'
  )
    values.failureParams = null;
  if (outcome.summary !== undefined) values.summary = outcome.summary;
  if (outcome.sessionId !== undefined) values.sessionId = outcome.sessionId;
  if (outcome.cancelledById !== undefined)
    values.cancelledById = outcome.cancelledById;
  const result = await runsRepo(tx.conn).updateMany({
    filter: (f) =>
      f.and([
        f.string('id').eq(run.id),
        f.string('status').eq(run.status),
        f.number('attempt').eq(Number(run.attempt)),
        ...(versioned ? [f.number('revision').eq(run.revision)] : []),
        ...(run.status === 'queued'
          ? [
              run.queueEnteredAt
                ? f.and([
                    f
                      .date('queueEnteredAt')
                      .notBefore(new Date(run.queueEnteredAt)),
                    f
                      .date('queueEnteredAt')
                      .notAfter(new Date(run.queueEnteredAt)),
                  ])
                : f.date('queueEnteredAt').empty(),
              run.availableAt
                ? f.and([
                    f.date('availableAt').notBefore(new Date(run.availableAt)),
                    f.date('availableAt').notAfter(new Date(run.availableAt)),
                  ])
                : f.date('availableAt').empty(),
            ]
          : []),
        run.runnerId === null
          ? f.string('runnerId').eq(null)
          : f.string('runnerId').eq(run.runnerId),
      ]),
    values,
  });
  if (result.updatedCount !== 1) return null;
  await afterGuard?.();
  await endExecution(
    tx.conn,
    run,
    now,
    outcome.reason ?? null,
    outcome.failureSource,
    outcome.quota,
  );
  await revokeTokens(tx, run.id, now);
  const ended = (await findRunRecord(tx.conn, run.id))!;
  tx.emit({
    type: 'run.changed',
    ...(run.runnerPinId ? { quotaWait: false } : {}),
    runId: run.id,
    status: ended.status,
  });
  await deps.subjects
    .get(ended.subjectKind)
    ?.sink?.onRunFinished?.(tx, toRun(ended));
  return ended;
}

interface WorkspaceWaits {
  /** Attempts that found the subject's working directory held by another live run, the current one included. */
  readonly total: number;
  /** Those among the latest attempts, without another failure between them. */
  readonly trailing: number;
  /** When the first of the trailing ones was dispatched. */
  readonly since: string | null;
}

/**
 * Workspace waits, runner upgrades and pre-start environment interruptions do not consume maxAttempts. Include the open current attempt
 * when reporting workspace contention; only consecutive workspace waits set the contention limit.
 */
function workspaceWaits(run: RunRecord, reporting: boolean): WorkspaceWaits {
  const executions = toExecutions(run.executionHistory);
  const current = executions.find(
    (item) => item.attempt === Number(run.attempt) && item.finishedAt === null,
  );
  const ended = executions.filter((item) => item !== current);
  let total = ended.filter(
    (item) =>
      item.failureReason === 'workspaceBusy' ||
      item.failureReason === 'runnerUpgrade' ||
      item.failureReason === 'toolQuota' ||
      isPreStartInterruption(item),
  ).length;
  let trailing = 0;
  let since: string | null = null;
  if (reporting) {
    total += 1;
    trailing = 1;
    since = current?.dispatchedAt ?? run.dispatchedAt ?? null;
    for (let i = ended.length - 1; i >= 0; i -= 1) {
      const item = ended[i];
      if (item.failureReason !== 'workspaceBusy') break;
      trailing += 1;
      since = item.dispatchedAt;
    }
  }
  return { total, trailing, since };
}

export interface RequeueOutcome {
  readonly status: RunStatus;
  /** When the next attempt may start; absent when the run ended instead. */
  readonly retryAt?: string;
  readonly run: RunRecord | null;
}

/**
 * Takes a held run back from its runner after a retryable failure: it goes back to the queue while attempts remain,
 * and fails with `reason` otherwise.
 */
export async function requeueRun(
  tx: Tx,
  deps: TransitionDeps,
  run: RunRecord,
  reason: FailureReason,
  detail?: string,
  options: {
    source?: 'runner' | 'sweeper';
    failureParams?: FinishOutcome['failureParams'];
  } = {},
): Promise<RequeueOutcome> {
  const now = deps.clock.now();
  const waits = workspaceWaits(run, reason === 'workspaceBusy');
  const preStartInterruption =
    options.source === 'sweeper' &&
    run.status === 'dispatched' &&
    run.startedAt === null &&
    (reason === 'runnerOfflineBeforeStart' || reason === 'startTimeout');
  const failureSource = preStartInterruption ? ('sweeper' as const) : undefined;
  if (
    preStartInterruption &&
    consecutivePreStartInterruptions(toExecutions(run.executionHistory)) + 1 >=
      PRE_START_INTERRUPTION_LIMIT
  ) {
    const ended = await finishRun(tx, deps, run, {
      status: 'failed',
      reason: 'startTimeout',
      failureSource,
      detail:
        'The runtime did not receive the run in 10 consecutive pre-start attempts.',
    });
    return { status: ended?.status ?? run.status, run: ended };
  }
  const interruption = reason === 'runnerUpgrade' || preStartInterruption;
  const exhausted = interruption
    ? false
    : reason === 'workspaceBusy'
      ? waits.since !== null &&
        now.getTime() - Date.parse(waits.since) >= WORKSPACE_WAIT_LIMIT_MS
      : Number(run.attempt) - waits.total >= Number(run.maxAttempts);
  if (exhausted) {
    const ended = await finishRun(tx, deps, run, {
      status: 'failed',
      reason,
      ...(detail === undefined ? {} : { detail }),
      ...(options.failureParams === undefined
        ? {}
        : { failureParams: options.failureParams }),
    });
    return { status: ended?.status ?? run.status, run: ended };
  }
  const nowText = now.toISOString();
  const delay = interruption
    ? 0
    : reason === 'workspaceBusy'
      ? workspaceBusyDelayMs(waits.trailing)
      : retryDelayMs(
          reason,
          Number(run.attempt) - waits.total,
          deps.retryBaseDelayMs,
        );
  const availableAt = delay > 0 ? later(now, delay) : null;
  const result = await runsRepo(tx.conn).updateMany({
    filter: (f) =>
      f.and([
        f.string('id').eq(run.id),
        f.string('status').eq(run.status),
        f.number('attempt').eq(Number(run.attempt)),
        run.runnerId === null
          ? f.string('runnerId').eq(null)
          : f.string('runnerId').eq(run.runnerId),
      ]),
    values: {
      status: 'queued',
      queueEnteredAt: nowText,
      teamOnlyVariables: null,
      gitCredentialUrls: null,
      runnerId: null,
      attempt: Number(run.attempt) + 1,
      availableAt,
      leaseExpiresAt: null,
      dispatchedAt: null,
      startedAt: null,
      durationMs: null,
      acceptsInput: false,
      claimFailures: 0,
      failureParams: null,
      failureReason: reason,
      failureDetail: detail === undefined ? null : detail.slice(0, 10_000),
      updatedAt: nowText,
    },
  });
  if (result.updatedCount !== 1) return { status: run.status, run: null };
  await endExecution(tx.conn, run, nowText, reason, failureSource);
  await revokeTokens(tx, run.id, nowText);
  tx.emit({ type: 'run.changed', runId: run.id, status: 'queued' });
  tx.emit({ type: 'run.requeued', runId: run.id, availableAt });
  return {
    status: 'queued',
    retryAt: availableAt ?? nowText,
    run: (await findRunRecord(tx.conn, run.id)) ?? null,
  };
}
