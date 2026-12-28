import { ListEmpty } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { KeyRoundIcon, PlusIcon, TriangleAlertIcon } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, type ReactElement } from 'react';
import { Link, Outlet } from 'react-router';
import { DataTable } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { Skeleton } from '#components/ui/skeleton';
import {
  ConfirmDialog,
  ErrorAlert,
  KeyCard,
  KeyExpiry,
  KeyListError,
  KeyScopeSummary,
  LastUsed,
  RotatedKeyDialog,
  StatusBadge,
  formatDate,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import type { ApiKeyView } from '@nocobase/app-plugin-api-keys/shared/scopes';
import {
  usePersonalKeys,
  type PersonalKeysOutletContext,
} from '@nocobase/app-plugin-api-keys/client/page-parts/personal-keys';
export type { PersonalKeysOutletContext } from '@nocobase/app-plugin-api-keys/client/page-parts/personal-keys';
/** On a phone the header button shows its plus alone: the `icon` size's square with the plus centred. */
const PHONE_PLUS =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

/** The name opens the key; the whole cell does, so a short name is as easy to hit as a long one. */
function PersonalKeyName({
  personalKey,
}: {
  readonly personalKey: ApiKeyView;
}): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-api-keys');
  return (
    <Link
      to={encodeURIComponent(personalKey.id)}
      data-slot='api-key-open'
      className='group flex min-h-9 max-w-md min-w-40 flex-col justify-center rounded-md whitespace-normal outline-none focus-visible:ring-2 focus-visible:ring-ring'
    >
      <span className='font-medium break-words group-hover:underline'>
        {personalKey.name}
      </span>
      <span className='text-xs text-muted-foreground'>
        <code className='font-mono'>{personalKey.start ?? '—'}…</code>
        {' · '}
        {t('common.createdOn', {
          date: formatDate(personalKey.createdAt, i18n.language),
        })}
      </span>
    </Link>
  );
}

function PersonalKeyExpiry({
  personalKey,
}: {
  readonly personalKey: ApiKeyView;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  return personalKey.enabled ? (
    <KeyExpiry expiresAt={personalKey.expiresAt} />
  ) : (
    <StatusBadge>{t('common.disabled')}</StatusBadge>
  );
}

export default function PersonalKeysPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    state,
    keys,
    reloading,
    mayCreate,
    reminders,
    reload,
    revoking,
    setRevoking,
    rotating,
    setRotating,
    rotated,
    setRotated,
    revokeKey,
    rotateKey,
  } = usePersonalKeys(t);
  const columns = useMemo<ColumnDef<ApiKeyView>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('personal.columns.name'),
        cell: ({ row }) => <PersonalKeyName personalKey={row.original} />,
      },
      {
        id: 'scope',
        header: t('personal.columns.scope'),
        cell: ({ row }) => (
          <KeyScopeSummary permissions={row.original.permissions ?? null} />
        ),
      },
      {
        accessorKey: 'expiresAt',
        header: t('personal.columns.expiry'),
        cell: ({ row }) => <PersonalKeyExpiry personalKey={row.original} />,
      },
      {
        accessorKey: 'lastUsedAt',
        header: t('personal.columns.lastUsed'),
        cell: ({ row }) => <LastUsed value={row.original.lastUsedAt} />,
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t('personal.open')}</span>,
        cell: ({ row }) => (
          <div className='flex flex-wrap gap-2 md:flex-nowrap md:justify-end'>
            {mayCreate && (
              <Button
                type='button'
                size='sm'
                variant='outline'
                onClick={() => setRotating(row.original)}
              >
                {t('personal.rotate')}
              </Button>
            )}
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
      },
    ],
    [t, mayCreate, setRotating, setRevoking],
  );
  return (
    <PageContainer>
      <PageHeader
        title={t('personal.title')}
        description={t('personal.description')}
        actions={
          mayCreate ? (
            <Button
              className={PHONE_PLUS}
              nativeButton={false}
              render={<Link to='create' />}
              aria-label={t('personal.newKey')}
            >
              <PlusIcon aria-hidden data-icon='inline-start' />
              {/* A phone shows the plus alone, beside the page's title. */}
              <span className='max-sm:sr-only'>{t('personal.newKey')}</span>
            </Button>
          ) : null
        }
      />
      {state.error && keys ? (
        <ErrorAlert error={state.error} onRetry={reload} />
      ) : null}
      {state.error && !keys ? (
        <KeyListError
          error={state.error}
          onRetry={reload}
          retrying={reloading}
        />
      ) : !keys || !state.meta ? (
        <div className='grid gap-2' aria-busy>
          <Skeleton className='h-14 w-full' />
          <Skeleton className='h-14 w-full' />
        </div>
      ) : keys.length === 0 ? (
        <ListEmpty
          icon={<KeyRoundIcon />}
          title={t('personal.empty')}
          description={
            mayCreate
              ? t('personal.emptyHint')
              : t('personal.emptyCannotCreate')
          }
        />
      ) : (
        <>
          {!mayCreate && (
            <p className='text-sm text-muted-foreground'>
              {t('personal.cannotCreate')}
            </p>
          )}
          <section data-slot='api-key-list' className='min-w-0 space-y-3'>
            <div className='flex items-baseline gap-2'>
              <h2 className='text-sm font-semibold'>{t('personal.myKeys')}</h2>
              <span className='text-xs text-muted-foreground'>
                {t('personal.count', { count: keys.length })}
              </span>
            </div>
            <DataTable
              columns={columns}
              data={keys}
              getRowId={(key) => key.id}
              pagination={false}
              renderCard={({ original: key }, card) => (
                <KeyCard
                  title={<PersonalKeyName personalKey={key} />}
                  fields={[
                    {
                      label: t('personal.columns.scope'),
                      value: (
                        <KeyScopeSummary
                          permissions={key.permissions ?? null}
                        />
                      ),
                    },
                    {
                      label: t('personal.columns.expiry'),
                      value: <PersonalKeyExpiry personalKey={key} />,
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
          </section>
          {reminders.map((reminder) => (
            <Alert
              key={reminder}
              className='border-amber-500/40 bg-amber-500/5 text-amber-900 dark:text-amber-200'
            >
              <TriangleAlertIcon aria-hidden />
              <AlertDescription className='text-inherit'>
                {reminder}
              </AlertDescription>
            </Alert>
          ))}
        </>
      )}
      <ConfirmDialog
        open={revoking !== undefined}
        title={t('personal.revokeTitle', { name: revoking?.name ?? '' })}
        description={t('personal.revokeDescription')}
        action={t('personal.revoke')}
        destructive
        onCancel={() => setRevoking(undefined)}
        onConfirm={revokeKey}
      />
      <ConfirmDialog
        open={rotating !== undefined}
        title={t('personal.rotateTitle', { name: rotating?.name ?? '' })}
        description={t('personal.rotateDescription')}
        action={t('personal.rotate')}
        onCancel={() => setRotating(undefined)}
        onConfirm={rotateKey}
      />
      <RotatedKeyDialog
        created={rotated}
        onClose={() => setRotated(undefined)}
      />
      <Outlet context={{ reload } satisfies PersonalKeysOutletContext} />
    </PageContainer>
  );
}
