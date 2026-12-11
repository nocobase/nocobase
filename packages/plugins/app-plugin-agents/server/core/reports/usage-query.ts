import type {
  DatabaseConnection,
  Expression,
  ExpressionBuilder,
  SelectQuery,
  SqlBool,
} from '@nocobase/db';

import type { UsageAgentType, UsageGroupBy } from '../../../shared/reports.js';
import { runVisibility, subjectBounds } from '../runs/access.js';
import type { SubjectRegistry } from '../runs/ports.js';
import type { ReportCaller, ReportRange } from './report.service.js';

export interface UsageFilter {
  readonly agentId?: string | null;
  readonly agentType?: UsageAgentType | null;
  readonly userId?: string | null;
  readonly subject?: { readonly kind: string; readonly id: string } | null;
}

type SourceFilter = (eb: ExpressionBuilder) => Expression<SqlBool>;

interface UsageScope {
  readonly base: SelectQuery;
  readonly hasBounds: boolean;
  runs(): SelectQuery;
  namedSubjects(query: SelectQuery): SelectQuery;
  withInside(query: SelectQuery): SelectQuery;
}

export async function usageScope(
  conn: DatabaseConnection,
  subjects: SubjectRegistry,
  caller: ReportCaller,
  range: ReportRange,
  filter: UsageFilter,
): Promise<UsageScope> {
  // Naming follows what the caller may see of each subject; counting, for a reader of every run, also takes in the
  // private subjects (conversations) of other people, unnamed.
  const bounds = await subjectBounds(conn, subjects, caller.userId);
  const visibility = await runVisibility(
    conn,
    subjects,
    caller.userId,
    caller.allRuns,
    'run',
    caller.allRuns
      ? await subjectBounds(conn, subjects, caller.userId, {
          countPrivate: true,
        })
      : null,
  );
  const privateKinds = subjects
    .list()
    .filter((binding) => binding.private)
    .map((binding) => binding.kind);
  /** Inside the naming bound: a visible subject, or a private one the caller's own run is on. */
  const inside = (eb: ExpressionBuilder): Expression<SqlBool> =>
    eb.or([
      bounds!(eb, 'run'),
      ...(privateKinds.length
        ? [
            eb.and([
              eb('run.subjectKind', 'in', privateKinds),
              eb.or([
                eb('run.actorUserId', '=', caller.userId),
                eb('run.ownerUserId', '=', caller.userId),
              ]),
            ]),
          ]
        : []),
    ]);
  function visible(query: SelectQuery) {
    query = query.where(visibility);
    if (filter.agentId) query = query.where('run.agentId', '=', filter.agentId);
    if (filter.agentType)
      query = query.where('run.agentType', '=', filter.agentType);
    if (filter.userId)
      query = query.where('run.actorUserId', '=', filter.userId);
    if (filter.subject)
      query = query
        .where('run.subjectKind', '=', filter.subject.kind)
        .where('run.subjectId', '=', filter.subject.id);
    return query;
  }
  const base = visible(
    conn.query
      .selectFrom('agRunUsage as usage')
      .innerJoin('agRuns as run', 'run.id', 'usage.runId')
      .where('usage.createdAt', '>=', range.start)
      .where('usage.createdAt', '<', range.end),
  );
  return {
    base,
    /** Semijoin keeps each run once and lets the optimizer start from the usage date index. */
    runs() {
      return visible(conn.query.selectFrom('agRuns as run')).where((eb) =>
        eb(
          'run.id',
          'in',
          eb
            .selectFrom('agRunUsage as usage')
            .select('usage.runId')
            .where('usage.createdAt', '>=', range.start)
            .where('usage.createdAt', '<', range.end),
        ),
      );
    },
    namedSubjects(query: SelectQuery) {
      if (!bounds) return query;
      return query.where(inside);
    },
    withInside(query: SelectQuery) {
      if (!bounds) return query;
      return query.leftJoin('agRuns as scopeRun', (join) =>
        // Preserve the grouped predicate when QueryAdapter renders nested EXISTS in JOIN ON.
        join
          .onRef('scopeRun.id', '=', 'run.id')
          .on((eb) => eb.not(eb.not(inside(eb)))),
      );
    },
    hasBounds: bounds !== null,
  };
}

export interface SubjectBucket {
  readonly subjectKind?: string | null;
  readonly subjectId?: string | null;
  /** The joined subject kind is present only inside the caller's naming bound. */
  readonly insideKind?: string | null;
}

