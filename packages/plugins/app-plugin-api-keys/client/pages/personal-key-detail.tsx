import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { TriangleAlertIcon } from 'lucide-react';
import { type ReactElement } from 'react';
import { Link, useResolvedPath } from 'react-router';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { Skeleton } from '#components/ui/skeleton';
import {
  ConfirmDialog,
  ErrorAlert,
  KeyExpiry,
  KeyScopeSummary,
  LastUsed,
  RotatedKeyDialog,
} from '@nocobase/app-plugin-api-keys/client/key-components';
import {
  PermissionTable,
  RecordPicker,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import { usePersonalKeyDetail } from '@nocobase/app-plugin-api-keys/client/page-parts/personal-key-detail';

export default function PersonalKeyDetailPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    keyId,
    key,
    error,
    mayCreate,
    reload,
    revoking,
    setRevoking,
    rotating,
    setRotating,
    rotated,
    setRotated,
    mayCheck,
    lapsedCount,
    revokeKey,
    rotateKey,
  } = usePersonalKeyDetail(t);
  const { pathname: list } = useResolvedPath('..');
  usePageBreadcrumb([
    { label: t('navigation.personal'), to: list },
    { label: key?.name || t('detail.breadcrumb') },
  ]);
  return (
    <PageContainer>
      <PageHeader
        title={key?.name ?? (error ? t('detail.breadcrumb') : '')}
        description={key?.description ?? undefined}
        actions={
          key ? (
            <>
              {mayCheck ? (
                <Button
                  variant='outline'
                  nativeButton={false}
                  render={
                    <Link
                      to={`/settings/permission-check?as=personalKey&subject=${encodeURIComponent(key.id)}`}
                    />
                  }
                >
                  {t('system.detail.check')}
                </Button>
              ) : null}
              {mayCreate ? (
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setRotating(true)}
                >
                  {t('personal.rotate')}
                </Button>
              ) : null}
              <Button
                type='button'
                variant='outline'
                className='text-destructive'
                onClick={() => setRevoking(true)}
              >
                {t('personal.revoke')}
              </Button>
            </>
          ) : null
        }
      />
      {error ? (
        <ErrorAlert error={error} onRetry={reload} />
      ) : !key ? (
        <Skeleton className='h-80 w-full' />
      ) : (
        <section className='grid min-w-0 gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-6'>
          <dl className='grid min-w-0 grid-cols-[max-content_1fr] gap-x-4 gap-y-2 text-sm'>
            <dt className='text-muted-foreground'>{t('detail.key')}</dt>
            <dd>
              <code className='rounded bg-muted px-1.5 font-mono text-xs'>
                {key.start ?? '—'}…
              </code>
            </dd>
            <dt className='text-muted-foreground'>{t('detail.expires')}</dt>
            <dd>
              <KeyExpiry expiresAt={key.expiresAt} />
            </dd>
            <dt className='text-muted-foreground'>{t('detail.lastUsed')}</dt>
            <dd>
              <LastUsed value={key.lastUsedAt} />
            </dd>
          </dl>
          {lapsedCount > 0 ? (
            <Alert className='border-amber-500/40 bg-amber-500/5 text-amber-900 dark:text-amber-200'>
              <TriangleAlertIcon aria-hidden />
              <AlertDescription className='text-inherit'>
                {t('detail.lapsed', { count: lapsedCount })}
              </AlertDescription>
            </Alert>
          ) : null}
          <div className='flex flex-wrap items-center gap-2'>
            <h2 className='text-sm font-semibold'>{t('detail.what')}</h2>
            <KeyScopeSummary permissions={key.permissions ?? null} />
          </div>
          {key.permissions ? (
            <PermissionTable
              readOnly
              catalogPath={`apiKeys/${encodeURIComponent(keyId)}/catalog`}
              value={key.permissions.grants.flatMap((grant) => {
                const lost = key.lapsed.find(
                  (entry) =>
                    entry.resource.type === grant.resource.type &&
                    entry.resource.id === grant.resource.id,
                );
                const actions = grant.actions.filter(
                  (entry) =>
                    !lost?.actions.some((item) => item.action === entry.action),
                );
                return actions.length ? [{ ...grant, actions }] : [];
              })}
              lapsed={key.lapsed}
              objectExtra={(resource) => {
                const picked = key.permissions?.objects?.[resource.id];
                return picked ? (
                  <RecordPicker
                    business={resource.id}
                    value={picked}
                    readOnly
                  />
                ) : undefined;
              }}
            />
          ) : (
            <Alert className='border-amber-500/40 bg-amber-500/5 text-amber-900 dark:text-amber-200'>
              <TriangleAlertIcon aria-hidden />
              <AlertDescription className='text-inherit'>
                {t('detail.sameAsMe')}
              </AlertDescription>
            </Alert>
          )}
          <p className='text-xs text-muted-foreground'>{t('detail.fixed')}</p>
        </section>
      )}
      <ConfirmDialog
        open={revoking}
        title={t('personal.revokeTitle', { name: key?.name ?? '' })}
        description={t('personal.revokeDescription')}
        action={t('personal.revoke')}
        destructive
        onCancel={() => setRevoking(false)}
        onConfirm={revokeKey}
      />
      <ConfirmDialog
        open={rotating}
        title={t('personal.rotateTitle', { name: key?.name ?? '' })}
        description={t('personal.rotateDescription')}
        action={t('personal.rotate')}
        onCancel={() => setRotating(false)}
        onConfirm={rotateKey}
      />
      <RotatedKeyDialog
        created={rotated}
        onClose={() => setRotated(undefined)}
      />
    </PageContainer>
  );
}
