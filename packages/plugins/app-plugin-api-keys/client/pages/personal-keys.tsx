import { useTranslation } from '@nocobase/i18n/client';
import { PlusIcon, TriangleAlertIcon } from 'lucide-react';
import { type ReactElement } from 'react';
import { Link, Outlet } from 'react-router';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Skeleton } from '#components/ui/skeleton';
import {
  ConfirmDialog,
  ErrorAlert,
  KeyExpiry,
  KeyScopeSummary,
  LastUsed,
  RotatedKeyDialog,
  formatDate,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  usePersonalKeys,
  KeyListCell,
  type PersonalKeysOutletContext,
} from '@nocobase/app-plugin-api-keys/client/page-parts/personal-keys';
export type { PersonalKeysOutletContext } from '@nocobase/app-plugin-api-keys/client/page-parts/personal-keys';
/** On a phone the header button shows its plus alone: the `icon` size's square with the plus centred. */
const PHONE_PLUS =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';
export default function PersonalKeysPage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    state,
    keys,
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
      {state.error ? (
        <ErrorAlert error={state.error} onRetry={reload} />
      ) : !keys || !state.meta ? (
        <div className='grid gap-2' aria-busy>
          <Skeleton className='h-14 w-full' />
          <Skeleton className='h-14 w-full' />
        </div>
      ) : (
        <>
          {!mayCreate && keys.length > 0 && (
            <p className='text-sm text-muted-foreground'>
              {t('personal.cannotCreate')}
            </p>
          )}
          <section
            data-slot='api-key-list'
            className='min-w-0 rounded-xl border bg-card text-card-foreground'
          >
            <div className='flex items-center gap-2 border-b px-4 py-3'>
              <h2 className='text-sm font-semibold'>{t('personal.myKeys')}</h2>
              <span className='text-xs text-muted-foreground'>
                {t('personal.count', { count: keys.length })}
              </span>
            </div>
            {keys.length === 0 ? (
              <p className='px-4 py-8 text-center text-sm text-muted-foreground'>
                {mayCreate
                  ? t('personal.empty')
                  : t('personal.emptyCannotCreate')}
              </p>
            ) : (
              <div role='table' className='min-w-0'>
                <div
                  role='row'
                  className='hidden gap-3 bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground md:grid md:grid-cols-[minmax(10rem,1.3fr)_minmax(12rem,1.6fr)_8rem_8rem_10rem]'
                >
                  <span role='columnheader'>{t('personal.columns.name')}</span>
                  <span role='columnheader'>{t('personal.columns.scope')}</span>
                  <span role='columnheader'>
                    {t('personal.columns.expiry')}
                  </span>
                  <span role='columnheader'>
                    {t('personal.columns.lastUsed')}
                  </span>
                  <span role='columnheader' className='sr-only'>
                    {t('personal.open')}
                  </span>
                </div>
                {keys.map((key) => (
                  <div
                    key={key.id}
                    role='row'
                    data-slot='api-key-row'
                    className='grid min-w-0 gap-2 border-t px-4 py-3 text-sm md:grid-cols-[minmax(10rem,1.3fr)_minmax(12rem,1.6fr)_8rem_8rem_10rem] md:items-center md:gap-3'
                  >
                    <div role='cell' className='min-w-0'>
                      {/* The whole cell opens the key, so a short name is as easy to hit as a long one. */}
                      <Link
                        to={encodeURIComponent(key.id)}
                        data-slot='api-key-open'
                        className='group -mx-2 -my-1.5 flex min-h-9 min-w-0 flex-col justify-center rounded-md px-2 py-1.5 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring'
                      >
                        <span className='font-medium break-words group-hover:underline'>
                          {key.name}
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          <code className='font-mono'>{key.start ?? '—'}…</code>
                          {' · '}
                          {t('common.createdOn', {
                            date: formatDate(key.createdAt, i18n.language),
                          })}
                        </span>
                      </Link>
                    </div>
                    <div role='cell' className='min-w-0'>
                      <KeyScopeSummary permissions={key.permissions ?? null} />
                    </div>
                    <KeyListCell label={t('personal.columns.expiry')}>
                      {key.enabled ? (
                        <KeyExpiry expiresAt={key.expiresAt} />
                      ) : (
                        <Badge variant='secondary'>
                          {t('common.disabled')}
                        </Badge>
                      )}
                    </KeyListCell>
                    <KeyListCell label={t('personal.columns.lastUsed')}>
                      <LastUsed value={key.lastUsedAt} />
                    </KeyListCell>
                    <div
                      role='cell'
                      className='flex flex-wrap gap-2 md:justify-end'
                    >
                      {mayCreate && (
                        <Button
                          type='button'
                          size='sm'
                          variant='outline'
                          onClick={() => setRotating(key)}
                        >
                          {t('personal.rotate')}
                        </Button>
                      )}
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        className='text-destructive'
                        onClick={() => setRevoking(key)}
                      >
                        {t('personal.revoke')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
