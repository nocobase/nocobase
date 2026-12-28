import { ListEmpty, ListNoResults } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useRef, type ReactElement } from 'react';
import { KeyRoundIcon, SearchIcon, XIcon } from 'lucide-react';
import { Badge } from '#components/ui/badge';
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
  KeyExpiry,
  KeyListError,
  KeyScopeSummary,
  LastUsed,
  MobileFilterSheet,
  RefreshButton,
  useIsPhone,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import { useMemberKeys } from '@nocobase/app-plugin-api-keys/client/page-parts/member-keys';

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
        <section className='min-w-0 rounded-xl border'>
          <div role='table' className='min-w-0'>
            <div
              role='row'
              className='hidden gap-3 bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground md:grid md:grid-cols-[minmax(10rem,1.2fr)_minmax(9rem,1fr)_minmax(12rem,1.6fr)_8rem_7rem]'
            >
              <span role='columnheader'>{t('personal.columns.name')}</span>
              <span role='columnheader'>{t('members.columns.member')}</span>
              <span role='columnheader'>{t('personal.columns.scope')}</span>
              <span role='columnheader'>{t('personal.columns.lastUsed')}</span>
              <span role='columnheader' className='sr-only'>
                {t('personal.revoke')}
              </span>
            </div>
            {found.data.map((key) => (
              <div
                key={key.id}
                role='row'
                data-slot='member-key-row'
                className='grid min-w-0 gap-2 border-t px-4 py-3 text-sm md:grid-cols-[minmax(10rem,1.2fr)_minmax(9rem,1fr)_minmax(12rem,1.6fr)_8rem_7rem] md:items-center md:gap-3'
              >
                <div role='cell' className='min-w-0'>
                  <span className='font-medium break-words'>{key.name}</span>
                  <div className='text-xs text-muted-foreground'>
                    <KeyExpiry expiresAt={key.expiresAt} />
                  </div>
                </div>
                <div role='cell' className='min-w-0 break-words'>
                  {key.member.name}
                  {key.member.disabled ? (
                    <Badge variant='secondary' className='ml-2'>
                      {t('common.disabled')}
                    </Badge>
                  ) : null}
                </div>
                <div
                  role='cell'
                  className='flex min-w-0 flex-wrap items-center gap-2'
                >
                  <KeyScopeSummary
                    permissions={key.permissions ?? null}
                    sameAsMeLabel={t('members.inheritsMember')}
                  />
                </div>
                <div role='cell'>
                  <LastUsed value={key.lastUsedAt} />
                </div>
                <div role='cell' className='md:text-right'>
                  {mayManage ? (
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      className='text-destructive'
                      onClick={() => setRevoking(key)}
                    >
                      {t('personal.revoke')}
                    </Button>
                  ) : null}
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
