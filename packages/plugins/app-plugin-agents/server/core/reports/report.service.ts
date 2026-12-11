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
import { boundsOf, runVisibility, subjectPolicies } from '../runs/access.js';
import type { DatabaseConnection, SelectQuery } from '@nocobase/db';

import {
  DEFAULT_REPORT_DAYS,
  MAX_REPORT_DAYS,
  ONLINE_TOOL,
  USAGE_AGENT_TYPES,
  USAGE_GROUP_BYS,
  usageSourceKey,
  type Costs,
  type ReportRun,
  type ReportRunQuery,
  type RunDay,
  type RunFigures,
  type UsageGroupBy,
  type ModelUsageReport,
  type UsageQuery,
  type UsageReport,
} from '../../../shared/reports.js';
import type { AgentName } from '../../../shared/agents.js';
import type { Clock } from '../../kernel/clock.js';
import { invalid } from '../../kernel/errors.js';
import type { People } from '../../kernel/people.js';
import type { TxRunner } from '../../kernel/tx.js';
import { agentsRepo } from '../agents/agent.store.js';
import type { SubjectFacts, SubjectRegistry } from '../runs/index.js';
import type { RunRecord } from '../runs/run.store.js';
import { reliability } from './metrics.js';
import { modelUsageReport } from './model-usage.js';
import { listPrices } from './prices.js';
import { aggregateUsage, priceBuckets } from './usage.js';
import {
  createUsageQueries,
  usageScope,
  type SubjectBucket,
  type SubjectProjection,
} from './usage-query.js';

