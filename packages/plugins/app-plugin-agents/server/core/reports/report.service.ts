/**
 * What runs used and cost, over a date range (UTC days, `to` inclusive, the last 30 days by default), for the
 * application's report pages:
 *
 * - `usage`: the tokens each run reported, grouped by agent, the person who woke it, the group of its subject, its
 *   subject, day, model, coding tool or the agent's type (online or runner), with its working time and its cost at the
 *   current prices;
 * - `runFigures`: how the runs started in the range went (failures, claim latency, duration, runs lost), what the
 *   usage reported in the range cost, and when and for whom runs ran. The application adds its subjects' own figures.
 *
 * Who sees what: a caller who may see every run (`allRuns`, which the application decides) counts every run, anyone
 * else the runs they started or own; either way only runs on subjects they may see (`SubjectReports.describe`).
 */
import { runVisibility } from '../runs/access.js';
import type { DatabaseConnection, SelectQuery } from '@nocobase/db';
import type { Knex } from 'knex';

import {
  DEFAULT_REPORT_DAYS,
  MAX_REPORT_DAYS,
  USAGE_GROUP_BYS,
  type Costs,
  type ReportRun,
  type ReportRunQuery,
  type RunDay,
  type RunFigures,
  type UsageGroupBy,
  type ModelUsageReport,
  type PriceBook,
  type UsageQuery,
  type UsageReport,
} from '../../../shared/reports.js';
import type { Clock } from '../../kernel/clock.js';
import { invalid } from '../../kernel/errors.js';
import type { People } from '../../kernel/people.js';
import type { TxRunner } from '../../kernel/tx.js';
import { agentsRepo } from '../agents/agent.store.js';
import type { SubjectFacts, SubjectRegistry } from '../runs/index.js';
import type { RunRecord } from '../runs/run.store.js';
import { reliability } from './metrics.js';
import { modelUsageRows } from './model-usage.js';
import { listPrices } from './prices.js';
import {
  aggregateUsage,
  mergeUsageBuckets,
  priceBuckets,
  type UsageRecord,
} from './usage.js';
import {
  createUsageQueries,
  usageScope,
  type SubjectBucket,
  type SubjectProjection,
  type UsageFilter,
} from './usage-query.js';

const DAY_MS = 24 * 3600 * 1000;
// MariaDB uses the mysql driver. Engines outside this set use the detail report.
const SQL_USAGE_DIALECTS = new Set(['postgres', 'sqlite', 'mysql']);
// Keep the bound predicate within SQLite's expression depth and parameter budgets.
const MAX_SQL_UNPRICED_SOURCES = 200;

/** What the reports read of a run: never its texts or execution history. */
type ReportRunRow = Pick<
  RunRecord,
  | 'id'
  | 'agentId'
  | 'agentType'
  | 'status'
  | 'subjectKind'
  | 'subjectId'
  | 'actorUserId'
  | 'ownerUserId'
  | 'retryOfRunId'
  | 'failureReason'
  | 'createdAt'
  | 'dispatchedAt'
  | 'startedAt'
  | 'finishedAt'
  | 'lastActivityAt'
>;

const RUN_COLUMNS = [
  'id',
  'agentId',
  'agentType',
  'status',
  'subjectKind',
  'subjectId',
  'actorUserId',
  'ownerUserId',
  'retryOfRunId',
  'failureReason',
  'createdAt',
  'dispatchedAt',
  'startedAt',
  'finishedAt',
  'lastActivityAt',
] as const;

/** What the usage figures read of a run. */
const USAGE_RUN_COLUMNS = [
  'id',
  'agentId',
  'agentType',
  'actorUserId',
  'ownerUserId',
  'subjectKind',
  'subjectId',
  'startedAt',
  'finishedAt',
] as const;

type Row = Record<string, unknown>;
type UsageRun = ReportRunRow & { readonly inside: boolean };

const text = (value: unknown): string =>
  typeof value === 'string'
    ? value
    : typeof value === 'number' || typeof value === 'bigint'
      ? String(value)
      : '';
const textOrNull = (value: unknown): string | null =>
  value === null || value === undefined ? null : text(value);

