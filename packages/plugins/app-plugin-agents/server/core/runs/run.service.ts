/**
 * Runs as the rest of the application starts and follows them: queueing work for an agent, adding input to a run,
 * cancelling and retrying, and reading runs and their transcripts. Who may read or change a run is decided by the
 * callers (the admin routes, the application); this service checks only that the person who wakes an agent may wake it.
 *
 * Work is keyed by (agent, subject, thread). New work for a key joins the run already working on it as the same person
 * while it can still be told (dispatched, or running with input), else that person's run waiting for it (queued), else
 * starts a new run. Runs of one key working as different people are claimed one at a time (`claim.ts`).
 */
import {
  ProtocolError,
  TERMINAL_RUN_STATUSES,
  type ActorRef,
  type RunEvent,
  type RunEventType,
  type RunInput,
  type RunInputType,
  type RunnerFeature,
  type RunSelf,
  type RunStatus,
} from '@nocobase/agent-protocol';
import type { Runner } from '../../../shared/runners.js';
import type {
  DatabaseConnection,
  Expression,
  ExpressionBuilder,
  SqlBool,
} from '@nocobase/db';

import type { Agent } from '../../../shared/agents.js';
import type { RunBrief } from '../../../shared/briefs.js';
import type {
  Run,
  RunDetail,
  RunEventPage,
  RunExecution,
  RunUsageTotal,
  RunWait,
  Workload,
  WorkloadQuery,
  SubjectAgentWork,
} from '../../../shared/runs.js';
import { ONLINE_TOOL as ONLINE_AGENT_TYPE } from '../../../shared/reports.js';
import type { Clock } from '../../kernel/clock.js';
import type { People } from '../../kernel/people.js';
import {
  conflict,
  forbidden,
  invalid,
  notFound,
  precondition,
} from '../../kernel/errors.js';
import type { IdSource } from '../../kernel/ids.js';
import type { Tx, TxRunner } from '../../kernel/tx.js';
import {
  asJson,
  cleanList,
  jsonObject,
  stringArray,
} from '../../kernel/values.js';
import type { AgentService } from '../agents/index.js';
import { findAgent, lockAgentForClaim } from '../agents/index.js';
import { agentNamesOf } from '../agents/agent.store.js';
import type { ClaimEligibility } from './eligibility.js';
import {
  createRunRequestService,
  insertRunRequest,
  type RunRequestService,
} from './run-requests.js';
import { authenticateRunToken, type RunTokenIdentity } from './run-tokens.js';
import {
  ACTIVE,
  eventsRepo,
  findRunRecord,
  inputsOnSince,
  inputsRepo,
  isActive,
  isTerminal,
  lastSummary,
  recentSummaries,
  type RecentRunSummary,
  openRunsOn,
  openRunsOnEach,
  pendingInputs,
  reposRepo,
  runnerPreferenceOf,
  runsOfKey,
  runsRepo,
  toInput,
  toInputView,
  toRepo,
  toRun,
  usageRepo,
  type RunRecord,
} from './run.store.js';
import type { CancelRequest, SubjectRegistry } from './ports.js';
import {
  readQueueWait,
  readWorkload,
  type QueueWaitSnapshot,
  type WorkloadRunners,
} from './workload.js';
import { finishRun, type TransitionDeps } from './transitions.js';
import { gateInputs, gatePending } from './input-gate.js';
import { findBrief, requestReset } from './workspace.store.js';
import {
  findCommentRoot,
  currentCommentOwner,
  commentConsent,
  commentFromOwner,
} from './comment-consent.js';
import type { ClaimService } from './claim.js';

export const DEFAULT_THREAD = 'main';

export interface NewInput {
  readonly type: RunInputType;
  readonly actor: ActorRef;
  readonly text: string;
  readonly payload?: unknown;
}

export interface EnqueueRequest {
  readonly runnerId?: string;
  /**
   * Hands a queued or failed run's work to the new run: the original is cancelled by `actorUserId` and the new run
   * becomes its replacement (`retryOfRunId`). The original agent's lock serializes this with its retry and claim, so a
   * run is replaced or retried once. Refused with `RUN_ALREADY_RETRIED`, `RUN_NOT_RETRYABLE` or `AGENT_BUSY`.
   */
  readonly replacesRunId?: string;
  /** Trusted application dispatch: prefer a compatible authorized active run across comment roots. */
  readonly preferActive?: boolean;
  /** Supplied only by a real comment entry point; subsequent comment dispatches share its first run. */
  readonly comment?: {
    readonly rootRunId?: string;
    readonly ownerKey: string | null;
  };
  readonly agentId: string;
  readonly subject: { readonly kind: string; readonly id: string };
  /** Separates conversations about one subject; `main` by default. */
  readonly threadScope?: string;
  /** Starts a new session without resetting the subject's working directory. */
  readonly freshSession?: boolean;
  /**
   * Who woke the agent, for work on a subject nobody answers for (no `responsibleUserId`): their permissions bound the
   * run. With a `responsibleUserId` the run acts as the responsible, or as the source under `execution` `mine`, and
   * this is read only as the source when `requestedByUserId` is left out.
   */
  readonly actorUserId?: string;
  /**
   * Who answers for the subject (an issue's owner, say). Work whose source is someone else is not queued: it becomes a
   * run request the responsible confirms (`outcome` `pending`), unless `execution` is `mine`. Left out, work is queued
   * as `actorUserId`, as before.
   */
  readonly responsibleUserId?: string | null;
  /**
   * The source of the chain of work: the person whose action woke the agent. `actorUserId`, else the responsible, by
   * default; `causedByRunId` overrides it.
   */
  readonly requestedByUserId?: string;
  /**
   * Work a run caused (its own action woke an agent, such as a status it changed): the source is that run's, not the
   * person who answers for the subject, so a chain somebody else started never runs as the responsible without their
   * confirmation. The run's source is who confirmed it, else who it was requested by.
   */
  readonly causedByRunId?: string;
  /**
   * How work whose source is not the responsible runs: `auto` (the default) asks the responsible to confirm it;
   * `mine` queues it at once as the source, on a runner they may use (their own or a shared runner), refused with
   * `NO_RUNNER_AVAILABLE` when there is none now. Ignored when the source is the responsible or there is none.
   */
  readonly execution?: RunExecution;
  readonly ownerUserId?: string | null;
  /** Lower runs first; 0 by default. Work merged into a waiting run raises it to the more urgent of the two. */
  readonly priority?: number;
  /**
   * Not claimed before this moment (a delayed run); now by default. Work merged into a waiting run makes it claimable
   * at the earlier of the two moments.
   */
  readonly fireAt?: Date | string;
  /** Runner features this run needs beyond what its payload does (which the claim works out). */
  readonly requires?: readonly RunnerFeature[];
  /**
   * A consultation (`ask_agent`): the run that asks. Such a run is never claimed from the queue: the holder of the run
   * that asks takes it at once and waits for its answer.
   */
  readonly parentRunId?: string;
  /** Attempts the run may take; the agent's `maxAttempts` by default. */
  readonly maxAttempts?: number;
  readonly input: NewInput;
}

/** Work that was queued. */
export interface RunEnqueued {
  readonly runId: string;
  /** `created` a new run, `merged` into a queued one, `appended` to one a runner holds. */
  readonly outcome: 'created' | 'merged' | 'appended';
  readonly status: RunStatus;
  readonly inputId: string;
  /** The source comment already has an input; callers must not announce it again. */
  readonly duplicate?: boolean;
}

/** Work that waits for the subject's responsible to confirm it: a run request (`runs.requests`), and no run yet. */
export interface RunRequestPending {
  readonly outcome: 'pending';
  readonly requestId: string;
  readonly status: 'pending';
  readonly runId: null;
  readonly inputId: null;
}

export type EnqueueResult = RunEnqueued | RunRequestPending;

/**
 * The run work went into, for a caller that names no responsible (a conversation, a consultation): such work is never
 * pending, so a pending result is a programming error.
 */
export function queuedRun(result: EnqueueResult): RunEnqueued {
  if (result.outcome === 'pending')
    throw new Error(
      'Work that names no responsible was turned into a run request.',
    );
  return result;
}

export interface RunFilter {
  readonly visibility?: (eb: ExpressionBuilder) => Expression<SqlBool>;
  readonly subjectKind?: string;
  readonly subjectId?: string;
  readonly agentId?: string;
  readonly status?: RunStatus | readonly RunStatus[];
  /** Only runs this user started or is owner of. */
  readonly involvingUserId?: string;
  readonly limit?: number;
  /** The newest-first position to read after: the last run of the previous page. */
  readonly cursor?: { readonly createdAt: string; readonly id: string };
}