const DAY_MS = 24 * 3600 * 1000;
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
  /**
   * The Chat Agents runs name without an agent of their own (an application's assistant chatting with a model service's
   * model directly), named by their model service and model, so reports can name and filter them: only those of the
   * runs the usage report counts for `caller`.
   */
  unrecordedChatAgents(
    caller: ReportCaller,
    known: ReadonlySet<string>,
  ): Promise<AgentName[]>;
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
  /** The model services' titles by name, for the rows of usage by source; absent ones read by name. */
  readonly serviceTitles?: () => Promise<ReadonlyMap<string, string>>;
}): ReportService {
  /**
   * The runs the caller counts. `counted`: as the usage report counts them, a reader of every run taking in other
   * people's private subjects (conversations) too, which it never names.
   */
  async function callersRuns<Q extends SelectQuery<Row, Row>>(
    query: Q,
    caller: ReportCaller,
    table = 'agRuns',
    options: { readonly counted?: boolean } = {},
  ): Promise<Q> {
    const conn = deps.tx.read();
    return query.where(
      await runVisibility(
        conn,
        deps.subjects,
        caller.userId,
        caller.allRuns,
        table,
        options.counted && caller.allRuns
          ? boundsOf(
              await subjectPolicies(conn, deps.subjects, caller.userId),
              { countPrivate: true },
            )
          : undefined,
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
    // Chat Agent turns are recorded as finished runs: never queued or claimed, so they have no reliability to report.
    let query = conn.query
      .selectFrom('agRuns')
      .select([...RUN_COLUMNS])
      .where('agentType', '!=', ONLINE_TOOL);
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
    // Participants keep their figures outside the naming bound; a private subject is named to its own people only
    // (`inside` takes them in), whoever else counts its runs.
    const shown = (
      run: Pick<UsageRun, 'subjectKind' | 'subjectId' | 'inside'>,
    ) => fact(run)?.visible === true && run.inside;
    return {
      shown,
      groupOf: (run: Pick<UsageRun, 'subjectKind' | 'subjectId' | 'inside'>) =>
        shown(run) ? (fact(run)?.group ?? null) : null,
      counted: (run: Pick<ReportRunRow, 'subjectKind' | 'subjectId'>) =>
        Boolean(binding(run)?.visibleSubjects || fact(run)?.visible),
    };
  }

  /**
   * The Chat Agents runs name that have no agent of their own: a model service's model an application's assistant
   * chatted with directly (`chatAgentId`). Named as a Chat Agent of that model would be (`Service · model`). With a
   * caller, only those of the runs the usage report counts for them; without, every one (to name rows already counted).
   */
  async function unrecordedChatAgents(
    conn: DatabaseConnection,
    known: ReadonlySet<string>,
    caller: ReportCaller | null,
  ): Promise<AgentName[]> {
    const query = conn.query
      .selectFrom('agRuns')
      .select(['agentId', 'modelService', 'model'])
      .where('agentType', '=', ONLINE_TOOL)
      .distinct();
    const rows = await (
      caller
        ? await callersRuns(query, caller, 'agRuns', { counted: true })
        : query
    ).execute<{
      agentId: string;
      modelService: string | null;
      model: string | null;
    }>();
    const titles = (await deps.serviceTitles?.()) ?? new Map<string, string>();
    const found = new Map<string, AgentName>();
    for (const row of rows) {
      const id = text(row.agentId);
      if (!id || known.has(id) || found.has(id)) continue;
      const service = text(row.modelService);
      found.set(id, {
        id,
        name: [titles.get(service) ?? service, text(row.model)]
          .filter(Boolean)
          .join(' · '),
        nameText: null,
        type: 'chat',
        deleted: false,
        hasPage: false,
      });
    }
    return [...found.values()].sort(
      (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
    );
  }

  async function agentNames(
    conn: DatabaseConnection,
  ): Promise<Map<string, string>> {
    const names = new Map(
      (
        await agentsRepo(conn).findMany({
          select: (select) => select.fields('id', 'name'),
        })
      ).map((agent) => [agent.id, agent.name]),
    );
    for (const agent of await unrecordedChatAgents(
      conn,
      new Set(names.keys()),
      null,
    ))
      names.set(agent.id, agent.name);
    return names;
  }

  async function serviceNames(
    groupBy: 'model' | 'tool',
    keys: readonly string[],
  ): Promise<Map<string, string>> {
    const titles = (await deps.serviceTitles?.()) ?? new Map<string, string>();
    const names = new Map<string, string>();
    for (const key of keys) {
      const [tool, service = '', ...model] = key.split('|');
      if (tool !== ONLINE_TOOL || !service) continue;
      const title = titles.get(service) ?? service;
      names.set(
        key,
        groupBy === 'tool' ? title : `${model.join('|')} · ${title}`,
      );
    }
    return names;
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
      case 'model':
      case 'tool':
        // A model service's title; a coding tool is a word the application's pages translate.
        return serviceNames(groupBy, keys);
      default:
        return new Map(keys.filter(Boolean).map((key) => [key, key] as const));
    }
  }

  async function aggregate(
    conn: DatabaseConnection,
    caller: ReportCaller,
    range: ReportRange,
    query: UsageQuery,
    groupBy: UsageGroupBy,
    prices: Awaited<ReturnType<typeof listPrices>>,
  ) {
    const subject =
      query.subjectKind && query.subjectId
        ? { kind: query.subjectKind, id: query.subjectId }
        : null;
    const scope = await usageScope(conn, deps.subjects, caller, range, {
      ...query,
      subject,
    });
    const legacyKinds = deps.subjects
      .list()
      .filter((kind) => kind.reports && !kind.visibleSubjects)
      .map((kind) => kind.kind);
    const reads = createUsageQueries(scope, legacyKinds);
    const filtered = Boolean(query.groupId || subject);
    const totalProjection: SubjectProjection = filtered
      ? 'shown'
      : legacyKinds.length
        ? 'legacy'
        : 'none';
    const projection: SubjectProjection =
      groupBy === 'subject' || groupBy === 'group' ? 'shown' : totalProjection;

    const series = query.series === true;
    const overlaps =
      groupBy === 'model' || groupBy === 'tool' || groupBy === 'day';
    // One run belongs to exactly one non-overlapping bucket. Its counts
    // and duration can be read while the tokens are being grouped.
    const [tokenRows, dayRows, firstDays, bucketedRuns] = await Promise.all([
      reads.tokens(projection, groupBy, series),
      series || groupBy === 'day'
        ? null
        : reads.tokens(totalProjection, null, true),
      range.unbounded ? reads.firstDays(totalProjection) : [],
      overlaps ? null : reads.runs(projection, groupBy, false),
    ]);
    const bucketSubject = (row: SubjectBucket) => ({
      subjectKind: row.subjectKind ?? '',
      subjectId: row.subjectId ?? '',
      inside: row.insideKind === undefined || row.insideKind !== null,
    });
    const facts = await factsOf(
      conn,
      caller,
      [...tokenRows, ...(dayRows ?? []), ...firstDays]
        .filter((row) => row.subjectKind != null)
        .map(bucketSubject),
    );
    const { shown, groupOf, counted } = subjectAccess(facts);
    const keep = (row: SubjectBucket) => {
      if (row.subjectKind == null) return true;
      const run = bucketSubject(row);
      return (
        counted(run) &&
        (!subject || shown(run)) &&
        (!query.groupId || groupOf(run)?.id === query.groupId)
      );
    };
    const keyOf = (
      row: SubjectBucket & {
        dimension?: string | null;
        dimensionTool?: string | null;
        dimensionService?: string | null;
        day?: string | null;
      },
    ) => {
      if (groupBy === 'day') return row.day ?? '';
      if (groupBy === 'model')
        return usageSourceKey('model', {
          tool: row.dimensionTool ?? '',
          modelService: row.dimensionService ?? null,
          model: row.dimension ?? null,
        });
      if (groupBy === 'tool')
        return usageSourceKey('tool', {
          tool: row.dimension ?? '',
          modelService: row.dimensionService ?? null,
          model: null,
        });
      if (groupBy !== 'subject' && groupBy !== 'group')
        return row.dimension ?? '';
      const run = bucketSubject(row);
      if (groupBy === 'group') return groupOf(run)?.id ?? '';
      return shown(run) ? `${run.subjectKind}:${run.subjectId}` : '';
    };

    const tokens = tokenRows.filter(keep);
    const price = priceBuckets(tokens, prices);
    const needsPriceCount = !price.allUnpriced && price.unpriced.length > 0;
    // Usage of an unknown model (null or empty) at several sources shares one row: count each run once there.
    const mergeBlankModels =
      groupBy === 'model' &&
      new Set(
        tokens
          .filter((row) => !row.dimension)
          .map((row) =>
            JSON.stringify([
              row.dimension,
              row.dimensionTool,
              row.dimensionService,
            ]),
          ),
      ).size > 1;
    const [runRows, totalRows, unpricedRows, totalUnpricedRows] = tokens.length
      ? await Promise.all([
          bucketedRuns ??
            reads.runs(projection, groupBy, true, mergeBlankModels),
          overlaps ? reads.runs(totalProjection, null, false) : null,
          needsPriceCount
            ? reads.unpricedRuns(
                projection,
                groupBy,
                price.unpriced,
                mergeBlankModels,
              )
            : [],
          overlaps && needsPriceCount
            ? reads.unpricedRuns(totalProjection, null, price.unpriced, false)
            : null,
        ])
      : [[], null, [], null];
    const runs = runRows.filter(keep);
    const unpriced = unpricedRows.filter(keep);
    const report = aggregateUsage({
      groupBy,
      tokens,
      daily: dayRows ? dayRows.filter(keep) : tokens,
      runs,
      totalRuns: totalRows ? totalRows.filter(keep) : runs,
      unpriced,
      totalUnpriced: totalUnpricedRows
        ? totalUnpricedRows.filter(keep)
        : unpriced,
      price,
      keyOf,
      series,
    });
    const from = range.unbounded
      ? (firstDays
          .filter(keep)
          .flatMap((row) => (row.day ? [row.day] : []))
          .sort()[0] ?? range.to)
      : range.from;
    return { report, facts, from };
  }

  return {
    range: (query) => reportRange(query, deps.clock.now()),

    unrecordedChatAgents: (caller, known) =>
      unrecordedChatAgents(deps.tx.read(), known, caller),

    async modelUsage(caller, query) {
      const range = reportRange(query, deps.clock.now());
      if (!caller.allRuns)
        return {
          from: range.from,
          to: range.to,
          rows: [],
          daily: [],
          legacyChat: [],
        };
      const conn = deps.tx.read();
      return {
        from: range.from,
        to: range.to,
        ...(await modelUsageReport(conn, range, await listPrices(conn))),
      };
    },

    async usage(caller, query) {
      const groupBy = query.groupBy ?? 'agent';
      if (!USAGE_GROUP_BYS.includes(groupBy))
        throw invalid(`groupBy must be one of ${USAGE_GROUP_BYS.join(', ')}.`);
      if (query.agentType && !USAGE_AGENT_TYPES.includes(query.agentType))
        throw invalid(
          `agentType must be one of ${USAGE_AGENT_TYPES.join(', ')}.`,
        );
      // A subject report covers its whole life unless a starting date was requested.
      const range = reportRange(query, deps.clock.now(), {
        unbounded: Boolean(query.subjectKind && query.subjectId),
      });
      const conn = deps.tx.read();
      const { report, facts, from } = await aggregate(
        conn,
        caller,
        range,
        query,
        groupBy,
        await listPrices(conn),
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
      const scope = await usageScope(conn, deps.subjects, caller, range, {});
      const subjects = await scope
        .namedSubjects(scope.base)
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
          .where('subjectId', 'in', [...new Set(query.subjects.ids)])
          .where('agentType', '!=', ONLINE_TOOL);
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
      const prices = await listPrices(conn);
      const [byAgent, byAgentType] = await Promise.all([
        aggregate(
          conn,
          caller,
          range,
          { groupId: range.groupId ?? undefined },
          'agent',
          prices,
        ),
        aggregate(
          conn,
          caller,
          range,
          { groupId: range.groupId ?? undefined, series: true },
          'type',
          prices,
        ),
      ]);
      const usage = byAgent.report;
      const byType = byAgentType.report;
      const dailyCost = (type: 'online' | 'runner') =>
        new Map(
          byType.daily.flatMap(({ day, series }) => {
            const point = series?.find((point) => point.key === type);
            return point ? [[day, point.cost] as const] : [];
          }),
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
