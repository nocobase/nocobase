import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowUpRightIcon,
  EllipsisIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  UsersIcon,
} from 'lucide-react';
import { type ReactElement } from 'react';
import { Link, Outlet } from 'react-router';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import {
  ErrorAlert,
  KeyExpiry,
  KeyScopeSummary,
  LastUsed,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  type SystemKeysOutletContext,
  useSystemKeys,
} from '@nocobase/app-plugin-api-keys/client/page-parts/system-keys';
export type { SystemKeysOutletContext } from '@nocobase/app-plugin-api-keys/client/page-parts/system-keys';
/** On a phone the header button shows its plus alone: the `icon` size's square with the plus centred. */
const PHONE_PLUS =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';
export default function SystemKeysPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    mayManage,
    search,
    setSearch,
    keys,
    page,
    setPage,
    error,
    reload,
    pages,
    shown,
    moreOpen,
    setMoreOpen,
  } = useSystemKeys();
  return (
    <PageContainer>
      <PageHeader
        title={t('system.title')}
        description={t('system.description')}
        actions={
          <>
            {mayManage && (
              <Button
                className={PHONE_PLUS}
                nativeButton={false}
                render={<Link to='create' />}
                aria-label={t('system.newKey')}
              >
                <PlusIcon aria-hidden data-icon='inline-start' />
                {/* A phone shows the plus alone, beside the page's title. */}
                <span className='max-sm:sr-only'>{t('system.newKey')}</span>
              </Button>
            )}
            <Button
              variant='outline'
              nativeButton={false}
              render={<Link to='/me/api-keys' />}
            >
              {t('system.personalKeys')}
              <ArrowUpRightIcon aria-hidden data-icon='inline-end' />
            </Button>
            <Popover open={moreOpen} onOpenChange={setMoreOpen}>
              <PopoverTrigger
                render={
                  <Button
                    type='button'
                    variant='outline'
                    size='icon'
                    aria-label={t('system.more')}
                    title={t('system.more')}
                  />
                }
              >
                <EllipsisIcon aria-hidden />
              </PopoverTrigger>
              <PopoverContent align='end' className='w-auto min-w-36 gap-0 p-1'>
                <Button
                  variant='ghost'
                  className='justify-start'
                  nativeButton={false}
                  render={<Link to='members' />}
                  onClick={() => setMoreOpen(false)}
                >
                  <UsersIcon aria-hidden />
                  {t('system.memberReview')}
                </Button>
                <Button
                  variant='ghost'
                  className='justify-start'
                  nativeButton={false}
                  render={<Link to='rules' />}
                  onClick={() => setMoreOpen(false)}
                >
                  <SlidersHorizontalIcon aria-hidden />
                  {t('system.keyRules')}
                </Button>
              </PopoverContent>
            </Popover>
          </>
        }
      />
      <section className='min-w-0 rounded-xl border bg-card text-card-foreground'>
        <div className='flex flex-wrap items-center gap-2 border-b px-4 py-3'>
          <Input
            value={search}
            placeholder={t('system.search')}
            aria-label={t('system.search')}
            className='max-w-60'
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        {error ? (
          <div className='p-4'>
            <ErrorAlert error={error} onRetry={reload} />
          </div>
        ) : !keys ? (
          <div className='grid gap-2 p-4'>
            <Skeleton className='h-12 w-full' />
            <Skeleton className='h-12 w-full' />
          </div>
        ) : shown.length === 0 ? (
          <p className='px-4 py-8 text-center text-sm text-muted-foreground'>
            {search.trim() ? t('members.empty') : t('system.empty')}
          </p>
        ) : (
          <div role='table' className='min-w-0'>
            <div
              role='row'
              className='hidden gap-3 bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.8fr)]'
            >
              <span role='columnheader'>{t('personal.columns.name')}</span>
              <span role='columnheader'>{t('personal.columns.scope')}</span>
              <span role='columnheader'>{t('system.columns.status')}</span>
              <span role='columnheader'>{t('personal.columns.lastUsed')}</span>
            </div>
            {shown.map((key) => (
              <div
                key={key.identityId}
                role='row'
                data-slot='system-key-row'
                className='grid min-w-0 gap-2 border-t px-4 py-3 text-sm md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.8fr)] md:items-center md:gap-3'
              >
                <div role='cell' className='min-w-0'>
                  {/* The whole cell opens the key, so a short name is as easy to hit as a long one. */}
                  <Link
                    to={encodeURIComponent(key.identityId)}
                    data-slot='system-key-open'
                    className='group -my-1.5 flex min-h-9 w-full min-w-0 flex-col justify-center rounded-md py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  >
                    <span className='flex flex-wrap items-center gap-2'>
                      <span className='font-medium break-words group-hover:underline'>
                        {key.name}
                      </span>
                      {key.managedBy ? (
                        <Badge variant='secondary'>
                          {t('system.managedTag', {
                            title: key.managedBy.title,
                          })}
                        </Badge>
                      ) : null}
                    </span>
                    <span className='text-xs text-muted-foreground'>
                      {key.owner
                        ? t('system.ownedBy', { name: key.owner.name })
                        : t('system.noOwner')}
                      {' · '}
                      <code className='font-mono'>{key.start ?? '—'}…</code>
                    </span>
                  </Link>
                </div>
                <div
                  role='cell'
                  className='flex min-w-0 flex-wrap items-center gap-2'
                >
                  <KeyScopeSummary permissions={key.permissions} />
                </div>
                <div role='cell' className='flex flex-wrap items-center gap-2'>
                  {key.enabled ? (
                    <Badge className='bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'>
                      {t('system.statusEnabled')}
                    </Badge>
                  ) : (
                    <Badge variant='secondary'>{t('common.disabled')}</Badge>
                  )}
                  {key.enabled ? <KeyExpiry expiresAt={key.expiresAt} /> : null}
                </div>
                <div role='cell'>
                  <LastUsed value={key.lastUsedAt} />
                </div>
              </div>
            ))}
            {pages > 1 ? (
              <div className='flex items-center justify-end gap-2 border-t px-4 py-3 text-sm'>
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  {t('members.previous')}
                </Button>
                <span className='text-muted-foreground'>
                  {page} / {pages}
                </span>
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  disabled={page >= pages}
                  onClick={() => setPage(page + 1)}
                >
                  {t('members.next')}
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </section>
      <Outlet context={{ reload } satisfies SystemKeysOutletContext} />
    </PageContainer>
  );
}