export interface RunService {
  /**
   * Queues work for an agent, or, when someone other than the subject's responsible caused it, asks the responsible
   * to confirm it first (`outcome` `pending`). In `outer`, joins the caller's transaction (the caller publishes its
   * events).
   */
  enqueue(request: EnqueueRequest, outer?: Tx): Promise<EnqueueResult>;
  /** Reads causal work inside the caller's transaction, without opening a second database connection. */
  identityInputs(
    conn: DatabaseConnection,
    runId: string,
  ): Promise<{
    readonly run: Run;
    readonly inputs: readonly RunInput[];
  } | null>;
  /** Like identityInputs, batched by unique run id on the caller's connection. Missing runs are omitted. */
  identityInputsMany(
    conn: DatabaseConnection,
    runIds: readonly string[],
  ): Promise<
    ReadonlyMap<
      string,
      { readonly run: Run; readonly inputs: readonly RunInput[] }
    >
  >;
  /** Work waiting for the subject's responsible to confirm it: confirming, rejecting, withdrawing, handing it on. */
  readonly requests: RunRequestService;
  /** Adds input to a run that has not ended. */
  addInput(runId: string, input: NewInput, outer?: Tx): Promise<string>;
  /**
   * A queued run ends at once; a held one is asked to stop. In `outer`, joins the caller's transaction. `request`
   * reaches the subject's `onCancelRequested` unchanged.
   */
  cancel(
    runId: string,
    byUserId: string | null,
    outer?: Tx,
    request?: CancelRequest,
  ): Promise<Run>;
  /**
   * Ends the queued runs on a subject, of one agent or of any, or of one agent on every subject; optionally only those
   * `actorUserId` woke. Held runs are left alone. Answers the runs it ended. In `outer`, joins the caller's transaction.
   */
  withdrawQueued(
    request: {
      /** Every subject when left out, which then needs `agentId`. */
      readonly subject?: { readonly kind: string; readonly id: string };
      readonly agentId?: string;
      readonly actorUserId?: string;
      readonly byUserId: string | null;
      /** Why, in words, kept as the run's failure detail. */
      readonly detail?: string;
    },
    outer?: Tx,
  ): Promise<Run[]>;
  /** Starts a failed or cancelled run's work again as a new run, with its unhandled input, as `byUserId`. */
  retry(
    runId: string,
    byUserId: string,
    source?: 'card' | 'cli' | 'runRecord' | 'api',
  ): Promise<Run>;
  get(runId: string): Promise<Run>;
  detail(runId: string): Promise<RunDetail>;
  /** The first replacement and its retry attribution, without loading a run transcript. */
  retryInfo(runId: string): Promise<{
    readonly runId: string;
    readonly actorUserId: string;
    readonly actorName: string;
    readonly source: string;
  } | null>;
  list(filter: RunFilter): Promise<Run[]>;
  /** The agents that have a run on the subject (only the runs `involvingUserId` started or owns, when given), each once. */
  agentIds(filter: {
    readonly visibility?: RunFilter['visibility'];
    readonly subjectKind: string;
    readonly subjectId: string;
    readonly involvingUserId?: string;
  }): Promise<string[]>;
  inputTriggers(
    runIds: readonly string[],
  ): Promise<
    ReadonlyMap<string, readonly { type: string; payload: unknown }[]>
  >;
  /** The newest ended run of each agent on each of the subjects (`subjectIds` of `subjectKind`), in no order. */
  lastEnded(subjectKind: string, subjectIds: readonly string[]): Promise<Run[]>;
  /** Active subject/agent pairs within this scope, once each. Callers decide visibility and approval rules. */
  workingOn(
    subjectKind: string,
    subjectIds: readonly string[],
  ): Promise<SubjectAgentWork[]>;
  /**
   * The open runs on one kind of subject, held ones with their runner and newest activity, queued ones with their
   * place in the claim order and what holds them; with every agent's load and the runners' (`shared/runs.ts`).
   * Whoever calls decides what of it a person may see.
   */
  workload(query: WorkloadQuery): Promise<Workload>;
  /**
   * Exactly why one queued run waits, as its row in `workload` would say after the claim's read-only diagnosis of its
   * candidate runners; null when the run does not exist or is not queued. Whoever calls decides what of it a person may
   * see.
   */
  /** A conversation supplies its binding (null when unbound), restricting the existing queue facts to that runner. */
  queueWait(
    runId: string,
    conversationRunnerId?: string | null,
    snapshot?: QueueWaitSnapshot,
  ): Promise<RunWait | null>;
  events(
    runId: string,
    afterSeq: number,
    limit: number,
    types?: readonly RunEventType[],
  ): Promise<RunEventPage>;
  /** The run a run token belongs to; `RUN_TOKEN_INVALID` otherwise. */
  authenticateToken(value: string): Promise<RunTokenIdentity>;
  self(identity: RunTokenIdentity): Promise<RunSelf>;
  /** The brief the run's latest attempt was given; 404 before its first claim. */
  brief(runId: string): Promise<RunBrief>;
  /** The subject's next run starts from a fresh working directory; its sessions are forgotten. */
  resetWorkspace(
    subject: { readonly kind: string; readonly id: string },
    byUserId: string,
  ): Promise<void>;
  /** The run's subject context, assembled again. */
  context(
    identity: RunTokenIdentity,
  ): Promise<Readonly<Record<string, unknown>>>;
  /** The runs on a subject that have not ended (queued or held), of one agent or of any, oldest first; read on `conn`. */
  openOn(
    conn: DatabaseConnection,
    subject: { readonly kind: string; readonly id: string },
    agentId?: string,
  ): Promise<Run[]>;
  /** The runs that have not ended on each of `subjectIds` of `subjectKind`, oldest first; read on `conn`. */
  openOnEach(
    conn: DatabaseConnection,
    subjectKind: string,
    subjectIds: readonly string[],
  ): Promise<Run[]>;
  /** The run's input not yet reported as handled, oldest first; read on `conn`. */
  pendingInputs(conn: DatabaseConnection, runId: string): Promise<RunInput[]>;
  /** The inputs given to runs on a subject since `since`, with the agent of their run and their payload as an object. */
  inputsSince(
    conn: DatabaseConnection,
    subject: { readonly kind: string; readonly id: string },
    since: Date,
  ): Promise<
    {
      readonly agentId: string;
      readonly type: string;
      readonly payload: Record<string, unknown>;
    }[]
  >;
  /** The summary of the newest completed run of an agent on a subject, other than `exceptRunId`. */
  lastSummary(
    conn: DatabaseConnection,
    key: {
      readonly agentId: string;
      readonly subjectKind: string;
      readonly subjectId: string;
    },
    exceptRunId: string,
  ): Promise<string | null>;
  /** The five latest terminal runs of this agent on this subject, with summaries capped at 400 characters. */
  recentSummaries(
    conn: DatabaseConnection,
    key: {
      readonly agentId: string;
      readonly subjectKind: string;
      readonly subjectId: string;
    },
    exceptRunId: string,
  ): Promise<RecentRunSummary[]>;
}

export interface RunServiceDeps extends TransitionDeps {
  readonly diagnose?: ClaimService['diagnose'];
  readonly tx: TxRunner;
  readonly ids: IdSource;
  readonly clock: Clock;
  readonly agents: Pick<AgentService, 'mayInvoke'>;
  readonly subjects: SubjectRegistry;
  /** The application CLI command, as a subject's context hears it. */
  readonly cliName: string;
  /** The application's name in prose (`agents.app.name`). */
  readonly appName: string;
  /** The runners and the jobs they hold. */
  readonly runners: WorkloadRunners & {
    find(conn: DatabaseConnection, id: string): Promise<Runner | null>;
  };
  /** Whether a runner would take work run as a person, for work someone asks to run as themselves. */
  readonly eligibility: Pick<ClaimEligibility, 'canClaim'>;
  readonly reconcileCommentConsent?: (unit: Tx, runId: string) => Promise<void>;
  /** Names of people, for the lists of run requests. */
  readonly people: Pick<People, 'names'>;
}

/** Work to queue now, as the person it runs as. */
interface Work {
  readonly runnerPinId?: string | null;
  /** A replacement is always a new run; it never merges into other work. */
  readonly retryOfRunId?: string;
  readonly preferActive?: boolean;
  readonly sourceRunId?: string;
  readonly commentRootRunId?: string | null;
  readonly commentExecution?: 'owner' | 'requester' | null;
  readonly commentOwnerKey?: string | null;
  readonly subject: EnqueueRequest['subject'];
  readonly threadScope: string;
  readonly freshSession?: boolean;
  readonly actorUserId: string;
  readonly requestedByUserId: string;
  readonly confirmedByUserId: string | null;
  readonly ownerUserId: string | null;
  readonly priority: number;
  readonly fireAt: string | null;
  readonly requires: readonly string[];
  readonly parentRunId?: string;
  readonly maxAttempts?: number;
  readonly input: NewInput;
}

/** Who a chain of work a run belongs to started with: who confirmed it, else who it was requested by. */
function chainSourceOf(run: RunRecord): string {
  return run.commentRootRunId
    ? (run.requestedByUserId ?? run.actorUserId)
    : (run.confirmedByUserId ?? run.requestedByUserId ?? run.actorUserId);
}

/** A delay as the moment a run may be claimed, or null for now (and for any moment already past). */
function fireAtOf(value: Date | string | undefined, now: Date): string | null {
  if (value === undefined) return null;
  const at = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(at.getTime())) throw invalid('fireAt is not a date.');
  return at.getTime() > now.getTime() ? at.toISOString() : null;
}

const COMMENT_CANCEL_DETAIL =
  'The personal runner request was declined or switched to the commenter.';

