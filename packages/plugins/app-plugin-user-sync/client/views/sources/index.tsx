import { ListEmpty, resolveListState, useToaster } from '@nocobase/app-client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import {
  ExternalLinkIcon,
  FolderSyncIcon,
  InfoIcon,
  PlusIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link, Outlet, useLocation, useSearchParams } from 'react-router';

import type { SourceOrder, SourceSummary } from '../../../shared/contracts.js';
import { useConfirm } from '../../components/confirm.js';
import { DataTable } from '../../components/data-table/index.js';
import { RefreshButton } from '../../components/refresh-button.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import {
  readTableUrlState,
  useTableUrlState,
} from '../../hooks/use-table-url-state.js';
import { showsLoading, useLoad, useUserSyncApi } from '../../lib/api.js';
import { pluginDocsUrl } from '../../lib/docs.js';
import { describeError } from '../../lib/errors.js';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../lib/pagination.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { TabFrame } from '../tabs.js';
import {
  connectionModeText,
  scopeText,
  type SourcesOutletContext,
} from './shared.js';
import { LastResult, LastSync, SourceName } from './source-cells.js';
import { useSourceColumns } from './use-source-columns.js';

/** How often the list is read again while a source is being written. */
const WRITING_REFRESH_MS = 3_000;

const TABLE_URL = {
  defaultPageSize: DEFAULT_PAGE_SIZE,
  pageSizeOptions: PAGE_SIZES,
  sortColumns: ['name', 'lastRunAt'],
  sortFormat: 'orderBy',
} as const;

