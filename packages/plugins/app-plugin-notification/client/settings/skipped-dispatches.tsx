import type { ColumnDef } from '@tanstack/react-table';
import { cn } from 'cn';
import { ArrowLeftIcon, UserXIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import {
  DataTable,
  type DataTableProps,
} from '../components/data-table/index.js';
import { Alert, AlertDescription } from '../components/ui/alert.js';
import { Button } from '../components/ui/button.js';
import {
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet.js';
import {
  formatRelativeTime,
  formatTime,
  useNotificationText,
  type Translate,
} from '../text.js';
import type { NotificationDispatchLogEntry } from './api.js';
import { useChannelTypeDisplay } from './channel-display.js';
import {
  CloseDrawer,
  CopyValue,
  DetailRow,
  SourceLabel,
  SourceRow,
} from './delivery-details.js';
import { useLoaded, useSettingsApi } from './hooks.js';
import { FamilyIcon, LoadState } from './shared.js';

/** The most skipped recipients the drawer lists; the server names no more than these either. */
const LISTED_RECIPIENTS = 100;

type KindName = (id: string | undefined) => string | undefined;

const reasonName = (t: Translate, reason: string): string =>
  t(`deliveries.skipped.reasons.${reason}`, { defaultValue: reason });

interface SkippedTableMeta {
  readonly t: Translate;
  readonly language: string;
  readonly kindName: KindName;
  readonly onSelect: (id: string) => void;
}

// Kept at module scope so `flexRender` preserves cell component identity across re-renders instead of unmounting cells.
const SKIPPED_COLUMNS: ColumnDef<NotificationDispatchLogEntry, unknown>[] = [
  {
    id: 'time',
    header: ({ table }) =>
      (table.options.meta as SkippedTableMeta).t('deliveries.columns.time'),
    cell: ({ row, table }) => {
      const { language, onSelect } = table.options.meta as SkippedTableMeta;
      const { id, createdAt } = row.original.log;
      return (
        <div className='min-w-24'>
          <Button
            variant='link'
            className='h-auto p-0 text-sm font-normal text-foreground'
            title={formatTime(createdAt, language)}
            onClick={(event) => {
              event.stopPropagation();
              onSelect(id);
            }}
          >
            {formatRelativeTime(createdAt, language)}
          </Button>
          <p
            className='max-w-32 truncate font-mono text-xs text-muted-foreground'
            title={id}
          >
            {id}
          </p>
        </div>
      );
    },
  },
  {
    id: 'notification',
    header: ({ table }) =>
      (table.options.meta as SkippedTableMeta).t(
        'deliveries.columns.notification',
      ),
    cell: ({ row, table }) => {
      const { t, kindName } = table.options.meta as SkippedTableMeta;
      const { log } = row.original;
      const name = kindName(log.kind);
      return (
        <div className='min-w-28'>
          <p className={cn(!name && 'text-muted-foreground')}>
            {name ?? t('deliveries.directSend')}
          </p>
          {log.sourceLabel || log.sourcePath || !name ? (
            <SourceLabel entry={log} className='block text-xs' />
          ) : null}
        </div>
      );
    },
  },
  {
    id: 'reasons',
    header: ({ table }) =>
      (table.options.meta as SkippedTableMeta).t(
        'deliveries.skipped.reasonsColumn',
      ),
    cell: ({ row, table }) => {
      const { t } = table.options.meta as SkippedTableMeta;
      return (
        <ul className='min-w-40'>
          {Object.entries(row.original.skippedSummary ?? {}).map(
            ([reason, count]) => (
              <li key={reason} className='flex gap-2'>
                <span>{reasonName(t, reason)}</span>
                <span className='text-muted-foreground tabular-nums'>
                  {count}
                </span>
              </li>
            ),
          )}
        </ul>
      );
    },
  },
  {
    id: 'deliveries',
    header: ({ table }) =>
      (table.options.meta as SkippedTableMeta).t(
        'deliveries.skipped.deliveriesColumn',
      ),
    cell: ({ row }) => (
      <span className='tabular-nums'>{row.original.deliveries.length}</span>
    ),
  },
];

/** The sends that left at least one recipient out, with how many per reason and how many deliveries they still made. */
export function SkippedTable({
  kindName,
  onSelect,
  ...table
}: Pick<
  DataTableProps<NotificationDispatchLogEntry>,
  | 'data'
  | 'pagination'
  | 'onPaginationChange'
  | 'rowCount'
  | 'pageSizeOptions'
  | 'summary'
  | 'loading'
  | 'selectedRowId'
> & {
  readonly kindName: KindName;
  readonly onSelect: (id: string) => void;
}): ReactElement {
  const { t, language } = useNotificationText();
  return (
    <DataTable
      {...table}
      columns={SKIPPED_COLUMNS}
      meta={{ t, language, kindName, onSelect } satisfies SkippedTableMeta}
      columnClassName={{ deliveries: 'text-right' }}
      getRowId={(row) => row.log.id}
      onRowClick={(row) => onSelect(row.original.log.id)}
    />
  );
}

/** Whom one send left out and why: how many per reason with what the reason means, then the recipients. */
export function SkippedDetail({
  id,
  kindName,
  onBack,
  onClose,
}: {
  readonly id: string;
  readonly kindName: KindName;
  /** Goes back to the delivery this was opened from; absent when it was opened from the list or a link. */
  readonly onBack?: () => void;
  readonly onClose: () => void;
}): ReactElement {
  const api = useSettingsApi();
  const { t, language } = useNotificationText();
  const display = useChannelTypeDisplay();
  const [loaded, reload] = useLoaded(() => api.dispatch(id), `dispatch:${id}`);
  const detail = loaded.state === 'ready' ? loaded.data : undefined;
  const skipped = detail?.skipped ?? [];
  return (
    <>
      <SheetHeader className='border-b pr-12'>
        {onBack ? (
          <Button
            variant='ghost'
            size='sm'
            className='mb-1 -ml-2 self-start'
            onClick={onBack}
          >
            <ArrowLeftIcon aria-hidden />
            {t('deliveries.skipped.back')}
          </Button>
        ) : null}
        <SheetTitle>{t('deliveries.skipped.title')}</SheetTitle>
        <SheetDescription>{t('deliveries.skipped.hint')}</SheetDescription>
        <CloseDrawer onClose={onClose} />
      </SheetHeader>
      <div className='flex-1 space-y-6 overflow-y-auto p-4 sm:p-6'>
        {loaded.state !== 'ready' ? (
          <LoadState density='inline' loaded={loaded} onRetry={reload} />
        ) : detail ? (
          <>
            {skipped.length && !detail.deliveries.length ? (
              <Alert
                role='status'
                className='border-(--status-warning)/30 bg-(--status-warning-background) text-(--status-warning)'
              >
                <UserXIcon aria-hidden />
                <AlertDescription className='text-(--status-warning)'>
                  {t('deliveries.skipped.nobody')}
                </AlertDescription>
              </Alert>
            ) : null}
            <dl className='grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-2 text-sm'>
              <DetailRow label={t('deliveries.columns.notification')}>
                {kindName(detail.log.kind) ?? t('deliveries.directSend')}
              </DetailRow>
              <DetailRow label={t('deliveries.columns.time')}>
                {formatTime(detail.log.createdAt, language)}
              </DetailRow>
              <SourceRow entry={detail.log} />
              <DetailRow label={t('deliveries.notificationId')}>
                <CopyValue value={detail.log.id} />
              </DetailRow>
              <DetailRow label={t('deliveries.skipped.deliveriesColumn')}>
                <span className='tabular-nums'>{detail.deliveries.length}</span>
              </DetailRow>
            </dl>
            {skipped.length ? (
              <>
                <section
                  aria-labelledby='skipped-reasons'
                  className='space-y-2'
                >
                  <h3 id='skipped-reasons' className='text-sm font-semibold'>
                    {t('deliveries.skipped.reasonsColumn')}
                  </h3>
                  <ul className='divide-y rounded-lg border'>
                    {Object.entries(detail.skippedSummary).map(
                      ([reason, count]) => (
                        <li
                          key={reason}
                          className='flex items-start justify-between gap-4 px-3 py-2 text-sm'
                        >
                          <div className='min-w-0'>
                            <p className='font-medium'>
                              {reasonName(t, reason)}
                            </p>
                            <p className='text-xs text-muted-foreground'>
                              {t(`deliveries.skipped.reasonHints.${reason}`, {
                                defaultValue: '',
                              })}
                            </p>
                          </div>
                          <span className='tabular-nums'>{count}</span>
                        </li>
                      ),
                    )}
                  </ul>
                </section>
                <section
                  aria-labelledby='skipped-recipients'
                  className='space-y-2'
                >
                  <h3 id='skipped-recipients' className='text-sm font-semibold'>
                    {t('deliveries.skipped.title')}{' '}
                    <span className='font-normal text-muted-foreground'>
                      {skipped.length}
                    </span>
                  </h3>
                  {skipped.length > LISTED_RECIPIENTS ? (
                    <p className='text-xs text-muted-foreground'>
                      {t('deliveries.skipped.limited', {
                        shown: LISTED_RECIPIENTS,
                        total: skipped.length,
                      })}
                    </p>
                  ) : null}
                  <ul className='divide-y rounded-lg border'>
                    {skipped
                      .slice(0, LISTED_RECIPIENTS)
                      .map(({ userId, userName, channelType, reason }) => (
                        <li
                          key={JSON.stringify([userId, channelType, reason])}
                          className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2 text-sm'
                        >
                          {userName ? (
                            <span className='min-w-0 break-all' title={userId}>
                              {userName}
                            </span>
                          ) : (
                            <code className='min-w-0 text-xs break-all'>
                              {userId}
                            </code>
                          )}
                          <span className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground'>
                            <span className='flex items-center gap-1'>
                              <FamilyIcon
                                family={channelType}
                                className='size-3.5'
                              />
                              {display.familyName(channelType)}
                            </span>
                            {reasonName(t, reason)}
                          </span>
                        </li>
                      ))}
                  </ul>
                </section>
              </>
            ) : (
              <p className='text-sm text-muted-foreground'>
                {t('deliveries.skipped.empty')}
              </p>
            )}
          </>
        ) : null}
      </div>
    </>
  );
}
