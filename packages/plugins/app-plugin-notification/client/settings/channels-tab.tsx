import {
  copyText,
  ListEmpty,
  ListNoResults,
  useToaster,
} from '@nocobase/app-client';
import type { ColumnDef } from '@tanstack/react-table';
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  ClockIcon,
  CopyIcon,
  EllipsisVerticalIcon,
  RadioTowerIcon,
  SearchIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';

import { DataTable } from '../components/data-table/index.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../components/mobile-filter-sheet.js';
import { useIsPhone } from '../components/use-is-phone.js';
import { Alert, AlertDescription } from '../components/ui/alert.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog.js';
import { Button } from '../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '../components/ui/input-group.js';
import { Spinner } from '../components/ui/spinner.js';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs.js';
import { useNotificationChannelTypes } from '../extensions.js';
import {
  failureMessage,
  useNotificationText,
  type Translate,
} from '../text.js';
import type {
  NotificationChannelTestResult,
  NotificationChannelTypeInfo,
  NotificationChannelView,
} from './api.js';
import { DeliveryErrorAlert } from './delivery-error-alert.js';
import { ChannelFormDialog } from './channel-form-dialog.js';
import {
  CHANNEL_GUIDES,
  GUIDE_HIDDEN_TYPES,
  RETRY_GUIDE,
  genericGuide,
} from './channel-guide.js';
import {
  useChannelTypeDisplay,
  type ChannelTypeLike,
} from './channel-display.js';
import { useSavedToast } from './guards.js';
import {
  useCanManageNotifications,
  type ChannelsData,
  type Loaded,
  useSettingsApi,
} from './hooks.js';
import { OptionSelect } from './setting-fields.js';
import {
  ChannelTypeIcon,
  LoadState,
  ToneBadge,
  type SettingsLinkTarget,
} from './shared.js';

const PAGE_SIZES = [10, 20, 50, 100] as const;

interface ChannelTableMeta {
  readonly t: Translate;
  readonly typeName: (channel: ChannelTypeLike) => string;
  readonly canManage: boolean;
  readonly onOpen: (name: string) => void;
  readonly onShowDeliveries: (name: string) => void;
  readonly onTest: (channel: NotificationChannelView) => void;
  readonly onDelete: (channel: NotificationChannelView) => void;
  readonly onRestore: (channel: NotificationChannelView) => void;
}

// Kept at module scope so `flexRender` preserves cell component identity across re-renders instead of unmounting open row menus.
const CHANNEL_COLUMNS: ColumnDef<NotificationChannelView, unknown>[] = [
  {
    id: 'name',
    header: ({ table }) =>
      (table.options.meta as ChannelTableMeta).t('channels.columns.name'),
    cell: ({ row, table }) => {
      const { onOpen } = table.options.meta as ChannelTableMeta;
      return (
        <span className='flex min-w-32 items-center gap-2'>
          <ChannelTypeIcon
            channel={row.original}
            className='size-4 shrink-0 text-muted-foreground'
          />
          <Button
            variant='link'
            className='h-auto p-0 text-left font-medium break-all whitespace-normal text-foreground'
            onClick={(event) => {
              event.stopPropagation();
              onOpen(row.original.name);
            }}
          >
            {row.original.name}
          </Button>
        </span>
      );
    },
  },
  {
    id: 'type',
    header: ({ table }) =>
      (table.options.meta as ChannelTableMeta).t('channels.columns.type'),
    cell: ({ row, table }) => {
      const { t, typeName } = table.options.meta as ChannelTableMeta;
      return (
        <span className='flex min-w-24 flex-wrap items-center gap-1.5'>
          {typeName(row.original)}
          {row.original.channelType === 'in-app' ? (
            <ToneBadge tone='info'>{t('channels.builtinBadge')}</ToneBadge>
          ) : null}
        </span>
      );
    },
  },
  {
    id: 'status',
    header: ({ table }) =>
      (table.options.meta as ChannelTableMeta).t('channels.columns.status'),
    // A flex box, so the badge is centered in the row instead of sitting on a text baseline.
    cell: ({ row }) => (
      <span className='flex'>
        <HealthBadge channel={row.original} />
      </span>
    ),
  },
  {
    id: 'last24h',
    header: ({ table }) =>
      (table.options.meta as ChannelTableMeta).t('channels.columns.last24h'),
    cell: ({ row, table }) => {
      const { onShowDeliveries } = table.options.meta as ChannelTableMeta;
      return (
        <Last24h
          channel={row.original}
          onFailures={() => onShowDeliveries(row.original.name)}
        />
      );
    },
  },
  {
    id: 'actions',
    header: ({ table }) => (
      <span className='sr-only'>
        {(table.options.meta as ChannelTableMeta).t('channels.columns.actions')}
      </span>
    ),
    cell: ({ row, table }) => {
      const { canManage, onTest, onOpen, onDelete, onRestore } = table.options
        .meta as ChannelTableMeta;
      return (
        <ChannelActions
          channel={row.original}
          canManage={canManage}
          onTest={() => onTest(row.original)}
          onOpen={() => onOpen(row.original.name)}
          onDelete={() => onDelete(row.original)}
          onRestore={() => onRestore(row.original)}
        />
      );
    },
  },
];