export function SourcesView(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const [params] = useSearchParams();
  const { paginationState, sortingState } = readTableUrlState(
    params,
    TABLE_URL,
  );
  const [sort] = sortingState;
  const query = {
    page: paginationState.pageIndex + 1,
    pageSize: paginationState.pageSize,
    // The URL's sort is checked against `sortColumns`, whose fields the API names the same way.
    ...(sort
      ? { orderBy: `${sort.id}${sort.desc ? ' desc' : ''}` as SourceOrder }
      : {}),
  };
  const queryKey = JSON.stringify(query);
  const list = useLoad(() => api.sources(query), queryKey);
  const table = useTableUrlState({
    ...TABLE_URL,
    rowCount: list.loading || list.error ? undefined : list.data?.meta.total,
  });
  // The last answer about the whole list, kept while another page of it loads.
  const [known, setKnown] = useState(list.data?.meta);
  if (list.data && list.data.meta !== known) setKnown(list.data.meta);

  const { reload } = list;
  const writing = known?.writing ?? undefined;
  const [refreshing, setRefreshing] = useState(false);
  if (refreshing && !list.loading) setRefreshing(false);
  useEffect(() => {
    if (!writing || list.loading) return;
    let active = true;
    const again = () => {
      if (active) reload();
    };
    const timer = setTimeout(() => {
      // Nobody writes it any more: end it, so that it stops blocking every other sync.
      if (writing.overdue) api.settleRun(writing.runId).then(again, again);
      else reload();
    }, WRITING_REFRESH_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [api, writing, list.loading, reload]);

  const storeWritable = known?.storeWritable ?? true;
  const removal = useDeleteSource(reload);
  const { columns, columnLabel } = useSourceColumns({
    writing,
    storeWritable,
    onDelete: removal.remove,
  });
  const empty = known?.total === 0 && !list.error;
  const context: SourcesOutletContext = { reload, storeWritable, writing };
  return (
    <TabFrame
      tab='sources'
      actions={
        <>
          {known?.hasSourceTypes ? (
            <AddSource disabled={!storeWritable} />
          ) : null}
          <RefreshButton
            label={t('common.refresh')}
            refreshing={refreshing && list.loading}
            onRefresh={() => {
              setRefreshing(true);
              reload();
            }}
          />
        </>
      }
      after={
        <>
          {removal.element}
          <Outlet context={context} />
        </>
      }
    >
      {storeWritable ? null : (
        <Alert>
          <InfoIcon />
          <AlertDescription>{t('sources.readOnly')}</AlertDescription>
        </Alert>
      )}
      {empty && !known.hasSourceTypes ? (
        <NoSourceTypes />
      ) : empty ? (
        <ListEmpty
          icon={<FolderSyncIcon />}
          title={t('sources.emptyTitle')}
          description={t('sources.emptyDescription')}
        />
      ) : (
        <section aria-label={t('sources.list')}>
          <DataTable
            {...table}
            columns={columns}
            data={list.data?.data ?? []}
            getRowId={(source) => source.id}
            manualPagination
            manualSorting
            rowCount={list.data?.meta.total ?? 0}
            showSelectedCount={false}
            paginationSummary={
              list.data
                ? t('sources.total', { count: list.data.meta.total })
                : undefined
            }
            loading={showsLoading(list)}
            loadingIdentity={queryKey}
            listState={resolveListState(
              {
                data: list.data,
                error: table.error ?? list.error,
                isPending: list.loading && !list.data,
              },
              list.data?.meta.total ?? 0,
            )}
            onRetry={reload}
            getColumnLabel={columnLabel}
            renderCard={({ original: source }, card) => (
              <SourceCard
                source={source}
                writing={source.id === writing?.sourceId}
                actions={card.actions}
              />
            )}
          />
        </section>
      )}
    </TabFrame>
  );
}

function AddSource({ disabled }: { readonly disabled: boolean }): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { search } = useLocation();
  const label = t('sources.add');
  const content = (
    <>
      <PlusIcon aria-hidden='true' />
      <span className='max-sm:sr-only'>{label}</span>
    </>
  );
  return disabled ? (
    <Button disabled>{content}</Button>
  ) : (
    <Button
      nativeButton={false}
      render={<Link to={{ pathname: 'new', search }} />}
    >
      {content}
    </Button>
  );
}

/** No enabled plugin offers a source, so there is nothing to add yet. */
function NoSourceTypes(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { locale } = useLocale();
  return (
    <ListEmpty
      icon={<FolderSyncIcon />}
      title={t('empty.title')}
      description={t('empty.description')}
      action={
        <div className='flex flex-wrap justify-center gap-2'>
          <Button
            variant='outline'
            nativeButton={false}
            render={<Link to='/settings/plugins' />}
          >
            {t('empty.plugins')}
          </Button>
          <Button
            variant='outline'
            nativeButton={false}
            render={
              <a
                href={pluginDocsUrl(locale)}
                target='_blank'
                rel='noopener noreferrer'
              />
            }
          >
            {t('empty.docs')}
            <ExternalLinkIcon aria-hidden='true' />
          </Button>
        </div>
      }
    />
  );
}

function SourceCard({
  source,
  writing,
  actions,
}: {
  readonly source: SourceSummary;
  readonly writing: boolean;
  readonly actions: React.ReactNode;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <article aria-label={source.name} className='rounded-lg border p-4'>
      <div className='flex items-start justify-between gap-3'>
        <SourceName source={source} writing={writing} />
        {actions}
      </div>
      <dl className='mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm [&_dd]:wrap-anywhere [&_dt]:text-muted-foreground'>
        <dt>{t('sources.columns.type')}</dt>
        <dd>{source.sourceTypeLabel}</dd>
        <dt>{t('sources.columns.mode')}</dt>
        <dd>{connectionModeText(t, source)}</dd>
        <dt>{t('sources.columns.scope')}</dt>
        <dd>{scopeText(t, source)}</dd>
        <dt>{t('sources.columns.result')}</dt>
        <dd>
          <LastResult source={source} />
        </dd>
        <dt>{t('sources.columns.lastRun')}</dt>
        <dd>
          <LastSync source={source} />
        </dd>
      </dl>
    </article>
  );
}

/** Deletes a source after asking, and refreshes the list. */
function useDeleteSource(reload: () => void): {
  readonly remove: (source: SourceSummary) => void;
  readonly element: ReactElement;
} {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const toaster = useToaster();
  const { confirm, element } = useConfirm();
  const run = useCallback(
    async ({ id, name }: SourceSummary) => {
      const agreed = await confirm({
        bottomOnMobile: true,
        title: t('delete.title', { name }),
        description: t('delete.description'),
        confirmLabel: t('common.delete'),
        destructive: true,
      });
      if (!agreed) return;
      try {
        await api.deleteSource(id);
        toaster.show({ type: 'success', title: t('delete.done', { name }) });
      } catch (error) {
        const failure = describeError(error);
        toaster.show({
          type: 'error',
          title: failure.message ?? t(failure.key),
          requestId: failure.requestId,
        });
      }
      reload();
    },
    [api, confirm, reload, t, toaster],
  );
  const remove = useCallback(
    (source: SourceSummary) => void run(source),
    [run],
  );
  return { remove, element };
}
