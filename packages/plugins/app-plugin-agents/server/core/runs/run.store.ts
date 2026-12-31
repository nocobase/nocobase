/**
 * The run collections: `agRuns` and what hangs off a run (inputs, events, usage, repos, tokens, sessions). Only the
 * runs domain reads or writes them.
 */
import {
  normalizeRunInputType,
  type ActorKind,
  type AgentTool,
  type FailureReason,
  type RunInput,
  type RunnerFeature,
  type RunStatus,
} from '@nocobase/agent-protocol';
import type { DatabaseConnection, Repository } from '@nocobase/db';
import { redactFailureMessage } from './failure-message.js';

import { transactionRead } from '../transaction-read.js';
import type {
  Run,
  RunExecutionSnapshot,
  RunInputRecord as RunInputView,
  RunRepo,
} from '../../../shared/runs.js';
import {
  jsonObject,
  stringArray,
  type JsonColumn,
} from '../../kernel/values.js';

export interface RunRecord {
  readonly revision: number;
  readonly id: string;
  readonly agentId: string;
  readonly agentType: string;
  readonly runnerId: string | null;
  readonly runnerPinId?: string | null;
  readonly executionHistory?: JsonColumn;
  readonly tool?: string | null;
  readonly modelService?: string | null;
  readonly model?: string | null;
  readonly effort?: string | null;
  readonly status: RunStatus;
  readonly priority: number;
  readonly attempt: number;
  readonly maxAttempts: number;
  readonly retryOfRunId: string | null;
  readonly parentRunId?: string | null;
  readonly subjectKind: string;
  readonly subjectId: string;
  readonly threadScope: string;
  readonly freshSession?: boolean;
  /** Server-managed authorization for runs caused by one comment, never independent events. */
  readonly commentRootRunId?: string | null;
  readonly commentExecution?: 'owner' | 'requester' | null;
  readonly commentOwnerKey?: string | null;
  readonly actorUserId: string;
  /** Null only on a run older than the column that no backfill reached; read as the actor then. */
  readonly requestedByUserId?: string | null;
  readonly confirmedByUserId?: string | null;
  readonly ownerUserId: string | null;
  readonly requires: readonly unknown[];
  readonly acceptsInput: boolean;
  readonly availableAt: string | null;
  readonly queueEnteredAt?: string | null;
  readonly leaseExpiresAt: string | null;
  readonly dispatchedAt: string | null;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
  readonly durationMs?: number | string | null;
  readonly lastActivityAt: string | null;
  readonly cancelRequestedAt: string | null;
  readonly cancelledById: string | null;
  readonly failureReason: string | null;
  readonly failureDetail: string | null;
  readonly failureParams?: JsonColumn;
  readonly summary: string | null;
  readonly sessionId: string | null;
  readonly workDir: string | null;
  readonly directoryKey: string | null;
  readonly claimFailures: number;
  readonly payloadFingerprint: string | null;
  /**
   * The kind of runner its actor wanted it to go to first when it was queued (`personal` or `team`; null: either),
   * read by `claimPace`.
   */
  readonly runnerPreference?: string | null;
  /** While queued: the variables for shared runners only that kept a personal runner off it (`VariableRef[]`). */
  readonly teamOnlyVariables?: JsonColumn;
  /** While held: the repository URLs its runner may ask credentials for on demand (`RunGit.onDemand`); null otherwise. */
  readonly gitCredentialUrls?: JsonColumn;
  /** A conversation run's latest `context` status: receipt time, then sequence, decide which is latest. */
  readonly contextUsed?: number | null;
  readonly contextSize?: number | null;
  readonly contextUpdatedAt?: string | null;
  readonly contextSeq?: number | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface InputRecord {
  readonly id: string;
  readonly runId: string;
  readonly type: string;
  readonly actorKind: string;
  readonly actorId: string;
  readonly actorName: string;
  readonly text: string;
  readonly payload: JsonColumn;
  readonly createdAt: string;
  readonly deliveredAt: string | null;
  readonly handledAt: string | null;
}

export interface EventRecord {
  readonly id: string;
  readonly runId: string;
  readonly seq: number;
  readonly at: string;
  readonly type: string;
  readonly tool: string | null;
  readonly content: string | null;
  readonly input: JsonColumn;
  readonly output: string | null;
  readonly meta: JsonColumn;
  readonly truncated: boolean;
  readonly createdAt: string;
}

/** A malformed latest snapshot still supersedes older snapshots, as no context. */
export function runContextValues(
  meta: JsonColumn,
): Pick<RunRecord, 'contextUsed' | 'contextSize'> {
  const context = jsonObject(jsonObject(meta).context);
  try {
    const used = Number(context.used);
    const size = Number(context.size);
    if (Number.isFinite(used) && Number.isFinite(size) && size > 0)
      return { contextUsed: used, contextSize: size };
  } catch {
    // An arbitrary JSON object need not be coercible to a number.
  }
  return { contextUsed: null, contextSize: null };
}

export interface UsageRecord {
  readonly id: string;
  readonly runId: string;
  readonly tool: string;
  /** The model service of an online run's model call; null for a coding tool's usage. */
  readonly modelService: string | null;
  readonly model: string | null;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadTokens: number;
  readonly cacheWriteTokens: number;
  readonly reasoningTokens: number;
  readonly day: string;
  readonly createdAt: string;
}

export interface RepoRecord {
  readonly id: string;
  readonly runId: string;
  readonly url: string;
  readonly branch: string;
  readonly pushed: boolean;
  readonly headSha: string | null;
  readonly failureReason?: string | null;
  readonly failureDetail?: string | null;
  readonly updatedAt: string;
}

export interface TokenRecord {
  readonly id: string;
  readonly tokenHash: string;
  readonly runId: string;
  readonly runnerId: string;
  readonly agentId: string;
  readonly actorUserId: string;
  readonly expiresAt: string;
  readonly revokedAt: string | null;
  readonly createdAt: string;
}

export interface SessionRecord {
  readonly id: string;
  readonly agentId: string;
  readonly runnerId: string;
  readonly subjectKind: string;
  readonly subjectId: string;
  readonly threadScope: string;
  readonly sessionId: string;
  readonly workDir: string | null;
  readonly branch: string | null;
  readonly fingerprint: string | null;
  readonly poisoned: boolean;
  readonly updatedAt: string;
}

export function runsRepo(conn: DatabaseConnection): Repository<RunRecord> {
  return conn.repository<RunRecord>('agRuns');
}

/**
 * The kind of runner `userId` wants their runs to go to first (`ChatPreferences.runnerPreference`, kept in
 * `agChatPreferences`), as a run stores it: null for `auto`.
 */
export async function runnerPreferenceOf(
  conn: DatabaseConnection,
  userId: string,
): Promise<'personal' | 'team' | null> {
  const row = await conn
    .repository<{ userId: string; runnerPreference: string | null }>(
      'agChatPreferences',
    )
    .findOne({ filter: { userId } });
  const preference = row?.runnerPreference;
  return preference === 'personal' || preference === 'team' ? preference : null;
}

export function inputsRepo(conn: DatabaseConnection): Repository<InputRecord> {
  return conn.repository<InputRecord>('agRunInputs');
}

export function eventsRepo(conn: DatabaseConnection): Repository<EventRecord> {
  return conn.repository<EventRecord>('agRunEvents');
}

export function usageRepo(conn: DatabaseConnection): Repository<UsageRecord> {
  return conn.repository<UsageRecord>('agRunUsage');
}

export function reposRepo(conn: DatabaseConnection): Repository<RepoRecord> {
  return conn.repository<RepoRecord>('agRunRepos');
}

export function tokensRepo(conn: DatabaseConnection): Repository<TokenRecord> {
  return conn.repository<TokenRecord>('agRunTokens');
}

export function sessionsRepo(
  conn: DatabaseConnection,
): Repository<SessionRecord> {
  return conn.repository<SessionRecord>('agSessions');
}

export const ACTIVE: readonly RunStatus[] = ['dispatched', 'running'];

/** JSON columns may be decoded by the driver or returned as strings. */
export function toExecutions(value: unknown): RunExecutionSnapshot[] {
  if (typeof value === 'string') {
    try {
      return toExecutions(JSON.parse(value) as unknown);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value.filter((item: unknown): item is RunExecutionSnapshot => {
    const record = jsonObject(item);
    return (
      typeof record.attempt === 'number' &&
      typeof record.runnerId === 'string' &&
      Array.isArray(record.actualModels) &&
      record.actualModels.every((model: unknown) => typeof model === 'string')
    );
  });
}

export function isActive(status: RunStatus): boolean {
  return ACTIVE.includes(status);
}

export function isTerminal(status: RunStatus): boolean {
  return (
    status === 'completed' || status === 'failed' || status === 'cancelled'
  );
}

export function toRun(record: RunRecord): Run {
  const executions = toExecutions(record.executionHistory);
  const latest = executions.at(-1);
  return {
    id: record.id,
    agentId: record.agentId,
    agentType: record.agentType === 'online' ? 'online' : 'runner',
    runnerId: record.runnerId,
    runnerPinId: record.runnerPinId ?? null,
    sessionId: record.sessionId,
    executions,
    runnerName: latest?.runnerName ?? null,
    runnerOwnerUserId: latest?.runnerOwnerUserId ?? null,
    runnerOwnerName: latest?.runnerOwnerName ?? null,
    toolVersion: latest?.toolVersion ?? null,
    actualModels: latest?.actualModels ?? [],
    actualEffort: latest?.actualEffort ?? null,
    actualEffortSource: latest?.actualEffortSource ?? null,
    actualEffortAt: latest?.actualEffortAt ?? null,
    tool: (record.tool as AgentTool | null | undefined) ?? null,
    modelService: record.modelService ?? null,
    model: record.model ?? null,
    effort: record.effort ?? null,
    status: record.status,
    priority: Number(record.priority),
    attempt: Number(record.attempt),
    maxAttempts: Number(record.maxAttempts),
    retryOfRunId: record.retryOfRunId,
    freshSession: Boolean(record.freshSession),
    parentRunId: record.parentRunId ?? null,
    subject: { kind: record.subjectKind, id: record.subjectId },
    threadScope: record.threadScope,
    commentRootRunId: record.commentRootRunId ?? null,
    commentExecution: record.commentExecution ?? null,
    commentOwnerKey: record.commentOwnerKey ?? null,
    actorUserId: record.actorUserId,
    requestedByUserId: record.requestedByUserId ?? record.actorUserId,
    confirmedByUserId: record.confirmedByUserId ?? null,
    ownerUserId: record.ownerUserId,
    requires: stringArray(record.requires) as RunnerFeature[],
    acceptsInput: Boolean(record.acceptsInput),
    availableAt: record.availableAt,
    queueEnteredAt: record.queueEnteredAt ?? record.createdAt,
    leaseExpiresAt: record.leaseExpiresAt,
    dispatchedAt: record.dispatchedAt,
    startedAt: record.startedAt,
    finishedAt: record.finishedAt,
    lastActivityAt: record.lastActivityAt,
    cancelRequestedAt: record.cancelRequestedAt,
    cancelledById: record.cancelledById,
    failureReason: record.failureReason as FailureReason | null,
    // Redacted again as it is read: a message stored before this rule existed is shown without what it covers.
    failureDetail:
      record.failureDetail == null
        ? record.failureDetail
        : redactFailureMessage(record.failureDetail),
    failureParams:
      record.failureParams == null ? null : jsonObject(record.failureParams),
    summary: record.summary,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function toInput(record: InputRecord): RunInput {
  return {
    id: record.id,
    type: normalizeRunInputType(record.type),
    at: record.createdAt,
    actor: {
      kind: record.actorKind as ActorKind,
      id: record.actorId,
      name: record.actorName,
    },
    text: record.text,
    ...(record.payload === null || record.payload === undefined
      ? {}
      : { payload: record.payload }),
  };
}

export function toInputView(record: InputRecord): RunInputView {
  return {
    id: record.id,
    type: normalizeRunInputType(record.type),
    actor: {
      kind: record.actorKind as ActorKind,
      id: record.actorId,
      name: record.actorName,
    },
    text: record.text,
    payload: record.payload ?? null,
    createdAt: record.createdAt,
    deliveredAt: record.deliveredAt,
    handledAt: record.handledAt,
  };
}

export function toRepo(record: RepoRecord): RunRepo {
  return {
    url: record.url,
    branch: record.branch,
    pushed: Boolean(record.pushed),
    headSha: record.headSha,
    failure:
      record.failureReason === null || record.failureReason === undefined
        ? null
        : {
            reason: record.failureReason,
            message: record.failureDetail ?? '',
          },
    updatedAt: record.updatedAt,
  };
}

export async function findRunRecord(
  conn: DatabaseConnection,
  id: string,
): Promise<RunRecord | undefined> {
  return runsRepo(conn).findOne({ filter: { id } });
}

export type RunStatusRecord = Pick<
  RunRecord,
  'id' | 'status' | 'runnerId' | 'cancelRequestedAt' | 'leaseExpiresAt'
> & { readonly pendingInputId: string | null };

/** One row for a poll, including whether unhandled input needs to be read. */
export async function findRunStatus(
  conn: DatabaseConnection,
  id: string,
): Promise<RunStatusRecord | undefined> {
  return conn.query
    .selectFrom('agRuns')
    .select(['id', 'status', 'runnerId', 'cancelRequestedAt', 'leaseExpiresAt'])
    .select((eb) => [
      eb
        .selectFrom('agRunInputs')
        .select('id')
        .whereRef('agRunInputs.runId', '=', 'agRuns.id')
        .where('handledAt', 'is', null)
        .limit(1)
        .as('pendingInputId'),
    ])
    .where('id', '=', id)
    .executeTakeFirst<RunStatusRecord>();
}

/** The run's input not yet reported as handled, oldest first. */
export async function pendingInputs(
  conn: DatabaseConnection,
  runId: string,
): Promise<InputRecord[]> {
  return inputsRepo(conn).findMany({
    filter: (f) =>
      f.and([f.string('runId').eq(runId), f.date('handledAt').empty()]),
    sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
  });
}

/**
 * Marks the given inputs delivered to the runner, once, and answers the ones the runner now has: each delivered
 * before or by this call, never one handled meanwhile (an input its sender withdrew, which `handledAt` marks in a
 * conditional update of its own: whichever update comes first wins the row).
 */
export async function markDelivered(
  conn: DatabaseConnection,
  inputs: readonly InputRecord[],
  now: string,
): Promise<InputRecord[]> {
  if (inputs.length === 0) return [];
  const ids = inputs.map((input) => input.id);
  if (inputs.some((input) => !input.deliveredAt))
    await inputsRepo(conn).updateMany({
      filter: (f) =>
        f.and([
          f.or(ids.map((id) => f.string('id').eq(id))),
          f.date('deliveredAt').empty(),
          f.date('handledAt').empty(),
        ]),
      values: { deliveredAt: now },
    });
  const current = await inputsRepo(conn).findMany({
    filter: (f) => f.or(ids.map((id) => f.string('id').eq(id))),
  });
  const delivered = new Set(
    current
      .filter((input) => input.deliveredAt && !input.handledAt)
      .map((input) => input.id),
  );
  return inputs
    .filter((input) => delivered.has(input.id))
    .map((input) => ({
      ...input,
      deliveredAt: current.find((row) => row.id === input.id)!.deliveredAt,
    }));
}

/**
 * The runs of a work key, (agent, subject, thread), in `statuses`, oldest first. With `actorUserId`, only the runs
 * working as that person: new work merges only into those, while one run per key at a time holds no matter whose.
 */
export async function runsOfKey(
  conn: DatabaseConnection,
  key: {
    readonly agentId: string;
    readonly subjectKind: string;
    readonly subjectId: string;
    readonly threadScope: string;
  },
  statuses: readonly RunStatus[],
  actorUserId?: string,
): Promise<RunRecord[]> {
  return runsRepo(conn).findMany({
    filter: (f) =>
      f.and([
        f.string('agentId').eq(key.agentId),
        f.string('subjectKind').eq(key.subjectKind),
        f.string('subjectId').eq(key.subjectId),
        f.string('threadScope').eq(key.threadScope),
        ...(actorUserId === undefined
          ? []
          : [f.string('actorUserId').eq(actorUserId)]),
        f.or(statuses.map((status) => f.string('status').eq(status))),
      ]),
    sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
  });
}

export async function countActive(
  conn: DatabaseConnection,
  field: 'agentId' | 'runnerId',
  id: string,
): Promise<number> {
  return runsRepo(conn).count({
    filter: (f) =>
      f.and([
        f.string(field).eq(id),
        f.or(ACTIVE.map((status) => f.string('status').eq(status))),
      ]),
  });
}

/** The runs on a subject that have not ended (queued or held), of one agent or of any, oldest first. */
export async function openRunsOn(
  conn: DatabaseConnection,
  subject: { readonly kind: string; readonly id: string },
  agentId?: string,
): Promise<Run[]> {
  const records = await runsRepo(conn).findMany({
    filter: (f) =>
      f.and([
        f.string('subjectKind').eq(subject.kind),
        f.string('subjectId').eq(subject.id),
        ...(agentId ? [f.string('agentId').eq(agentId)] : []),
        f.or(
          ['queued', ...ACTIVE].map((status) => f.string('status').eq(status)),
        ),
      ]),
    sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
  });
  return records.map(toRun);
}

/** The inputs given to runs on a subject since `since`, with the agent of their run and their payload as an object. */
export async function inputsOnSince(
  conn: DatabaseConnection,
  subject: { readonly kind: string; readonly id: string },
  since: Date,
): Promise<
  {
    readonly agentId: string;
    readonly type: string;
    readonly payload: Record<string, unknown>;
  }[]
> {
  const runs = await runsRepo(conn).findMany({
    filter: (f) =>
      f.and([
        f.string('subjectKind').eq(subject.kind),
        f.string('subjectId').eq(subject.id),
      ]),
    select: (select) => select.fields('id', 'agentId'),
  });
  if (runs.length === 0) return [];
  const agents = new Map(runs.map((run) => [run.id, run.agentId]));
  const inputs = await inputsRepo(conn).findMany({
    filter: (f) =>
      f.and([
        f.or(runs.map((run) => f.string('runId').eq(run.id))),
        f.date('createdAt').notBefore(since),
      ]),
    select: (select) => select.fields('runId', 'type', 'payload'),
  });
  return inputs.map((input) => ({
    agentId: agents.get(input.runId) ?? '',
    type: input.type,
    payload: jsonObject(input.payload),
  }));
}

const summaryRead = transactionRead<string | null>();

/** Bounded handoff history; empty summaries remain visible rather than inventing a result. */
export interface RecentRunSummary {
  readonly id: string;
  readonly status: RunStatus;
  readonly finishedAt: string | null;
  readonly summary: string | null;
}

const recentSummaryRead = transactionRead<RecentRunSummary[]>();

export function recentSummaries(
  conn: DatabaseConnection,
  key: {
    readonly agentId: string;
    readonly subjectKind: string;
    readonly subjectId: string;
  },
  exceptRunId: string,
): Promise<RecentRunSummary[]> {
  return recentSummaryRead(
    conn,
    JSON.stringify([key.agentId, key.subjectKind, key.subjectId, exceptRunId]),
    async () => {
      const records = await runsRepo(conn).findMany({
        select: (select) =>
          select.fields('id', 'status', 'finishedAt', 'summary'),
        filter: (f) =>
          f.and([
            f.string('agentId').eq(key.agentId),
            f.string('subjectKind').eq(key.subjectKind),
            f.string('subjectId').eq(key.subjectId),
            f.or(
              ['completed', 'failed', 'cancelled'].map((status) =>
                f.string('status').eq(status),
              ),
            ),
            f.string('id').ne(exceptRunId),
          ]),
        sort: (sort) => [
          sort.field('finishedAt').desc(),
          sort.field('id').desc(),
        ],
        limit: 5,
      });
      return records.map((record) => ({
        id: record.id,
        status: record.status,
        finishedAt:
          record.finishedAt == null
            ? null
            : new Date(record.finishedAt).toISOString(),
        summary: record.summary
          ? Array.from(record.summary).slice(0, 400).join('')
          : null,
      }));
    },
  );
}

/** The summary of the newest completed run of an agent on a subject, other than `exceptRunId`. */
export async function lastSummary(
  conn: DatabaseConnection,
  key: {
    readonly agentId?: string;
    readonly subjectKind: string;
    readonly subjectId: string;
  },
  exceptRunId: string,
): Promise<string | null> {
  return summaryRead(
    conn,
    JSON.stringify([key.agentId, key.subjectKind, key.subjectId, exceptRunId]),
    async () => {
      const records = await runsRepo(conn).findMany({
        filter: (f) =>
          f.and([
            ...(key.agentId ? [f.string('agentId').eq(key.agentId)] : []),
            f.string('subjectKind').eq(key.subjectKind),
            f.string('subjectId').eq(key.subjectId),
            f.string('status').eq('completed'),
            f.string('id').ne(exceptRunId),
            // A Chat Agent turn has no summary to carry on from.
            f.string('agentType').ne('online'),
          ]),
        sort: (sort) => [
          sort.field('finishedAt').desc(),
          sort.field('id').desc(),
        ],
        limit: 5,
      });
      return records.find((record) => record.summary)?.summary ?? null;
    },
  );
}

/** Per agent, the runs it has not finished (queued or held). */
export async function openCounts(
  conn: DatabaseConnection,
  agentIds: readonly string[],
): Promise<Map<string, number>> {
  if (agentIds.length === 0) return new Map();
  const counts = await conn.query
    .selectFrom('agRuns')
    .select(['agentId'])
    .select((eb) => [eb.fn.countAll().as('total')])
    .where('agentId', 'in', agentIds)
    .where('status', 'in', ['queued', ...ACTIVE])
    .groupBy('agentId')
    .execute<{ agentId: string; total: string | number }>();
  return new Map(counts.map(({ agentId, total }) => [agentId, Number(total)]));
}

/** A run's stored events after `afterSeq`, oldest first, at most `limit`. */
export async function eventsAfter(
  conn: DatabaseConnection,
  runId: string,
  afterSeq: number,
  limit: number,
): Promise<EventRecord[]> {
  return eventsRepo(conn).findMany({
    filter: (f) =>
      f.and([f.string('runId').eq(runId), f.number('seq').gt(afterSeq)]),
    sort: (sort) => sort.field('seq').asc(),
    limit,
  });
}

/** Whether `runnerId` kept a session it may resume for the key (agent, subject, thread). */
export async function hasSession(
  conn: DatabaseConnection,
  key: {
    readonly agentId: string;
    readonly runnerId: string;
    readonly subjectKind: string;
    readonly subjectId: string;
    readonly threadScope: string;
  },
): Promise<boolean> {
  const session = await sessionsRepo(conn).findOne({ filter: key });
  return Boolean(session && !session.poisoned);
}

/** The runs that have not ended (queued or held) on any of the subjects of one kind, oldest first. */
export async function openRunsOnEach(
  conn: DatabaseConnection,
  kind: string,
  ids: readonly string[],
): Promise<Run[]> {
  if (ids.length === 0) return [];
  const records = await runsRepo(conn).findMany({
    filter: (f) =>
      f.and([
        f.string('subjectKind').eq(kind),
        f.or(ids.map((id) => f.string('subjectId').eq(id))),
        f.or(
          ['queued', ...ACTIVE].map((status) => f.string('status').eq(status)),
        ),
      ]),
    sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
  });
  return records.map(toRun);
}
