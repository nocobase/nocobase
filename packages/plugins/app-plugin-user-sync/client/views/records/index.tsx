import { resolveListState } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { HistoryIcon, SearchXIcon } from 'lucide-react';
import { useCallback, useMemo, type ReactElement } from 'react';
import { Link, Outlet, useLocation, useSearchParams } from 'react-router';

import { RUN_RESULTS, type RunResult } from '../../../shared/contracts.js';
import type { RunSource, RunSummary } from '../../../shared/runs.js';
import {
  DataTable,
  DataTableColumnHeader,
  DataTableFilter,
} from '../../components/data-table/index.js';
import { RecordLink } from '../../components/record-link.js';
import { RowActions } from '../../components/row-actions.js';
import { StatusBadge } from '../../components/status-badge.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import {
  readTableUrlState,
  useTableUrlState,
} from '../../hooks/use-table-url-state.js';
import { showsLoading, useLoad, useUserSyncApi } from '../../lib/api.js';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../lib/pagination.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { ResultBadge } from '../runs/badges.js';
import { useRunText, writtenCount } from '../runs/run-text.js';
import { TabFrame } from '../tabs.js';

const TABLE_URL = {
  defaultPageSize: DEFAULT_PAGE_SIZE,
  pageSizeOptions: PAGE_SIZES,
  sortColumns: ['startedAt'],
  sortFormat: 'orderBy',
} as const;

export function RecordsView(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const [params, setParams] = useSearchParams();
  const { paginationState, sortingState } = readTableUrlState(
    params,
    TABLE_URL,
  );
  const [sort] = sortingState;
  const sourceId = params.get('source') ?? '';
  const chosen = (params.get('result') ?? '').split(',');
  const results = RUN_RESULTS.filter((result) => chosen.includes(result));
  const filterCount = (sourceId ? 1 : 0) + (results.length ? 1 : 0);
  const query = {
    page: paginationState.pageIndex + 1,
    pageSize: paginationState.pageSize,
    sourceId,
    result: results,
    ...(sort
      ? { orderBy: `startedAt${sort.desc ? ' desc' : ''}` as const }
      : {}),
  };
  const key = JSON.stringify(query);
  const list = useLoad(() => api.runs(query), key);
  const sources = useLoad(() => api.runSources(), 'runSources');
  const table = useTableUrlState({
    ...TABLE_URL,
    rowCount: list.loading || list.error ? undefined : list.data?.meta.total,
  });
  const setFilter = (name: string, value: string) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value) next.set(name, value);
        else next.delete(name);
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  const { columns, columnLabel } = useRecordColumns();
  return (
    <TabFrame tab='records' after={<Outlet />}>
      <section aria-label={t('tabs.records')}>
        <DataTable
          {...table}
          columns={columns}
          data={list.data?.data ?? []}
          getRowId={(run) => run.id}
          manualPagination
          manualSorting
          rowCount={list.data?.meta.total ?? 0}
          showSelectedCount={false}
          paginationSummary={
            list.data
              ? t('item.total', { count: list.data.meta.total })
              : undefined
          }
          loading={showsLoading(list)}
          loadingIdentity={key}
          listState={resolveListState(
            {
              data: list.data,
              error: table.error ?? list.error,
              isPending: list.loading && !list.data,
            },
            list.data?.meta.total ?? 0,
            filterCount > 0,
          )}
          placeholder={{
            empty: {
              icon: <HistoryIcon />,
              title: t('records.emptyTitle'),
              description: t('records.emptyDescription'),
            },
            noResults: {
              icon: <SearchXIcon />,
              title: t('records.noMatch'),
              description: t('records.noMatchHint'),
            },
          }}
          onRetry={list.reload}
          filtered={filterCount > 0}
          filterCount={filterCount}
          onClearFilters={() => {
            setParams(
              (old) => {
                const next = new URLSearchParams(old);
                for (const name of ['source', 'result', 'page'])
                  next.delete(name);
                return next;
              },
              { replace: true },
            );
          }}
          filters={
            <>
              <DataTableFilter label={t('records.columns.source')}>
                <SourceFilter
                  value={sourceId}
                  sources={sources.data ?? []}
                  onChange={(value) => setFilter('source', value)}
                />
              </DataTableFilter>
              <DataTableFilter label={t('records.columns.result')}>
                <ResultFilter
                  value={results}
                  onChange={(value) => setFilter('result', value.join(','))}
                />
              </DataTableFilter>
            </>
          }
          getColumnLabel={columnLabel}
          renderCard={({ original: run }, card) => (
            <RecordCard run={run} actions={card.actions} />
          )}
        />
      </section>
    </TabFrame>
  );
}

