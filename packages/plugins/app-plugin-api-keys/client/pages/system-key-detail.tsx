import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { HistoryIcon, InfoIcon, KeyRoundIcon } from 'lucide-react';
import { type ReactElement } from 'react';
import { Link, useResolvedPath } from 'react-router';
import { cn } from 'cn';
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
  LastUsed,
  RotatedKeyDialog,
  StatusBadge,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  useSystemKeyDetail,
  SystemKeyPermissions,
  SystemKeyActivity,
  SystemKeyEditDialog,
} from '@nocobase/app-plugin-api-keys/client/page-parts/system-key-detail';

export default function SystemKeyDetailPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    identityId,
    key,
    error,
    managed,
    mayManage,
    mayCheck,
    tab,
    setTab,
    revision,
    editing,
    setEditing,
    rotating,
    setRotating,
    rotated,
    setRotated,
    disabling,
    setDisabling,
    deleting,
    setDeleting,
    grantable,
    reload,
    enableKey,
    rotateKey,
    disableKey,
    deleteKey,
  } = useSystemKeyDetail(t);
  const { pathname: list } = useResolvedPath('..');
  usePageBreadcrumb([
    { label: t('navigation.system'), to: list },
    { label: key?.name || t('system.detail.breadcrumb') },
  ]);
  return (
    <PageContainer>
      <PageHeader
        title={
          key ? (
            <span className='inline-flex flex-wrap items-center gap-2'>
              {key.name}
              {key.enabled ? (
                <StatusBadge tone='success'>
                  {t('system.statusEnabled')}
                </StatusBadge>
              ) : (
                <StatusBadge>{t('common.disabled')}</StatusBadge>
              )}
              {managed ? (
                <Badge variant='secondary'>
                  {t('system.managedTag', { title: managed.title })}
                </Badge>
              ) : null}
            </span>
          ) : (
            ''
          )
        }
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
                      to={`/settings/permission-check?as=systemKey&subject=${encodeURIComponent(key.id)}`}
                    />
                  }
                >
                  {t('system.detail.check')}
                </Button>
              ) : null}
              {mayManage && !managed ? (
                <>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => setEditing(true)}
                  >
                    {t('system.detail.edit')}
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => setRotating(true)}
                  >
                    {t('personal.rotate')}
                  </Button>
                </>
              ) : null}
              {mayManage ? (
                <>
                  {key.enabled ? (
                    <Button
                      type='button'
                      variant='outline'
                      onClick={() => setDisabling(true)}
                    >
                      {t('system.disable')}
                    </Button>
                  ) : managed ? null : (
                    <Button
                      type='button'
                      variant='outline'
                      onClick={() => void enableKey()}
                    >
                      {t('system.enable')}
                    </Button>
                  )}
                  <Button
                    type='button'
                    variant='outline'
                    className='text-destructive'
                    onClick={() => setDeleting(true)}
                  >
                    {t('system.delete')}
                  </Button>
                </>
              ) : null}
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
            <dt className='text-muted-foreground'>
              {t('system.create.owner')}
            </dt>
            <dd>{key.owner?.name ?? t('system.noOwner')}</dd>
            <dt className='text-muted-foreground'>{t('detail.expires')}</dt>
            <dd>
              <KeyExpiry expiresAt={key.expiresAt} />
            </dd>
            <dt className='text-muted-foreground'>{t('detail.lastUsed')}</dt>
            <dd>
              <LastUsed value={key.lastUsedAt} />
            </dd>
          </dl>
          {managed ? (
            <Alert>
              <InfoIcon aria-hidden />
              <AlertDescription>
                {t('system.detail.managed', { title: managed.title })}
              </AlertDescription>
            </Alert>
          ) : null}
          {/* A segmented control, so it does not stack a second underlined tab row on the permission tabs below. */}
          <div
            role='tablist'
            aria-label={key.name ?? ''}
            data-slot='system-key-sections'
            className='inline-flex w-fit max-w-full rounded-lg bg-muted p-0.5'
          >
            {(['permissions', 'activity'] as const).map((value) => {
              const Icon = value === 'permissions' ? KeyRoundIcon : HistoryIcon;
              return (
                <button
                  key={value}
                  type='button'
                  role='tab'
                  aria-selected={tab === value}
                  onClick={() => setTab(value)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-sm',
                    tab === value
                      ? 'bg-background font-medium text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon aria-hidden className='size-3.5' />
                  {t(`system.detail.${value}`)}
                </button>
              );
            })}
          </div>
          {tab === 'permissions' ? (
            <SystemKeyPermissions
              key={revision}
              systemKey={key}
              editable={mayManage && !managed && grantable !== undefined}
              grantable={grantable}
              onSaved={reload}
            />
          ) : (
            <SystemKeyActivity identityId={identityId} revision={revision} />
          )}
        </section>
      )}
      {key ? (
        <SystemKeyEditDialog
          open={editing}
          systemKey={key}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            reload();
          }}
        />
      ) : null}
      <ConfirmDialog
        open={rotating}
        title={t('personal.rotateTitle', { name: key?.name ?? '' })}
        description={t('system.detail.rotateDescription')}
        action={t('personal.rotate')}
        onCancel={() => setRotating(false)}
        onConfirm={rotateKey}
      />
      <RotatedKeyDialog
        created={rotated}
        onClose={() => setRotated(undefined)}
      />
      <ConfirmDialog
        open={disabling}
        title={t('system.disableTitle', { name: key?.name ?? '' })}
        description={
          managed
            ? t('system.disableManaged', { title: managed.title })
            : t('system.disableDescription')
        }
        action={t('system.disable')}
        destructive
        onCancel={() => setDisabling(false)}
        onConfirm={disableKey}
      />
      <ConfirmDialog
        open={deleting}
        title={t('system.deleteTitle', { name: key?.name ?? '' })}
        description={
          managed
            ? t('system.deleteManaged', { title: managed.title })
            : t('system.deleteDescription')
        }
        action={t('system.delete')}
        destructive
        onCancel={() => setDeleting(false)}
        onConfirm={deleteKey}
      />
    </PageContainer>
  );
}
