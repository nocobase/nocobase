import { createHash } from 'node:crypto';

import type {
  DatabaseManager,
  Expression,
  ExpressionBuilder,
  Row,
  SqlBool,
} from '@nocobase/db';

import type {
  OccurrenceStatus,
  OccurrenceView,
  ScheduleCounts,
  ScheduleLastRun,
  ScheduleOverlap,
  ScheduleTriggerType,
  ScheduleVisibility,
} from '../shared/types.js';
import { redactReason, redactSummary } from './redact.js';

export const DEFINITIONS = 'schedule_definitions';
export const OCCURRENCES = 'schedule_occurrences';

/** A schedule id that names no schedule of this application. */
export class ScheduleNotFoundError extends Error {
  public constructor(public readonly scheduleId: string) {
    super('Schedule not found.');
    this.name = 'ScheduleNotFoundError';
  }
}

/** An occurrence id that names no run of this application's schedules. */
export class OccurrenceNotFoundError extends Error {
  public constructor(public readonly occurrenceId: string) {
    super('Occurrence not found.');
    this.name = 'OccurrenceNotFoundError';
  }
}

export interface DefinitionRow extends Row {
  id: string;
  appName: string;
  key: string;
  sourceType: string;
  title: string;
  description?: string | null;
  definitionHash: string;
  cron: string;
  timezone: string;
  fromDate?: Date | string | number | null;
  toDate?: Date | string | number | null;
  runLimit?: number | null;
  enabled: boolean | number;
  targetType: string;
  targetConfig: string | Record<string, unknown>;
  lifecycleState: 'active' | 'inactive';
  inactiveReason?: string | null;
  deactivatedAt?: Date | string | null;
  syncStatus: string;
  nextRunAt?: Date | string | number | null;
  lastRunAt?: Date | string | number | null;
  runCount: number;
  /** Scheduled firings counted against `runLimit`; manual runs and retries are not. */
  scheduledCount?: number | string | null;
  lastOccurrenceId?: string | null;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
  scope?: string | null;
  jobName?: string | null;
  backendName?: string | null;
  visibility: ScheduleVisibility;
  titleI18n?: string | null;
  descriptionI18n?: string | null;
  everyMs?: number | string | null;
  overlap: ScheduleOverlap;
  pausable: boolean | number;
  manualTrigger: boolean | number;
  activeLeaseToken?: string | null;
  activeOccurrenceId?: string | null;
  leaseExpiresAt?: Date | string | number | null;
}

export interface OccurrenceRow extends Row {
  id: string;
  scheduleId: string;
  definitionHash: string;
  status: OccurrenceStatus;
  reason?: string | null;
  targetType: string;
  resultSummary?: string | Record<string, unknown> | null;
  executionCount: number;
  scheduledAt?: Date | string | number | null;
  startedAt: Date | string | number;
  lastStartedAt: Date | string | number;
  finishedAt?: Date | string | number | null;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
  triggerType: ScheduleTriggerType;
  durationMs?: number | string | null;
  triggeredByUserId?: string | null;
  leaseToken?: string | null;
  leaseExpiresAt?: Date | string | number | null;
  /** The backend attempt this run last started. */
  attempt?: number | string | null;
  /** What a waiting run's target was given to report on, and reports made before the run was waiting. */
  targetReferenceType?: string | null;
  targetReferenceId?: string | null;
  targetReceipt?: string | Record<string, unknown> | null;
}

/** The id of the definition `jobName` of `scope` has in `appName`. */
export function definitionIdOf(
  appName: string,
  scope: string,
  jobName: string,
): string {
  return createHash('sha256')
    .update(`${appName}\0${scope}\0${jobName}`)
    .digest('hex');
}

/**
 * The id of the occurrence a firing records. Firing ids are unique per job only (the memory backend names a firing
 * `<job>:<time>`), so the occurrence id also carries the definition.
 */