/** Every day of `range`, with the runs started that day by outcome and the day's cost by agent type. */
export function runDays(
  range: Pick<ReportRange, 'start' | 'end'>,
  runs: readonly { readonly status: string; readonly createdAt: string }[],
  onlineCost: ReadonlyMap<string, Costs | null>,
  runnerCost: ReadonlyMap<string, Costs | null>,
): RunDay[] {
  const days = new Map<string, RunDay>();
  for (let at = range.start.getTime(); at < range.end.getTime(); at += DAY_MS) {
    const day = new Date(at).toISOString().slice(0, 10);
    days.set(day, {
      day,
      completed: 0,
      failed: 0,
      cancelled: 0,
      open: 0,
      onlineCost: onlineCost.get(day) ?? null,
      runnerCost: runnerCost.get(day) ?? null,
    });
  }
  for (const run of runs) {
    const day = days.get(new Date(run.createdAt).toISOString().slice(0, 10));
    if (!day) continue;
    const outcome =
      run.status === 'completed' ||
      run.status === 'failed' ||
      run.status === 'cancelled'
        ? run.status
        : 'open';
    days.set(day.day, { ...day, [outcome]: day[outcome] + 1 });
  }
  return [...days.values()];
}

/** Who is asking, and whether they may see every run. */
export interface ReportCaller {
  readonly userId: string;
  readonly allRuns: boolean;
}

export interface ReportService {
  /**
   * What model calls outside runs used in the range (embeddings, reranking, utility texts), by purpose, caller and
   * model; rows only for a caller who may see every run.
   */
  modelUsage(
    caller: ReportCaller,
    query: { readonly from?: string; readonly to?: string },
  ): Promise<ModelUsageReport>;
  /** `from` / `to` as UTC days; 400 when they are not dates, or out of order, or span more than 366 days. */
  range(query: { readonly from?: string; readonly to?: string }): ReportRange;
  usage(caller: ReportCaller, query: UsageQuery): Promise<UsageReport>;
  usageGroups(
    caller: ReportCaller,
    query: { readonly from?: string; readonly to?: string },
  ): Promise<{ id: string; name: string }[]>;
  /** The runs started in `range` (of `groupId`'s subjects, when given), and the usage reported in it. */
  runFigures(
    caller: ReportCaller,
    range: ReportRange & { readonly groupId: string | null },
  ): Promise<RunFigures>;
  /**
   * The runs the caller counts, queued in the range and/or on the subjects asked, oldest first, for the application to
   * work out figures of its own (how often an agent waited for a person, how many runs a subject took).
   */
  runRecords(caller: ReportCaller, query: ReportRunQuery): Promise<ReportRun[]>;
}

