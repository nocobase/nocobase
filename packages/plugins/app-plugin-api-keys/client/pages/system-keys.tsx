import { ListEmpty, ListNoResults } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { KeyRoundIcon, PlusIcon, SearchIcon, XIcon } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useRef, type ReactElement } from 'react';
import { Link, Outlet } from 'react-router';
import { DataTable } from '#components/data-table';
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
  KeyCard,
  KeyExpiry,
  KeyListError,
  KeyListPager,
  KeyScopeSummary,
  LastUsed,
  RefreshButton,
  StatusBadge,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  type SystemKey,
  type SystemKeysOutletContext,
  useSystemKeys,
} from '@nocobase/app-plugin-api-keys/client/page-parts/system-keys';
export type { SystemKeysOutletContext } from '@nocobase/app-plugin-api-keys/client/page-parts/system-keys';

const PHONE_ICON =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

/** The name opens the key; the whole cell does, so a short name is as easy to hit as a long one. */
function SystemKeyName({
  systemKey,
}: {
  readonly systemKey: SystemKey;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return (
    <Link
      to={encodeURIComponent(systemKey.identityId)}
      data-slot='system-key-open'
      className='group flex min-h-9 max-w-md min-w-40 flex-col justify-center rounded-md whitespace-normal outline-none focus-visible:ring-2 focus-visible:ring-ring'
    >
      <span className='flex flex-wrap items-center gap-2'>
        <span className='min-w-0 font-medium break-words group-hover:underline'>
          {systemKey.name}
        </span>
        {systemKey.managedBy ? (
          <Badge variant='secondary'>
            {t('system.managedTag', { title: systemKey.managedBy.title })}
          </Badge>
        ) : null}
      </span>
      <span className='text-xs text-muted-foreground'>
        {systemKey.owner
          ? t('system.ownedBy', { name: systemKey.owner.name })
          : t('system.noOwner')}
        {' · '}
        <code className='font-mono'>{systemKey.start ?? '—'}…</code>
      </span>
    </Link>
  );
}

function SystemKeyStatus({
  systemKey,
}: {
  readonly systemKey: SystemKey;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  if (!systemKey.enabled)
    return <StatusBadge>{t('common.disabled')}</StatusBadge>;
  return (
    <span className='inline-flex flex-wrap items-center gap-2'>
      <StatusBadge tone='success'>{t('system.statusEnabled')}</StatusBadge>
      <KeyExpiry expiresAt={systemKey.expiresAt} />
    </span>
  );
}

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
  const columns = useMemo<ColumnDef<SystemKey>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('personal.columns.name'),
        cell: ({ row }) => <SystemKeyName systemKey={row.original} />,
      },
      {
        id: 'scope',
        header: t('personal.columns.scope'),
        cell: ({ row }) => (
          <KeyScopeSummary
            permissions={row.original.permissions}
            showCustomBadge={false}
          />
        ),
      },
      {
        id: 'status',
        header: t('system.columns.status'),
        cell: ({ row }) => <SystemKeyStatus systemKey={row.original} />,
      },
      {
        accessorKey: 'lastUsedAt',
        header: t('personal.columns.lastUsed'),
        cell: ({ row }) => <LastUsed value={row.original.lastUsedAt} />,
      },
    ],
    [t],
  );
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
        <>
          <DataTable
            columns={columns}
            data={shown}
            getRowId={(key) => key.identityId}
            pagination={false}
            renderCard={({ original: key }) => (
              <KeyCard
                title={<SystemKeyName systemKey={key} />}
                fields={[
                  {
                    label: t('personal.columns.scope'),
                    value: (
                      <KeyScopeSummary
                        permissions={key.permissions}
                        showCustomBadge={false}
                      />
                    ),
                  },
                  {
                    label: t('system.columns.status'),
                    value: <SystemKeyStatus systemKey={key} />,
                  },
                  {
                    label: t('personal.columns.lastUsed'),
                    value: <LastUsed value={key.lastUsedAt} />,
                  },
                ]}
              />
            )}
          />
          <KeyListPager page={page} pages={pages} onChange={setPage} />
        </>
      )}
    </ApiKeysSettingsFrame>
  );
}
