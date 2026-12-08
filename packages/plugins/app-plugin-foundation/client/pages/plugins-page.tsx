import { Button } from '#components/ui/button';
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
    search,
    setSearch,
    setFilter,
    groups,
    rows,
    setOpen,
    open,
  } = usePluginCatalog(i18n.language);
  return (
    <section className='w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      <header>
        <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
          {t('page.title')}
        </h1>
        <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground sm:mt-2'>
          {t('page.description')}
        </p>
      </header>

      {query.data?.meta.deployed ? (
        <Notice tone='info'>{t('page.deployed')}</Notice>
      ) : null}
      {counts.attention > 0 ? (
        <Notice tone='warning'>
          {t('page.attention', { count: counts.attention })}
        </Notice>
      ) : null}

      {query.isError ? (
        <div role='alert' className='flex items-center gap-3 text-sm'>
          <span className='text-destructive'>{t('page.loadFailed')}</span>
          <Button
            variant='outline'
            size='sm'
            onClick={() => void query.refetch()}
          >
            {t('page.retry')}
          </Button>
        </div>
      ) : query.isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : (
        <>
          <PluginFilters
            t={t}
            {...{ filter, filters, counts, search, setFilter, setSearch }}
          />
          <PluginList t={t} {...{ groups, rows, setOpen }} />
        </>
      )}

      <CommandDialog
        open={open}
        rows={rows}
        onClose={() => setOpen(undefined)}
      />
    </section>
  );
}