export function createRunService(deps: RunServiceDeps): RunService {
  const { tx, ids, clock } = deps;

  /** Ends one unfinished run of a declined chain; a run that moved since it was read rolls the decision back. */
  async function endCommentRun(
    unit: Tx,
    run: RunRecord,
    byUserId: string,
  ): Promise<void> {
    const ended = await finishRun(
      unit,
      deps,
      run,
      {
        status: 'cancelled',
        reason: null,
        detail: COMMENT_CANCEL_DETAIL,
        cancelledById: byUserId,
      },
      false,
      async () => {
        await deps.subjects
          .get(run.subjectKind)
          ?.sink?.onCancelRequested?.(
            unit,
            toRun({ ...run, cancelledById: byUserId }),
          );
      },
    );
    if (!ended) throw conflict('The comment work changed; read it again.');
  }

  const require = async (conn: Tx['conn'], id: string): Promise<RunRecord> => {
    const run = await findRunRecord(conn, id);
    if (!run) throw notFound('Run');
    return run;
  };

  async function insertInput(
    unit: Tx,
    runId: string,
    input: NewInput,
  ): Promise<string> {
    const id = ids.next();
    await inputsRepo(unit.conn).createOne({
      values: {
        id,
        runId,
        type: input.type,
        actorKind: input.actor.kind,
        actorId: input.actor.id,
        actorName: input.actor.name,
        text: input.text,
        payload: asJson(input.payload),
        createdAt: clock.now().toISOString(),
        deliveredAt: null,
        handledAt: null,
      },
    });
    unit.emit({ type: 'run.input', runId, inputId: id });
    await runsRepo(unit.conn).updateMany({
      filter: { id: runId, status: 'queued' },
      // New input may change the scopes its variables come from: the next claim tells again.
      values: { teamOnlyVariables: null },
    });
    return id;
  }

  async function requireInvocable(
    unit: Tx,
    agentId: string,
    userId: string,
  ): Promise<Agent> {
    const agent = await findAgent(unit.conn, agentId);
    if (!agent) throw notFound('Agent');
    if (agent.status !== 'enabled')
      throw precondition('AGENT_NOT_ENABLED', 'The agent is not enabled.');
    if (!deps.agents.mayInvoke(agent, userId))
      throw forbidden('You may not wake this agent.');
    return agent;
  }

  async function createRun(
    unit: Tx,
    agent: Agent,
    values: {
      readonly commentRootRunId?: string | null;
      readonly commentExecution?: 'owner' | 'requester' | null;
      readonly commentOwnerKey?: string | null;
      readonly subject: EnqueueRequest['subject'];
      readonly threadScope: string;
      readonly freshSession?: boolean;
      readonly runnerPinId?: string | null;
      readonly sessionId?: string | null;
      readonly tool?: string | null;
      readonly model?: string | null;
      readonly actorUserId: string;
      readonly requestedByUserId: string;
      readonly confirmedByUserId: string | null;
      readonly ownerUserId: string | null;
      readonly priority: number;
      readonly requires: readonly string[];
      readonly retryOfRunId: string | null;
      readonly availableAt?: string | null;
      readonly parentRunId?: string | null;
      readonly maxAttempts?: number;
    },
  ): Promise<string> {
    const now = clock.now().toISOString();
    const id = ids.next();
    await runsRepo(unit.conn).createOne({
      values: {
        id,
        agentId: agent.id,
        agentType: 'runner',
        runnerId: null,
        runnerPinId: values.runnerPinId ?? null,
        tool: values.tool ?? null,
        model: values.model ?? null,
        status: 'queued',
        priority: values.priority,
        attempt: 1,
        maxAttempts: values.maxAttempts ?? agent.maxAttempts,
        retryOfRunId: values.retryOfRunId,
        freshSession: values.freshSession === true,
        parentRunId: values.parentRunId ?? null,
        subjectKind: values.subject.kind,
        subjectId: values.subject.id,
        threadScope: values.threadScope,
        commentRootRunId:
          values.commentRootRunId === ''
            ? id
            : (values.commentRootRunId ?? null),
        commentExecution: values.commentExecution ?? null,
        commentOwnerKey: values.commentOwnerKey ?? null,
        actorUserId: values.actorUserId,
        requestedByUserId: values.requestedByUserId,
        confirmedByUserId: values.confirmedByUserId,
        ownerUserId: values.ownerUserId,
        // The actor's choice now: a later change applies to runs queued after it.
        runnerPreference: await runnerPreferenceOf(
          unit.conn,
          values.actorUserId,
        ),
        requires: cleanList([...values.requires]),
        acceptsInput: false,
        availableAt: values.availableAt ?? null,
        queueEnteredAt: now,
        leaseExpiresAt: null,
        dispatchedAt: null,
        startedAt: null,
        finishedAt: null,
        lastActivityAt: null,
        cancelRequestedAt: null,
        cancelledById: null,
        failureReason: null,
        failureDetail: null,
        failureParams: null,
        summary: null,
        sessionId: values.sessionId ?? null,
        workDir: null,
        directoryKey: null,
        claimFailures: 0,
        teamOnlyVariables: null,
        payloadFingerprint: null,
        createdAt: now,
        updatedAt: now,
      },
    });
    unit.emit({ type: 'run.queued', runId: id, agentId: agent.id });
    unit.emit({ type: 'run.changed', runId: id, status: 'queued' });
    return id;
  }

  /** A waiting run takes on the more urgent priority and the earlier moment of the work merged into it. */
  async function hurry(
    unit: Tx,
    run: RunRecord,
    priority: number,
    fireAt: string | null,
  ): Promise<void> {
    const values: Record<string, unknown> = {};
    if (priority < Number(run.priority)) values.priority = priority;
    if (
      run.availableAt &&
      (fireAt === null || Date.parse(fireAt) < Date.parse(run.availableAt))
    )
      values.availableAt = fireAt;
    if (Object.keys(values).length === 0) return;
    await runsRepo(unit.conn).updateMany({
      filter: (f) =>
        f.and([f.string('id').eq(run.id), f.string('status').eq('queued')]),
      values: { ...values, updatedAt: clock.now().toISOString() },
    });
  }

  async function usageOf(
    conn: Tx['conn'],
    runId: string,
  ): Promise<RunUsageTotal[]> {
    const rows = await usageRepo(conn).findMany({ filter: { runId } });
    const totals = new Map<string, RunUsageTotal>();
    for (const row of rows) {
      const key = `${row.tool}\u0000${row.model ?? ''}`;
      const total = totals.get(key) ?? {
        tool: row.tool,
        model: row.model,
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        reasoningTokens: 0,
      };
      totals.set(key, {
        ...total,
        inputTokens: total.inputTokens + Number(row.inputTokens),
        outputTokens: total.outputTokens + Number(row.outputTokens),
        cacheReadTokens: total.cacheReadTokens + Number(row.cacheReadTokens),
        cacheWriteTokens: total.cacheWriteTokens + Number(row.cacheWriteTokens),
        reasoningTokens: total.reasoningTokens + Number(row.reasoningTokens),
      });
    }
    return [...totals.values()];
  }

  /** Legacy runs have no snapshots; report their known primary-tool models without inventing attempt boundaries. */
  async function readRuns(records: readonly RunRecord[]): Promise<Run[]> {
    const runs = records.map(toRun);
    const legacy = runs.filter(
      (run) =>
        run.executions?.length === 0 &&
        (run.dispatchedAt !== null ||
          run.tool !== null ||
          run.modelService !== null),
    );
    if (legacy.length === 0) return runs;
    const usage = await usageRepo(tx.read()).findMany({
      select: (select) => select.fields('runId', 'tool', 'model'),
      distinct: ['runId', 'tool', 'model'],
      filter: (f) =>
        f.and([
          f.string('model').ne(null),
          f.or(
            legacy.map((run) =>
              f.and([
                f.string('runId').eq(run.id),
                f.string('tool').eq(run.tool ?? 'online'),
              ]),
            ),
          ),
        ]),
    });
    const models = new Map<string, string[]>();
    for (const row of usage)
      if (row.model)
        models.set(row.runId, [...(models.get(row.runId) ?? []), row.model]);
    return runs.map((run) =>
      run.executions?.length
        ? run
        : {
            ...run,
            actualModels: models.get(run.id) ?? [],
          },
    );
  }

  /** Cross-root appends require both sources to retain the same owner's authorization. */
  async function equivalentCommentAuthority(
    unit: Tx,
    run: RunRecord,
    work: Work,
  ): Promise<boolean> {
    if (
      run.ownerUserId !== work.ownerUserId ||
      (run.commentOwnerKey ?? null) !== (work.commentOwnerKey ?? null) ||
      (run.commentExecution ?? 'owner') !== (work.commentExecution ?? 'owner')
    )
      return false;
    if ((run.commentRootRunId ?? null) === (work.commentRootRunId ?? null)) {
      if (!run.commentRootRunId) return true;
      const root = await findCommentRoot(unit.conn, run.commentRootRunId);
      // Requester execution keeps its own identity; it does not borrow the owner's consent.
      if (root.commentExecution === 'requester')
        return (
          root.actorUserId === work.actorUserId &&
          (await currentCommentOwner(unit.conn, deps.subjects, root))
        );
      return await authorizedRoot(root);
    }
    if (
      work.commentExecution === 'requester' ||
      run.commentExecution === 'requester' ||
      !work.sourceRunId
    )
      return false;
    const source = await findRunRecord(unit.conn, work.sourceRunId);
    if (
      !source ||
      source.subjectKind !== run.subjectKind ||
      source.subjectId !== run.subjectId ||
      source.ownerUserId !== run.ownerUserId ||
      source.actorUserId !== run.actorUserId
    )
      return false;
    const sourceRoot = source.commentRootRunId
      ? await findCommentRoot(unit.conn, source.commentRootRunId)
      : source;
    const targetRoot = run.commentRootRunId
      ? await findCommentRoot(unit.conn, run.commentRootRunId)
      : run;
    return (
      (await authorizedRoot(sourceRoot)) && (await authorizedRoot(targetRoot))
    );

    async function authorizedRoot(root: RunRecord) {
      if (!(await currentCommentOwner(unit.conn, deps.subjects, root)))
        return false;
      if (!root.commentRootRunId)
        return chainSourceOf(root) === root.ownerUserId;
      const { decision } = await commentConsent(unit.conn, root);
      if (decision === 'pending' || decision === 'rejected') return false;
      return (
        decision === 'confirmed' || (await commentFromOwner(unit.conn, root))
      );
    }
  }

  /**
   * Queues `work` for `agent`: it joins the run working on its key while that run can still be told, else the run
   * waiting for it, else starts a new run.
   */
  async function queue(
    unit: Tx,
    agent: Agent,
    work: Work,
  ): Promise<RunEnqueued> {
    if (work.commentRootRunId) {
      // A plain read: the root's subject never changes, and the agent lock below serializes the chain's enqueues.
      const root = await findCommentRoot(unit.conn, work.commentRootRunId);
      if (
        root.subjectKind !== work.subject.kind ||
        root.subjectId !== work.subject.id
      )
        throw invalid('A comment authorization cannot cross subjects.');
    }
    // Serializes enqueues and claims for this agent, so a key never gets two waiting runs.
    await lockAgentForClaim(unit.conn, agent.id, clock.now().toISOString());
    if (work.preferActive) {
      const commentId = jsonObject(work.input.payload).commentId;
      if (typeof commentId === 'string') {
        const prior = await inputsRepo(unit.conn).findOne({
          filter: (f) =>
            f.and([
              f.string('type').eq('comment'),
              f.json('payload').path(['commentId']).eq(commentId),
              f
                .relation('run')
                .some((r) =>
                  r.and([
                    r.string('agentId').eq(agent.id),
                    r.string('subjectKind').eq(work.subject.kind),
                    r.string('subjectId').eq(work.subject.id),
                  ]),
                ),
            ]),
        });
        if (prior) {
          const run = (await findRunRecord(unit.conn, prior.runId))!;
          return {
            runId: run.id,
            inputId: prior.id,
            outcome: 'appended',
            status: run.status,
            duplicate: true,
          };
        }
      }
    }
    const key = {
      agentId: agent.id,
      subjectKind: work.subject.kind,
      subjectId: work.subject.id,
      threadScope: work.threadScope,
    };
    // Only into work done as the same person: merged into another's run, it would borrow their identity, or wait
    // for a runner that never takes it.
    const unfiltered = await runsOfKey(
      unit.conn,
      key,
      ['queued', ...ACTIVE],
      work.actorUserId,
    );
    const open = unfiltered.filter(
      (run) =>
        (run.commentRootRunId ?? null) === (work.commentRootRunId ?? null) &&
        (run.commentExecution ?? null) === (work.commentExecution ?? null),
    );
    let working: RunRecord | undefined;
    for (let candidate of work.preferActive ? unfiltered : open) {
      if (
        work.freshSession ||
        candidate.cancelRequestedAt ||
        !(
          candidate.status === 'dispatched' ||
          (candidate.status === 'running' && Boolean(candidate.acceptsInput))
        )
      )
        continue;
      if (work.preferActive) {
        if (
          !candidate.runnerId ||
          !['claude', 'codex', 'pi', 'opencode'].includes(candidate.tool ?? '')
        )
          continue;
        const runner = await deps.runners.find(unit.conn, candidate.runnerId);
        if (!runner?.features.includes('steer')) continue;
      }
      for (let attempt = 0; attempt < 4; attempt += 1) {
        if (
          work.preferActive &&
          !(await equivalentCommentAuthority(unit, candidate, work))
        )
          break;
        const input = {
          id: '',
          at: clock.now().toISOString(),
          ...work.input,
          ...(candidate.commentRootRunId
            ? {
                payload: {
                  ...jsonObject(work.input.payload),
                  commentRootRunId: candidate.commentRootRunId,
                },
              }
            : {}),
        };
        if (
          (await gateInputs(unit.conn, deps, candidate, agent, [input]))
            .length === 0
        )
          break;
        const touched = await runsRepo(unit.conn).updateMany({
          filter: (f) =>
            f.and([
              f.string('id').eq(candidate.id),
              f.string('status').eq(candidate.status),
              f.number('revision').eq(candidate.revision),
              f.date('cancelRequestedAt').empty(),
            ]),
          values: { updatedAt: clock.now().toISOString() },
        });
        if (touched.updatedCount === 1) {
          working = candidate;
          break;
        }
        const current = await findRunRecord(unit.conn, candidate.id);
        if (
          !current ||
          current.cancelRequestedAt ||
          !(
            current.status === 'dispatched' ||
            (current.status === 'running' && current.acceptsInput)
          )
        )
          break;
        // A claim/start may change the holder or tool; re-evaluate those on a subsequent dispatch.
        if (
          current.actorUserId !== work.actorUserId ||
          current.threadScope !== work.threadScope ||
          current.runnerId !== candidate.runnerId ||
          current.tool !== candidate.tool
        )
          break;
        candidate = current;
        if (attempt === 3)
          throw conflict(
            'The run revision changed during append; retry the dispatch.',
          );
      }
      if (working) break;
    }
    const waiting = open.find((run) => run.status === 'queued');
    const target = working ?? waiting;
    if (target && work.retryOfRunId)
      throw precondition(
        'AGENT_BUSY',
        'The agent is already working on this.',
        {
          runId: target.id,
        },
      );
    const commentInput = (rootId: string | null | undefined): NewInput =>
      rootId
        ? {
            ...work.input,
            payload: {
              ...jsonObject(work.input.payload),
              commentRootRunId: rootId,
            },
          }
        : work.input;
    if (!working && waiting)
      await hurry(unit, waiting, work.priority, work.fireAt);
    if (target) {
      if (!working && work.freshSession && !target.freshSession)
        await runsRepo(unit.conn).updateMany({
          filter: { id: target.id, status: 'queued' },
          values: { freshSession: true, updatedAt: clock.now().toISOString() },
        });
      const inputId = await insertInput(
        unit,
        target.id,
        commentInput(target.commentRootRunId),
      );
      return {
        runId: target.id,
        outcome: working ? 'appended' : 'merged',
        status: target.status,
        inputId,
      };
    }
    const runId = await createRun(unit, agent, {
      commentRootRunId: work.commentRootRunId,
      commentExecution: work.commentExecution,
      commentOwnerKey: work.commentOwnerKey,
      freshSession: work.freshSession,
      runnerPinId: work.runnerPinId,
      subject: work.subject,
      threadScope: work.threadScope,
      actorUserId: work.actorUserId,
      requestedByUserId: work.requestedByUserId,
      confirmedByUserId: work.confirmedByUserId,
      ownerUserId: work.ownerUserId,
      priority: work.priority,
      requires: work.requires,
      retryOfRunId: work.retryOfRunId ?? null,
      availableAt: work.fireAt,
      ...(work.parentRunId ? { parentRunId: work.parentRunId } : {}),
      ...(work.maxAttempts ? { maxAttempts: work.maxAttempts } : {}),
    });
    const inputId = await insertInput(
      unit,
      runId,
      commentInput(
        work.commentRootRunId === '' ? runId : work.commentRootRunId,
      ),
    );
    return { runId, outcome: 'created', status: 'queued', inputId };
  }

  /**
   * Cancels a queued or failed run that is being replaced (`EnqueueRequest.replacesRunId`), under its agent's lock and
   * revision. Not a stop request: the subject's cancel hooks do not run, since its work continues in the replacement.
   */
  async function withdrawReplaced(
    unit: Tx,
    runId: string,
    subject: EnqueueRequest['subject'],
    byUserId: string,
  ): Promise<void> {
    const target = await require(unit.conn, runId);
    await lockAgentForClaim(
      unit.conn,
      target.agentId,
      clock.now().toISOString(),
    );
    const run = await require(unit.conn, runId);
    if (run.subjectKind !== subject.kind || run.subjectId !== subject.id)
      throw invalid('A replacement cannot cross subjects.');
    const retried = await runsRepo(unit.conn).findOne({
      filter: { retryOfRunId: run.id },
    });
    if (retried)
      throw precondition(
        'RUN_ALREADY_RETRIED',
        'This run has already been retried.',
        { runId: retried.id },
      );
    if (run.status === 'queued') {
      const ended = await finishRun(
        unit,
        deps,
        run,
        { status: 'cancelled', reason: 'cancelled', cancelledById: byUserId },
        true,
      );
      if (!ended) throw conflict('The run changed; try again.');
      return;
    }
    if (run.status !== 'failed')
      throw precondition(
        'RUN_NOT_RETRYABLE',
        'Only a queued or failed run can be replaced.',
      );
    const now = clock.now().toISOString();
    const changed = await runsRepo(unit.conn).updateMany({
      filter: { id: run.id, status: 'failed', revision: run.revision },
      values: { status: 'cancelled', cancelledById: byUserId, updatedAt: now },
    });
    if (changed.updatedCount !== 1)
      throw conflict('The run changed; try again.');
    unit.emit({
      type: 'run.changed',
      ...(run.runnerPinId ? { quotaWait: false } : {}),
      runId: run.id,
      status: 'cancelled',
    });
  }

  /** The source of the chain of work a request belongs to (`EnqueueRequest.requestedByUserId`). */
  async function sourceOf(unit: Tx, request: EnqueueRequest): Promise<string> {
    if (
      request.comment &&
      request.input.actor.kind === 'user' &&
      jsonObject(request.input.payload).byAgent !== true &&
      (request.requestedByUserId ?? request.actorUserId)
    )
      return (request.requestedByUserId ?? request.actorUserId)!;
    if (request.causedByRunId) {
      const cause = await findRunRecord(unit.conn, request.causedByRunId);
      if (!cause) throw invalid('causedByRunId names no run.');
      return request.comment
        ? (cause.requestedByUserId ?? cause.actorUserId)
        : chainSourceOf(cause);
    }
    const source =
      request.requestedByUserId ??
      request.actorUserId ??
      request.responsibleUserId;
    if (!source)
      throw invalid(
        'Name who woke the agent: actorUserId, requestedByUserId or responsibleUserId.',
      );
    return source;
  }

  async function selectedIdentity(
    unit: Tx,
    request: EnqueueRequest,
    commentExecution?: RunRecord['commentExecution'],
  ) {
    const identity = await deps.subjects
      .get(request.subject.kind)
      ?.actsAs?.(unit.conn, {
        subjectId: request.subject.id,
        agentId: request.agentId,
        causedByRunId: request.causedByRunId,
        commentExecution,
        actorUserId: request.actorUserId,
        inputs: [request.input],
      });
    if (identity && !identity.actorUserId)
      throw new ProtocolError(
        'FORBIDDEN',
        'The subject has no valid execution identity.',
        { identityReason: identity.reason ?? 'noOwner' },
      );
    return identity;
  }

  /** Refuses work run as `userId` when no runner they may use can run the agent now: it would only wait. */
  async function requireRunnerFor(
    unit: Tx,
    agent: Agent,
    userId: string,
    requires: readonly string[],
  ): Promise<void> {
    // By the claim's own rules, the agent's variables included; the subject's are the claim's to check.
    if (
      !(await deps.eligibility.canClaim(unit.conn, agent, {
        actorUserId: userId,
        requires: requires as RunnerFeature[],
      }))
    )
      throw precondition(
        'NO_RUNNER_AVAILABLE',
        'No runner you may use can run this agent now: connect one of your own, or ask the person who answers for this to confirm it.',
        { agentId: agent.id },
      );
  }

  const requests = createRunRequestService({
    tx,
    ids,
    clock,
    people: deps.people,
    currentResponsible: (unit, subject) =>
      deps.subjects
        .get(subject.kind)
        ?.responsibleUserId?.(unit.conn, subject.id),
    mayInvoke: (agent, userId) => deps.agents.mayInvoke(agent, userId),
    requireInvocable,
    requireRunnerFor,
    prepareCommentActor: async (record, byUserId) => {
      const mayRead = deps.subjects.get(
        record.subjectKind,
      )?.commentActorMayRead;
      if (mayRead && !(await mayRead(record.subjectId, byUserId)))
        throw forbidden('The acting user may no longer read this issue.');
    },
    checkCommentRequest: async (unit, record) => {
      const root = await findCommentRoot(unit.conn, record.commentRootRunId!);
      if (
        !(await currentCommentOwner(unit.conn, deps.subjects, root)) ||
        root.commentExecution !== 'owner' ||
        root.ownerUserId !== record.responsibleUserId ||
        (root.commentOwnerKey ?? null) !== (record.commentOwnerKey ?? null)
      )
        throw precondition(
          'RUN_REQUEST_SETTLED',
          'This comment request belongs to an earlier owner assignment.',
        );
    },
    releaseCommentRequest: async (unit, record, byUserId) => {
      const run = await findRunRecord(unit.conn, record.commentRunId!);
      if (
        !run ||
        run.status !== 'queued' ||
        run.commentRootRunId !== record.commentRootRunId
      )
        throw precondition(
          'RUN_REQUEST_SETTLED',
          'The requested work is no longer waiting.',
        );
      const inputs = await pendingInputs(unit.conn, run.id);
      const now = clock.now().toISOString();
      // Guarded on the requested run itself: a claim that took it first wins, and this confirmation rolls back.
      const released = await runsRepo(unit.conn).updateMany({
        filter: { id: run.id, status: 'queued' },
        values: { confirmedByUserId: byUserId, updatedAt: now },
      });
      if (released.updatedCount !== 1)
        throw precondition(
          'RUN_REQUEST_SETTLED',
          'The requested work is no longer waiting.',
        );
      await runsRepo(unit.conn).updateMany({
        filter: {
          commentRootRunId: record.commentRootRunId!,
          status: 'queued',
          actorUserId: record.responsibleUserId,
        },
        values: { confirmedByUserId: byUserId, updatedAt: now },
      });
      unit.emit({ type: 'run.changed', runId: run.id, status: 'queued' });
      return {
        runId: run.id,
        outcome: 'merged',
        status: 'queued',
        inputId: inputs[0].id,
      };
    },
    cancelCommentRequest: async (unit, record, byUserId) => {
      for (const run of await runsRepo(unit.conn).findMany({
        filter: { commentRootRunId: record.commentRootRunId! },
      }))
        if (!isTerminal(run.status)) await endCommentRun(unit, run, byUserId);
    },
    runCommentAsRequester: async (unit, record, byUserId) => {
      // Queuing the replacements takes their agents' rows, as claims do before they take a run. Taking every agent of
      // the chain first, in one order, keeps this from holding a run a claim waits on while it waits for that claim.
      const agentIds = new Set(
        (
          await runsRepo(unit.conn).findMany({
            filter: { commentRootRunId: record.commentRootRunId! },
          })
        ).map((run) => run.agentId),
      );
      for (const agentId of [...agentIds].sort())
        await lockAgentForClaim(unit.conn, agentId, clock.now().toISOString());
      const chain = await runsRepo(unit.conn).findMany({
        filter: { commentRootRunId: record.commentRootRunId! },
        sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
      });
      const targets = [];
      for (const old of chain) {
        // Rejection ends the queued chain, but leaves its inputs unhandled. Do not revive independently ended work.
        const declined =
          record.status === 'rejected' &&
          old.status === 'cancelled' &&
          old.cancelledById === record.responsibleUserId &&
          old.failureDetail === COMMENT_CANCEL_DETAIL;
        if (isTerminal(old.status) && !declined) continue;
        const inputs = await pendingInputs(unit.conn, old.id);
        if (inputs.length === 0) continue;
        await selectedIdentity(
          unit,
          {
            agentId: old.agentId,
            subject: { kind: old.subjectKind, id: old.subjectId },
            input: toInput(inputs[0]),
            actorUserId: byUserId,
          },
          'requester',
        );
        const agent = await requireInvocable(unit, old.agentId, byUserId);
        const requires = stringArray(old.requires);
        await requireRunnerFor(unit, agent, byUserId, requires);
        targets.push({ old, inputs, agent, requires });
      }
      if (!targets.length)
        throw precondition(
          'RUN_REQUEST_SETTLED',
          'No comment work is still waiting.',
        );
      // Validate all targets before stopping any of them. Each stop is guarded on the status read, so a run a claim took
      // meanwhile rolls this back rather than being replaced twice; the settled request covers repeat clicks.
      for (const old of chain)
        if (!isTerminal(old.status)) await endCommentRun(unit, old, byUserId);
      const replacements = new Map<string, RunEnqueued>();
      let rootId: string | undefined;
      for (const { old, inputs, agent, requires } of targets) {
        const first = inputs[0];
        const next = await queue(unit, agent, {
          commentRootRunId: rootId ?? '',
          commentExecution: 'requester',
          commentOwnerKey: record.commentOwnerKey ?? null,
          freshSession: Boolean(old.freshSession),
          subject: { kind: old.subjectKind, id: old.subjectId },
          threadScope: old.threadScope,
          actorUserId: byUserId,
          requestedByUserId: byUserId,
          confirmedByUserId: null,
          ownerUserId: old.ownerUserId,
          priority: Number(old.priority),
          fireAt: fireAtOf(old.availableAt ?? undefined, clock.now()),
          requires,
          maxAttempts: Number(old.maxAttempts),
          input: toInput(first),
        });
        rootId ??= next.runId;
        replacements.set(old.id, next);
        for (const input of inputs.slice(1))
          await insertInput(unit, next.runId, {
            ...toInput(input),
            payload: { ...jsonObject(input.payload), commentRootRunId: rootId },
          });
      }
      // Remap causal references only for replaced work; completed ancestors remain the original historical runs.
      for (const { old } of targets) {
        const next = replacements.get(old.id)!;
        if (old.parentRunId)
          await runsRepo(unit.conn).updateMany({
            filter: { id: next.runId },
            values: {
              parentRunId:
                replacements.get(old.parentRunId)?.runId ?? old.parentRunId,
            },
          });
        for (const input of await pendingInputs(unit.conn, next.runId)) {
          const payload = jsonObject(input.payload);
          const cause =
            typeof payload.causedByRunId === 'string'
              ? replacements.get(payload.causedByRunId)
              : undefined;
          if (cause)
            await inputsRepo(unit.conn).updateMany({
              filter: { id: input.id },
              values: {
                payload: asJson({ ...payload, causedByRunId: cause.runId }),
              },
            });
        }
      }
      const rootInputs = await pendingInputs(unit.conn, rootId!);
      if (
        !rootInputs.some(
          (input) =>
            input.type === record.inputType &&
            input.text === record.inputText &&
            jsonObject(input.payload).commentId ===
              jsonObject(record.inputPayload).commentId,
        )
      ) {
        const sourceId = await insertInput(unit, rootId!, {
          type: record.inputType as NewInput['type'],
          actor: {
            kind: record.inputActorKind as NewInput['actor']['kind'],
            id: record.inputActorId,
            name: record.inputActorName,
          },
          text: record.inputText,
          payload: {
            ...jsonObject(record.inputPayload),
            commentSourceSnapshot: true,
            commentRootRunId: rootId,
          },
        });
        await inputsRepo(unit.conn).updateMany({
          filter: { id: sourceId },
          values: { handledAt: clock.now().toISOString() },
        });
      }
      return (
        replacements.get(record.commentRunId!) ??
        replacements.values().next().value!
      );
    },
    direct: async (unit, run) => {
      const identity = await selectedIdentity(unit, {
        agentId: run.agent.id,
        subject: run.subject,
        input: run.input,
        actorUserId: run.actorUserId,
      });
      const actorUserId = identity?.actorUserId ?? run.actorUserId;
      const agent = await requireInvocable(unit, run.agent.id, actorUserId);
      return queue(unit, agent, {
        freshSession: run.freshSession,
        subject: run.subject,
        threadScope: run.threadScope,
        actorUserId,
        requestedByUserId: run.requestedByUserId,
        confirmedByUserId: run.confirmedByUserId,
        ownerUserId: identity ? actorUserId : run.ownerUserId,
        priority: run.priority,
        fireAt: fireAtOf(run.fireAt ?? undefined, clock.now()),
        requires: run.requires,
        ...(run.maxAttempts === null ? {} : { maxAttempts: run.maxAttempts }),
        input: run.input,
      });
    },
  });

  return {
    enqueue: (request, outer) =>
      tx.run(async (unit): Promise<EnqueueResult> => {
        const source = await sourceOf(unit, request);
        const cause = request.causedByRunId
          ? await findRunRecord(unit.conn, request.causedByRunId)
          : null;
        const inherited =
          !request.comment &&
          cause?.commentRootRunId &&
          cause.subjectKind === request.subject.kind &&
          cause.subjectId === request.subject.id
            ? cause
            : null;
        const commentRootRunId =
          request.comment?.rootRunId ??
          inherited?.commentRootRunId ??
          (request.comment ? '' : null);
        const commentExecution =
          inherited?.commentExecution ?? (request.comment ? 'owner' : null);
        const commentOwnerKey =
          request.comment?.ownerKey ?? inherited?.commentOwnerKey ?? null;
        const identity = await selectedIdentity(
          unit,
          request,
          commentExecution,
        );
        const responsible = identity
          ? null
          : (request.responsibleUserId ?? null);
        const threadScope = request.threadScope ?? DEFAULT_THREAD;
        const foreign = responsible !== null && source !== responsible;
        if (foreign && (request.execution ?? 'auto') === 'auto') {
          // A consultation's asker waits for its answer at once: it can never wait for someone's confirmation.
          if (request.parentRunId)
            throw invalid(
              'A consultation cannot wait for confirmation: name no responsible for it.',
            );
          // Someone else's work waits for the responsible, who must be able to run it once they confirm it.
          const agent = await requireInvocable(unit, request.agentId, source);
          if (!deps.agents.mayInvoke(agent, responsible))
            throw forbidden(
              'The person who answers for this may not wake this agent.',
            );
          const created = await insertRunRequest(
            unit,
            { ids, clock },
            {
              agentId: agent.id,
              freshSession: request.freshSession,
              subject: request.subject,
              threadScope,
              responsibleUserId: responsible,
              requestedByUserId: source,
              ownerUserId: request.ownerUserId ?? null,
              priority: request.priority ?? 0,
              requires: request.requires ?? [],
              fireAt: fireAtOf(request.fireAt, clock.now()),
              maxAttempts: request.maxAttempts ?? null,
              input: request.input,
            },
          );
          return {
            outcome: 'pending',
            requestId: created.id,
            status: 'pending',
            runId: null,
            inputId: null,
          };
        }
        // As the responsible when they caused it; as the source when they run it as themselves (`mine`); as whoever
        // woke the agent when nobody answers for the subject.
        const actorUserId =
          (commentExecution === 'requester'
            ? inherited?.actorUserId
            : identity?.actorUserId) ??
          (foreign ? source : (responsible ?? request.actorUserId ?? source));
        const agent = await requireInvocable(
          unit,
          request.agentId,
          actorUserId,
        );
        if (foreign)
          await requireRunnerFor(
            unit,
            agent,
            actorUserId,
            request.requires ?? [],
          );
        if (request.replacesRunId)
          await withdrawReplaced(
            unit,
            request.replacesRunId,
            request.subject,
            request.actorUserId ?? actorUserId,
          );
        const result = await queue(unit, agent, {
          ...(request.replacesRunId
            ? { retryOfRunId: request.replacesRunId }
            : {}),
          preferActive: request.preferActive,
          sourceRunId: request.causedByRunId,
          commentRootRunId,
          commentExecution,
          commentOwnerKey,
          freshSession: request.freshSession,
          runnerPinId: request.runnerId,
          subject: request.subject,
          threadScope,
          actorUserId,
          requestedByUserId: source,
          confirmedByUserId: inherited?.confirmedByUserId ?? null,
          ownerUserId:
            commentExecution === 'requester'
              ? (inherited?.ownerUserId ?? request.ownerUserId ?? null)
              : identity
                ? actorUserId
                : (request.ownerUserId ?? null),
          priority: request.priority ?? 0,
          fireAt: fireAtOf(request.fireAt, clock.now()),
          requires: request.requires ?? [],
          ...(request.parentRunId ? { parentRunId: request.parentRunId } : {}),
          ...(request.maxAttempts ? { maxAttempts: request.maxAttempts } : {}),
          input: request.input,
        });
        if (commentRootRunId !== null)
          await deps.reconcileCommentConsent?.(unit, result.runId);
        return result;
      }, outer),

    requests,

    identityInputs: async (conn, runId) => {
      const run = await findRunRecord(conn, runId);
      if (!run) return null;
      const inputs = await inputsRepo(conn).findMany({ filter: { runId } });
      return { run: toRun(run), inputs: inputs.map(toInput) };
    },

    identityInputsMany: async (conn, runIds) => {
      const result = new Map<string, { run: Run; inputs: RunInput[] }>();
      const ids = [...new Set(runIds)];
      // Bound parameter counts also on SQLite; progress reads need at most 100 ids.
      for (let offset = 0; offset < ids.length; offset += 500) {
        const runs = await runsRepo(conn).findMany({
          filter: (f) =>
            f.or(
              ids
                .slice(offset, offset + 500)
                .map((id) => f.string('id').eq(id)),
            ),
        });
        if (!runs.length) continue;
        for (const run of runs)
          result.set(run.id, { run: toRun(run), inputs: [] });
        const inputs = await inputsRepo(conn).findMany({
          filter: (f) => f.or(runs.map((run) => f.string('runId').eq(run.id))),
        });
        for (const input of inputs)
          result.get(input.runId)!.inputs.push(toInput(input));
      }
      return result;
    },

    addInput: (runId, input, outer) =>
      tx.run(async (unit) => {
        const run = await require(unit.conn, runId);
        if (
          run.commentRootRunId &&
          input.type === 'comment' &&
          jsonObject(input.payload).commentRootRunId !== run.commentRootRunId
        )
          throw forbidden(
            'A comment must be queued in its own authorized run chain.',
          );
        if (isTerminal(run.status))
          throw new ProtocolError(
            'RUN_NOT_ACTIVE',
            `The run is ${run.status}.`,
          );
        if (isActive(run.status)) {
          let current = run;
          for (let attempt = 0; attempt < 4; attempt += 1) {
            const updated = await runsRepo(unit.conn).updateMany({
              filter: {
                id: current.id,
                status: current.status,
                revision: current.revision,
              },
              values: { updatedAt: clock.now().toISOString() },
            });
            if (updated.updatedCount === 1)
              return insertInput(unit, current.id, input);
            current = await require(unit.conn, run.id);
            if (!isActive(current.status))
              throw conflict('The run moved on before input was appended.');
          }
          throw conflict(
            'The run revision changed during append; retry the input.',
          );
        }
        return insertInput(unit, run.id, input);
      }, outer),

    cancel: (runId, byUserId, outer, request) =>
      tx.run(async (unit) => {
        const run = await require(unit.conn, runId);
        if (isTerminal(run.status))
          throw new ProtocolError(
            'RUN_NOT_ACTIVE',
            `The run is ${run.status}.`,
          );
        if (run.status === 'queued') {
          const ended = await finishRun(
            unit,
            deps,
            run,
            {
              status: 'cancelled',
              reason: 'cancelled',
              cancelledById: byUserId,
            },
            false,
            async () => {
              await deps.subjects
                .get(run.subjectKind)
                ?.sink?.onCancelRequested?.(
                  unit,
                  toRun({ ...run, cancelledById: byUserId }),
                  request,
                );
            },
          );
          if (!ended) throw conflict('The run changed; try again.');
          return toRun(ended);
        }
        if (!run.cancelRequestedAt) {
          const now = clock.now().toISOString();
          const updated = await runsRepo(unit.conn).updateMany({
            filter: { id: run.id, status: run.status, revision: run.revision },
            values: {
              cancelRequestedAt: now,
              cancelledById: byUserId,
              updatedAt: now,
            },
          });
          if (updated.updatedCount !== 1)
            throw conflict('The run changed; try again.');
          await deps.subjects.get(run.subjectKind)?.sink?.onCancelRequested?.(
            unit,
            toRun({
              ...run,
              cancelRequestedAt: now,
              cancelledById: byUserId,
            }),
            request,
          );
          unit.emit({ type: 'run.changed', runId: run.id, status: run.status });
        }
        return toRun(await require(unit.conn, run.id));
      }, outer),

    withdrawQueued: (request, outer) =>
      tx.run(async (unit) => {
        const { subject } = request;
        if (!subject && !request.agentId)
          throw invalid('Withdrawing queued runs needs a subject or an agent.');
        const queued = await runsRepo(unit.conn).findMany({
          filter: (f) =>
            f.and([
              ...(subject
                ? [
                    f.string('subjectKind').eq(subject.kind),
                    f.string('subjectId').eq(subject.id),
                  ]
                : []),
              f.string('status').eq('queued'),
              ...(request.agentId
                ? [f.string('agentId').eq(request.agentId)]
                : []),
              ...(request.actorUserId
                ? [f.string('actorUserId').eq(request.actorUserId)]
                : []),
            ]),
        });
        const ended: Run[] = [];
        for (const run of queued) {
          const done = await finishRun(unit, deps, run, {
            status: 'cancelled',
            reason: 'cancelled',
            ...(request.byUserId ? { cancelledById: request.byUserId } : {}),
            ...(request.detail ? { detail: request.detail } : {}),
          });
          if (done) ended.push(toRun(done));
        }
        return ended;
      }, outer),

    retry: async (runId, byUserId, source = 'api') => {
      const target = await require(tx.read(), runId);
      // Resolve collection metadata outside the transaction too. The lock must
      // precede consistent reads so repeatable-read databases see a concurrent
      // retry that committed while this request waited for the lock.
      await findAgent(tx.read(), target.agentId);
      return tx.run(async (unit) => {
        await lockAgentForClaim(
          unit.conn,
          target.agentId,
          clock.now().toISOString(),
        );
        const run = await require(unit.conn, runId);
        if (run.status !== 'failed' && run.status !== 'cancelled')
          throw precondition(
            'RUN_NOT_RETRYABLE',
            'Only a failed or cancelled run can be retried.',
          );
        if (run.parentRunId)
          throw precondition(
            'RUN_NOT_RETRYABLE',
            'A consultation is not retried: the agent that asked asks again.',
          );
        // The agent lock serializes retry and enqueue across server instances. Check
        // the relationship even after the replacement has already ended.
        const retried = await runsRepo(unit.conn).findOne({
          filter: { retryOfRunId: run.id },
          sort: (sort) => [
            sort.field('createdAt').asc(),
            sort.field('id').asc(),
          ],
        });
        if (retried)
          throw precondition(
            'RUN_ALREADY_RETRIED',
            'This run has already been retried.',
            {
              runId: retried.id,
            },
          );
        // Take the original over by its revision. The conditional write reads the latest row on every dialect, so a
        // replacement (`replacesRunId`) whose transaction read an older snapshot before the lock fails to cancel it,
        // and this retry fails if a replacement committed first.
        const taken = await runsRepo(unit.conn).updateMany({
          filter: { id: run.id, status: run.status, revision: run.revision },
          values: { updatedAt: clock.now().toISOString() },
        });
        if (taken.updatedCount !== 1)
          throw conflict('The run changed; try again.');
        const previousInputs = await inputsRepo(unit.conn).findMany({
          filter: { runId: run.id },
        });
        if (
          !run.commentRootRunId &&
          deps.subjects.get(run.subjectKind)?.commentOwnerKey &&
          previousInputs.some(
            (input) =>
              input.type === 'comment' &&
              !(
                input.actorKind === 'user' &&
                input.actorId === run.ownerUserId &&
                jsonObject(input.payload).byAgent !== true
              ),
          )
        )
          throw precondition(
            'RUN_NOT_RETRYABLE',
            'Post the comment again to start a new authorized comment chain.',
          );
        const oldRoot = run.commentRootRunId
          ? await findRunRecord(unit.conn, run.commentRootRunId)
          : null;
        const renewComment = oldRoot
          ? !(await currentCommentOwner(unit.conn, deps.subjects, oldRoot))
          : false;
        const commentExecution =
          renewComment &&
          run.commentExecution === 'requester' &&
          byUserId !== run.actorUserId
            ? 'owner'
            : run.commentExecution;
        const identity = await deps.subjects
          .get(run.subjectKind)
          ?.actsAs?.(unit.conn, {
            subjectId: run.subjectId,
            agentId: run.agentId,
            inputs: previousInputs.map(toInput),
            causedByRunId: run.retryOfRunId ?? undefined,
            commentExecution,
            actorUserId: run.actorUserId,
          });
        if (identity && !identity.actorUserId)
          throw forbidden(identity.reason ?? 'noOwner');
        const actorUserId =
          commentExecution === 'requester'
            ? run.actorUserId
            : (identity?.actorUserId ?? byUserId);
        const agent = await requireInvocable(unit, run.agentId, actorUserId);
        const open = await runsOfKey(
          unit.conn,
          run,
          ['queued', ...ACTIVE],
          actorUserId,
        );
        const sameChain = run.commentRootRunId
          ? open.filter(
              (candidate) =>
                candidate.commentRootRunId === run.commentRootRunId,
            )
          : open;
        if (sameChain.length > 0)
          throw precondition(
            'AGENT_BUSY',
            'The agent is already working on this.',
            {
              runId: sameChain[0].id,
            },
          );
        const newId = await createRun(unit, agent, {
          subject: { kind: run.subjectKind, id: run.subjectId },
          threadScope: run.threadScope,
          actorUserId,
          commentRootRunId: renewComment ? '' : run.commentRootRunId,
          commentExecution,
          commentOwnerKey: renewComment
            ? ((await deps.subjects
                .get(run.subjectKind)
                ?.commentOwnerKey?.(unit.conn, run.subjectId)) ?? null)
            : run.commentOwnerKey,
          requestedByUserId: run.commentRootRunId
            ? (run.requestedByUserId ?? run.actorUserId)
            : byUserId,
          confirmedByUserId: null,
          ownerUserId: run.commentRootRunId
            ? ((await deps.subjects
                .get(run.subjectKind)
                ?.responsibleUserId?.(unit.conn, run.subjectId)) ?? null)
            : identity
              ? actorUserId
              : run.ownerUserId,
          priority: Number(run.priority),
          requires: toRun(run).requires,
          retryOfRunId: run.id,
          freshSession: run.runnerPinId ? false : run.freshSession,
          runnerPinId: run.runnerPinId,
          sessionId: run.sessionId,
          tool: run.tool,
          model: run.model,
        });
        if (renewComment && oldRoot) {
          const origins = await inputsRepo(unit.conn).findMany({
            filter: { runId: oldRoot.id },
            sort: (s) => [s.field('createdAt').asc(), s.field('id').asc()],
          });
          const origin =
            origins.find(
              (input) =>
                input.type === 'comment' &&
                jsonObject(input.payload).commentSourceSnapshot === true,
            ) ?? origins.find((input) => input.type === 'comment');
          if (origin) {
            const snapshotId = await insertInput(unit, newId, {
              type: 'comment',
              actor: toInput(origin).actor,
              text: origin.text,
              payload: {
                ...jsonObject(origin.payload),
                commentRootRunId: newId,
                commentSourceSnapshot: true,
              },
            });
            await inputsRepo(unit.conn).updateMany({
              filter: { id: snapshotId },
              values: { handledAt: clock.now().toISOString() },
            });
          }
        }
        for (const input of await pendingInputs(unit.conn, run.id)) {
          const { type, actor } = toInput(input);
          await insertInput(unit, newId, {
            type,
            actor,
            text: input.text,
            ...(input.payload === null
              ? {}
              : {
                  payload: {
                    ...jsonObject(input.payload),
                    ...(renewComment ? { commentRootRunId: newId } : {}),
                  },
                }),
          });
        }
        await insertInput(unit, newId, {
          type: 'retry',
          actor: {
            kind: 'user',
            id: byUserId,
            name:
              (await deps.people.names(unit.conn, [byUserId])).get(byUserId) ??
              byUserId,
          },
          text: 'Retry the work of the previous run.',
          payload: {
            retryOfRunId: run.id,
            failureReason: run.failureReason,
            source,
          },
        });
        unit.emit({
          type: 'run.retried',
          runId: newId,
          retryOfRunId: run.id,
          previousStatus: run.status,
        });
        if (run.commentRootRunId)
          await deps.reconcileCommentConsent?.(unit, newId);
        return toRun(await require(unit.conn, newId));
      });
    },

    get: async (runId) =>
      (await readRuns([await require(tx.read(), runId)]))[0],

    async retryInfo(runId) {
      const conn = tx.read();
      const next = await runsRepo(conn).findOne({
        filter: { retryOfRunId: runId },
        sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
      });
      if (!next) return null;
      const input = await inputsRepo(conn).findOne({
        filter: { runId: next.id, type: 'retry' },
        sort: (sort) => [
          sort.field('createdAt').desc(),
          sort.field('id').desc(),
        ],
      });
      const source = (input?.payload as { source?: unknown } | null)?.source;
      return {
        runId: next.id,
        actorUserId: next.actorUserId,
        actorName: input ? toInputView(input).actor.name : next.actorUserId,
        source: typeof source === 'string' ? source : 'unknown',
      };
    },

    async detail(runId) {
      const conn = tx.read();
      const run = await require(conn, runId);
      const inputs = await inputsRepo(conn).findMany({
        filter: { runId },
        sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
      });
      const repos = await reposRepo(conn).findMany({ filter: { runId } });
      const retried = await runsRepo(conn).findOne({
        filter: { retryOfRunId: runId },
        sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
      });
      const children = await runsRepo(conn).findMany({
        filter: { parentRunId: runId },
        sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
      });
      const names = await agentNamesOf(conn, [
        ...children.map((child) => child.agentId),
        ...inputs.flatMap((input) =>
          input.actorKind === 'agent' && input.actorId ? [input.actorId] : [],
        ),
      ]);
      return {
        ...(await readRuns([run]))[0],
        actorName:
          (await deps.people.names(conn, [run.actorUserId])).get(
            run.actorUserId,
          ) ?? run.actorUserId,
        confirmedByName: run.confirmedByUserId
          ? ((await deps.people.names(conn, [run.confirmedByUserId])).get(
              run.confirmedByUserId,
            ) ?? run.confirmedByUserId)
          : undefined,
        requestedByName:
          (
            await deps.people.names(conn, [
              run.requestedByUserId ?? run.actorUserId,
            ])
          ).get(run.requestedByUserId ?? run.actorUserId) ??
          run.requestedByUserId ??
          run.actorUserId,
        retriedRunId: retried?.id ?? null,
        inputs: inputs.map((input) => {
          const view = toInputView(input);
          const name =
            view.actor.kind === 'agent' && view.actor.id
              ? names.get(view.actor.id)
              : undefined;
          return name === undefined
            ? view
            : { ...view, actor: { ...view.actor, name } };
        }),
        repos: repos.map(toRepo),
        usage: await usageOf(conn, runId),
        children: children.map((child) => ({
          id: child.id,
          agentId: child.agentId,
          agentName: names.get(child.agentId) ?? null,
          status: child.status,
          failureReason: toRun(child).failureReason,
          summary: child.summary,
          createdAt: child.createdAt,
          finishedAt: child.finishedAt,
        })),
      };
    },

    async inputTriggers(runIds) {
      const result = new Map<string, { type: string; payload: unknown }[]>();
      if (!runIds.length) return result;
      const rows = await tx
        .read()
        .query.selectFrom('agRunInputs as input')
        .select(['input.runId', 'input.type', 'input.payload'])
        .where('input.runId', 'in', [...runIds])
        .where((eb: ExpressionBuilder) =>
          eb(
            'input.id',
            '=',
            eb
              .selectFrom('agRunInputs as first')
              .select('first.id')
              .whereRef('first.runId', '=', 'input.runId')
              .orderBy('first.createdAt', 'asc')
              .orderBy('first.id', 'asc')
              .limit(1),
          ),
        )
        .execute();
      for (const row of rows) {
        const inputs = result.get(String(row.runId)) ?? [];
        inputs.push({
          type: String(row.type),
          payload: jsonObject(row.payload),
        });
        result.set(String(row.runId), inputs);
      }
      return result;
    },
    async list(filter) {
      // Chat Agent turns are recorded as runs for usage only: the run lists are Coding Agents' work.
      let query = tx
        .read()
        .query.selectFrom('agRuns')
        .selectAll()
        .where('agentType', '!=', ONLINE_AGENT_TYPE);
      for (const key of ['subjectKind', 'subjectId', 'agentId'] as const)
        if (filter[key]) query = query.where(key, '=', filter[key]);
      if (filter.status)
        query = query.where(
          'status',
          'in',
          typeof filter.status === 'string' ? [filter.status] : filter.status,
        );
      if (filter.involvingUserId)
        query = query.where((eb) =>
          eb.or([
            eb('actorUserId', '=', filter.involvingUserId),
            eb('ownerUserId', '=', filter.involvingUserId),
          ]),
        );
      if (filter.visibility) query = query.where(filter.visibility);
      if (filter.cursor) {
        const cursor = filter.cursor;
        query = query.where((eb) =>
          eb.or([
            eb('createdAt', '<', cursor.createdAt),
            eb.and([
              eb('createdAt', '=', cursor.createdAt),
              eb('id', '<', cursor.id),
            ]),
          ]),
        );
      }
      const ids = await query
        .clearSelect()
        .select('id')
        .orderBy('createdAt', 'desc')
        .orderBy('id', 'desc')
        .limit(Math.min(Math.max(filter.limit ?? 50, 1), 200))
        .execute<{ id: string }>();
      if (ids.length === 0) return [];
      const records = await runsRepo(tx.read()).findMany({
        filter: (f) => f.or(ids.map(({ id }) => f.string('id').eq(id))),
        sort: (sort) => [
          sort.field('createdAt').desc(),
          sort.field('id').desc(),
        ],
      });
      return readRuns(records);
    },

    async agentIds(filter) {
      let query = tx
        .read()
        .query.selectFrom('agRuns')
        .select('agentId')
        .distinct()
        .where('subjectKind', '=', filter.subjectKind)
        .where('subjectId', '=', filter.subjectId)
        .where('agentType', '!=', ONLINE_AGENT_TYPE);
      if (filter.visibility) query = query.where(filter.visibility);
      const userId = filter.involvingUserId;
      if (userId !== undefined)
        query = query.where((eb) =>
          eb.or([
            eb('actorUserId', '=', userId),
            eb('ownerUserId', '=', userId),
          ]),
        );
      return (await query.execute()).map((row) => String(row.agentId));
    },

    async lastEnded(subjectKind, subjectIds) {
      if (subjectIds.length === 0) return [];
      const records = await runsRepo(tx.read()).findMany({
        filter: (f) =>
          f.and([
            f.string('subjectKind').eq(subjectKind),
            f.or(subjectIds.map((id) => f.string('subjectId').eq(id))),
            f.or(
              TERMINAL_RUN_STATUSES.map((status) =>
                f.string('status').eq(status),
              ),
            ),
            f.string('agentType').ne(ONLINE_AGENT_TYPE),
          ]),
        sort: (sort) => [
          sort.field('createdAt').desc(),
          sort.field('id').desc(),
        ],
      });
      const newest = new Map<string, RunRecord>();
      for (const record of records) {
        const key = `${record.agentId}:${record.subjectId}`;
        if (!newest.has(key)) newest.set(key, record);
      }
      return readRuns([...newest.values()]);
    },

    async workingOn(subjectKind, subjectIds) {
      const ids = [...new Set(subjectIds)];
      if (ids.length === 0) return [];
      const records = await runsRepo(tx.read()).findMany({
        select: (select) => select.fields('subjectId', 'agentId'),
        filter: (f) =>
          f.and([
            f.string('subjectKind').eq(subjectKind),
            f.or(ids.map((id) => f.string('subjectId').eq(id))),
            f.or(
              ['dispatched', 'running'].map((status) =>
                f.string('status').eq(status),
              ),
            ),
          ]),
      });
      const pairs = new Map<string, SubjectAgentWork>();
      for (const record of records) {
        pairs.set(JSON.stringify([record.subjectId, record.agentId]), {
          subjectId: record.subjectId,
          agentId: record.agentId,
          working: true,
        });
      }
      return [...pairs.values()];
    },

    workload(query) {
      return readWorkload(tx.read(), clock, deps.runners, query);
    },

    queueWait(runId, conversationRunnerId, snapshot) {
      return readQueueWait(
        tx.read(),
        clock,
        deps.runners,
        runId,
        conversationRunnerId === undefined ? deps.diagnose : undefined,
        conversationRunnerId,
        snapshot,
      );
    },

    async events(runId, afterSeq, limit, types) {
      const conn = tx.read();
      const rows = await eventsRepo(conn).findMany({
        filter: (f) =>
          f.and([
            f.string('runId').eq(runId),
            f.number('seq').gt(afterSeq),
            ...(types?.length
              ? [f.or(types.map((type) => f.string('type').eq(type)))]
              : []),
          ]),
        sort: (sort) => sort.field('seq').asc(),
        limit: Math.min(Math.max(limit, 1), 1000),
      });
      // Each event references its run by foreign key. Only an empty page
      // needs to distinguish a missing run from the end of the transcript.
      if (!rows.length) await require(conn, runId);
      const events: RunEvent[] = rows.map((row) => ({
        seq: Number(row.seq),
        at: row.at,
        type: row.type as RunEventType,
        ...(row.tool ? { tool: row.tool } : {}),
        ...(row.content === null ? {} : { content: row.content }),
        ...(row.input === null || row.input === undefined
          ? {}
          : { input: row.input }),
        ...(row.output === null ? {} : { output: row.output }),
        ...(row.truncated ? { truncated: true } : {}),
        ...(row.meta === null || row.meta === undefined
          ? {}
          : { meta: jsonObject(row.meta) }),
      }));
      return {
        events,
        lastSeq: events.length > 0 ? events[events.length - 1].seq : afterSeq,
      };
    },

    authenticateToken: async (value) => {
      const conn = tx.read();
      const identity = await authenticateRunToken(conn, clock, value);
      if (identity.run.commentRootRunId) {
        const root = await findRunRecord(conn, identity.run.commentRootRunId);
        if (!root || !(await currentCommentOwner(conn, deps.subjects, root)))
          throw precondition(
            'RUN_TOKEN_INVALID',
            'The comment authorization belongs to an earlier owner assignment.',
          );
      }
      return identity;
    },

    async self({ run }) {
      const conn = tx.read();
      const agent = await findAgent(conn, run.agentId);
      return {
        runId: run.id,
        freshSession: run.freshSession === true,
        attempt: Number(run.attempt),
        status: run.status,
        agent: { id: run.agentId, name: agent?.name ?? run.agentId },
        subjectRef: { kind: run.subjectKind, id: run.subjectId },
        actorUserId: run.actorUserId,
        cancelRequested: run.cancelRequestedAt !== null,
        // What the run may act on: a read never withholds anything, it only leaves out what delivery would.
        inputs: (await gatePending(conn, deps, run)).kept.map(toInput),
      };
    },

    async brief(runId) {
      const brief = await findBrief(tx.read(), runId);
      if (!brief) throw notFound('Brief');
      return brief;
    },

    resetWorkspace: (subject, byUserId) =>
      tx.run(async ({ conn }) => {
        await requestReset(
          conn,
          () => ids.next(),
          subject,
          byUserId,
          clock.now().toISOString(),
        );
      }),

    async context({ run }) {
      const conn = tx.read();
      const binding = deps.subjects.get(run.subjectKind);
      const agent = await findAgent(conn, run.agentId);
      const runner = run.runnerId
        ? await deps.runners.find(conn, run.runnerId)
        : null;
      if (!binding || !agent || !runner || !isActive(run.status))
        throw notFound('Run context');
      const assembly = await binding.context.assemble(
        conn,
        {
          run: toRun(run),
          agent,
          runner,
          inputs: (await pendingInputs(conn, run.id)).map(toInput),
          cli: deps.cliName,
          appName: deps.appName,
        },
        await binding.context.prepare?.(toRun(run)),
      );
      return assembly.data;
    },

    openOn: openRunsOn,
    openOnEach: openRunsOnEach,
    pendingInputs: async (conn, runId) =>
      (await pendingInputs(conn, runId)).map(toInput),
    inputsSince: inputsOnSince,
    lastSummary,
    recentSummaries,
  };
}