interface UsageBucket extends SubjectBucket {
  readonly dimension?: string | null;
  /** By model or source: the usage's source (its coding tool, or `online` and the model service). */
  readonly dimensionTool?: string | null;
  readonly dimensionService?: string | null;
  readonly day?: string | null;
}

export interface SourceBucket {
  readonly tool: string;
  readonly modelService: string | null;
  readonly model: string | null;
}

export interface TokenBucket extends UsageBucket, SourceBucket {
  readonly records: string | number;
  readonly firstId: string;
  readonly inputTokens: string | number;
  readonly outputTokens: string | number;
  readonly cacheReadTokens: string | number;
  readonly cacheWriteTokens: string | number;
  readonly reasoningTokens: string | number;
}

export interface RunBucket extends UsageBucket {
  readonly runs?: string | number;
  readonly durationMs?: string | number | null;
  readonly runId?: string;
}

const sourceColumns = ['usage.tool', 'usage.modelService', 'usage.model'];

/** Group usage after the caller has applied its run filters. */
export function groupUsageTokens(
  query: SelectQuery,
  columns: readonly string[] = [],
): Promise<TokenBucket[]> {
  return query
    .select(sourceColumns)
    .select(({ fn }) => [
      fn.countAll().as('records'),
      fn.min('usage.id').as('firstId'),
      fn.sum('usage.inputTokens').as('inputTokens'),
      fn.sum('usage.outputTokens').as('outputTokens'),
      fn.sum('usage.cacheReadTokens').as('cacheReadTokens'),
      fn.sum('usage.cacheWriteTokens').as('cacheWriteTokens'),
      fn.sum('usage.reasoningTokens').as('reasoningTokens'),
    ])
    .groupBy([...new Set([...columns, ...sourceColumns])])
    .orderBy('firstId')
    .execute<TokenBucket>();
}

const dimensionColumns = {
  agent: 'run.agentId',
  person: 'run.actorUserId',
  model: 'usage.model',
  tool: 'usage.tool',
  type: 'run.agentType',
} as const;
/** A model is priced at its source, so by model and by source the bucket also carries the source. */
const sourceDimensions: Partial<Record<UsageGroupBy, readonly string[]>> = {
  model: [
    'usage.tool as dimensionTool',
    'usage.modelService as dimensionService',
  ],
  tool: ['usage.modelService as dimensionService'],
};
type Dimension = UsageGroupBy | null;
export type SubjectProjection = 'none' | 'legacy' | 'shown';

function sourceFilter(sources: readonly SourceBucket[]): SourceFilter {
  const groups = new Map<
    string,
    { tool: string; modelService: string | null; models: (string | null)[] }
  >();
  for (const { tool, modelService, model } of sources) {
    const key = JSON.stringify([tool, modelService]);
    const group = groups.get(key) ?? { tool, modelService, models: [] };
    group.models.push(model);
    groups.set(key, group);
  }
  return (eb: ExpressionBuilder) =>
    eb.or(
      [...groups.values()].map(({ tool, modelService, models }) => {
        const named = models.filter((model): model is string => model !== null);
        return eb.and([
          eb('usage.tool', '=', tool),
          eb(
            'usage.modelService',
            modelService === null ? 'is' : '=',
            modelService,
          ),
          eb.or([
            ...(named.length ? [eb('usage.model', 'in', named)] : []),
            ...(models.includes(null) ? [eb('usage.model', 'is', null)] : []),
          ]),
        ]);
      }),
    );
}

/** Group model/tool/day only after the date and visibility filters are applied. */
interface UsageQueries {
  tokens(
    projection: SubjectProjection,
    groupBy: Dimension,
    byDay: boolean,
  ): Promise<TokenBucket[]>;
  runs(
    projection: SubjectProjection,
    groupBy: Dimension,
    overlaps: boolean,
    mergeBlankModels?: boolean,
  ): Promise<RunBucket[]>;
  unpricedRuns(
    projection: SubjectProjection,
    groupBy: Dimension,
    unpriced: readonly SourceBucket[],
    mergeBlankModels: boolean,
  ): Promise<RunBucket[]>;
  firstDays(
    projection: SubjectProjection,
  ): Promise<(SubjectBucket & { day: string | null })[]>;
}

