import { ListEmpty, ListNoResults } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useRef, type ReactElement } from 'react';
import { KeyRoundIcon, SearchIcon, XIcon } from 'lucide-react';
import { DataTable } from '#components/data-table';
import { Button } from '#components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '#components/ui/input-group';
import { Skeleton } from '#components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import {
  ApiKeysSettingsFrame,
  ConfirmDialog,
  ErrorAlert,
  KeyCard,
  KeyExpiry,
  KeyListError,
  KeyListPager,
  KeyScopeSummary,
  LastUsed,
  MobileFilterSheet,
  RefreshButton,
  StatusBadge,
  useIsPhone,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  type MemberKey,
  useMemberKeys,
} from '@nocobase/app-plugin-api-keys/client/page-parts/member-keys';

function MemberKeyName({
  memberKey,
}: {
  readonly memberKey: MemberKey;
}): ReactElement {
  return (
    <div className='max-w-md min-w-40 whitespace-normal'>
      <span className='font-medium break-words'>{memberKey.name}</span>
      <div className='text-xs text-muted-foreground'>
        <KeyExpiry expiresAt={memberKey.expiresAt} />
      </div>
    </div>
  );
}

function MemberName({
  memberKey,
}: {
  readonly memberKey: MemberKey;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return (
    <span className='inline-flex max-w-64 flex-wrap items-center gap-2 whitespace-normal'>
      <span className='min-w-0 break-words'>{memberKey.member.name}</span>
      {memberKey.member.disabled ? (
        <StatusBadge>{t('common.disabled')}</StatusBadge>
      ) : null}
    </span>
  );
}

export default function MemberKeysPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const isPhone = useIsPhone();
  const {
    mayManage,
    search,
    setSearch,
    filter,
    setFilter,
    page,
    setPage,
    found,
    unread,
    filtered,
    clearFilters,
    error,
    loading,
    reload,
    revoking,
    setRevoking,
    pages,
    revokeKey,
    idleDays,
  } = useMemberKeys(t);
  const searchRef = useRef<HTMLInputElement>(null);
  const columns = useMemo<ColumnDef<MemberKey>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('personal.columns.name'),
        cell: ({ row }) => <MemberKeyName memberKey={row.original} />,
      },
      {
        id: 'member',
        header: t('members.columns.member'),
        cell: ({ row }) => <MemberName memberKey={row.original} />,
      },
      {
        id: 'scope',
        header: t('personal.columns.scope'),
        cell: ({ row }) => (
          <KeyScopeSummary
            permissions={row.original.permissions ?? null}
            sameAsMeLabel={t('members.inheritsMember')}
          />
        ),
      },
      {
        accessorKey: 'lastUsedAt',
        header: t('personal.columns.lastUsed'),
        cell: ({ row }) => <LastUsed value={row.original.lastUsedAt} />,
      },
      ...(mayManage
        ? [
            {
              id: 'actions',
              header: () => (
                <span className='sr-only'>{t('personal.revoke')}</span>
              ),
              cell: ({ row }) => (
                <div className='flex md:justify-end'>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    className='text-destructive'
                    onClick={() => setRevoking(row.original)}
                  >
                    {t('personal.revoke')}
                  </Button>
                </div>
              ),
            } satisfies ColumnDef<MemberKey>,
          ]
        : []),
    ],
    [t, mayManage, setRevoking],
  );
  const empty = !unread && !error && found?.data.length === 0 && !filtered;
  const searchInput = (className: string) => (
    <InputGroup className={className}>
      <InputGroupAddon>
        <SearchIcon aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        ref={searchRef}
        value={search}
        placeholder={t('members.search')}
        aria-label={t('members.search')}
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
            onClick={() => {
              setSearch('');
              setPage(1);
            }}
          >
            <XIcon aria-hidden />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
  return (
    <ApiKeysSettingsFrame
      tab='members'
      actions={
        <RefreshButton
          label={t('system.refresh')}
          refreshing={loading}
          onRefresh={reload}
        />
      }
      after={
        <ConfirmDialog
          open={revoking !== undefined}
          title={t('members.revokeTitle', {
            name: revoking?.name ?? '',
            member: revoking?.member.name ?? '',
          })}
          description={t('members.revokeDescription', {
            member: revoking?.member.name ?? '',
          })}
          action={t('personal.revoke')}
          destructive
          onCancel={() => setRevoking(undefined)}
          onConfirm={revokeKey}
        />
      }
    >
      <p className='text-sm text-muted-foreground'>{t('members.hint')}</p>
      {/* Only a first read that failed leaves nothing to filter; a search or filter that failed can still be changed. */}
      {empty || (error && !found) ? null : isPhone ? (
        <div className='flex items-center gap-2'>
          {searchInput('min-w-0 flex-1')}
          <MobileFilterSheet
            title={t('members.filter')}
            count={filter !== 'all' ? 1 : 0}
            clearLabel={t('members.reset')}
            onClear={clearFilters}
          >
            <div
              role='group'
              aria-label={t('members.filter')}
              className='flex flex-col gap-1.5'
            >
              {(['all', 'sameAsMember', 'idle'] as const).map((value) => (
                <Button
                  key={value}
                  type='button'
                  variant={filter === value ? 'default' : 'outline'}
                  aria-pressed={filter === value}
                  className='w-full justify-start'
                  onClick={() => {
                    setFilter(value);
                    setPage(1);
                  }}
                >
                  {t(`members.filters.${value}`, { count: idleDays })}
                </Button>
              ))}
            </div>
          </MobileFilterSheet>
        </div>
      ) : (
        <div className='flex flex-wrap items-center gap-2'>
          {searchInput('w-full sm:w-72')}
          <Tabs
            className='min-w-0 max-w-full'
            value={filter}
            onValueChange={(next) => {
              setFilter(next as typeof filter);
              setPage(1);
            }}
          >
            <div className='max-w-full overflow-x-auto'>
              <TabsList aria-label={t('members.filter')}>
                {(['all', 'sameAsMember', 'idle'] as const).map((value) => (
                  <TabsTrigger
                    key={value}
                    value={value}
                    className='flex-none px-2.5'
                  >
                    {t(`members.filters.${value}`, { count: idleDays })}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>
          {/* Without a match the message below the filters clears them. */}
          {(filter !== 'all' || search.trim() !== '') &&
          (found?.data.length !== 0 || (error && unread)) ? (
            <Button type='button' variant='ghost' onClick={clearFilters}>
              {t('members.reset')}
              <XIcon data-icon='inline-end' aria-hidden='true' />
            </Button>
          ) : null}
        </div>
      )}
      {error && !unread ? <ErrorAlert error={error} onRetry={reload} /> : null}
      {error && unread ? (
        <KeyListError error={error} onRetry={reload} retrying={loading} />
      ) : !found ? (
        <div className='grid gap-2' aria-busy>
          <Skeleton className='h-12 w-full' />
          <Skeleton className='h-12 w-full' />
        </div>
      ) : found.data.length === 0 && filtered ? (
        <ListNoResults
          onClear={() => {
            clearFilters();
            searchRef.current?.focus();
          }}
        />
      ) : found.data.length === 0 ? (
        <ListEmpty
          icon={<KeyRoundIcon />}
          title={t('members.empty')}
          description={t('members.emptyHint')}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={found.data}
            getRowId={(key) => key.id}
            pagination={false}
            renderCard={({ original: key }, card) => (
              <KeyCard
                title={<MemberKeyName memberKey={key} />}
                fields={[
                  {
                    label: t('members.columns.member'),
                    value: <MemberName memberKey={key} />,
                  },
                  {
                    label: t('personal.columns.scope'),
                    value: (
                      <KeyScopeSummary
                        permissions={key.permissions ?? null}
                        sameAsMeLabel={t('members.inheritsMember')}
                      />
                    ),
                  },
                  {
                    label: t('personal.columns.lastUsed'),
                    value: <LastUsed value={key.lastUsedAt} />,
                  },
                ]}
                actions={card.actions}
              />
            )}
          />
          <KeyListPager page={page} pages={pages} onChange={setPage} />
        </>
      )}
    </ApiKeysSettingsFrame>
  );
}
