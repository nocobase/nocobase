import {
  copyText,
  ListEmpty,
  ListNoResults,
  useToaster,
} from '@nocobase/app-client';
import type { ColumnDef } from '@tanstack/react-table';
import { cn } from 'cn';
import {
  CopyIcon,
  SearchIcon,
  SendIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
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
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../components/mobile-filter-sheet.js';
import { useIsPhone } from '../components/use-is-phone.js';
import { Alert, AlertDescription } from '../components/ui/alert.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet.js';
import { Spinner } from '../components/ui/spinner.js';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs.js';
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
  DELIVERY_OUTCOMES,
  type NotificationChannelView,
  type NotificationDeliveryFilter,
  type NotificationDeliveryLogDetails,
  type NotificationDeliveryLogEntry,
  type NotificationDeliveryOutcome,
  type NotificationDeliveryPage,
  type NotificationKindListItem,
  type NotificationSettingsApi,
} from './api.js';
import { deliveryErrorText } from './delivery-error.js';
import {
  useCanManageNotifications,
  useLoaded,
  useReportLoading,
  useSettingsApi,
} from './hooks.js';
import { useChannelTypeDisplay } from './channel-display.js';
import { LoadState, RefreshFailure, StatusBadge } from './shared.js';

const RANGES = ['24h', '7d', '30d', 'all'] as const;
type Range = (typeof RANGES)[number];
const RANGE_MS: Readonly<Record<Range, number | null>> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  all: null,
};
const PAGE_SIZES = [10, 20, 50, 100] as const;
const DEFAULT_PAGE_SIZE = 20;
const REASON_LENGTH = 500;