export function occurrenceIdOf(scheduleId: string, jobId: string): string {
  return createHash('sha256')
    .update(`${scheduleId}\0${jobId}`)
    .digest('hex')
    .slice(0, 32);
}

export function dateOf(
  value: Date | string | number | null | undefined,
): Date | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (value instanceof Date) return value;
  const normalized =
    typeof value === 'string' && /^\d+(?:\.0+)?$/u.test(value)
      ? Number(value)
      : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function isoOf(
  value: Date | string | number | null | undefined,
): string | undefined {
  return dateOf(value)?.toISOString();
}

export function numberOf(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export function jsonOf(value: unknown): Record<string, unknown> | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (typeof value === 'object') return value as Record<string, unknown>;
  if (typeof value !== 'string') return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

/** Where a page of history resumes: after this row, in `(scheduledAt, id)` descending order. */
export interface OccurrenceCursor {
  readonly scheduledAt: string;
  readonly id: string;
}

export interface OccurrenceQuery {
  readonly scheduleId?: string;
  readonly statuses?: readonly OccurrenceStatus[];
  readonly triggerType?: ScheduleTriggerType;
  /** Inclusive lower bound on `scheduledAt`. */
  readonly from?: Date;
  /** Exclusive upper bound on `scheduledAt`. */
  readonly to?: Date;
  readonly after?: OccurrenceCursor;
  readonly limit: number;
}

export interface DefinitionQuery {
  readonly visibility?: ScheduleVisibility;
  readonly offset: number;
  readonly limit: number;
}

type Eb = ExpressionBuilder;

/**
 * The SQL form of {@link leaseLost} on an occurrence `o` joined to its definition `d`: a `running` run whose lease is
 * gone reads as `interrupted` everywhere, filters included.
 */
export function lostLease(eb: Eb, now: Date): Expression<SqlBool> {
  return eb.and([
    eb('o.status', '=', 'running'),
    eb.or([
      eb.and([
        eb('o.leaseExpiresAt', 'is not', null),
        eb('o.leaseExpiresAt', '<=', now),
      ]),
      eb.and([
        eb('o.leaseExpiresAt', 'is', null),
        eb.or([
          eb('d.overlap', '=', 'allow'),
          eb('o.leaseToken', 'is', null),
          eb('d.activeOccurrenceId', 'is', null),
          eb('d.activeOccurrenceId', '<>', eb.ref('o.id')),
          eb('d.leaseExpiresAt', 'is', null),
          eb('d.leaseExpiresAt', '<=', now),
        ]),
      ]),
    ]),
  ]);
}

/** Runs whose status, as the API reads it, is one of `statuses`. */
function statusIn(
  eb: Eb,
  statuses: readonly OccurrenceStatus[],
  now: Date,
): Expression<SqlBool> {
  const stored = statuses.filter((status) => status !== 'running');
  const clauses: Expression<SqlBool>[] = [];
  if (stored.length) clauses.push(eb('o.status', 'in', [...stored]));
  if (statuses.includes('running'))
    clauses.push(
      eb.and([eb('o.status', '=', 'running'), eb.not(lostLease(eb, now))]),
    );
  if (statuses.includes('interrupted')) clauses.push(lostLease(eb, now));
  return eb.or(clauses);
}

/** Reads the definitions and run history of one application. Writes belong to the governor and the routes. */
export class ScheduleStore {
  public constructor(
    private readonly database: () => DatabaseManager,
    public readonly appName: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private query() {
    return this.database().query();
  }

  public async definition(id: string): Promise<DefinitionRow | undefined> {
    return this.query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .selectAll()
      .where('id', '=', id)
      .where('appName', '=', this.appName)
      .executeTakeFirst<DefinitionRow>();
  }

  public async requireDefinition(id: string): Promise<DefinitionRow> {
    const row = await this.definition(id);
    if (!row) throw new ScheduleNotFoundError(id);
    return row;
  }

  /** Active schedules first, then by title and id. */
  public async definitions(query: DefinitionQuery): Promise<DefinitionRow[]> {
    let selected = this.query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .selectAll()
      .where('appName', '=', this.appName);
    if (query.visibility)
      selected = selected.where('visibility', '=', query.visibility);
    return selected
      .orderBy('lifecycleState', 'asc')
      .orderBy('title', 'asc')
      .orderBy('id', 'asc')
      .limit(query.limit)
      .offset(query.offset)
      .execute<DefinitionRow>();
  }

  /** How many schedules there are, by visibility and state, from one grouped read. */
  public async counts(): Promise<ScheduleCounts> {
    const rows = await this.query()
      .selectFrom<DefinitionRow>(DEFINITIONS)
      .select((eb) => [
        'visibility',
        'enabled',
        'lifecycleState',
        eb.fn.countAll().as('total'),
      ])
      .where('appName', '=', this.appName)
      .groupBy(['visibility', 'enabled', 'lifecycleState'])
      .execute<Row>();
    const counts = {
      all: 0,
      business: 0,
      system: 0,
      enabled: 0,
      paused: 0,
      attention: 0,
    };
    for (const row of rows) {
      const total = Number(row.total ?? 0);
      counts.all += total;
      if (row.visibility === 'system') counts.system += total;
      else counts.business += total;
      if (row.lifecycleState === 'active') {
        if (Number(row.enabled)) counts.enabled += total;
        else counts.paused += total;
      }
    }
    counts.attention = await this.countAttention();
    return counts;
  }

  /** Active schedules whose latest firing failed, was interrupted or lost its instance. */
  private async countAttention(): Promise<number> {
    const now = this.now();
    const row = await this.query()
      .selectFrom(`${DEFINITIONS} as d`)
      .innerJoin(`${OCCURRENCES} as o`, 'o.id', 'd.lastOccurrenceId')
      .select((eb) => [eb.fn.countAll().as('total')])
      .where('d.appName', '=', this.appName)
      .where('d.lifecycleState', '=', 'active')
      .where((eb) => statusIn(eb, ['failed', 'interrupted'], now))
      .executeTakeFirst<Row>();
    return Number(row?.total ?? 0);
  }

  public async countDefinitions(
    visibility?: ScheduleVisibility,
  ): Promise<number> {
    let selected = this.query()
      .selectFrom(DEFINITIONS)
      .select((eb) => [eb.fn.countAll().as('total')])
      .where('appName', '=', this.appName);
    if (visibility) selected = selected.where('visibility', '=', visibility);
    const row = await selected.executeTakeFirst<Row>();
    return Number(row?.total ?? 0);
  }

  /** The latest firing of each definition, by occurrence id, as the API reads it. */
  public async lastRuns(
    occurrenceIds: readonly string[],
  ): Promise<Map<string, ScheduleLastRun>> {
    const result = new Map<string, ScheduleLastRun>();
    if (occurrenceIds.length === 0) return result;
    const rows = await this.query()
      .selectFrom(`${OCCURRENCES} as o`)
      .innerJoin(`${DEFINITIONS} as d`, 'd.id', 'o.scheduleId')
      .selectAll('o')
      .select(DEFINITION_LEASE)
      .where('o.id', 'in', [...occurrenceIds])
      .execute<OccurrenceRow & DefinitionLease>();
    const now = this.now();
    for (const row of rows) {
      const view = occurrenceView(row, now, leaseOf(row));
      result.set(view.id, {
        id: view.id,
        status: view.status,
        triggerType: view.triggerType,
        ...(view.reason ? { reason: view.reason } : {}),
        scheduledAt: view.scheduledAt,
        ...(view.finishedAt ? { finishedAt: view.finishedAt } : {}),
        ...(view.durationMs !== undefined
          ? { durationMs: view.durationMs }
          : {}),
      });
    }
    return result;
  }

  /** How many runs of each definition succeeded, among the history kept. */
  public async succeededCounts(
    scheduleIds: readonly string[],
  ): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    if (scheduleIds.length === 0) return result;
    const rows = await this.query()
      .selectFrom(OCCURRENCES)
      .select((eb) => ['scheduleId', eb.fn.countAll().as('total')])
      .where('scheduleId', 'in', [...scheduleIds])
      .where('status', '=', 'succeeded')
      .groupBy('scheduleId')
      .execute<Row>();
    for (const row of rows)
      result.set(String(row.scheduleId), Number(row.total ?? 0));
    return result;
  }

  public async occurrence(
    id: string,
  ): Promise<(OccurrenceRow & DefinitionLease) | undefined> {
    return this.query()
      .selectFrom(`${OCCURRENCES} as o`)
      .innerJoin(`${DEFINITIONS} as d`, 'd.id', 'o.scheduleId')
      .selectAll('o')
      .select(DEFINITION_LEASE)
      .where('o.id', '=', id)
      .where('d.appName', '=', this.appName)
      .executeTakeFirst<OccurrenceRow & DefinitionLease>();
  }

  /** Switches a schedule on or off; a paused schedule plans nothing. */
  public async setEnabled(id: string, enabled: boolean): Promise<void> {
    await this.query()
      .updateTable(DEFINITIONS)
      .set({
        enabled,
        ...(enabled ? {} : { nextRunAt: null }),
        updatedAt: new Date(),
      })
      .where('id', '=', id)
      .where('appName', '=', this.appName)
      .execute();
  }

  public async setNextRun(id: string, nextRunAt: Date): Promise<void> {
    await this.query()
      .updateTable(DEFINITIONS)
      .set({ nextRunAt })
      .where('id', '=', id)
      .where('appName', '=', this.appName)
      .execute();
  }

  /**
   * Runs of this application, newest planned first, narrowed by `query` and paged by keyset on `(scheduledAt, id)`:
   * a run recorded while someone pages neither repeats nor hides a row. Joined to the definitions, so an application
   * with many schedules costs one query, not a list of ids.
   */
  public async occurrences(
    query: OccurrenceQuery,
    withTitles: boolean = false,
  ): Promise<
    (OccurrenceRow &
      DefinitionLease & {
        scheduleTitle?: string;
        scheduleTitleI18n?: string | null;
        scheduleJobName?: string | null;
      })[]
  > {
    let selected = this.query()
      .selectFrom(`${OCCURRENCES} as o`)
      .innerJoin(`${DEFINITIONS} as d`, 'd.id', 'o.scheduleId')
      .selectAll('o')
      .select(DEFINITION_LEASE)
      .where('d.appName', '=', this.appName);
    if (withTitles)
      selected = selected.select([
        'd.title as scheduleTitle',
        'd.titleI18n as scheduleTitleI18n',
        'd.jobName as scheduleJobName',
      ]);
    if (query.scheduleId !== undefined)
      selected = selected.where('o.scheduleId', '=', query.scheduleId);
    const now = this.now();
    const statuses = query.statuses;
    if (statuses?.length)
      selected = selected.where((eb) => statusIn(eb, statuses, now));
    if (query.triggerType)
      selected = selected.where('o.triggerType', '=', query.triggerType);
    if (query.from)
      selected = selected.where('o.scheduledAt', '>=', query.from);
    if (query.to) selected = selected.where('o.scheduledAt', '<', query.to);
    const after = query.after;
    if (after) {
      const scheduledAt = new Date(after.scheduledAt);
      selected = selected.where((eb) =>
        eb.or([
          eb('o.scheduledAt', '<', scheduledAt),
          eb.and([
            eb('o.scheduledAt', '=', scheduledAt),
            eb('o.id', '<', after.id),
          ]),
        ]),
      );
    }
    return selected
      .orderBy('o.scheduledAt', 'desc')
      .orderBy('o.id', 'desc')
      .limit(query.limit)
      .execute();
  }
}

/** The lease of an occurrence's definition, read with the occurrence. */
export interface DefinitionLease {
  definitionOverlap?: string | null;
  definitionActiveLeaseToken?: string | null;
  definitionActiveOccurrenceId?: string | null;
  definitionLeaseExpiresAt?: Date | string | number | null;
}

/** The columns that read {@link DefinitionLease} from a definition joined as `d`. */
export const DEFINITION_LEASE: string[] = [
  'd.overlap as definitionOverlap',
  'd.activeLeaseToken as definitionActiveLeaseToken',
  'd.activeOccurrenceId as definitionActiveOccurrenceId',
  'd.leaseExpiresAt as definitionLeaseExpiresAt',
];

/** The definition side of {@link leaseLost} for a row read with {@link DEFINITION_LEASE}. */
export function leaseOf(row: DefinitionLease): {
  overlap?: string | null;
  activeOccurrenceId?: string | null;
  leaseExpiresAt?: Date | string | number | null;
} {
  return {
    overlap: row.definitionOverlap,
    activeOccurrenceId: row.definitionActiveOccurrenceId,
    leaseExpiresAt: row.definitionLeaseExpiresAt,
  };
}

/**
 * Whether a `running` run has lost its lease. A firing that allows overlap holds its lease on its own row; any other
 * holds the definition's, so it is lost once the definition names another firing or its lease expired. A run recorded
 * before leases existed has neither and is lost too.
 */
export function leaseLost(
  row: Pick<OccurrenceRow, 'id' | 'status' | 'leaseToken' | 'leaseExpiresAt'>,
  definition: {
    overlap?: string | null;
    activeOccurrenceId?: string | null;
    leaseExpiresAt?: Date | string | number | null;
  },
  now: Date,
): boolean {
  if (row.status !== 'running') return false;
  const own = dateOf(row.leaseExpiresAt);
  if (own) return own.getTime() <= now.getTime();
  if (definition.overlap === 'allow' || !row.leaseToken) return true;
  const expiresAt = dateOf(definition.leaseExpiresAt);
  return (
    definition.activeOccurrenceId !== row.id ||
    !expiresAt ||
    expiresAt.getTime() <= now.getTime()
  );
}

/** A run as the API answers it. A `running` run whose lease is lost reads as `interrupted`; nothing is written. */
export function occurrenceView(
  row: OccurrenceRow,
  now: Date,
  definition: {
    overlap?: string | null;
    activeOccurrenceId?: string | null;
    leaseExpiresAt?: Date | string | number | null;
  },
): OccurrenceView {
  const expired = leaseLost(row, definition, now);
  const scheduledAt =
    isoOf(row.scheduledAt) ?? isoOf(row.startedAt) ?? now.toISOString();
  const finishedAt = isoOf(row.finishedAt);
  const durationMs = numberOf(row.durationMs);
  // History written before redaction existed is redacted as it is read.
  const summary = jsonOf(redactSummary(jsonOf(row.resultSummary)));
  const reason = expired
    ? 'lease-expired'
    : (redactReason(row.reason ?? undefined) ?? undefined);
  return {
    id: String(row.id),
    scheduleId: String(row.scheduleId),
    status: expired ? 'interrupted' : row.status,
    triggerType: row.triggerType ?? 'scheduled',
    ...(row.triggeredByUserId
      ? { triggeredByUserId: String(row.triggeredByUserId) }
      : {}),
    ...(reason ? { reason } : {}),
    executionCount: Number(row.executionCount ?? 0),
    scheduledAt,
    startedAt: isoOf(row.startedAt) ?? scheduledAt,
    ...(finishedAt ? { finishedAt } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(summary ? { resultSummary: summary } : {}),
  };
}