function SourceFilter({
  value,
  sources,
  onChange,
}: {
  readonly value: string;
  readonly sources: readonly RunSource[];
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const name = (id: string) =>
    sources.find((source) => source.sourceId === id)?.sourceName ??
    t('records.unknownSource');
  return (
    <Select value={value} onValueChange={(next) => onChange(next ?? '')}>
      <SelectTrigger
        className='w-full'
        aria-label={t('records.columns.source')}
      >
        <SelectValue>
          {(id: string) => (id ? name(id) : t('records.allSources'))}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align='start' alignItemWithTrigger={false}>
        <SelectItem value=''>{t('records.allSources')}</SelectItem>
        {sources.map((source) => (
          <SelectItem key={source.sourceId} value={source.sourceId}>
            {source.sourceName}
            {source.deleted ? <DeletedBadge /> : null}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** How many chosen results the filter shows before it counts the rest. */
const SHOWN_RESULTS = 2;

function ResultFilter({
  value,
  onChange,
}: {
  readonly value: readonly RunResult[];
  readonly onChange: (value: readonly RunResult[]) => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <Select
      multiple
      value={[...value]}
      onValueChange={(next) =>
        onChange(RUN_RESULTS.filter((result) => next.includes(result)))
      }
    >
      <SelectTrigger
        className='w-full'
        // Names every chosen result, also those behind "+1".
        aria-label={[
          t('records.columns.result'),
          ...value.map((result) => t(`result.${result}`)),
        ].join(t('outcome.separator'))}
      >
        <SelectValue>
          {(chosen: readonly RunResult[]) =>
            chosen.length ? (
              <span className='flex min-w-0 items-center gap-1 overflow-hidden'>
                {chosen.slice(0, SHOWN_RESULTS).map((result) => (
                  <ResultBadge key={result} result={result} />
                ))}
                {chosen.length > SHOWN_RESULTS ? (
                  <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
                    +{chosen.length - SHOWN_RESULTS}
                  </span>
                ) : null}
              </span>
            ) : (
              <span className='truncate'>{t('records.allResults')}</span>
            )
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent align='start' alignItemWithTrigger={false}>
        {RUN_RESULTS.map((result) => (
          // The variant only keeps a highlighted item from recolouring the badge in it.
          <SelectItem key={result} value={result} data-variant='destructive'>
            <ResultBadge result={result} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DeletedBadge(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return <StatusBadge>{t('records.deleted')}</StatusBadge>;
}

function RecordTime({ run }: { readonly run: RunSummary }): ReactElement {
  const text = useRunText();
  const { search } = useLocation();
  return (
    <RecordLink to={{ pathname: run.id, search }}>
      <time dateTime={run.startedAt} className='whitespace-nowrap'>
        {text.dateTime(run.startedAt)}
      </time>
    </RecordLink>
  );
}

/** The source by the name it had then. */
export function RecordSource({
  run,
}: {
  readonly run: Pick<RunSummary, 'sourceName' | 'sourceDeleted'>;
}): ReactElement {
  return (
    <span className='flex min-w-0 flex-wrap items-center gap-2'>
      <span className='wrap-anywhere'>{run.sourceName}</span>
      {run.sourceDeleted ? <DeletedBadge /> : null}
    </span>
  );
}

/** "Created 5, Linked 1", after what a number alone does not say. */
export function RecordOutcome({
  run,
}: {
  readonly run: Pick<RunSummary, 'result' | 'counts'>;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const { result, counts } = run;
  const written = writtenCount(counts) > 0;
  const state =
    result === 'failed'
      ? written
        ? 'records.incomplete'
        : 'records.nothingWritten'
      : written
        ? undefined
        : 'records.unchanged';
  return (
    <>
      {[state && t(state), text.tally(counts)]
        .filter(Boolean)
        .join(t('outcome.separator'))}
    </>
  );
}

/** Kept between renders: a new cell function would mount every cell again and close the open menu in it. */
function useRecordColumns(): {
  readonly columns: ColumnDef<RunSummary>[];
  readonly columnLabel: (column: Column<RunSummary, unknown>) => string;
} {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const columnLabel = useCallback(() => t('records.columns.time'), [t]);
  const columns = useMemo(
    (): ColumnDef<RunSummary>[] => [
      {
        id: 'startedAt',
        accessorFn: (run) => run.startedAt,
        enableHiding: false,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={columnLabel()} />
        ),
        cell: ({ row }) => <RecordTime run={row.original} />,
      },
      {
        id: 'source',
        header: t('records.columns.source'),
        cell: ({ row }) => (
          <div className='min-w-32 whitespace-normal'>
            <RecordSource run={row.original} />
          </div>
        ),
      },
      {
        id: 'result',
        header: t('records.columns.result'),
        cell: ({ row }) => <ResultBadge result={row.original.result} />,
      },
      {
        id: 'outcome',
        header: t('records.columns.outcome'),
        cell: ({ row }) => (
          <div className='min-w-48 whitespace-normal'>
            <RecordOutcome run={row.original} />
          </div>
        ),
      },
      {
        id: 'actor',
        header: t('records.columns.actor'),
        cell: ({ row }) => row.original.actorName,
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t('common.actions')}</span>,
        cell: ({ row }) => <RecordActions run={row.original} />,
      },
    ],
    [t, columnLabel],
  );
  return { columns, columnLabel };
}

function RecordActions({ run }: { readonly run: RunSummary }): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const { search } = useLocation();
  return (
    <RowActions
      label={t('records.moreOf', { time: text.dateTime(run.startedAt) })}
      actions={[
        {
          key: 'view',
          label: t('common.view'),
          render: <Link to={{ pathname: run.id, search }} />,
        },
      ]}
    />
  );
}

function RecordCard({
  run,
  actions,
}: {
  readonly run: RunSummary;
  readonly actions: React.ReactNode;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <article className='rounded-lg border p-4'>
      <div className='flex items-start justify-between gap-3'>
        <div className='flex flex-wrap items-center gap-2'>
          <RecordTime run={run} />
          <ResultBadge result={run.result} />
        </div>
        {actions}
      </div>
      <dl className='mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm [&_dd]:wrap-anywhere [&_dt]:text-muted-foreground'>
        <dt>{t('records.columns.source')}</dt>
        <dd>
          <RecordSource run={run} />
        </dd>
        <dt>{t('records.columns.outcome')}</dt>
        <dd>
          <RecordOutcome run={run} />
        </dd>
        <dt>{t('records.columns.actor')}</dt>
        <dd>{run.actorName}</dd>
      </dl>
    </article>
  );
}