export interface DeliveriesTabProps {
  /** The log's filters and page, as the host keeps them in its URL. */
  readonly filter: NotificationDeliveryFilter & {
    readonly range?: string;
    /** 1-based. */
    readonly page?: string;
    readonly pageSize?: string;
  };
  readonly onFilterChange: (filter: DeliveriesTabProps['filter']) => void;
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

/** The outcome groups in the order the log offers them: the ones that need someone first. */
const OUTCOMES: readonly NotificationDeliveryOutcome[] = DELIVERY_OUTCOMES;
/** The value of the status filter's "All" segment. */
const ALL = 'all';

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
  const api = useSettingsApi();
  const { t, text, language } = useNotificationText();
  const display = useChannelTypeDisplay();
  const range: Range = RANGES.includes(filter.range as Range)
    ? (filter.range as Range)
    : '7d';
  const pageSize = PAGE_SIZES.includes(
    Number(filter.pageSize) as (typeof PAGE_SIZES)[number],
  )
    ? Number(filter.pageSize)
    : DEFAULT_PAGE_SIZE;
  const page = Math.max(1, Math.floor(Number(filter.page)) || 1);
  // The time window is measured from when the log opened or the page was refreshed last.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [opened] = useState(() => Date.now());
  const now = Math.max(opened, revision);
  const span = RANGE_MS[range];
  const query: NotificationDeliveryFilter = {
    ...(filter.status ? { status: filter.status } : {}),
    ...(filter.channel ? { channel: filter.channel } : {}),
    ...(filter.kind ? { kind: filter.kind } : {}),
    ...(filter.q ? { q: filter.q } : {}),
    ...(span === null ? {} : { from: new Date(now - span).toISOString() }),
  };
  const key = JSON.stringify([query, page, pageSize]);
  const [loaded, reload, loading] = useLoaded(
    () => api.deliveries(query, { page, pageSize }),
    key,
  );
  useReportLoading(onLoadingChange, loading);
  // The last rows shown stay, dimmed, while the next page loads, so the table does not jump. A failure keeps them only
  // for the same filters and page: under other filters they would be the wrong rows, and no rows say nothing then.
  const identity = JSON.stringify([
    filter.status,
    filter.channel,
    filter.kind,
    filter.q,
    range,
    page,
    pageSize,
  ]);
  const [kept, setKept] = useState<{
    readonly identity: string;
    readonly data: NotificationDeliveryPage;
  }>();
  if (
    loaded.state === 'ready' &&
    (kept?.data !== loaded.data || kept.identity !== identity)
  )
    setKept({ identity, data: loaded.data });
  const shown =
    loaded.state === 'ready'
      ? loaded.data
      : kept?.data.data.length &&
          (loaded.state === 'loading' || kept.identity === identity)
        ? kept.data
        : undefined;
  const [ownChannels] = useLoaded<
    Awaited<ReturnType<NotificationSettingsApi['channels']>> | undefined
  >(
    () => (givenChannels ? Promise.resolve(undefined) : api.channels()),
    givenChannels ? 'channels:given' : `channels:${language}`,
  );
  const [ownKinds] = useLoaded<readonly NotificationKindListItem[] | undefined>(
    () => (givenKinds ? Promise.resolve(undefined) : api.kinds()),
    givenKinds ? 'kinds:given' : 'kinds',
  );
  const channels =
    givenChannels ??
    (ownChannels.state === 'ready' ? ownChannels.data?.data : undefined) ??
    [];
  const kinds =
    givenKinds ??
    (ownKinds.state === 'ready' ? ownKinds.data : undefined) ??
    [];
  const [search, setSearch] = useState(filter.q ?? '');
  const searchRef = useRef<HTMLInputElement>(null);
  // Follow a search the URL changes (back, a link) without an effect.
  const [searched, setSearched] = useState(filter.q);
  if (searched !== filter.q) {
    setSearched(filter.q);
    setSearch(filter.q ?? '');
  }
  /** A filter change starts again at the first page. */
  const set = (change: Partial<DeliveriesTabProps['filter']>) =>
    onFilterChange({ ...filter, ...change, page: undefined });
  const kindName = (id: string | undefined) => {
    if (!id) return undefined;
    const found = kinds.find((kind) => kind.id === id);
    return found ? text(found.name) : id;
  };
  const channelOf = (entry: NotificationDeliveryLogEntry) =>
    channels.find((channel) => channel.name === entry.delivery.channelName);
  const channelTypeName = (entry: NotificationDeliveryLogEntry) => {
    const channel = channelOf(entry);
    return display.typeName(
      channel ?? {
        type: entry.delivery.providerType,
        channelType: entry.delivery.channelType,
      },
    );
  };
  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    set({ q: search.trim() || undefined });
  };
  const isPhone = useIsPhone();
  const total = shown?.meta.total ?? shown?.data.length ?? 0;
  const filterCount =
    (filter.status ? 1 : 0) +
    (filter.channel ? 1 : 0) +
    (filter.kind ? 1 : 0) +
    (filter.range && filter.range !== '7d' ? 1 : 0);
  // What narrows the log besides its time range, which always applies unless it is "All".
  const conditioned = Boolean(
    filter.status || filter.channel || filter.kind || filter.q,
  );
  const filtered = conditioned || range !== '7d';
  const channelValue = filter.channel ?? 'all';
  const kindValue = filter.kind ?? 'all';
  const tableMeta: DeliveryTableMeta = {
    t,
    language,
    kindName,
    channelTypeName,
    onSelect,
  };
  return (
    <div className='min-w-0 space-y-4'>
      {isPhone ? (
        <div
          role='toolbar'
          aria-label={t('deliveries.filters')}
          className='flex items-center gap-2'
        >
          <form
            role='search'
            onSubmit={submitSearch}
            className='relative min-w-0 flex-1'
          >
            <SearchIcon
              aria-hidden
              className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
            />
            <Input
              ref={searchRef}
              className='pr-8 pl-8'
              aria-label={t('deliveries.search')}
              placeholder={t('deliveries.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onBlur={() => {
                if ((filter.q ?? '') !== search.trim())
                  set({ q: search.trim() || undefined });
              }}
            />
            {search ? (
              <Button
                type='button'
                variant='ghost'
                size='icon-xs'
                className='absolute top-1/2 right-1.5 -translate-y-1/2'
                aria-label={t('deliveries.clearSearch')}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setSearch('');
                  set({ q: undefined });
                }}
              >
                <XIcon />
              </Button>
            ) : null}
          </form>
          <MobileFilterSheet
            title={t('deliveries.filters')}
            count={filterCount}
            clearLabel={t('deliveries.clearFilters')}
            onClear={() => {
              setSearch('');
              onFilterChange({});
            }}
          >
            <MobileFilterField label={t('deliveries.outcome')}>
              <Select
                value={filter.status ?? ALL}
                onValueChange={(next) =>
                  set({
                    status:
                      !next || next === ALL
                        ? undefined
                        : (next as NotificationDeliveryOutcome),
                  })
                }
              >
                <SelectTrigger
                  aria-label={t('deliveries.outcome')}
                  className='w-full'
                >
                  <SelectValue>
                    {filter.status
                      ? t(`deliveries.outcomes.${filter.status}`)
                      : t('deliveries.all')}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t('deliveries.all')}</SelectItem>
                  {OUTCOMES.map((outcome) => (
                    <SelectItem key={outcome} value={outcome}>
                      {t(`deliveries.outcomes.${outcome}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </MobileFilterField>
            <MobileFilterField label={t('deliveries.channel')}>
              <Select
                value={channelValue}
                onValueChange={(value) =>
                  set({
                    channel: !value || value === 'all' ? undefined : value,
                  })
                }
              >
                <SelectTrigger
                  aria-label={t('deliveries.channel')}
                  className='w-full'
                >
                  <SelectValue>
                    {channelValue === 'all'
                      ? t('deliveries.allChannels')
                      : channelValue}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>
                    {t('deliveries.allChannels')}
                  </SelectItem>
                  {channels.map((channel) => (
                    <SelectItem key={channel.name} value={channel.name}>
                      {display.typeName(channel)} ({channel.name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </MobileFilterField>
            <MobileFilterField label={t('deliveries.kind')}>
              <Select
                value={kindValue}
                onValueChange={(value) =>
                  set({ kind: !value || value === 'all' ? undefined : value })
                }
              >
                <SelectTrigger
                  aria-label={t('deliveries.kind')}
                  className='w-full'
                >
                  <SelectValue>
                    {kindValue === 'all'
                      ? t('deliveries.allKinds')
                      : kindName(kindValue)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>
                    {t('deliveries.allKinds')}
                  </SelectItem>
                  {kinds.map((kind) => (
                    <SelectItem key={kind.id} value={kind.id}>
                      {text(kind.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </MobileFilterField>
            <MobileFilterField label={t('deliveries.time')}>
              <Select
                value={range}
                onValueChange={(value) => set({ range: value ?? undefined })}
              >
                <SelectTrigger
                  aria-label={t('deliveries.time')}
                  className='w-full'
                >
                  <SelectValue>{t(`deliveries.ranges.${range}`)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {RANGES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t(`deliveries.ranges.${value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </MobileFilterField>
          </MobileFilterSheet>
        </div>
      ) : (
        <div
          role='toolbar'
          aria-label={t('deliveries.filters')}
          className='space-y-3'
        >
          <Tabs
            className='min-w-0'
            value={filter.status ?? ALL}
            onValueChange={(next) =>
              set({
                status:
                  next === ALL
                    ? undefined
                    : (next as NotificationDeliveryOutcome),
              })
            }
          >
            <div className='max-w-full overflow-x-auto'>
              <TabsList aria-label={t('deliveries.outcome')}>
                <TabsTrigger className='flex-none px-2.5' value={ALL}>
                  {t('deliveries.all')}
                </TabsTrigger>
                {OUTCOMES.map((outcome) => (
                  <TabsTrigger
                    className='flex-none px-2.5'
                    key={outcome}
                    value={outcome}
                  >
                    {t(`deliveries.outcomes.${outcome}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>
          <div className='flex flex-wrap items-center gap-2'>
            <Select
              value={channelValue}
              onValueChange={(value) =>
                set({ channel: !value || value === 'all' ? undefined : value })
              }
            >
              <SelectTrigger
                aria-label={t('deliveries.channel')}
                className='w-full sm:w-auto sm:min-w-44'
              >
                <SelectValue>
                  {channelValue === 'all'
                    ? t('deliveries.allChannels')
                    : channelValue}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>
                  {t('deliveries.allChannels')}
                </SelectItem>
                {channels.map((channel) => (
                  <SelectItem key={channel.name} value={channel.name}>
                    {display.typeName(channel)} ({channel.name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={kindValue}
              onValueChange={(value) =>
                set({ kind: !value || value === 'all' ? undefined : value })
              }
            >
              <SelectTrigger
                aria-label={t('deliveries.kind')}
                className='w-full sm:w-auto sm:min-w-40'
              >
                <SelectValue>
                  {kindValue === 'all'
                    ? t('deliveries.allKinds')
                    : kindName(kindValue)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>{t('deliveries.allKinds')}</SelectItem>
                {kinds.map((kind) => (
                  <SelectItem key={kind.id} value={kind.id}>
                    {text(kind.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={range}
              onValueChange={(value) => set({ range: value ?? undefined })}
            >
              <SelectTrigger
                aria-label={t('deliveries.time')}
                className='w-full sm:w-auto'
              >
                <SelectValue>{t(`deliveries.ranges.${range}`)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {RANGES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(`deliveries.ranges.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <form
              role='search'
              onSubmit={submitSearch}
              className='relative w-full sm:w-auto sm:min-w-72 sm:flex-1 lg:max-w-md'
            >
              <SearchIcon
                aria-hidden
                className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
              />
              <Input
                ref={searchRef}
                className='pr-8 pl-8'
                aria-label={t('deliveries.search')}
                placeholder={t('deliveries.search')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onBlur={() => {
                  if ((filter.q ?? '') !== search.trim())
                    set({ q: search.trim() || undefined });
                }}
              />
              {search ? (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-xs'
                  className='absolute top-1/2 right-1.5 -translate-y-1/2'
                  aria-label={t('deliveries.clearSearch')}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setSearch('');
                    set({ q: undefined });
                  }}
                >
                  <XIcon />
                </Button>
              ) : null}
            </form>
            {/* Without a match the message below the filters clears them. */}
            {filtered && !(conditioned && shown && total === 0) ? (
              <Button
                variant='ghost'
                onClick={() => {
                  setSearch('');
                  onFilterChange({});
                }}
              >
                {t('deliveries.clearFilters')}
              </Button>
            ) : null}
          </div>
        </div>
      )}
      {!shown ? (
        <LoadState
          loaded={loaded.state === 'error' ? loaded : { state: 'loading' }}
          onRetry={reload}
        />
      ) : total === 0 ? (
        conditioned ? (
          <ListNoResults
            title={t('deliveries.noResults')}
            onClear={() => {
              setSearch('');
              onFilterChange({});
              // The button that cleared the filters leaves with them.
              requestAnimationFrame(() => searchRef.current?.focus());
            }}
          />
        ) : range === 'all' ? (
          <ListEmpty
            icon={<SendIcon />}
            title={t('deliveries.emptyTitle')}
            description={t('deliveries.emptyHint')}
          />
        ) : (
          // The time range still applies, so earlier deliveries may exist.
          <ListNoResults
            icon={<SendIcon />}
            title={t('deliveries.emptyInRange')}
            description={t('deliveries.emptyInRangeHint')}
          />
        )
      ) : (
        <>
          {loaded.state === 'error' ? (
            <RefreshFailure loaded={loaded} onRetry={reload} />
          ) : null}
          <DataTable
            columns={DELIVERY_COLUMNS}
            meta={tableMeta}
            data={shown.data}
            rowCount={total}
            pagination={{ pageIndex: page - 1, pageSize }}
            onPaginationChange={(next) =>
              onFilterChange({
                ...filter,
                page:
                  next.pageIndex > 0 ? String(next.pageIndex + 1) : undefined,
                pageSize:
                  next.pageSize === DEFAULT_PAGE_SIZE
                    ? undefined
                    : String(next.pageSize),
                ...(next.pageSize === pageSize ? {} : { page: undefined }),
              })
            }
            pageSizeOptions={PAGE_SIZES}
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
  const [loaded, reload] = useLoaded(() => api.delivery(id), `delivery:${id}`);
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
              <Alert
                variant={status === 'failed' ? 'destructive' : 'default'}
                className={cn(
                  status === 'failed'
                    ? 'border-destructive/30 bg-destructive/5'
                    : 'border-(--status-warning)/30 bg-(--status-warning-background) text-(--status-warning)',
                )}
              >
                <TriangleAlertIcon />
                <AlertDescription
                  className={cn(
                    'break-words',
                    status === 'failed'
                      ? 'text-destructive'
                      : 'text-(--status-warning)',
                  )}
                >
                  {error.code ? (
                    <code className='mr-1.5 text-xs'>{error.code}</code>
                  ) : null}
                  {deliveryErrorText(t, error)}
                </AlertDescription>
              </Alert>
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