export function createUsageQueries(
  scope: UsageScope,
  legacyKinds: readonly string[],
): UsageQueries {
  const scoped = scope.base;

  function project(
    query: SelectQuery,
    projection: SubjectProjection,
    groupBy: Dimension,
    byDay: boolean,
  ) {
    const columns: string[] = [];
    if (projection === 'legacy') {
      query = query.leftJoin('agRuns as legacyRun', (join) =>
        join
          .onRef('legacyRun.id', '=', 'run.id')
          .on('run.subjectKind', 'in', legacyKinds),
      );
      columns.push('legacyRun.subjectKind', 'legacyRun.subjectId');
    }
    if (projection === 'shown') {
      columns.push('run.subjectKind', 'run.subjectId');
      if (scope.hasBounds) {
        query = scope
          .withInside(query)
          .select('scopeRun.subjectKind as insideKind');
        columns.push('scopeRun.subjectKind');
      }
    }
    const subjects = columns.filter(
      (column) => column !== 'scopeRun.subjectKind',
    );
    if (subjects.length) query = query.select(subjects);

    const dimension =
      groupBy && groupBy in dimensionColumns
        ? dimensionColumns[groupBy as keyof typeof dimensionColumns]
        : undefined;
    if (dimension) {
      query = query.select(`${dimension} as dimension`);
      columns.push(dimension);
      for (const column of (groupBy && sourceDimensions[groupBy]) ?? []) {
        query = query.select(column);
        columns.push(column.split(' as ')[0]!);
      }
    }
    if (byDay || groupBy === 'day') {
      query = query.select('usage.day');
      columns.push('usage.day');
    }
    return { query, columns };
  }

  function group({ query, columns }: ReturnType<typeof project>) {
    return columns.length ? query.groupBy(columns) : query;
  }

  function runIdentities(
    query: SelectQuery,
    projection: SubjectProjection,
    groupBy: Dimension,
  ) {
    return project(query, projection, groupBy, false)
      .query.select('run.id as runId')
      .distinct();
  }

  return {
    async tokens(
      projection: SubjectProjection,
      groupBy: Dimension,
      byDay: boolean,
    ): Promise<TokenBucket[]> {
      const { query, columns } = project(scoped, projection, groupBy, byDay);
      return groupUsageTokens(query, columns);
    },

    async runs(
      projection: SubjectProjection,
      groupBy: Dimension,
      overlaps: boolean,
      mergeBlankModels = false,
    ): Promise<RunBucket[]> {
      if (overlaps) {
        // NULL and empty model names share a report bucket. Distinct pairs
        // supply its run count as well as its duration when both are present.
        const countScope = mergeBlankModels
          ? scoped
              .where('usage.model', 'is not', null)
              .where('usage.model', '!=', '')
          : scoped;
        const [counts, durations] = await Promise.all([
          group(project(countScope, projection, groupBy, false))
            .select(({ fn }) => [fn.count('run.id').distinct().as('runs')])
            .execute<RunBucket>(),
          // QueryAdapter cannot sum a derived table in FROM.
          runIdentities(scoped, projection, groupBy)
            .select('run.durationMs')
            .execute<RunBucket>(),
        ]);
        return [
          ...counts,
          ...durations.map((row) => ({
            ...row,
            runs: mergeBlankModels && !row.dimension ? 1 : 0,
          })),
        ];
      }
      return group(project(scope.runs(), projection, groupBy, false))
        .select(({ fn }) => [
          fn.countAll().as('runs'),
          fn.sum('run.durationMs').as('durationMs'),
        ])
        .execute<RunBucket>();
    },

    async unpricedRuns(
      projection: SubjectProjection,
      groupBy: Dimension,
      unpriced: readonly SourceBucket[],
      mergeBlankModels: boolean,
    ): Promise<RunBucket[]> {
      // Bound parameter lists independently of the number of models. A run
      // can match multiple batches or both blank model values, so deduplicate
      // their projected identities before merging counts.
      const batchSize = 250;
      if (unpriced.length > batchSize || mergeBlankModels) {
        const rows: RunBucket[] = [];
        for (let start = 0; start < unpriced.length; start += batchSize) {
          const matches = scoped.where(
            sourceFilter(unpriced.slice(start, start + batchSize)),
          );
          const batch = await runIdentities(
            matches,
            projection,
            groupBy,
          ).execute<RunBucket>();
          for (const row of batch) rows.push(row);
        }
        return rows;
      }
      const matches = scoped.where(sourceFilter(unpriced));
      return group(project(matches, projection, groupBy, false))
        .select(({ fn }) => [fn.count('run.id').distinct().as('runs')])
        .execute<RunBucket>();
    },

    async firstDays(
      projection: SubjectProjection,
    ): Promise<(SubjectBucket & { day: string | null })[]> {
      return group(project(scope.base, projection, null, false))
        .select(({ fn }) => [fn.min('usage.day').as('day')])
        .execute();
    },
  };
}
