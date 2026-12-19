import { useTranslation } from '@nocobase/i18n/client';
import { type ReactElement } from 'react';
import { X } from 'lucide-react';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import {
  ApiKeysSettingsFrame,
  ConfirmDialog,
  ErrorAlert,
  KeyExpiry,
  KeyScopeSummary,
  LastUsed,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import { useMemberKeys } from '@nocobase/app-plugin-api-keys/client/page-parts/member-keys';

export default function MemberKeysPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    mayManage,
    search,
    setSearch,
    filter,
    setFilter,
    page,
    setPage,
    found,
    error,
    reload,
    revoking,
    setRevoking,
    pages,
    revokeKey,
    idleDays,
  } = useMemberKeys(t);
  return (
    <ApiKeysSettingsFrame
      tab='members'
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
      <section className='min-w-0 rounded-xl border bg-card text-card-foreground'>
        <div className='flex flex-wrap items-center gap-2 border-b px-4 py-3'>
          <Input
            value={search}
            placeholder={t('members.search')}
            aria-label={t('members.search')}
            className='w-full sm:w-64'
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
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
          {filter !== 'all' || search.trim() !== '' ? (
            <Button
              type='button'
              variant='ghost'
              onClick={() => {
                setSearch('');
                setFilter('all');
                setPage(1);
              }}
            >
              {t('members.reset')}
              <X data-icon='inline-end' aria-hidden='true' />
            </Button>
          ) : null}
        </div>
        {error ? (
          <div className='p-4'>
            <ErrorAlert error={error} onRetry={reload} />
          </div>
        ) : !found ? (
          <div className='grid gap-2 p-4'>
            <Skeleton className='h-12 w-full' />
            <Skeleton className='h-12 w-full' />
          </div>
        ) : found.data.length === 0 ? (
          <p className='px-4 py-8 text-center text-sm text-muted-foreground'>
            {t('members.empty')}
          </p>
        ) : (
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
        )}
      </section>
    </ApiKeysSettingsFrame>
  );
}
