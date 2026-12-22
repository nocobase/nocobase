import { ListFeedback, ListFeedbackActions } from '#components/list-feedback';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RefreshButton } from '#components/refresh-button';
import { resolveListState } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  usePluginCatalog,
  PluginFilters,
  PluginList,
  Notice,
  CommandDialog,
} from '@nocobase/app-plugin-foundation/client/page-kit';

import type { ReactElement } from 'react';

export default function PluginsPage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-foundation');
  const {
    query,
    filter,
    filters,
    counts,
    attentionCount,
    source,
    sources,
    sourceCounts,
    setSource,
    search,
    setSearch,
    setFilter,
    filtered,
    clearFilters,
    groups,
    rows,
    setOpen,
    open,
  } = usePluginCatalog(i18n.language);
  // A failed refresh keeps the list it had; 401 and 403 get their own message instead of a generic failure.
  const state = resolveListState(query, rows.length);
  return (
    <PageContainer>
      <PageHeader
        title={t('page.title')}
        description={t('page.description')}
        actions={
          <RefreshButton
            label={t('page.refresh')}
            refreshing={query.isFetching}
            onRefresh={() => void query.refetch()}
          />
        }
      />

      {query.data?.meta.deployed ? (
        <Notice tone='info'>{t('page.deployed')}</Notice>
      ) : null}
      {attentionCount > 0 ? (
        <Notice tone='warning'>
          {t('page.attention', { count: attentionCount })}
        </Notice>
      ) : null}

      {state === 'ready' || state === 'refresh-failed' || state === 'empty' ? (
        <ListFeedback state={state === 'empty' ? 'ready' : state}>
          <PluginFilters
            t={t}
            {...{
              filter,
              filters,
              counts,
              source,
              sources,
              sourceCounts,
              setSource,
              search,
              setFilter,
              setSearch,
              filtered,
              clearFilters,
            }}
          />
          <PluginList
            t={t}
            {...{ groups, rows, setOpen }}
            empty={
              filtered ? (
                <div className='flex flex-wrap items-center gap-3 px-4 py-6'>
                  <span className='text-muted-foreground'>
                    {t('page.empty')}
                  </span>
                  <ListFeedbackActions
                    state='no-results'
                    filtered
                    onClear={clearFilters}
                  />
                </div>
              ) : undefined
            }
          />
        </ListFeedback>
      ) : (
        <div className='overflow-hidden rounded-xl border bg-card'>
          <ListFeedback state={state} identity='foundation/plugins' />
          <div className='flex justify-center px-4 pb-4 empty:hidden'>
            <ListFeedbackActions
              state={state}
              onRetry={() => void query.refetch()}
              busy={query.isFetching}
            />
          </div>
        </div>
      )}

      <CommandDialog
        open={open}
        rows={rows}
        packageManager={query.data?.meta.packageManager}
        deployed={query.data?.meta.deployed}
        onClose={() => setOpen(undefined)}
      />
    </PageContainer>
  );
}
