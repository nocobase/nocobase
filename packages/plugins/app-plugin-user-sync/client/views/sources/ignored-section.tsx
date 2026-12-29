import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { PaginationState } from '@tanstack/react-table';
import { useState, type ReactElement } from 'react';

import type { IgnoredItem } from '../../../shared/runs.js';
import { DataTable } from '../../components/data-table/index.js';
import { PendingButton } from '../../components/pending-button.js';
import { useLoad, useUserSyncApi } from '../../lib/api.js';
import { describeError } from '../../lib/errors.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { useRunText } from '../runs/run-text.js';
import { FormSection } from './fields.js';

/** Who is always ignored. Restoring takes effect at once and is no change of the form. */
export function IgnoredSection({
  sourceId,
}: {
  readonly sourceId: string;
}): ReactElement | null {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const toaster = useToaster();
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [restoring, setRestoring] = useState<string>();
  const query = {
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
  };
  const key = JSON.stringify([sourceId, query]);
  const list = useLoad(() => api.ignoredItems(sourceId, query), key);
  const total = list.data?.meta.total;
  // The last one of the last page was restored.
  if (total && list.data?.data.length === 0 && pagination.pageIndex > 0)
    setPagination({
      ...pagination,
      pageIndex: Math.ceil(total / pagination.pageSize) - 1,
    });

  const restore = async ({ kind, externalId, name }: IgnoredItem) => {
    setRestoring(externalId);
    try {
      await api.restoreIgnored(sourceId, kind, [externalId]);
      toaster.show({
        type: 'success',
        title: t('ignored.restored', { name: name ?? externalId }),
      });
      list.reload();
    } catch (error) {
      const failure = describeError(error);
      toaster.show({
        type: 'error',
        title: failure.message ?? t(failure.key),
        requestId: failure.requestId,
      });
    } finally {
      setRestoring(undefined);
    }
  };
  if (total === 0) return null;
  const action = (item: IgnoredItem) => (
    <PendingButton
      size='sm'
      variant='outline'
      busy={restoring === item.externalId}
      disabled={restoring !== undefined}
      aria-label={t('ignored.restoreOne', {
        name: item.name ?? item.externalId,
      })}
      onClick={() => void restore(item)}
    >
      {t('ignored.restore')}
    </PendingButton>
  );
  return (
    <FormSection title={t('ignored.title')}>
      <div className='space-y-3 p-4'>
        <p className='text-sm text-muted-foreground'>{t('ignored.hint')}</p>
        <DataTable
          data={list.data?.data ?? []}
          getRowId={(item) => `${item.kind}:${item.externalId}`}
          manualPagination
          pagination={(total ?? 0) > 10}
          paginationState={pagination}
          onPaginationChange={setPagination}
          pageSizeOptions={[10, 20, 50]}
          rowCount={total ?? 0}
          showSelectedCount={false}
          loading={list.loading}
          loadingIdentity={key}
          listState={
            list.data
              ? 'ready'
              : list.error && !list.loading
                ? 'failed'
                : 'loading'
          }
          placeholder={{ density: 'inline' }}
          onRetry={list.reload}
          columns={[
            {
              id: 'name',
              header: t('item.name'),
              cell: ({ row }) => <IgnoredName item={row.original} />,
            },
            {
              id: 'actor',
              header: t('ignored.setBy'),
              cell: ({ row }) => <SetBy item={row.original} />,
            },
            {
              id: 'actions',
              header: () => (
                <span className='sr-only'>{t('common.actions')}</span>
              ),
              cell: ({ row }) => (
                <div className='text-right'>{action(row.original)}</div>
              ),
            },
          ]}
          renderCard={({ original: item }) => (
            <article className='flex items-start justify-between gap-3 rounded-lg border p-3 text-sm'>
              <div className='min-w-0 space-y-1'>
                <IgnoredName item={item} />
                <SetBy item={item} />
              </div>
              {action(item)}
            </article>
          )}
          actionsColumnId={null}
        />
      </div>
    </FormSection>
  );
}

function IgnoredName({ item }: { readonly item: IgnoredItem }): ReactElement {
  return (
    <div className='flex min-w-0 flex-col whitespace-normal'>
      <span className='font-medium wrap-anywhere'>
        {item.name ?? item.externalId}
      </span>
      {item.name ? (
        <span className='wrap-anywhere text-muted-foreground'>
          {item.externalId}
        </span>
      ) : null}
    </div>
  );
}

function SetBy({ item }: { readonly item: IgnoredItem }): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  return (
    <span className='whitespace-normal text-muted-foreground'>
      {t('ignored.by', {
        name: item.actorName,
        time: text.dateTime(item.createdAt),
      })}
    </span>
  );
}
