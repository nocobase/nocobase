import {
  copyText,
  ListEmpty,
  ListNoResults,
  useToaster,
} from '@nocobase/app-client';
import type { ColumnDef } from '@tanstack/react-table';
import { cn } from 'cn';
import { CopyIcon, SendIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';

import { DataTable } from '../components/data-table/index.js';
import { Alert, AlertDescription } from '../components/ui/alert.js';
import { Button } from '../components/ui/button.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet.js';
import { Spinner } from '../components/ui/spinner.js';
import { Textarea } from '../components/ui/textarea.js';
import {
  failureMessage,
  formatRelativeTime,
  formatTime,
  requestFailure,
  useNotificationText,
  type Translate,
} from '../text.js';
import {
  type NotificationChannelView,
  type NotificationDeliveryLogDetails,
  type NotificationDeliveryLogEntry,
  type NotificationKindListItem,
  type NotificationSettingsApi,
} from './api.js';
import {
  DEFAULT_DELIVERY_PAGE_SIZE,
  DELIVERY_PAGE_SIZES,
  deliveriesView,
  useDeliveriesPage,
  type DeliveriesFilter,
  type DeliveriesView,
} from './deliveries-query.js';
import { DeliveriesToolbar } from './deliveries-toolbar.js';
import { DeliveryErrorAlert } from './delivery-error-alert.js';
import { deliveryErrorText } from './delivery-error.js';
import {
  useCanManageNotifications,
  useLoaded,
  useSettingsApi,
} from './hooks.js';
import { useChannelTypeDisplay } from './channel-display.js';
import { LoadState, RefreshFailure, StatusBadge } from './shared.js';

const REASON_LENGTH = 500;

export interface DeliveriesTabProps {
  readonly filter: DeliveriesFilter;
  readonly onFilterChange: (filter: DeliveriesFilter) => void;
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  /** When the host last refreshed the page, as a timestamp; a change loads the current page again. */
  readonly revision?: number;
  /** After a retry, so the host can update what depends on deliveries, such as its failure count. */
  readonly onChanged?: () => void;
  /** The channels the host already loaded, for their names; loaded here when absent. */
  readonly channels?: readonly NotificationChannelView[];
  /** The kinds the host already loaded, for their names; loaded here when absent. */
  readonly kinds?: readonly NotificationKindListItem[];
  /** Told whether the page of the log shown is loading, so the page header's Refresh can show it. */
  readonly onLoadingChange?: (loading: boolean) => void;
}

interface DeliveryTableMeta {
  readonly t: Translate;
  readonly language: string;
  readonly kindName: (id: string | undefined) => string | undefined;
  readonly channelTypeName: (entry: NotificationDeliveryLogEntry) => string;
  readonly onSelect: (id: string | null) => void;
}

// Kept at module scope so `flexRender` preserves cell component identity across re-renders instead of unmounting cells.
const DELIVERY_COLUMNS: ColumnDef<NotificationDeliveryLogEntry, unknown>[] = [
  {
    id: 'time',
    header: ({ table }) =>
      (table.options.meta as DeliveryTableMeta).t('deliveries.columns.time'),
    cell: ({ row, table }) => {
      const { language, onSelect } = table.options.meta as DeliveryTableMeta;
      return (
        <div className='min-w-24'>
          <Button
            variant='link'
            className='h-auto p-0 text-sm font-normal text-foreground'
            title={formatTime(row.original.delivery.createdAt, language)}
            onClick={(event) => {
              event.stopPropagation();
              onSelect(row.original.delivery.id);
            }}
          >
            {formatRelativeTime(row.original.delivery.createdAt, language)}
          </Button>
          <p
            className='max-w-32 truncate font-mono text-xs text-muted-foreground'
            title={row.original.delivery.notificationId}
          >
            {row.original.delivery.notificationId}
          </p>
        </div>
      );
    },
  },
  {
    id: 'notification',
    header: ({ table }) =>
      (table.options.meta as DeliveryTableMeta).t(
        'deliveries.columns.notification',
      ),
    cell: ({ row, table }) => {
      const { t, kindName } = table.options.meta as DeliveryTableMeta;
      const name = kindName(row.original.kind);
      return (
        <div className='min-w-28'>
          <p className={cn(!name && 'text-muted-foreground')}>
            {name ?? t('deliveries.directSend')}
          </p>
          {row.original.sourceLabel || row.original.sourcePath ? (
            <SourceLabel entry={row.original} className='block text-xs' />
          ) : !name ? (
            <p className='text-xs break-all text-muted-foreground'>
              {row.original.sourceType}
            </p>
          ) : null}
        </div>
      );
    },
  },
  {
    id: 'channel',
    header: ({ table }) =>
      (table.options.meta as DeliveryTableMeta).t('deliveries.columns.channel'),
    cell: ({ row, table }) => {
      const { channelTypeName } = table.options.meta as DeliveryTableMeta;
      return (
        <div className='min-w-28'>
          <p>{channelTypeName(row.original)}</p>
          <code className='text-xs break-all text-muted-foreground'>
            {row.original.delivery.channelName}
          </code>
        </div>
      );
    },
  },
  {
    id: 'recipient',
    header: ({ table }) =>
      (table.options.meta as DeliveryTableMeta).t(
        'deliveries.columns.recipient',
      ),
    cell: ({ row }) => {
      const { recipientName } = row.original;
      const key = row.original.delivery.recipientKey;
      return recipientName ? (
        <span className='break-all' title={key}>
          {recipientName}
        </span>
      ) : key ? (
        <span className='font-mono text-xs break-all'>{key}</span>
      ) : (
        <span className='text-muted-foreground'>—</span>
      );
    },
  },
  {
    id: 'result',
    header: ({ table }) =>
      (table.options.meta as DeliveryTableMeta).t('deliveries.columns.result'),
    cell: ({ row, table }) => {
      const { t } = table.options.meta as DeliveryTableMeta;
      const { status, lastError } = row.original.delivery;
      return (
        <div className='flex min-w-28 flex-col items-start gap-1'>
          <StatusBadge status={status} />
          {lastError && status !== 'accepted' ? (
            <p
              className={cn(
                'line-clamp-2 max-w-xs text-xs break-words',
                status === 'failed'
                  ? 'text-destructive'
                  : 'text-(--status-warning)',
              )}
              title={deliveryErrorText(t, lastError)}
            >
              {deliveryErrorText(t, lastError)}
            </p>
          ) : null}
        </div>
      );
    },
  },
  {
    id: 'attempts',
    header: ({ table }) =>
      (table.options.meta as DeliveryTableMeta).t(
        'deliveries.columns.attempts',
      ),
    cell: ({ row }) => (
      <span className='tabular-nums'>{row.original.delivery.attemptCount}</span>
    ),
  },
];

/**
 * The delivery log: one row per channel delivery, filtered by outcome, channel, kind, time and an exact search, paged
 * by number. Every page, filter change and retry loads the page from the server again.
 */
export function DeliveriesTab({
  filter,
  onFilterChange,
  selectedId,
  onSelect,
  revision = 0,
  onChanged,
  channels: givenChannels,
  kinds: givenKinds,
  onLoadingChange,
}: DeliveriesTabProps): ReactElement {
  const { t, text, language } = useNotificationText();
  const display = useChannelTypeDisplay();
  const view = deliveriesView(filter);
  const { loaded, reload, shown } = useDeliveriesPage({
    filter,
    view,
    language,
    revision,
    onLoadingChange,
  });
  const channels = useOwnChannels(givenChannels, language);
  const kinds = useOwnKinds(givenKinds);
  const [search, setSearch] = useState(filter.q ?? '');
  const searchRef = useRef<HTMLInputElement>(null);
  // Follow a search the URL changes (back, a link) without an effect.
  const [searched, setSearched] = useState(filter.q);
  if (searched !== filter.q) {
    setSearched(filter.q);
    setSearch(filter.q ?? '');
  }
  const clear = () => {
    setSearch('');
    onFilterChange({});
  };
  const kindName = (id: string | undefined) => {
    if (!id) return undefined;
    const found = kinds.find((kind) => kind.id === id);
    return found ? text(found.name) : id;
  };
  const channelTypeName = (entry: NotificationDeliveryLogEntry) =>
    display.typeName(
      channels.find(({ name }) => name === entry.delivery.channelName) ?? {
        type: entry.delivery.providerType,
        channelType: entry.delivery.channelType,
      },
    );
  const total = shown?.meta.total ?? shown?.data.length ?? 0;
  const unmatched = view.conditioned && shown !== undefined && total === 0;
  return (
    <div className='min-w-0 space-y-4'>
      <DeliveriesToolbar
        filter={filter}
        view={view}
        channels={channels}
        kinds={kinds}
        search={search}
        searchRef={searchRef}
        onSearchChange={setSearch}
        onChange={(change) =>
          onFilterChange({ ...filter, ...change, page: undefined })
        }
        onClear={clear}
        clearable={view.filtered && !unmatched}
      />
      {!shown ? (
        <LoadState
          loaded={loaded.state === 'error' ? loaded : { state: 'loading' }}
          onRetry={reload}
        />
      ) : total === 0 ? (
        <NoDeliveries
          view={view}
          onClear={() => {
            clear();
            // The button that cleared the filters leaves with them.
            requestAnimationFrame(() => searchRef.current?.focus());
          }}
        />
      ) : (
        <>
          {loaded.state === 'error' ? (
            <RefreshFailure loaded={loaded} onRetry={reload} />
          ) : null}
          <DataTable
            columns={DELIVERY_COLUMNS}
            meta={
              {
                t,
                language,
                kindName,
                channelTypeName,
                onSelect,
              } satisfies DeliveryTableMeta
            }
            data={shown.data}
            rowCount={total}
            pagination={{ pageIndex: view.page - 1, pageSize: view.pageSize }}
            onPaginationChange={(next) =>
              onFilterChange({ ...filter, ...pageFilter(next, view) })
            }
            pageSizeOptions={DELIVERY_PAGE_SIZES}
            columnClassName={{ attempts: 'text-right' }}
            summary={t('deliveries.total', { count: total })}
            loading={loaded.state === 'loading'}
            getRowId={(row) => row.delivery.id}
            selectedRowId={selectedId}
            onRowClick={(row) => onSelect(row.original.delivery.id)}
          />
        </>
      )}
      <Sheet
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) onSelect(null);
        }}
      >
        <SheetContent
          showCloseButton={false}
          className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl'
        >
          {selectedId ? (
            <DeliveryDetail
              key={selectedId}
              id={selectedId}
              kindName={kindName}
              channelTypeName={channelTypeName}
              onClose={() => onSelect(null)}
              onRetried={() => {
                reload();
                onChanged?.();
              }}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** The channels the host gave, or this tab's own read of them; none until it arrives. */
function useOwnChannels(
  given: readonly NotificationChannelView[] | undefined,
  language: string,
): readonly NotificationChannelView[] {
  const api = useSettingsApi();
  const [own] = useLoaded<
    Awaited<ReturnType<NotificationSettingsApi['channels']>> | undefined
  >(
    () => (given ? Promise.resolve(undefined) : api.channels()),
    given ? 'channels:given' : `channels:${language}`,
  );
  return given ?? (own.state === 'ready' ? own.data?.data : undefined) ?? [];
}

/** The kinds the host gave, or this tab's own read of them; none until it arrives. */
function useOwnKinds(
  given: readonly NotificationKindListItem[] | undefined,
): readonly NotificationKindListItem[] {
  const api = useSettingsApi();
  const [own] = useLoaded<readonly NotificationKindListItem[] | undefined>(
    () => (given ? Promise.resolve(undefined) : api.kinds()),
    given ? 'kinds:given' : 'kinds',
  );
  return given ?? (own.state === 'ready' ? own.data : undefined) ?? [];
}

/** The page the table moved to, leaving out defaults; another page size starts again at the first page. */
function pageFilter(
  next: { readonly pageIndex: number; readonly pageSize: number },
  view: DeliveriesView,
): Pick<DeliveriesFilter, 'page' | 'pageSize'> {
  const moved = next.pageIndex > 0 && next.pageSize === view.pageSize;
  return {
    page: moved ? String(next.pageIndex + 1) : undefined,
    pageSize:
      next.pageSize === DEFAULT_DELIVERY_PAGE_SIZE
        ? undefined
        : String(next.pageSize),
  };
}

/** Why the log is empty: filters without a match, a time range without deliveries, or no delivery at all. */
function NoDeliveries({
  view,
  onClear,
}: {
  readonly view: DeliveriesView;
  readonly onClear: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  if (view.conditioned)
    return (
      <ListNoResults title={t('deliveries.noResults')} onClear={onClear} />
    );
  if (view.range === 'all')
    return (
      <ListEmpty
        icon={<SendIcon />}
        title={t('deliveries.emptyTitle')}
        description={t('deliveries.emptyHint')}
      />
    );
  // The time range still applies, so earlier deliveries may exist.
  return (
    <ListNoResults
      icon={<SendIcon />}
      title={t('deliveries.emptyInRange')}
      description={t('deliveries.emptyInRangeHint')}
    />
  );
}

/**
 * The source record's name, or its type and ID when the sender named none, linked to its page when the sender gave
 * one.
 */
function SourceLabel({
  entry,
  className,
}: {
  readonly entry: Pick<
    NotificationDeliveryLogEntry,
    'sourceLabel' | 'sourcePath' | 'sourceType' | 'sourceReferenceId'
  >;
  readonly className?: string;
}): ReactElement {
  const title = [entry.sourceType, entry.sourceReferenceId]
    .filter(Boolean)
    .join(' · ');
  const text = entry.sourceLabel ?? title;
  return entry.sourcePath ? (
    <Link
      to={entry.sourcePath}
      title={title}
      className={cn(
        'break-all text-primary underline-offset-4 hover:underline',
        className,
      )}
      onClick={(event) => event.stopPropagation()}
    >
      {text}
    </Link>
  ) : (
    <span title={title} className={cn('break-all', className)}>
      {text}
    </span>
  );
}

function CopyValue({ value }: { readonly value: string }): ReactElement {
  const { t } = useNotificationText();
  const toaster = useToaster();
  return (
    <span className='flex min-w-0 items-center gap-1'>
      <code className='min-w-0 text-xs break-all'>{value}</code>
      <Button
        variant='ghost'
        size='icon-xs'
        aria-label={t('deliveries.copy', { value })}
        onClick={() => {
          void copyText(value).then((copied) =>
            toaster.show(
              copied
                ? { type: 'success', title: t('deliveries.copied') }
                : { type: 'error', title: t('channels.manualCopy') },
            ),
          );
        }}
      >
        <CopyIcon />
      </Button>
    </span>
  );
}

function DeliveryDetail({
  id,
  kindName,
  channelTypeName,
  onClose,
  onRetried,
}: {
  readonly id: string;
  readonly kindName: (id: string | undefined) => string | undefined;
  readonly channelTypeName: (entry: NotificationDeliveryLogEntry) => string;
  readonly onClose: () => void;
  readonly onRetried: () => void;
}): ReactElement {
  const api = useSettingsApi();
  const { t, language } = useNotificationText();
  const canManage = useCanManageNotifications();
  const [loaded, reload] = useLoaded(
    () => api.delivery(id),
    `delivery:${id}:${language}`,
  );
  const detail: NotificationDeliveryLogDetails | undefined =
    loaded.state === 'ready' ? loaded.data : undefined;
  const status = detail?.delivery.status;
  const error = detail?.delivery.lastError;
  const recipient =
    detail?.recipientName ?? detail?.delivery.recipientKey ?? undefined;
  return (
    <>
      <SheetHeader className='border-b pr-12'>
        <SheetTitle className='text-lg'>
          {detail
            ? `${kindName(detail.kind) ?? t('deliveries.directSend')} · ${channelTypeName(detail)}`
            : t('deliveries.details')}
        </SheetTitle>
        <SheetDescription
          render={<div />}
          className='flex flex-wrap items-center gap-x-2 gap-y-1'
        >
          {detail ? (
            <>
              <StatusBadge status={detail.delivery.status} />
              <span title={formatTime(detail.delivery.createdAt, language)}>
                {formatRelativeTime(detail.delivery.createdAt, language)}
              </span>
              {recipient ? (
                <span className='break-all'>
                  · {t('deliveries.recipientLabel')} {recipient}
                </span>
              ) : null}
            </>
          ) : null}
        </SheetDescription>
        <Button
          variant='ghost'
          size='icon-sm'
          className='absolute top-3 right-3'
          aria-label={t('common.close')}
          onClick={onClose}
        >
          <XIcon />
        </Button>
      </SheetHeader>
      <div className='flex-1 space-y-6 overflow-y-auto p-4 sm:p-6'>
        {loaded.state !== 'ready' ? (
          <LoadState density='inline' loaded={loaded} onRetry={reload} />
        ) : detail ? (
          <>
            {error && status !== 'accepted' ? (
              <DeliveryErrorAlert error={error} failed={status === 'failed'} />
            ) : null}
            {status === 'unknown' ? (
              <Alert className='border-(--status-warning)/30 bg-(--status-warning-background) text-(--status-warning)'>
                <TriangleAlertIcon />
                <AlertDescription className='text-(--status-warning)'>
                  {t('deliveries.unknownHint')}
                </AlertDescription>
              </Alert>
            ) : null}
            <dl className='grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-2 text-sm'>
              <DetailRow label={t('deliveries.source')}>
                {detail.sourceLabel ? (
                  <SourceLabel entry={detail} className='block' />
                ) : null}
                {detail.sourcePath && !detail.sourceLabel ? (
                  // Without a name, the type and ID themselves link to the record.
                  <SourceLabel entry={detail} className='font-mono text-xs' />
                ) : (
                  <code
                    className={cn(
                      'text-xs break-all',
                      detail.sourceLabel && 'text-muted-foreground',
                    )}
                  >
                    {[detail.sourceType, detail.sourceReferenceId]
                      .filter(Boolean)
                      .join(' · ')}
                  </code>
                )}
              </DetailRow>
              <DetailRow label={t('deliveries.columns.channel')}>
                <code className='text-xs break-all'>
                  {detail.delivery.channelName}
                </code>
              </DetailRow>
              {detail.recipientName && detail.delivery.recipientKey ? (
                <DetailRow label={t('deliveries.columns.recipient')}>
                  <span className='break-all'>
                    {detail.recipientName}{' '}
                    <code className='text-xs text-muted-foreground'>
                      {detail.delivery.recipientKey}
                    </code>
                  </span>
                </DetailRow>
              ) : null}
              <DetailRow label={t('deliveries.notificationId')}>
                <CopyValue value={detail.delivery.notificationId} />
              </DetailRow>
              <DetailRow label={t('deliveries.deliveryId')}>
                <CopyValue value={detail.delivery.id} />
              </DetailRow>
              {detail.idempotencyKey ? (
                <DetailRow label={t('deliveries.idempotencyKey')}>
                  <code className='text-xs break-all'>
                    {detail.idempotencyKey}
                  </code>
                </DetailRow>
              ) : null}
              {detail.delivery.nextRunAt ? (
                <DetailRow label={t('deliveries.nextRun')}>
                  {formatTime(detail.delivery.nextRunAt, language)}
                </DetailRow>
              ) : null}
            </dl>
            <section aria-labelledby='delivery-attempts' className='space-y-3'>
              <h3 id='delivery-attempts' className='text-sm font-semibold'>
                {t('deliveries.attempts')}{' '}
                <span className='font-normal text-muted-foreground'>
                  {detail.attempts.length}
                </span>
              </h3>
              {detail.attempts.length ? (
                <ol className='relative space-y-3 border-l pl-5'>
                  {detail.attempts.map((attempt) => (
                    <li key={attempt.id} className='relative text-sm'>
                      <span
                        aria-hidden
                        className={cn(
                          'absolute top-1 -left-6.5 size-3 rounded-full border-2 bg-background',
                          attempt.status === 'accepted'
                            ? 'border-(--status-success)'
                            : attempt.status === 'failed'
                              ? 'border-destructive'
                              : 'border-(--status-warning)',
                        )}
                      />
                      <div className='flex flex-wrap items-center justify-between gap-2'>
                        <span className='flex items-center gap-2 font-medium'>
                          {t('deliveries.attempt', {
                            sequence: attempt.sequence,
                          })}
                          <StatusBadge status={attempt.status} />
                        </span>
                        <span className='text-xs text-muted-foreground tabular-nums'>
                          {formatTime(attempt.startedAt, language)}
                        </span>
                      </div>
                      {attempt.error ? (
                        <p className='mt-1 text-xs break-words text-muted-foreground'>
                          {attempt.error.code ? `${attempt.error.code}: ` : ''}
                          {deliveryErrorText(t, attempt.error)}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className='text-sm text-muted-foreground'>
                  {t('deliveries.noAttempts')}
                </p>
              )}
            </section>
            {detail.retryAudits.length ? (
              <section aria-labelledby='delivery-audits' className='space-y-2'>
                <h3 id='delivery-audits' className='text-sm font-semibold'>
                  {t('deliveries.audits')}
                </h3>
                <ul className='space-y-2'>
                  {detail.retryAudits.map((audit) => (
                    <li
                      key={audit.id}
                      className='rounded-lg border p-3 text-sm'
                    >
                      <p className='break-words'>{audit.resolution.reason}</p>
                      <p className='mt-1 text-xs text-muted-foreground'>
                        {formatTime(audit.resolution.requestedAt, language)}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {canManage && status === 'failed' ? (
              <RetryForm
                deliveryId={id}
                channel={detail.delivery.channelName}
                onRetried={() => {
                  reload();
                  onRetried();
                }}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </>
  );
}

function DetailRow({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='contents'>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='min-w-0'>{children}</dd>
    </div>
  );
}

function RetryForm({
  deliveryId,
  channel,
  onRetried,
}: {
  readonly deliveryId: string;
  readonly channel: string;
  readonly onRetried: () => void;
}): ReactElement {
  const api = useSettingsApi();
  const { t } = useNotificationText();
  const toaster = useToaster();
  const reasonId = useId();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = reason.trim();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    api.retryDelivery(deliveryId, trimmed).then(
      () => {
        setBusy(false);
        setReason('');
        toaster.show({ type: 'success', title: t('deliveries.retried') });
        onRetried();
      },
      (cause: unknown) => {
        setBusy(false);
        setError(
          requestFailure(cause) === 'forbidden'
            ? t('settings.errors.forbidden')
            : failureMessage(cause, t('deliveries.retryFailed')),
        );
      },
    );
  };
  return (
    <form
      onSubmit={submit}
      aria-labelledby={`${reasonId}-title`}
      className='space-y-4 rounded-lg border p-4'
    >
      <div className='space-y-1'>
        <h3 id={`${reasonId}-title`} className='text-sm font-semibold'>
          {t('deliveries.retryTitle')}
        </h3>
        <p className='text-xs text-muted-foreground'>
          {t('deliveries.retryDescription', { channel })}
        </p>
      </div>
      <div className='space-y-1.5'>
        <label htmlFor={reasonId} className='block text-sm font-medium'>
          {t('deliveries.reason')}
        </label>
        <Textarea
          id={reasonId}
          value={reason}
          maxLength={REASON_LENGTH}
          rows={3}
          placeholder={t('deliveries.reasonPlaceholder')}
          disabled={busy}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      {error ? (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      ) : null}
      <div className='flex items-center justify-between gap-2 pt-1'>
        <span className='text-xs text-muted-foreground tabular-nums'>
          {reason.length} / {REASON_LENGTH}
        </span>
        <Button type='submit' disabled={!trimmed || busy}>
          {busy ? <Spinner aria-hidden /> : null}
          {t('deliveries.retry')}
        </Button>
      </div>
    </form>
  );
}