/** A channel's health as the table filters by it. */
type ChannelHealth = 'normal' | 'attention' | 'disabled';

function channelHealth(channel: NotificationChannelView): ChannelHealth {
  if (!channel.enabled) return 'disabled';
  return channel.issues?.length ? 'attention' : 'normal';
}

/**
 * The channels in `notification.channels` as a table, filtered by name, type and status: each one's last 24 hours, a
 * test send to the administrator alone, and its settings, changed in place where the configuration lets them be.
 */
export function ChannelsTab({
  onShowDeliveries,
  onShowTest,
  loaded,
  reload,
  adding,
  addType,
  onAddingChange,
  onGuideChange,
  onIssueLink,
}: {
  readonly loaded: Loaded<ChannelsData>;
  /** Shows a test in the delivery log, with its delivery open when `delivery` names it. */
  readonly onShowTest: (channel: string, id: string, delivery?: string) => void;
  /** Loads the channels again, such as for the counts after a test send. */
  readonly reload: () => void;
  /** Opens the delivery log filtered to one channel's failures. */
  readonly onShowDeliveries: (channel: string) => void;
  /** Whether the dialog adding a channel is open; the page header opens it. */
  readonly adding: boolean;
  /** The channel type the dialog adding a channel starts at; the first addable one otherwise. */
  readonly addType?: string | null;
  readonly onAddingChange: (adding: boolean) => void;
  /** Opens the guide to `config.yml` at a channel type. */
  readonly onGuideChange: (guide: string) => void;
  /** Goes to the place on the page an issue links to, such as a runtime setting. */
  readonly onIssueLink?: (link: SettingsLinkTarget) => void;
}): ReactElement {
  const { t } = useNotificationText();
  const display = useChannelTypeDisplay();
  const canManage = useCanManageNotifications();
  const isPhone = useIsPhone();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [health, setHealth] = useState('');
  const [page, setPage] = useState({ pageIndex: 0, pageSize: 10 });
  const [opened, setOpened] = useState<string | null>(null);
  const [testing, setTesting] = useState<NotificationChannelView | null>(null);
  const [deleting, setDeleting] = useState<NotificationChannelView | null>(
    null,
  );
  const [restoring, setRestoring] = useState<NotificationChannelView | null>(
    null,
  );
  const searchRef = useRef<HTMLInputElement>(null);
  if (loaded.state !== 'ready')
    return <LoadState loaded={loaded} onRetry={reload} />;
  const { data: channels, meta } = loaded.data;
  const configuration = meta.configuration;
  const types: readonly NotificationChannelTypeInfo[] = meta.channelTypes ?? [];
  const search = query.trim().toLowerCase();
  const matches = channels.filter(
    (channel) =>
      (!type || channel.type === type) &&
      (!health || channelHealth(channel) === health) &&
      (!search ||
        `${channel.name} ${display.typeName(channel)}`
          .toLowerCase()
          .includes(search)),
  );
  const pageCount = Math.max(1, Math.ceil(matches.length / page.pageSize));
  const pageIndex = Math.min(page.pageIndex, pageCount - 1);
  const rows = matches.slice(
    pageIndex * page.pageSize,
    (pageIndex + 1) * page.pageSize,
  );
  const filtered = Boolean(query || type || health);
  const filterCount = (type ? 1 : 0) + (health ? 1 : 0);
  const clear = () => {
    setQuery('');
    setType('');
    setHealth('');
    setPage((current) => ({ ...current, pageIndex: 0 }));
  };
  const openChannel = channels.find((channel) => channel.name === opened);
  const healthLabel = (value: ChannelHealth) => t(`channels.health.${value}`);
  const typeOptions = [
    { value: '', label: t('channels.allTypes') },
    ...[...new Map(channels.map((item) => [item.type, item]))].map(
      ([value, item]) => ({ value, label: display.typeName(item) }),
    ),
  ];
  const healthOptions = [
    { value: '', label: t('channels.allStatuses') },
    ...(['normal', 'attention', 'disabled'] as const).map((value) => ({
      value,
      label: healthLabel(value),
    })),
  ];
  const searchInput = (className: string) => (
    <InputGroup className={className}>
      <InputGroupAddon>
        <SearchIcon aria-hidden='true' />
      </InputGroupAddon>
      <InputGroupInput
        ref={searchRef}
        aria-label={t('channels.search')}
        placeholder={t('channels.search')}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setPage((current) => ({ ...current, pageIndex: 0 }));
        }}
      />
      {query ? (
        <InputGroupAddon align='inline-end'>
          <InputGroupButton
            size='icon-xs'
            aria-label={t('deliveries.clearSearch')}
            onClick={() => {
              setQuery('');
              setPage((current) => ({ ...current, pageIndex: 0 }));
            }}
          >
            <XIcon aria-hidden='true' />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
  const tableMeta: ChannelTableMeta = {
    t,
    typeName: display.typeName,
    canManage,
    onOpen: setOpened,
    onShowDeliveries,
    onTest: setTesting,
    onDelete: setDeleting,
    onRestore: setRestoring,
  };
  return (
    <div className='min-w-0 space-y-4'>
      {channels.length === 0 ? null : isPhone ? (
        <div className='flex items-center gap-2'>
          {searchInput('min-w-0 flex-1')}
          <MobileFilterSheet
            title={t('channels.filters')}
            count={filterCount}
            clearLabel={t('deliveries.clearFilters')}
            onClear={clear}
          >
            <MobileFilterField label={t('channels.columns.type')}>
              <OptionSelect
                aria-label={t('channels.columns.type')}
                className='w-full'
                value={type}
                onValueChange={(next) => {
                  setType(next);
                  setPage((current) => ({ ...current, pageIndex: 0 }));
                }}
                options={typeOptions}
              />
            </MobileFilterField>
            <MobileFilterField label={t('channels.columns.status')}>
              <OptionSelect
                aria-label={t('channels.columns.status')}
                className='w-full'
                value={health}
                onValueChange={(next) => {
                  setHealth(next);
                  setPage((current) => ({ ...current, pageIndex: 0 }));
                }}
                options={healthOptions}
              />
            </MobileFilterField>
          </MobileFilterSheet>
        </div>
      ) : (
        <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'>
          {searchInput('sm:w-72')}
          <OptionSelect
            aria-label={t('channels.columns.type')}
            className='sm:w-44'
            value={type}
            onValueChange={(next) => {
              setType(next);
              setPage((current) => ({ ...current, pageIndex: 0 }));
            }}
            options={typeOptions}
          />
          <OptionSelect
            aria-label={t('channels.columns.status')}
            className='sm:w-44'
            value={health}
            onValueChange={(next) => {
              setHealth(next);
              setPage((current) => ({ ...current, pageIndex: 0 }));
            }}
            options={healthOptions}
          />
          {/* Without a match the message below the filters clears them. */}
          {filtered && matches.length > 0 ? (
            <Button variant='ghost' onClick={clear}>
              {t('deliveries.clearFilters')}
            </Button>
          ) : null}
        </div>
      )}
      {channels.length === 0 ? (
        <ListEmpty
          icon={<RadioTowerIcon />}
          title={t('channels.emptyTitle')}
          description={t('channels.emptyHint')}
        />
      ) : matches.length === 0 ? (
        <ListNoResults
          title={t('channels.noMatches')}
          onClear={() => {
            clear();
            // The button that cleared the filters leaves with them.
            requestAnimationFrame(() => searchRef.current?.focus());
          }}
        />
      ) : (
        <DataTable
          columns={CHANNEL_COLUMNS}
          meta={tableMeta}
          data={rows}
          rowCount={matches.length}
          pagination={{ pageIndex, pageSize: page.pageSize }}
          onPaginationChange={(next) =>
            setPage(
              next.pageSize === page.pageSize
                ? next
                : { pageIndex: 0, pageSize: next.pageSize },
            )
          }
          pageSizeOptions={PAGE_SIZES}
          columnClassName={{ actions: 'w-px text-right' }}
          summary={t('channels.total', { count: matches.length })}
          getRowId={(row) => row.name}
        />
      )}
      {adding || openChannel ? (
        <ChannelFormDialog
          key={adding ? 'new' : openChannel?.name}
          channel={adding ? undefined : openChannel}
          {...(adding && addType ? { initialType: addType } : {})}
          types={types}
          names={channels.map((channel) => channel.name)}
          configuration={configuration}
          onClose={() => {
            onAddingChange(false);
            setOpened(null);
          }}
          onSaved={() => {
            onAddingChange(false);
            setOpened(null);
            reload();
          }}
          onConflict={reload}
          onIssueLink={
            onIssueLink
              ? (link) => {
                  setOpened(null);
                  onIssueLink(link);
                }
              : undefined
          }
          onGuide={
            configuration?.storeEnabled
              ? undefined
              : (value) => {
                  setOpened(null);
                  onGuideChange(value);
                }
          }
        />
      ) : null}
      <DeleteChannelDialog
        channel={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={reload}
      />
      <RestoreChannelDialog
        channel={restoring}
        revision={configuration?.revision ?? ''}
        onClose={() => setRestoring(null)}
        onRestored={reload}
      />
      <TestDialog
        key={testing?.name ?? 'closed'}
        channel={testing}
        onSent={reload}
        onShowTest={onShowTest}
        onClose={() => setTesting(null)}
      />
    </div>
  );
}

/** Normal, needs attention or disabled; what to fix is in the channel's dialog. */
function HealthBadge({
  channel,
}: {
  readonly channel: NotificationChannelView;
}): ReactElement {
  const { t } = useNotificationText();
  const health = channelHealth(channel);
  return (
    <ToneBadge
      tone={
        health === 'normal'
          ? 'success'
          : health === 'attention'
            ? 'warning'
            : 'neutral'
      }
    >
      {health === 'attention' ? (
        <TriangleAlertIcon aria-hidden />
      ) : (
        <span aria-hidden className='size-1.5 rounded-full bg-current' />
      )}
      {t(`channels.health.${health}`)}
    </ToneBadge>
  );
}

/** Accepted deliveries in the last 24 hours, and a link to the failed ones. */
function Last24h({
  channel,
  onFailures,
}: {
  readonly channel: NotificationChannelView;
  readonly onFailures: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const { accepted, failed, pending, unknown } = channel.last24h;
  if (!accepted && !failed && !pending && !unknown)
    return <span className='text-muted-foreground'>—</span>;
  return (
    <span className='flex min-w-28 flex-wrap items-center gap-x-2 gap-y-0.5 text-sm'>
      <span className='tabular-nums'>
        {t('channels.acceptedCount', { count: accepted })}
      </span>
      {failed > 0 ? (
        <Button
          variant='link'
          size='sm'
          className='h-auto p-0 text-sm text-destructive'
          onClick={(event) => {
            event.stopPropagation();
            onFailures();
          }}
        >
          {t('channels.failedCount', { count: failed })}
          <ArrowRightIcon aria-hidden />
        </Button>
      ) : null}
      {pending + unknown > 0 ? (
        <span className='text-(--status-warning) tabular-nums'>
          {t('channels.pendingCount', { count: pending + unknown })}
        </span>
      ) : null}
    </span>
  );
}

/** Why a channel cannot send a test, or `undefined` when it can. */
function testBlocker(
  channel: NotificationChannelView,
  t: (key: string) => string,
): string | undefined {
  if (!channel.enabled) return t('channels.testDisabled');
  const blocking = channel.issues?.find((issue) => issue.blocksTest);
  if (blocking)
    return blocking.link
      ? blocking.message.split('{{link}}').join(blocking.link.text)
      : blocking.message;
  if (!channel.testable) return t('channels.testUnsupported');
  return undefined;
}

/** A row's menu: test, edit or view, and delete one added here. */
function ChannelActions({
  channel,
  canManage,
  onTest,
  onOpen,
  onDelete,
  onRestore,
}: {
  readonly channel: NotificationChannelView;
  readonly canManage: boolean;
  readonly onTest: () => void;
  readonly onOpen: () => void;
  readonly onDelete: () => void;
  readonly onRestore: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const blocker = testBlocker(channel, t);
  // Defined in config.yml: it cannot be deleted here, but what was saved over it can be removed.
  const restorable =
    channel.config?.overridden === true && channel.config.editable;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={t('channels.actionsFor', { name: channel.name })}
            size='icon-sm'
            variant='ghost'
          />
        }
      >
        <EllipsisVerticalIcon aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-auto min-w-40'>
        {canManage ? (
          <DropdownMenuItem
            disabled={blocker !== undefined}
            title={blocker}
            onClick={onTest}
          >
            {t('channels.test')}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={onOpen}>
          {channel.config?.editable ? t('channels.edit') : t('channels.view')}
        </DropdownMenuItem>
        {channel.config?.deletable ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} variant='destructive'>
              {t('channels.delete')}
            </DropdownMenuItem>
          </>
        ) : restorable ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onRestore}>
              {t('channels.restore')}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Asks once before deleting a channel added here; a failure keeps the dialog open with its reason. */
function DeleteChannelDialog({
  channel,
  onClose,
  onDeleted,
}: {
  readonly channel: NotificationChannelView | null;
  readonly onClose: () => void;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t, language } = useNotificationText();
  const api = useSettingsApi();
  const showSaved = useSavedToast();
  const [busy, setBusy] = useState(false);
  // Its sender is still used elsewhere: the channel cannot go until they use another one.
  const users = channel?.config?.usedBy ?? [];
  const blocked = users.length > 0;
  const [error, setError] = useState<string>();
  const close = () => {
    if (busy) return;
    setError(undefined);
    onClose();
  };
  const confirm = async () => {
    if (!channel) return;
    setBusy(true);
    setError(undefined);
    try {
      const change = await api.deleteChannel(channel.name);
      showSaved(t('channels.deleted', { name: channel.name }), change);
      onDeleted();
      onClose();
    } catch (cause) {
      setError(failureMessage(cause, t('channels.deleteFailed')));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AlertDialog
      open={channel !== null}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('channels.deleteTitle', { name: channel?.name ?? '' })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {blocked
              ? t('channels.deleteBlocked', {
                  entry: channel?.config?.entry ?? channel?.name ?? '',
                  users: new Intl.ListFormat(language, {
                    type: 'conjunction',
                  }).format(users),
                })
              : t('channels.deleteDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <Alert variant='destructive'>
            <CircleAlertIcon />
            <AlertDescription className='wrap-anywhere'>
              {error}
            </AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>
            {t('common.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={busy || blocked}
            onClick={() => void confirm()}
            variant='destructive'
          >
            {busy ? <Spinner aria-hidden /> : null}
            {t('channels.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Asks once before removing what was saved over a channel from config.yml; a failure keeps the dialog open. */
function RestoreChannelDialog({
  channel,
  revision,
  onClose,
  onRestored,
}: {
  readonly channel: NotificationChannelView | null;
  readonly revision: string;
  readonly onClose: () => void;
  readonly onRestored: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const api = useSettingsApi();
  const showSaved = useSavedToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const close = () => {
    if (busy) return;
    setError(undefined);
    onClose();
  };
  const confirm = async () => {
    if (!channel) return;
    setBusy(true);
    setError(undefined);
    try {
      const change = await api.updateChannel(channel.name, {
        revision,
        restore: true,
      });
      showSaved(t('channels.restored', { name: channel.name }), change);
      onRestored();
      onClose();
    } catch (cause) {
      setError(failureMessage(cause, t('channels.restoreFailed')));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AlertDialog
      open={channel !== null}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('channels.restoreTitle', { name: channel?.name ?? '' })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('channels.restoreDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <Alert variant='destructive'>
            <CircleAlertIcon />
            <AlertDescription className='wrap-anywhere'>
              {error}
            </AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>
            {t('common.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={() => void confirm()}>
            {busy ? <Spinner aria-hidden /> : null}
            {t('channels.restore')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * How to add or change a channel in `config.yml`: one tab per channel type the installed plugins provide, and one for
 * the retry policy, each with an example and a prompt for a development agent, both copyable.
 */
export function ChannelGuide({
  channelTypes,
  channels,
  initial,
  onClose,
}: {
  /** From the server; a server that predates it falls back to the configured channels' types. */
  readonly channelTypes: readonly NotificationChannelTypeInfo[] | undefined;
  readonly channels: readonly NotificationChannelView[];
  /** The tab to open on, a channel type; empty opens the first. */
  readonly initial: string;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const display = useChannelTypeDisplay();
  const toaster = useToaster();
  const known = Object.keys(CHANNEL_GUIDES);
  const rank = (type: string) =>
    known.includes(type) ? known.indexOf(type) : known.length;
  const types = (channelTypes ?? channels)
    .filter(
      (item, index, list) =>
        !GUIDE_HIDDEN_TYPES.has(item.type) &&
        list.findIndex((other) => other.type === item.type) === index,
    )
    .sort((a, b) => rank(a.type) - rank(b.type));
  const tabs = [
    ...types.map((item) => ({
      key: item.type,
      label: t(`channels.guideTypes.${item.type}`, {
        defaultValue: display.typeName(item),
      }),
      name: display.typeName(item),
      guide: CHANNEL_GUIDES[item.type] ?? genericGuide(item.type),
    })),
    {
      key: 'retry',
      label: t('channels.guideTypes.retry'),
      name: t('channels.guideTypes.retry'),
      guide: RETRY_GUIDE,
    },
  ];
  const [current, setCurrent] = useState(
    tabs.some((tab) => tab.key === initial) ? initial : tabs[0].key,
  );
  const tab = tabs.find((item) => item.key === current) ?? tabs[0];
  const prompt = t(
    tab.key === 'retry' ? 'channels.retryPrompt' : 'channels.agentPrompt',
    { type: tab.name, fields: tab.guide.fields },
  );
  const copy = (value: string, done: string) => {
    void copyText(value).then((copied) =>
      toaster.show(
        copied
          ? { type: 'success', title: done }
          : { type: 'error', title: t('channels.manualCopy') },
      ),
    );
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('channels.guideTitle')}</DialogTitle>
          <DialogDescription>{t('channels.howToHint')}</DialogDescription>
        </DialogHeader>
        <Tabs
          value={tab.key}
          onValueChange={(value) => setCurrent(String(value))}
        >
          {/* The list's own height is set per orientation, so it takes the same variant to let the tabs wrap. */}
          <TabsList className='max-w-full flex-wrap justify-start group-data-horizontal/tabs:h-auto'>
            {tabs.map((item) => (
              <TabsTrigger
                key={item.key}
                value={item.key}
                className='h-7 flex-none'
              >
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <CopyCard
          title={t('channels.yamlTitle')}
          copyLabel={t('channels.copy')}
          onCopy={() => copy(tab.guide.yaml, t('channels.yamlCopied'))}
        >
          <pre className='overflow-x-auto bg-muted p-3 font-mono text-xs leading-relaxed'>
            {tab.guide.yaml}
          </pre>
        </CopyCard>
        <CopyCard
          title={t('channels.promptTitle')}
          copyLabel={t('channels.copy')}
          onCopy={() => copy(prompt, t('channels.copied'))}
        >
          <p className='p-3 text-sm leading-relaxed break-words whitespace-pre-wrap'>
            {prompt}
          </p>
        </CopyCard>
      </DialogContent>
    </Dialog>
  );
}

/** A titled block of text with a button that copies it. */
export function CopyCard({
  title,
  copyLabel,
  onCopy,
  children,
}: {
  readonly title: string;
  readonly copyLabel: string;
  readonly onCopy: () => void;
  readonly children: ReactElement;
}): ReactElement {
  return (
    <section
      aria-label={title}
      className='min-w-0 overflow-hidden rounded-lg border'
    >
      <div className='flex items-center justify-between gap-3 border-b bg-muted/40 px-3 py-2'>
        <h3 className='text-sm font-medium'>{title}</h3>
        <Button variant='outline' size='sm' onClick={onCopy}>
          <CopyIcon aria-hidden />
          {copyLabel}
        </Button>
      </div>
      {children}
    </section>
  );
}

/** Who a test of the channel reaches, in a sentence. */
function useTestTarget(channel: NotificationChannelView | null): string {
  const { t, text } = useNotificationText();
  const display = useNotificationChannelTypes().get(channel?.type ?? '');
  if (!channel) return '';
  if (display?.testHint) return text(display.testHint);
  if (!channel.reachesUsers) return t('channels.testToGroup');
  switch (channel.channelType) {
    case 'in-app':
      return t('channels.testToInbox');
    case 'email':
      return t('channels.testToEmail');
    case 'sms':
      return t('channels.testToPhone');
    default:
      return t('channels.testToYou');
  }
}

/** How a test went: sent, failed with its cause and fix, or not known yet. */
function TestResult({
  result,
  onNavigate,
}: {
  readonly result: NotificationChannelTestResult;
  /** Before a link in the result leaves the dialog. */
  readonly onNavigate: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const { delivery } = result;
  // A server that predates `delivery` answers with the send's status alone.
  const status =
    delivery?.status ??
    (result.status === 'completed' ? 'accepted' : result.status);
  if (status === 'accepted')
    return (
      <Alert className='border-(--status-success)/30 bg-(--status-success-background) text-(--status-success)'>
        <CheckCircle2Icon />
        <AlertDescription className='text-(--status-success)'>
          {t('channels.testSent', { id: result.notificationId })}
        </AlertDescription>
      </Alert>
    );
  if (delivery?.lastError)
    return (
      <div className='space-y-3'>
        <DeliveryErrorAlert
          error={delivery.lastError}
          failed={status !== 'unknown'}
          onNavigate={onNavigate}
        />
        {status === 'retrying' || status === 'unknown' ? (
          <p className='text-sm text-muted-foreground'>
            {t(
              status === 'retrying'
                ? 'channels.testRetrying'
                : 'deliveries.unknownHint',
            )}
          </p>
        ) : null}
      </div>
    );
  if (status === 'failed' || status === 'partial')
    return (
      <Alert variant='destructive'>
        <TriangleAlertIcon />
        <AlertDescription>{t('channels.testFailed')}</AlertDescription>
      </Alert>
    );
  return (
    <Alert role='status'>
      <ClockIcon />
      <AlertDescription>{t('channels.testPending')}</AlertDescription>
    </Alert>
  );
}

function TestDialog({
  channel,
  onClose,
  onSent,
  onShowTest,
}: {
  readonly channel: NotificationChannelView | null;
  /** Shows a test in the delivery log, with its delivery open when `delivery` names it. */
  readonly onShowTest: (channel: string, id: string, delivery?: string) => void;
  /** After the server accepted the test, so the counts can be loaded again. */
  readonly onSent: () => void;
  readonly onClose: () => void;
}): ReactElement {
  const api = useSettingsApi();
  const { t } = useNotificationText();
  const target = useTestTarget(channel);
  const [state, setState] = useState<
    | { readonly state: 'idle' }
    | { readonly state: 'sending' }
    | { readonly state: 'sent'; readonly result: NotificationChannelTestResult }
    | { readonly state: 'failed'; readonly message: string }
  >({ state: 'idle' });
  const sending = state.state === 'sending';
  const close = () => {
    if (sending) return;
    setState({ state: 'idle' });
    onClose();
  };
  const send = () => {
    if (!channel) return;
    setState({ state: 'sending' });
    api.testChannel(channel.name).then(
      (result) => {
        setState({ state: 'sent', result });
        onSent();
      },
      (cause: unknown) => {
        setState({
          state: 'failed',
          message: failureMessage(cause, t('channels.testFailed')),
        });
        onSent();
      },
    );
  };
  return (
    <Dialog
      open={channel !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      disablePointerDismissal={sending}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {t('channels.testTitle', { channel: channel?.name ?? '' })}
          </DialogTitle>
          <DialogDescription>{target}</DialogDescription>
        </DialogHeader>
        {state.state === 'sent' ? (
          <TestResult result={state.result} onNavigate={close} />
        ) : state.state === 'failed' ? (
          <Alert variant='destructive'>
            <TriangleAlertIcon />
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          {state.state === 'sent' && channel && (
            <Button
              variant='link'
              onClick={() => {
                onShowTest(
                  channel.name,
                  state.result.notificationId,
                  state.result.delivery?.id,
                );
                close();
              }}
            >
              {t(
                state.result.delivery
                  ? 'channels.showDelivery'
                  : 'channels.showDeliveries',
              )}
            </Button>
          )}
          <Button variant='outline' disabled={sending} onClick={close}>
            {t(state.state === 'sent' ? 'common.close' : 'common.cancel')}
          </Button>
          {state.state === 'sent' ? null : (
            <Button disabled={sending} onClick={send}>
              {sending ? <Spinner aria-hidden /> : null}
              {t(sending ? 'channels.testSending' : 'channels.testSend')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
