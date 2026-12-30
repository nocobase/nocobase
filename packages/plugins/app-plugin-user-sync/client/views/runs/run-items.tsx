import { resolveListState } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef, PaginationState } from '@tanstack/react-table';
import { SearchXIcon, UsersIcon } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactElement } from 'react';

import {
  ITEM_RESULTS,
  type ItemResult,
  type RunItem,
} from '../../../shared/runs.js';
import {
  DataTable,
  DataTableFilter,
  DataTableSearch,
} from '../../components/data-table/index.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { useLoad, useUserSyncApi } from '../../lib/api.js';
import { describeError } from '../../lib/errors.js';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../lib/pagination.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { OutcomeBadge } from './badges.js';
import { ItemsHeading } from './items-heading.js';
import { useRunText } from './run-text.js';

/** The name, and below it what tells two people, or two departments, of the same name apart. */
export function ItemName({
  item: { kind, name, username, email, externalId, path },
}: {
  readonly item: RunItem;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const more =
    kind === 'department'
      ? [t('item.department'), path.join(' / ')].filter(Boolean)
      : [username, email].filter(Boolean);
  return (
    <div className='flex min-w-0 flex-col whitespace-normal'>
      <span className='font-medium wrap-anywhere'>
        {name ?? username ?? email ?? externalId}
      </span>
      <span className='wrap-anywhere text-muted-foreground'>
        {more.length ? more.join(', ') : externalId}
      </span>
    </div>
  );
}

/** What changes, and why. */
export function ItemNotes({
  item: { kind, changes, notes },
}: {
  readonly item: RunItem;
}): ReactElement {
  const text = useRunText();
  return (
    <Lines
      lines={[
        ...changes.map((change) => text.change(change, kind)),
        ...notes.map(text.note),
      ]}
    />
  );
}

export function Lines({
  lines,
}: {
  readonly lines: readonly string[];
}): ReactElement {
  return lines.length ? (
    <ul className='space-y-0.5 whitespace-normal'>
      {lines.map((line) => (
        <li key={line} className='wrap-anywhere'>
          {line}
        </li>
      ))}
    </ul>
  ) : (
    <span className='text-muted-foreground'>—</span>
  );
}

/** Every user something happens to, with search, filter and pages. The preview and the history show the same table. */
export function RunItems({
  runId,
  planVersion,
  outcomeLabel,
  onOutdated,
}: {
  readonly runId: string;
  /** The preview to read; omitted once the sync has finished. */
  readonly planVersion?: string;
  readonly outcomeLabel: string;
  /** Another tab made a newer preview, so this one cannot be read any more. */
  readonly onOutdated?: () => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const [q, setQ] = useState('');
  const [result, setResult] = useState<ItemResult>();
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const first = () =>
    setPagination(({ pageSize }) => ({ pageIndex: 0, pageSize }));
  const query = {
    planVersion,
    q,
    result,
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
  };
  const key = JSON.stringify([runId, query]);
  const list = useLoad(() => api.runItems(runId, query), key);
  const { error } = list;
  useEffect(() => {
    if (error && describeError(error).reason === 'USER_SYNC_PLAN_OUTDATED')
      onOutdated?.();
  }, [error, onOutdated]);

  const [results, setResults] = useState(list.data?.meta.results);
  if (list.data && list.data.meta.results !== results)
    setResults(list.data.meta.results);
  // Everybody something happens to, whatever is searched for.
  const [count, setCount] = useState<number>();
  if (list.data && !q && !result && list.data.meta.total !== count)
    setCount(list.data.meta.total);
  const options = ITEM_RESULTS.filter(
    (value) => value === result || (results?.[value] ?? 0) > 0,
  );
  const text = useRunText();
  const name = (value: ItemResult) =>
    t('outcome.option', {
      outcome: t(`outcome.${value}`),
      value: text.number(results?.[value] ?? 0),
    });

  const columns = useMemo(
    (): ColumnDef<RunItem>[] => [
      {
        id: 'name',
        header: t('item.name'),
        cell: ({ row }) => (
          <div className='min-w-40'>
            <ItemName item={row.original} />
          </div>
        ),
      },
      {
        id: 'outcome',
        header: outcomeLabel,
        cell: ({ row: { original } }) =>
          original.result ? <OutcomeBadge outcome={original.result} /> : null,
      },
      {
        id: 'notes',
        header: t('item.notes'),
        cell: ({ row }) => (
          <div className='min-w-56'>
            <ItemNotes item={row.original} />
          </div>
        ),
      },
    ],
    [t, outcomeLabel],
  );
  const clear = () => {
    setQ('');
    setResult(undefined);
    first();
  };
  return (
    <section className='space-y-3'>
      <ItemsHeading title={t('item.users')} count={count} />
      <DataTable
        columns={columns}
        data={list.data?.data ?? []}
        getRowId={(item) => item.externalId}
        manualPagination
        paginationState={pagination}
        onPaginationChange={setPagination}
        pageSizeOptions={PAGE_SIZES}
        rowCount={list.data?.meta.total ?? 0}
        showSelectedCount={false}
        paginationSummary={
          list.data
            ? t('item.total', { count: list.data.meta.total })
            : undefined
        }
        loading={list.loading}
        loadingIdentity={key}
        listState={resolveListState(
          {
            data: list.data,
            error: list.error,
            isPending: list.loading && !list.data,
          },
          list.data?.meta.total ?? 0,
          q !== '' || result !== undefined,
        )}
        placeholder={{
          density: 'inline',
          empty: { icon: <UsersIcon />, title: t('item.empty') },
          noResults: {
            icon: <SearchXIcon />,
            title: t('item.noMatch'),
            description: t('item.noMatchHint'),
          },
        }}
        onRetry={list.reload}
        filtered={q !== '' || result !== undefined}
        onClearFilters={clear}
        search={
          <DataTableSearch
            value={q}
            label={t('item.search')}
            onSearch={(value) => {
              setQ(value);
              first();
            }}
          />
        }
        filterCount={result ? 1 : 0}
        filters={
          <DataTableFilter label={outcomeLabel}>
            <Select
              value={result ?? ''}
              onValueChange={(value) => {
                setResult(ITEM_RESULTS.find((item) => item === value));
                first();
              }}
            >
              <SelectTrigger className='w-full' aria-label={outcomeLabel}>
                <SelectValue>
                  {(value: string) =>
                    value ? name(value as ItemResult) : t('outcome.all')
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent align='start' alignItemWithTrigger={false}>
                <SelectItem value=''>{t('outcome.all')}</SelectItem>
                {options.map((value) => (
                  <SelectItem key={value} value={value}>
                    {name(value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </DataTableFilter>
        }
        renderCard={({ original: item }) => (
          <article className='space-y-2 rounded-lg border p-4 text-sm'>
            <div className='flex items-start justify-between gap-3'>
              <ItemName item={item} />
              {item.result ? <OutcomeBadge outcome={item.result} /> : null}
            </div>
            <ItemNotes item={item} />
          </article>
        )}
      />
    </section>
  );
}
