import { ListEmpty, ListNoResults } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { KeyRoundIcon, PlusIcon, SearchIcon, XIcon } from 'lucide-react';
import { useRef, type ReactElement } from 'react';
import { Link, Outlet } from 'react-router';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '#components/ui/input-group';
import { Skeleton } from '#components/ui/skeleton';
import {
  ApiKeysSettingsFrame,
  ErrorAlert,
  KeyExpiry,
  KeyListError,
  KeyScopeSummary,
  LastUsed,
  RefreshButton,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  type SystemKeysOutletContext,
  useSystemKeys,
} from '@nocobase/app-plugin-api-keys/client/page-parts/system-keys';
export type { SystemKeysOutletContext } from '@nocobase/app-plugin-api-keys/client/page-parts/system-keys';

const PHONE_ICON =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

export default function SystemKeysPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    mayManage,
    search,
    setSearch,
    keys,
    unread,
    filtered,
    clearFilters,
    page,
    setPage,
    error,
    loading,
    reload,
    pages,
    shown,
  } = useSystemKeys();
  const searchRef = useRef<HTMLInputElement>(null);
  const empty = !unread && !error && shown.length === 0 && !filtered;
  return (
    <ApiKeysSettingsFrame
      tab='system'
      actions={
        <>
          {mayManage && keys ? (
            <Button
              className={PHONE_ICON}
              nativeButton={false}
              aria-label={t('system.newKey')}
              render={<Link to='create' />}
            >
              <PlusIcon aria-hidden data-icon='inline-start' />
              <span className='max-sm:sr-only'>{t('system.newKey')}</span>
            </Button>
          ) : null}
          <RefreshButton
            label={t('system.refresh')}
            refreshing={loading}
            onRefresh={reload}
          />
        </>
      }
      after={<Outlet context={{ reload } satisfies SystemKeysOutletContext} />}
    >
      {/* Only a first read that failed leaves nothing to search; a search that failed can still be changed. */}
      {empty || (error && !keys) ? null : (
        <div className='flex flex-wrap items-center gap-2'>
          <InputGroup className='w-full sm:w-72'>
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchRef}
              value={search}
              placeholder={t('system.search')}
              aria-label={t('system.search')}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
            {search ? (
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  size='icon-xs'
                  aria-label={t('system.clearSearch')}
                  onClick={clearFilters}
                >
                  <XIcon aria-hidden />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        </div>
      )}
      {error && !unread ? <ErrorAlert error={error} onRetry={reload} /> : null}
      {error && unread ? (
        <KeyListError error={error} onRetry={reload} retrying={loading} />
      ) : !keys ? (
        <div className='grid gap-2' aria-busy>
          <Skeleton className='h-12 w-full' />
          <Skeleton className='h-12 w-full' />
        </div>
      ) : shown.length === 0 && filtered ? (
        <ListNoResults
          onClear={() => {
            clearFilters();
            searchRef.current?.focus();
          }}
        />
      ) : shown.length === 0 ? (
        <ListEmpty
          icon={<KeyRoundIcon />}
          title={t('system.empty')}
          description={t('system.emptyHint')}
        />
      ) : (
        <section className='min-w-0 rounded-xl border'>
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
                    className='group -mx-2 -my-1.5 flex min-h-9 min-w-0 flex-col justify-center rounded-md px-2 py-1.5 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring'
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
                  <KeyScopeSummary
                    permissions={key.permissions}
                    showCustomBadge={false}
                  />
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
        </section>
      )}
    </ApiKeysSettingsFrame>
  );
}