export interface ReportRange {
  readonly from: string;
  readonly to: string;
  readonly start: Date;
  /** Exclusive: the day after `to`. */
  readonly end: Date;
  /** No start was asked and none applies: every day up to `to` (one subject's report). */
  readonly unbounded?: boolean;
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;

function day(value: string | undefined, name: string): string | null {
  if (value === undefined || value === '') return null;
  if (
    !DAY_PATTERN.test(value) ||
    Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ||
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value
  )
    throw invalid(`${name} must be a date (YYYY-MM-DD).`);
  return value;
}

/** `from` / `to` as UTC days, `to` inclusive; the last 30 days up to today by default, at most 366 days. */
export function reportRange(
  query: { readonly from?: string; readonly to?: string },
  now: Date,
  options: { readonly unbounded?: boolean } = {},
): ReportRange {
  const to = day(query.to, 'to') ?? now.toISOString().slice(0, 10);
  const end = new Date(Date.parse(`${to}T00:00:00Z`) + DAY_MS);
  if (options.unbounded && !day(query.from, 'from'))
    return { from: '1970-01-01', to, start: new Date(0), end, unbounded: true };
  const from =
    day(query.from, 'from') ??
    new Date(end.getTime() - DEFAULT_REPORT_DAYS * DAY_MS)
      .toISOString()
      .slice(0, 10);
  const start = new Date(`${from}T00:00:00Z`);
  const days = (end.getTime() - start.getTime()) / DAY_MS;
  if (days < 1 || days > MAX_REPORT_DAYS)
    throw invalid(
      `from must not be after to, and a report covers at most ${MAX_REPORT_DAYS} days.`,
    );
  return { from, to, start, end };
}

const iso = (value: unknown): string | null =>
  value === null || value === undefined || value === ''
    ? null
    : new Date(value as string).toISOString();

/** A run as the reports read it, its times as ISO strings whichever way the driver returns them. */
function runRow(row: Row, prefix = ''): ReportRunRow {
  const at = (name: string) => row[`${prefix}${name}`];
  return {
    id: text(at('id')),
    agentId: text(at('agentId')),
    agentType: text(at('agentType')),
    status: text(at('status')) as RunRecord['status'],
    subjectKind: text(at('subjectKind')),
    subjectId: text(at('subjectId')),
    actorUserId: text(at('actorUserId')),
    ownerUserId: textOrNull(at('ownerUserId')),
    retryOfRunId: textOrNull(at('retryOfRunId')),
    failureReason: textOrNull(at('failureReason')),
    createdAt: iso(at('createdAt')) ?? '',
    dispatchedAt: iso(at('dispatchedAt')),
    startedAt: iso(at('startedAt')),
    finishedAt: iso(at('finishedAt')),
    lastActivityAt: iso(at('lastActivityAt')),
  };
}

export function createReportService(deps: {
  readonly tx: TxRunner;
  readonly clock: Clock;
  readonly people: People;
  readonly subjects: SubjectRegistry;
  readonly includeOnlineUsage: () => Promise<boolean>;
}): ReportService {
  async function callersRuns<Q extends SelectQuery<Row, Row>>(
    query: Q,
    caller: ReportCaller,
    table = 'agRuns',
  ): Promise<Q> {
    return query.where(
      await runVisibility(
        deps.tx.read(),
        deps.subjects,
        caller.userId,
        caller.allRuns,
        table,
      ),
    ) as Q;
  }
  /** What the subjects' domains say of the runs' subjects, by `kind:id`; unknown kinds are visible and in no group. */
  async function factsOf(
    conn: DatabaseConnection,
    caller: ReportCaller,
    runs: readonly Pick<ReportRunRow, 'subjectKind' | 'subjectId'>[],
  ): Promise<Map<string, SubjectFacts>> {
    const byKind = new Map<string, Set<string>>();
    for (const run of runs) {
      const ids = byKind.get(run.subjectKind) ?? new Set<string>();
      ids.add(run.subjectId);
      byKind.set(run.subjectKind, ids);
    }
    const facts = new Map<string, SubjectFacts>();
    for (const [kind, ids] of byKind) {
      const reports = deps.subjects.get(kind)?.reports;
      const known = reports
        ? await reports.describe(conn, caller.userId, [...ids])
        : new Map<string, SubjectFacts>();
      for (const id of ids)
        facts.set(
          `${kind}:${id}`,
          known.get(id) ??
            (reports
              ? { label: id, visible: false, group: null }
              : { label: id, visible: true, group: null }),
        );
    }
    return facts;
  }

  /** Of runs the caller started or owns (or any, `callersRuns`), those on visible subjects, in the group when one is asked. */
  async function countable<
    T extends Pick<ReportRunRow, 'subjectKind' | 'subjectId'>,
  >(
    conn: DatabaseConnection,
    caller: ReportCaller,
    runs: readonly T[],
    groupId: string | null,
  ) {
    const facts = await factsOf(conn, caller, runs);
    const kept = runs.filter((run) => {
      const fact = facts.get(`${run.subjectKind}:${run.subjectId}`);
      return (
        fact !== undefined &&
        (deps.subjects.get(run.subjectKind)?.visibleSubjects
          ? true
          : fact.visible) &&
        (!groupId || fact.group?.id === groupId)
      );
    });
    return { runs: kept, facts };
  }

  /** The runs queued in `[start, end)` the caller counts, in one read. */
  async function runsQueued(
    conn: DatabaseConnection,
    caller: ReportCaller,
    range: { readonly start?: Date; readonly end?: Date },
  ): Promise<ReportRunRow[]> {
    let query = conn.query.selectFrom('agRuns').select([...RUN_COLUMNS]);
    if (range.start) query = query.where('createdAt', '>=', range.start);
    if (range.end) query = query.where('createdAt', '<', range.end);
    return (await (await callersRuns(query, caller)).execute<Row>()).map(
      (row) => runRow(row),
    );
  }

  function subjectAccess(facts: ReadonlyMap<string, SubjectFacts>) {
    const binding = (run: Pick<ReportRunRow, 'subjectKind' | 'subjectId'>) =>
      deps.subjects.get(run.subjectKind);
    const fact = (run: Pick<ReportRunRow, 'subjectKind' | 'subjectId'>) =>
      facts.get(`${run.subjectKind}:${run.subjectId}`);
    // Participants keep their figures outside the naming bound. A private kind already restricts
    // its runs to participants and can describe its subjects to them.
    const shown = (
      run: Pick<UsageRun, 'subjectKind' | 'subjectId' | 'inside'>,
    ) =>
      fact(run)?.visible === true &&
      (run.inside || binding(run)?.private === true);
    return {
      shown,
      groupOf: (run: Pick<UsageRun, 'subjectKind' | 'subjectId' | 'inside'>) =>
        shown(run) ? (fact(run)?.group ?? null) : null,
      counted: (run: Pick<ReportRunRow, 'subjectKind' | 'subjectId'>) =>
        Boolean(binding(run)?.visibleSubjects || fact(run)?.visible),
    };
  }

  /** Usage detail for the run figures, with the run fields and naming bound from the same SQL read. */
  async function usageRecords(
    conn: DatabaseConnection,
    caller: ReportCaller,
    range: ReportRange,
    filter: UsageFilter & { readonly groupId?: string | null },
    preserveCostOrder = false,
  ) {
    const scope = await usageScope(conn, deps.subjects, caller, range, filter);
    const query = scope.withInside(
      scope.base.select([
        ...USAGE_RUN_COLUMNS.map((column) => `run.${column} as ${column}`),
        'usage.tool as tool',
        'usage.modelService as modelService',
        'usage.model as model',
        'usage.inputTokens as inputTokens',
        'usage.outputTokens as outputTokens',
        'usage.cacheReadTokens as cacheReadTokens',
        'usage.cacheWriteTokens as cacheWriteTokens',
        'usage.reasoningTokens as reasoningTokens',
        'usage.createdAt as usageAt',
      ]),
      'insideId',
    );
    const usage = await (
      preserveCostOrder ? query.orderBy('usage.id') : query
    ).execute<Row>();
    const byId = new Map<string, UsageRun>();
    for (const row of usage) {
      const id = text(row.id);
      if (!byId.has(id))
        byId.set(id, {
          ...runRow(row),
          inside: !scope.hasBounds || row.insideId != null,
        });
    }
    const facts = await factsOf(conn, caller, [...byId.values()]);
    const { shown, groupOf, counted } = subjectAccess(facts);
    const records: UsageRecord[] = [];
    for (const row of usage) {
      const run = byId.get(text(row.id))!;
      const group = groupOf(run)?.id ?? null;
      if (!counted(run) || (filter.groupId && group !== filter.groupId))
        continue;
      const started = run.startedAt;
      const finished = run.finishedAt;
      records.push({
        runId: run.id,
        agentId: run.agentId,
        type: run.agentType,
        userId: run.actorUserId,
        tool: text(row.tool),
        modelService: textOrNull(row.modelService),
        model: textOrNull(row.model),
        // A subject left out of the caller's view adds to one unnamed row by subject or group.
        ...(shown(run)
          ? { subjectKind: run.subjectKind, subjectId: run.subjectId }
          : { subjectKind: '', subjectId: '' }),
        groupId: group,
        day: (iso(row.usageAt) ?? '').slice(0, 10),
        durationMs:
          started && finished
            ? Math.max(0, Date.parse(finished) - Date.parse(started))
            : 0,
        inputTokens: Number(row.inputTokens) || 0,
        outputTokens: Number(row.outputTokens) || 0,
        cacheReadTokens: Number(row.cacheReadTokens) || 0,
        cacheWriteTokens: Number(row.cacheWriteTokens) || 0,
        reasoningTokens: Number(row.reasoningTokens) || 0,
      });
    }
    return { records, facts };
  }

  async function agentNames(
    conn: DatabaseConnection,
  ): Promise<Map<string, string>> {
    return new Map(
      (
        await agentsRepo(conn).findMany({
          select: (select) => select.fields('id', 'name'),
        })
      ).map((agent) => [agent.id, agent.name]),
    );
  }

  async function groupNames(
    conn: DatabaseConnection,
    groupBy: UsageGroupBy,
    keys: readonly string[],
    facts: ReadonlyMap<string, SubjectFacts>,
  ): Promise<Map<string, string>> {
    switch (groupBy) {
      case 'agent':
        return agentNames(conn);
      case 'person':
        return new Map(await deps.people.names(conn, keys));
      case 'group': {
        const names = new Map<string, string>();
        for (const fact of facts.values())
          if (fact.group) names.set(fact.group.id, fact.group.name);
        return names;
      }
      case 'subject':
        return new Map(
          keys
            .filter(Boolean)
            .map((key) => [key, facts.get(key)?.label ?? key] as const),
        );
      case 'type':
        // `online` and `runner` are words the application's pages translate; no name of the server's.
        return new Map();
      default:
        return new Map(keys.filter(Boolean).map((key) => [key, key] as const));
    }
  }

  const bucketSubject = (row: SubjectBucket) => ({
    subjectKind: String(row.subject_kind ?? ''),
    subjectId: String(row.subject_id ?? ''),
    inside: row.inside === undefined || Boolean(row.inside),
  });

  async function usageQueries(
    conn: DatabaseConnection,
    caller: ReportCaller,
    range: ReportRange,
    filter: UsageFilter,
    online: boolean,
  ) {
    const scope = await usageScope(conn, deps.subjects, caller, range, filter);
    const legacyKinds = deps.subjects
      .list()
      .filter((kind) => kind.reports && !kind.visibleSubjects)
      .map((kind) => kind.kind);
    const client = await conn.client<Knex>();
    return {
      sql: createUsageQueries(client, conn.dialect, scope, online, legacyKinds),
      legacy: legacyKinds.length > 0,
    };
  }

  async function aggregateInSql(
    conn: DatabaseConnection,
    caller: ReportCaller,
    range: ReportRange,
    query: UsageQuery,
    groupBy: UsageGroupBy,
    subject: UsageFilter['subject'],
    prices: PriceBook,
    online: boolean,
  ) {
    const { sql, legacy } = await usageQueries(
      conn,
      caller,
      range,
      { ...query, subject },
      online,
    );
    const filtered = Boolean(query.groupId || subject);
    const fallbackProjection: SubjectProjection = filtered
      ? 'shown'
      : legacy
        ? 'legacy'
        : 'none';
    const projection: SubjectProjection =
      groupBy === 'subject' || groupBy === 'group'
        ? 'shown'
        : fallbackProjection;
    const series = query.series === true;
    const dailyFromMain = series || groupBy === 'day';
    const [tokenRows, dayRows, firstDays] = await Promise.all([
      sql.tokens(projection, groupBy, series),
      dailyFromMain ? null : sql.tokens(fallbackProjection, null, true),
      range.unbounded ? sql.firstDays() : [],
    ]);
    const facts = await factsOf(
      conn,
      caller,
      [...tokenRows, ...(dayRows ?? []), ...firstDays]
        .filter((row) => row.subject_kind != null)
        .map(bucketSubject),
    );
    const { shown, groupOf, counted } = subjectAccess(facts);
    const keep = (row: SubjectBucket) => {
      if (row.subject_kind == null) return true;
      const run = bucketSubject(row);
      return (
        counted(run) &&
        (!subject || shown(run)) &&
        (!query.groupId || groupOf(run)?.id === query.groupId)
      );
    };
    const keyOf = (
      row: SubjectBucket & {
        readonly dimension?: string | null;
        readonly utc_day?: string;
      },
    ) => {
      if (groupBy === 'day') return row.utc_day ?? '';
      if (groupBy !== 'subject' && groupBy !== 'group')
        return String(row.dimension ?? '');
      const run = bucketSubject(row);
      if (groupBy === 'group') return groupOf(run)?.id ?? '';
      return shown(run) ? `${run.subjectKind}:${run.subjectId}` : '';
    };
    const tokens = tokenRows.filter(keep);
    const price = priceBuckets(tokens, prices);
    if (!price.allUnpriced && price.unpriced.length > MAX_SQL_UNPRICED_SOURCES)
      return aggregateDetail(
        conn,
        caller,
        range,
        query,
        groupBy,
        subject,
        prices,
        online,
      );
    // These dimensions may have the same run in more than one bucket, so count the total independently.
    const overlaps =
      groupBy === 'model' || groupBy === 'tool' || groupBy === 'day';
    const [runRows, totalRows] = tokens.length
      ? await Promise.all([
          sql.runs(projection, groupBy, price.unpriced, price.allUnpriced),
          overlaps
            ? sql.runs(
                fallbackProjection,
                null,
                price.unpriced,
                price.allUnpriced,
              )
            : null,
        ])
      : [[], null];
    const runs = runRows.filter(keep);
    const buckets = {
      groupBy,
      tokens,
      daily: dayRows ? dayRows.filter(keep) : tokens,
      runs,
      totalRuns: totalRows ? totalRows.filter(keep) : runs,
      price,
      keyOf,
      series,
    };
    let report = mergeUsageBuckets(buckets);
    if (report.roundingSensitive) {
      const ordered = (
        await sql.tokens(projection, groupBy, true, true)
      ).filter(keep);
      report = mergeUsageBuckets({
        ...buckets,
        tokens: ordered,
        daily: ordered,
      });
    }
    const from = range.unbounded
      ? (firstDays
          .filter(keep)
          .map((row) => row.utc_day)
          .sort()[0] ?? range.to)
      : range.from;
    return { report, facts, from };
  }

  /** Keep reports available for dialects without a SQL bucket projection. */
  async function aggregateDetail(
    conn: DatabaseConnection,
    caller: ReportCaller,
    range: ReportRange,
    query: UsageQuery,
    groupBy: UsageGroupBy,
    subject: UsageFilter['subject'],
    prices: PriceBook,
    online: boolean,
  ) {
    const read = await usageRecords(
      conn,
      caller,
      range,
      { ...query, subject },
      true,
    );
    const records = subject
      ? read.records.filter((record) => record.subjectKind !== '')
      : read.records;
    const from = range.unbounded
      ? records.reduce(
          (earliest, record) => (record.day < earliest ? record.day : earliest),
          range.to,
        )
      : range.from;
    return {
      facts: read.facts,
      from,
      report: aggregateUsage(
        records.filter(
          (record) =>
            online || (record.type !== 'online' && record.tool !== 'online'),
        ),
        groupBy,
        prices,
        undefined,
        query.series === true,
      ),
    };
  }

  return {
    range: (query) => reportRange(query, deps.clock.now()),

    async modelUsage(caller, query) {
      const range = reportRange(query, deps.clock.now());
      if (!caller.allRuns || !(await deps.includeOnlineUsage()))
        return { from: range.from, to: range.to, rows: [] };
      const conn = deps.tx.read();
      return {
        from: range.from,
        to: range.to,
        rows: await modelUsageRows(conn, range, await listPrices(conn)),
      };
    },

    async usage(caller, query) {
      const groupBy = query.groupBy ?? 'agent';
      if (!USAGE_GROUP_BYS.includes(groupBy))
        throw invalid(`groupBy must be one of ${USAGE_GROUP_BYS.join(', ')}.`);
      const subject =
        query.subjectKind && query.subjectId
          ? { kind: query.subjectKind, id: query.subjectId }
          : null;
      // One subject's report covers its whole life unless a start is asked: it is never more than that subject's runs.
      const range = reportRange(query, deps.clock.now(), {
        unbounded: subject !== null,
      });
      const conn = deps.tx.read();
      const prices = await listPrices(conn);
      const online = await deps.includeOnlineUsage();
      const { report, facts, from } = SQL_USAGE_DIALECTS.has(conn.dialect)
        ? await aggregateInSql(
            conn,
            caller,
            range,
            query,
            groupBy,
            subject,
            prices,
            online,
          )
        : await aggregateDetail(
            conn,
            caller,
            range,
            query,
            groupBy,
            subject,
            prices,
            online,
          );
      const names = await groupNames(
        conn,
        groupBy,
        report.rows.map((row) => row.key),
        facts,
      );
      return {
        to: range.to,
        groupBy,
        from,
        rows: report.rows.map((row) => ({
          ...row,
          name: names.get(row.key) ?? null,
        })),
        totals: report.totals,
        daily: report.daily,
        unpricedModels: report.unpricedModels,
      };
    },

    async usageGroups(caller, query) {
      const range = reportRange(query, deps.clock.now());
      const kinds = deps.subjects
        .list()
        .filter((kind) => kind.reports)
        .map((kind) => kind.kind);
      if (kinds.length === 0) return [];
      const conn = deps.tx.read();
      const online = await deps.includeOnlineUsage();
      const scope = await usageScope(conn, deps.subjects, caller, range, {});
      const subjects = await scope
        .namedSubjects(scope.online(online))
        .where('run.subjectKind', 'in', kinds)
        .select([
          'run.subjectKind as subjectKind',
          'run.subjectId as subjectId',
        ])
        .distinct()
        .execute<Pick<ReportRunRow, 'subjectKind' | 'subjectId'>>();
      const { groupOf } = subjectAccess(await factsOf(conn, caller, subjects));
      const groups = new Map<string, { id: string; name: string }>();
      for (const subject of subjects) {
        const group = groupOf({ ...subject, inside: true });
        if (group) groups.set(group.id, group);
      }
      return [...groups.values()].sort(
        (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
      );
    },

    async runRecords(caller, query) {
      if (query.subjects && query.subjects.ids.length === 0) return [];
      const conn = deps.tx.read();
      let found: ReportRunRow[];
      if (query.subjects) {
        let select = conn.query
          .selectFrom('agRuns')
          .select([...RUN_COLUMNS])
          .where('subjectKind', '=', query.subjects.kind)
          .where('subjectId', 'in', [...new Set(query.subjects.ids)]);
        if (query.start) select = select.where('createdAt', '>=', query.start);
        if (query.end) select = select.where('createdAt', '<', query.end);
        found = (await (await callersRuns(select, caller)).execute<Row>()).map(
          (row) => runRow(row),
        );
      } else found = await runsQueued(conn, caller, query);
      const { runs } = await countable(conn, caller, found, query.groupId);
      return runs
        .map((run): ReportRun => ({
          id: run.id,
          agentId: run.agentId,
          subjectKind: run.subjectKind,
          subjectId: run.subjectId,
          status: run.status,
          failureReason: run.failureReason,
          retryOfRunId: run.retryOfRunId,
          createdAt: run.createdAt,
          dispatchedAt: run.dispatchedAt,
          startedAt: run.startedAt,
          finishedAt: run.finishedAt,
        }))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async runFigures(caller, range) {
      const now = deps.clock.now();
      const conn = deps.tx.read();
      // Runs started in the range.
      const { runs } = await countable(
        conn,
        caller,
        await runsQueued(conn, caller, range),
        range.groupId,
      );
      // Cost of the usage reported in the range.
      const { records } = await usageRecords(conn, caller, range, {
        groupId: range.groupId,
      });
      const prices = await listPrices(conn);
      const usage = aggregateUsage(records, 'agent', prices);
      const byType = aggregateUsage(records, 'type', prices);
      const dailyCost = (type: 'online' | 'runner') =>
        new Map(
          aggregateUsage(
            records.filter((record) =>
              type === 'online'
                ? record.type === 'online'
                : record.type !== 'online',
            ),
            'day',
            prices,
          ).daily.map((point) => [point.day, point.cost] as const),
        );
      const names = await agentNames(conn);
      return {
        ...reliability(runs, now),
        inputTokens: usage.totals.inputTokens,
        outputTokens: usage.totals.outputTokens,
        estimatedCost: usage.totals.cost,
        costByAgent: usage.rows.map((row) => ({
          agentId: row.key,
          name: names.get(row.key) ?? null,
          cost: row.cost,
        })),
        usageByType: byType.rows.map((row) => ({
          type: row.key === 'online' ? 'online' : 'runner',
          runs: row.runs,
          inputTokens: row.inputTokens,
          outputTokens: row.outputTokens,
          cacheReadTokens: row.cacheReadTokens,
          cost: row.cost,
        })),
        activityDays: [
          ...new Set(runs.map((run) => run.createdAt.slice(0, 10))),
        ],
        actorIds: [...new Set(runs.map((run) => run.actorUserId))],
        daily: runDays(range, runs, dailyCost('online'), dailyCost('runner')),
      };
    },
  };
}
