import { ListFeedback, ListFeedbackActions } from '#components/list-feedback';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RefreshButton } from '#components/refresh-button';
import {
  ListEmpty,
  ListNoResults,
  resolveListState,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  usePluginCatalog,
  PluginFilters,
  PluginList,
  Notice,
  CommandDialog,
} from '@nocobase/app-plugin-foundation/client/page-kit';

import { Puzzle } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';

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
  // A retry of a failed first load clears the query's error while it runs; keep showing the failure until it settles.
  const [retriedError, setRetriedError] = useState<unknown>();
  const reload = async (): Promise<void> => {
    setRetriedError(query.error);
    await query.refetch();
    setRetriedError(undefined);
  };
  const state = resolveListState(
    {
      data: query.data,
      error: query.error ?? (query.data ? undefined : retriedError),
      isPending: query.isPending,
    },
    groups.length,
    filtered,
  );
  const listed =
    state === 'ready' ||
    state === 'refresh-failed' ||
    state === 'no-results' ||
    state === 'empty';
  const searchRef = useRef<HTMLInputElement>(null);
  const empty = {
    icon: <Puzzle />,
    title: t('page.noPlugins'),
    description: t('page.noPluginsHint'),
  };
  const noResults = { title: t('page.empty') };
  const clearAll = () => {
    clearFilters();
    // The button that cleared the filters leaves with them.
    requestAnimationFrame(() => searchRef.current?.focus());
  };
  return (
    <PageContainer>
      <PageHeader
        title={t('page.title')}
        description={t('page.description')}
        actions={
          <RefreshButton
            label={t('page.refresh')}
            refreshing={query.isFetching}
            onRefresh={() => void reload()}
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

      {listed && (rows.length > 0 || filtered) ? (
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
            // Without a match the message below the filters clears them.
            filtered: filtered && groups.length > 0,
            clearFilters,
            searchRef,
          }}
        />
      ) : null}
      <ListFeedback
        state={state}
        identity='foundation/plugins'
        placeholder={{
          empty,
          noResults,
          error: { title: t('page.loadFailed') },
        }}
        onClear={clearAll}
        onRetry={() => void reload()}
        busy={query.isFetching}
      >
        <PluginList
          t={t}
          {...{ groups, rows, setOpen }}
          empty={
            filtered ? (
              <ListNoResults {...noResults} onClear={clearAll} />
            ) : (
              <ListEmpty {...empty} />
            )
          }
        />
      </ListFeedback>
      {state === 'unauthenticated' ? (
        <div className='flex justify-center px-4 pb-4'>
          <ListFeedbackActions state={state} />
        </div>
      ) : null}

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
