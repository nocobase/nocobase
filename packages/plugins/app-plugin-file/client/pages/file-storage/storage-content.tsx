import {
  copyText,
  resolveListState,
  type ListState,
} from '@nocobase/app-client';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CircleAlert,
  Copy,
  FolderOpen,
  Minus,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';

import {
  ListFeedback,
  ListFeedbackActions,
} from '../../components/list-feedback.js';
import { PageHeader } from '../../components/page-header.js';
import { PendingButton } from '../../components/pending-button.js';
import { StatusBadge } from '../../components/status-badge.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { Button, buttonVariants } from '../../components/ui/button.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { FILE_NAMESPACE } from '../../namespace.js';
import {
  formatAgo,
  formatBytes,
  formatCount,
  formatList,
  formatMegabytes,
  configSnippet,
  useFileStorage,
  type CheckResult,
  type FileStorageView,
  type StorageDisk,
  type StorageUsage,
} from './data.js';

import type { FileStorageTab } from './use-file-storage-navigation.js';

type Translate = (key: string, options?: Record<string, unknown>) => string;
type RunCheck = (disk: string) => Promise<CheckResult>;

/** Optional page-level refresh: the page reloads the inventory and passes the answer of the latest read. */
export interface FileStorageReloadProps {
  /** Reloads the inventory; shows the refresh button when given. */
  readonly onReload?: () => void;
  /** Whether a reload is in flight. */
  readonly reloading?: boolean;
  /** The latest read's error. The last loaded inventory stays on screen beside it. */
  readonly reloadError?: unknown;
}

/** Loading, failure and retry UI for the storage inventory before its first answer. */
export function FileStorageStatus({
  storage,
  t,
}: {
  storage: ReturnType<typeof useFileStorage>;
  t: Translate;
}): ReactElement {
  const state = resolveListState(
    { data: storage.data, error: storage.error, isPending: storage.loading },
    storage.data?.disks.length ?? 0,
  );
  const actions = (
    <ListFeedbackActions
      state={state}
      onRetry={storage.reload}
      busy={storage.loading}
    />
  );
  return (
    <div
      className='rounded-xl border bg-card text-card-foreground'
      aria-label={t('storage.title')}
      role='region'
    >
      <ListFeedback state={state} identity='file-storage' />
      {state === 'loading' ? null : (
        <div className='flex justify-center gap-2 px-4 pb-4 empty:hidden'>
          {actions}
        </div>
      )}
    </div>
  );
}

/** The page's refresh button, for the page header. */
export function FileStorageRefreshButton({
  onReload,
  reloading = false,
  t,
}: {
  readonly onReload: () => void;
  readonly reloading?: boolean;
  readonly t: Translate;
}): ReactElement {
  return (
    <PendingButton
      variant='outline'
      busy={reloading}
      pendingLabel={t('storage.refreshing')}
      onClick={onReload}
    >
      <RefreshCw aria-hidden='true' />
      {t('storage.refresh')}
    </PendingButton>
  );
}

/** Why the latest refresh failed, above the inventory it leaves on screen. */
function RefreshError({
  error,
  t,
}: {
  readonly error: unknown;
  readonly t: Translate;
}): ReactElement | null {
  if (!error) return null;
  const state: ListState = resolveListState({ data: true, error }, 1);
  const message =
    state === 'unauthenticated'
      ? t('storage.refreshErrors.unauthenticated')
      : state === 'forbidden'
        ? t('storage.refreshErrors.forbidden')
        : t('storage.refreshErrors.failed');
  return (
    <Alert variant='destructive' data-refresh-error={state}>
      <CircleAlert aria-hidden='true' />
      <AlertDescription className='wrap-anywhere'>{message}</AlertDescription>
    </Alert>
  );
}

/** Tabs and inventory sections for file storage. */
export function FileStorageOverview({
  view,
  tab,
  selectTab,
  t,
  locale,
  check,
  reloadError,
}: {
  readonly view: FileStorageView;
  readonly tab: FileStorageTab;
  readonly selectTab: (tab: FileStorageTab) => void;
  readonly t: Translate;
  readonly locale: string;
  /** Runs a disk's check; enables the row and "Check all disks" actions when the reader may check. */
  readonly check?: RunCheck;
} & Pick<FileStorageReloadProps, 'reloadError'>): ReactElement {
  return (
    <div className='space-y-4'>
      <RefreshError error={reloadError} t={t} />
      <Tabs
        value={tab}
        onValueChange={(value) => selectTab(value as FileStorageTab)}
      >
        <TabsList
          variant='line'
          activateOnFocus
          aria-label={t('storage.title')}
          className='w-full justify-start gap-4 border-b'
        >
          {(['disks', 'usages'] as const).map((name) => (
            <TabsTrigger key={name} value={name} className='flex-none px-0'>
              {t(`storage.tabs.${name}`)}
              <span className='text-xs font-normal text-muted-foreground'>
                {name === 'usages' ? view.usages.length : view.disks.length}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value='disks' className='space-y-4 pt-2'>
          <Hints view={view} t={t} locale={locale} />
          <DiskList
            view={view}
            t={t}
            locale={locale}
            check={view.canCheck ? check : undefined}
          />
          {view.disks.length > 0 && (
            <p className='text-sm text-muted-foreground'>
              {t('storage.notes.changeDefault')}
            </p>
          )}
        </TabsContent>
        <TabsContent value='usages' className='space-y-4 pt-2'>
          {view.usages.length === 0 ? (
            <EmptyUsages view={view} t={t} />
          ) : (
            <>
              <UsageList
                usages={view.usages}
                view={view}
                t={t}
                locale={locale}
              />
              <Notes
                t={t}
                items={[
                  'readOnly',
                  'publicLinks',
                  'deleteRecords',
                  'noBrowser',
                ]}
              />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Hints({
  view,
  t,
  locale,
}: {
  readonly view: FileStorageView;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement | null {
  const incomplete = view.disks.filter((disk) => !disk.complete);
  if (incomplete.length === 0) return null;
  return (
    <Alert role='status'>
      <AlertTriangle aria-hidden='true' className='text-(--status-warning)' />
      <AlertTitle>
        {t('storage.hints.title', { count: incomplete.length })}
      </AlertTitle>
      <AlertDescription>
        <ul className='list-disc space-y-1 pl-4'>
          {incomplete.map((disk) => (
            <li key={disk.name} className='wrap-anywhere'>
              {t('storage.hints.incomplete', {
                disk: disk.name,
                problems: problemsText(disk, t, locale),
              })}
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}

type CheckOutcome = 'ok' | 'failed' | 'error';

/**
 * The state of the checks started from the list, by disk name, so one disk's answer never shows on another. A check
 * that fails to run marks only its own disk; an answer arriving after the list left the page is dropped. Each answer
 * is announced in a status region: a single check by its disk and result, a batch by a summary once every disk answered.
 */
function useDiskChecks(
  check: RunCheck | undefined,
  t: Translate,
): {
  readonly running: ReadonlySet<string>;
  readonly failed: ReadonlySet<string>;
  readonly announcement: string;
  readonly run: (disk: string) => Promise<void>;
  readonly runAll: (disks: readonly string[]) => Promise<void>;
} {
  const [running, setRunning] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const [announcement, setAnnouncement] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const runOne = useCallback(
    async (disk: string): Promise<CheckOutcome | undefined> => {
      if (!check) return undefined;
      setRunning((set) => withItem(set, disk, true));
      setFailed((set) => withItem(set, disk, false));
      let outcome: CheckOutcome;
      try {
        outcome = (await check(disk)).ok ? 'ok' : 'failed';
      } catch {
        outcome = 'error';
      }
      if (!mounted.current) return undefined;
      setRunning((set) => withItem(set, disk, false));
      if (outcome === 'error') setFailed((set) => withItem(set, disk, true));
      return outcome;
    },
    [check],
  );
  const run = useCallback(
    async (disk: string) => {
      if (!check) return;
      // Clear the last message first, so the same result announced again is still a change a screen reader reads.
      setAnnouncement('');
      const outcome = await runOne(disk);
      if (!outcome) return;
      setAnnouncement(
        t('storage.check.announce', {
          disk,
          result: t(
            outcome === 'ok'
              ? 'storage.status.ok'
              : outcome === 'failed'
                ? 'storage.status.failed'
                : 'storage.check.failed',
          ),
        }),
      );
    },
    [check, runOne, t],
  );
  const runAll = useCallback(
    async (disks: readonly string[]) => {
      if (!check || disks.length === 0) return;
      setAnnouncement('');
      // Every disk is checked on its own: one failing does not stop the others.
      const outcomes = await Promise.all(disks.map((disk) => runOne(disk)));
      if (!mounted.current) return;
      const ok = outcomes.filter((outcome) => outcome === 'ok').length;
      setAnnouncement(
        t('storage.check.announceAll', { ok, failed: disks.length - ok }),
      );
    },
    [check, runOne, t],
  );
  return { running, failed, announcement, run, runAll };
}

function withItem(
  set: ReadonlySet<string>,
  item: string,
  present: boolean,
): ReadonlySet<string> {
  if (set.has(item) === present) return set;
  const next = new Set(set);
  if (present) next.add(item);
  else next.delete(item);
  return next;
}

// Columns use fractions of the card's own width, so the table never outgrows it; below that width the rows stack.
// The table, its header and its rows share one set of columns (subgrid), so the action column is as wide as the widest
// button in any language and every row lines up.
const gridDisks =
  '@4xl:grid @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,1.3fr)_auto] @4xl:gap-x-3';
const gridDiskRow =
  '@4xl:col-span-full @4xl:grid @4xl:grid-cols-subgrid @4xl:items-center';

function DiskList({
  view,
  t,
  locale,
  check,
}: {
  readonly view: FileStorageView;
  readonly t: Translate;
  readonly locale: string;
  readonly check: RunCheck | undefined;
}): ReactElement {
  const checks = useDiskChecks(check, t);
  const state = resolveListState({ data: view }, view.disks.length);
  const checkingAll = view.disks.some((disk) => checks.running.has(disk.name));
  return (
    <div className='space-y-3'>
      {check && view.disks.length > 0 && (
        <div className='flex justify-end'>
          <PendingButton
            variant='outline'
            busy={checkingAll}
            pendingLabel={t('storage.check.allRunning')}
            onClick={() =>
              void checks.runAll(view.disks.map((disk) => disk.name))
            }
          >
            {t('storage.check.all')}
          </PendingButton>
        </div>
      )}
      <div className='@container rounded-xl border bg-card text-card-foreground'>
        {state === 'empty' ? (
          <ListFeedback
            state={state}
            empty={<CodeText text={t('storage.emptyDisks')} />}
          />
        ) : (
          <div className={gridDisks}>
            <div
              className={`hidden rounded-t-xl border-b bg-muted/50 px-4 py-2 text-xs font-semibold text-muted-foreground ${gridDiskRow}`}
            >
              <div>{t('storage.columns.name')}</div>
              <div>{t('storage.columns.type')}</div>
              <div>{t('storage.columns.visibility')}</div>
              <div>{t('storage.columns.maxFileSize')}</div>
              <div>{t('storage.columns.usages')}</div>
              <div>{t('storage.columns.status')}</div>
              <div>
                <span className='sr-only'>{t('storage.columns.actions')}</span>
              </div>
            </div>
            <ul className={`divide-y ${gridDiskRow}`}>
              {view.disks.map((disk) => {
                const count = view.usages.filter(
                  (usage) => usage.disk === disk.name,
                ).length;
                const running = checks.running.has(disk.name);
                return (
                  <li
                    key={disk.name}
                    data-disk={disk.name}
                    className={`grid gap-1.5 px-4 py-3 text-sm last:rounded-b-xl hover:bg-muted/50 ${gridDiskRow}`}
                  >
                    <div className='flex min-w-0 flex-wrap items-center gap-2'>
                      <Link
                        to={{
                          search: `?disk=${encodeURIComponent(disk.name)}`,
                        }}
                        className='min-w-0 rounded-sm font-semibold wrap-anywhere text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                      >
                        {disk.name}
                      </Link>
                      {disk.isDefault && <DefaultBadge t={t} />}
                    </div>
                    <div className='min-w-0'>
                      <div>{t(`storage.drivers.${disk.driver}`)}</div>
                      <div className='text-xs wrap-anywhere text-muted-foreground'>
                        <code className={codeClass}>{disk.driver}</code> ·{' '}
                        {locationText(disk, t)}
                      </div>
                    </div>
                    <Cell label={t('storage.columns.visibility')}>
                      {disk.visibility
                        ? t(`storage.visibility.${disk.visibility}`)
                        : t('storage.visibility.unknown')}
                    </Cell>
                    <Cell label={t('storage.columns.maxFileSize')}>
                      {formatMegabytes(disk.maxFileSizeMb, locale)}
                    </Cell>
                    <Cell label={t('storage.columns.usages')}>
                      {t('storage.usageCount', { count })}
                    </Cell>
                    <div className='min-w-0'>
                      <DiskStatus disk={disk} t={t} locale={locale} />
                      {checks.failed.has(disk.name) && (
                        <p role='alert' className='text-xs text-destructive'>
                          {t('storage.check.failed')}
                        </p>
                      )}
                    </div>
                    <div className='@4xl:justify-self-end'>
                      {check && (
                        <PendingButton
                          variant='outline'
                          size='sm'
                          busy={running}
                          pendingLabel={t('storage.check.running')}
                          aria-label={t('storage.check.runDisk', {
                            disk: disk.name,
                          })}
                          onClick={() => void checks.run(disk.name)}
                        >
                          {t('storage.check.run')}
                        </PendingButton>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
      <p role='status' className='sr-only'>
        {checks.announcement}
      </p>
    </div>
  );
}

/** A value with its column name shown in front of it while the rows are stacked and the header row is hidden. */
function Cell({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='min-w-0 wrap-anywhere'>
      <span className='mr-1 text-xs text-muted-foreground @4xl:hidden'>
        {label}:
      </span>
      {children}
    </div>
  );
}

function DiskStatus({
  disk,
  t,
  locale,
}: {
  readonly disk: StorageDisk;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  if (!disk.complete)
    return (
      <div className='space-y-0.5'>
        <StatusBadge tone='warning' className={cellBadge}>
          <X aria-hidden='true' />
          {t('storage.status.incomplete')}
        </StatusBadge>
        <div className='text-xs wrap-anywhere text-muted-foreground'>
          {problemsText(disk, t, locale)}
        </div>
      </div>
    );
  if (!disk.lastCheck)
    return (
      <StatusBadge tone='neutral' className={cellBadge}>
        {t('storage.status.unchecked')}
      </StatusBadge>
    );
  return (
    <div className='space-y-0.5'>
      {disk.lastCheck.ok ? (
        <StatusBadge tone='success' className={cellBadge}>
          <Check aria-hidden='true' />
          {t('storage.status.ok')}
        </StatusBadge>
      ) : (
        <StatusBadge tone='warning' className={cellBadge}>
          <X aria-hidden='true' />
          {t('storage.status.failed')}
        </StatusBadge>
      )}
      <div className='text-xs text-muted-foreground'>
        {t('storage.status.checkedAgo', {
          time: formatAgo(
            disk.lastCheck.checkedAt,
            locale,
            undefined,
            t('storage.justNow'),
          ),
        })}
      </div>
    </div>
  );
}

const gridUsages =
  '@3xl:grid @3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,0.9fr)_minmax(0,1fr)] @3xl:items-center @3xl:gap-3';

function UsageList({
  usages,
  view,
  t,
  locale,
  bare,
}: {
  readonly usages: readonly StorageUsage[];
  readonly view: FileStorageView;
  readonly t: Translate;
  readonly locale: string;
  readonly bare?: boolean;
}): ReactElement {
  return (
    <div
      className={`@container ${bare ? 'border-t' : 'rounded-xl border bg-card text-card-foreground'}`}
    >
      <div
        className={`hidden border-b bg-muted/50 px-4 py-2 text-xs font-semibold text-muted-foreground ${bare ? '' : 'rounded-t-xl'} ${gridUsages}`}
      >
        <div>{t('storage.columns.feature')}</div>
        <div>{t('storage.columns.collection')}</div>
        <div>{t('storage.columns.disk')}</div>
        <div>{t('storage.columns.download')}</div>
        <div>{t('storage.columns.files')}</div>
      </div>
      <ul className='divide-y'>
        {usages.map((usage) => (
          <li
            key={usage.id}
            data-usage={usage.id}
            className={`grid gap-1.5 px-4 py-3 text-sm ${gridUsages}`}
          >
            <div className='min-w-0 wrap-anywhere'>
              <div className='font-semibold'>{usageTitle(usage, t)}</div>
              <div className='text-xs text-muted-foreground'>
                {usage.plugin
                  ? t('storage.plugin', { plugin: pluginName(usage.plugin) })
                  : t('storage.application')}
              </div>
            </div>
            <div className='min-w-0 wrap-anywhere'>
              <code className={codeClass}>{usage.collection}</code>
            </div>
            <UsageCell label={t('storage.columns.disk')}>
              {usageDiskText(usage, view, t)}
            </UsageCell>
            <div>
              {usage.download === 'public' ? (
                <StatusBadge tone='warning' className={cellBadge}>
                  {t('storage.download.public')}
                </StatusBadge>
              ) : (
                <StatusBadge tone='success' className={cellBadge}>
                  {t('storage.download.authenticated')}
                </StatusBadge>
              )}
            </div>
            <UsageCell label={t('storage.columns.files')}>
              <span className='text-muted-foreground'>
                {usage.stats
                  ? t('storage.filesValue', {
                      count: usage.stats.files,
                      files: formatCount(usage.stats.files, locale),
                      size: formatBytes(usage.stats.bytes, locale),
                    })
                  : t('storage.filesUnavailable')}
              </span>
            </UsageCell>
          </li>
        ))}
      </ul>
    </div>
  );
}

function UsageCell({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='min-w-0 wrap-anywhere'>
      <span className='mr-1 text-xs text-muted-foreground @3xl:hidden'>
        {label}:
      </span>
      {children}
    </div>
  );
}

function EmptyUsages({
  view,
  t,
}: {
  readonly view: FileStorageView;
  readonly t: Translate;
}): ReactElement {
  return (
    <div className='space-y-3'>
      <div
        role='status'
        className='flex flex-col items-center gap-2 rounded-xl border bg-card px-5 py-10 text-center text-card-foreground'
      >
        <FolderOpen className='size-8 text-muted-foreground' aria-hidden />
        <p className='font-semibold'>{t('storage.empty.title')}</p>
        <p className='max-w-xl text-sm text-muted-foreground'>
          {t('storage.empty.description')}
        </p>
      </div>
      <p className='text-sm text-muted-foreground'>
        {t('storage.empty.defaultDisk', { disk: view.defaultDisk })}
      </p>
    </div>
  );
}

/** A way back from a disk's details to the list of disks: a link, drawn as a quiet button. */
function BackToList({ t }: { readonly t: Translate }): ReactElement {
  return (
    <Link
      to={{ search: '' }}
      className={buttonVariants({
        variant: 'ghost',
        size: 'sm',
        className: '-ml-2',
      })}
    >
      <ArrowLeft aria-hidden='true' />
      {t('storage.back')}
    </Link>
  );
}

/** Details and the disk check for one configured disk. */
export function FileStorageDiskDetail({
  name,
  view,
  check,
  t,
  locale,
  onReload,
  reloading,
  reloadError,
}: {
  readonly name: string;
  readonly view: FileStorageView;
  readonly check: RunCheck;
  readonly t: Translate;
  readonly locale: string;
} & FileStorageReloadProps): ReactElement {
  const disk = view.disks.find((item) => item.name === name);
  const usages = view.usages.filter((usage) => usage.disk === name);
  if (!disk)
    return (
      <div className='space-y-4'>
        <BackToList t={t} />
        <Alert role='status'>
          <CircleAlert aria-hidden='true' />
          <AlertDescription className='wrap-anywhere'>
            {t('storage.notFound', { disk: name })}
          </AlertDescription>
        </Alert>
      </div>
    );
  const rows: [string, ReactNode, 'code' | 'config' | 'default'][] = [
    [
      t('storage.settings.driver'),
      `${t(`storage.drivers.${disk.driver}`)} (${disk.driver})`,
      disk.sources.driver,
    ],
    [
      t('storage.settings.location'),
      locationText(disk, t),
      disk.sources.location,
    ],
    [
      t('storage.settings.visibility'),
      disk.visibility
        ? t(`storage.visibility.${disk.visibility}Long`)
        : t('storage.visibility.unknown'),
      disk.sources.visibility,
    ],
    [
      t('storage.settings.maxFileSize'),
      formatMegabytes(disk.maxFileSizeMb, locale),
      disk.sources.maxFileSizeMb,
    ],
    [
      t('storage.settings.urls'),
      t(`storage.urls.${disk.urls}`),
      disk.sources.urls,
    ],
  ];
  return (
    <div className='space-y-4'>
      <BackToList t={t} />
      <PageHeader
        title={
          <span className='flex flex-wrap items-center gap-2 wrap-anywhere'>
            {disk.name}
            {disk.isDefault && <DefaultBadge t={t} />}
          </span>
        }
        description={`${t(`storage.drivers.${disk.driver}`)} · ${
          disk.isDefault
            ? t('storage.defaultSubtitle')
            : t('storage.notDefaultSubtitle')
        }`}
        actions={
          onReload ? (
            <FileStorageRefreshButton
              onReload={onReload}
              reloading={reloading}
              t={t}
            />
          ) : undefined
        }
      />
      <RefreshError error={reloadError} t={t} />
      <div className='@container rounded-xl border bg-card text-card-foreground'>
        <div className='hidden rounded-t-xl border-b bg-muted/50 px-4 py-2 text-xs font-semibold text-muted-foreground @xl:grid @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)_minmax(0,0.7fr)] @xl:gap-3'>
          <div>{t('storage.columns.setting')}</div>
          <div>{t('storage.columns.value')}</div>
          <div>{t('storage.columns.source')}</div>
        </div>
        <dl className='divide-y'>
          {rows.map(([label, value, source]) => (
            <div
              key={label}
              className='grid gap-1 px-4 py-3 text-sm @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)_minmax(0,0.7fr)] @xl:items-center @xl:gap-3'
            >
              <dt className='font-semibold'>{label}</dt>
              <dd className='min-w-0 wrap-anywhere'>{value}</dd>
              <dd>
                <span className='rounded border px-1.5 text-xs text-muted-foreground'>
                  {t(`storage.sources.${source}`)}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <details className='border-t px-4 py-3 text-sm'>
          <summary className='cursor-pointer rounded-sm text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'>
            {t('storage.howToChange')}
          </summary>
          <ConfigSnippet text={configSnippet(disk, t)} t={t} />
          <p className='mt-2 text-xs text-muted-foreground'>
            <CodeText text={t('storage.howToChangeNote')} />
          </p>
        </details>
      </div>
      <CheckPanel
        key={disk.name}
        disk={disk}
        canCheck={view.canCheck}
        check={check}
        t={t}
        locale={locale}
      />
      <div className='rounded-xl border bg-card text-card-foreground'>
        <div className='flex items-center gap-2 px-4 py-3 text-sm'>
          <span className='font-semibold'>{t('storage.usedBy')}</span>
          <span className='text-xs text-muted-foreground'>
            {t('storage.usageCount', { count: usages.length })}
          </span>
        </div>
        {usages.length === 0 ? (
          <p className='border-t px-4 py-3 text-sm text-muted-foreground'>
            {t('storage.noUsagesOnDisk')}
          </p>
        ) : (
          <UsageList usages={usages} view={view} t={t} locale={locale} bare />
        )}
      </div>
    </div>
  );
}

/** The `config.yml` example with a button that copies it. */
function ConfigSnippet({
  text,
  t,
}: {
  readonly text: string;
  readonly t: Translate;
}): ReactElement {
  const [copied, setCopied] = useState<'copied' | 'failed' | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = () => {
    void copyText(text).then((ok) => setCopied(ok ? 'copied' : 'failed'));
  };
  return (
    <div className='relative mt-2'>
      <pre className='overflow-x-auto rounded-lg bg-muted p-3 pr-24 text-xs'>
        {text}
      </pre>
      <div className='absolute top-2 right-2 flex items-center gap-2'>
        <span role='status' className='text-xs text-muted-foreground'>
          {copied === 'copied'
            ? t('storage.snippet.copied')
            : copied === 'failed'
              ? t('storage.snippet.copyFailed')
              : ''}
        </span>
        <Button variant='outline' size='xs' onClick={copy}>
          {copied === 'copied' ? (
            <Check aria-hidden='true' />
          ) : (
            <Copy aria-hidden='true' />
          )}
          {t('storage.snippet.copy')}
        </Button>
      </div>
    </div>
  );
}

function CheckPanel({
  disk,
  canCheck,
  check,
  t,
  locale,
}: {
  readonly disk: StorageDisk;
  readonly canCheck: boolean;
  readonly check: RunCheck;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  // Keyed by the disk's name where it renders, so switching disks starts over; an answer arriving after this panel
  // left the page is dropped instead of showing on the next disk.
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // The page's data holds the latest check: a check's answer replaces it there.
  const result = disk.lastCheck ?? undefined;
  const run = () => {
    setRunning(true);
    setFailed(false);
    setAnnouncement('');
    check(disk.name).then(
      (answer) => {
        if (!mounted.current) return;
        setRunning(false);
        setAnnouncement(
          t('storage.check.announce', {
            disk: disk.name,
            result: t(
              answer.ok ? 'storage.status.ok' : 'storage.status.failed',
            ),
          }),
        );
      },
      () => {
        if (!mounted.current) return;
        setRunning(false);
        setFailed(true);
      },
    );
  };
  return (
    <section
      aria-label={t('storage.check.title')}
      className='space-y-3 rounded-xl border bg-card p-4 text-sm text-card-foreground'
    >
      <div className='flex flex-wrap items-center gap-2'>
        <span className='font-semibold'>{t('storage.check.title')}</span>
        {result && (
          <span className='text-xs text-muted-foreground'>
            {formatAgo(
              result.checkedAt,
              locale,
              undefined,
              t('storage.justNow'),
            )}
          </span>
        )}
        <span className='flex-1' />
        {canCheck && (
          <PendingButton
            variant='outline'
            busy={running}
            pendingLabel={t('storage.check.running')}
            onClick={run}
          >
            {result ? t('storage.check.rerun') : t('storage.check.run')}
          </PendingButton>
        )}
      </div>
      {failed && (
        <p role='alert' className='text-destructive'>
          {t('storage.check.failed')}
        </p>
      )}
      <p role='status' className='sr-only'>
        {announcement}
      </p>
      {result ? (
        <ol className='space-y-2' aria-live='polite'>
          {result.steps.map((step) => (
            <li key={step.step} className='flex items-start gap-2.5'>
              <StepIcon status={step.status} t={t} />
              <div className='min-w-0'>
                <div className='font-semibold'>
                  {t(`storage.check.steps.${step.step}`)}
                </div>
                <div className='text-xs wrap-anywhere text-muted-foreground'>
                  {stepDetail(step, disk, t, locale)}
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className='text-muted-foreground'>{t('storage.check.never')}</p>
      )}
      <p className='text-xs text-muted-foreground'>
        <CodeText text={t('storage.check.scope')} />
      </p>
    </section>
  );
}

function StepIcon({
  status,
  t,
}: {
  readonly status: CheckResult['steps'][number]['status'];
  readonly t: Translate;
}): ReactElement {
  const base =
    'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs';
  const label = t(`storage.check.stepStatus.${status}`);
  if (status === 'passed')
    return (
      <span
        role='img'
        aria-label={label}
        className={`${base} bg-(--status-success-background) text-(--status-success)`}
      >
        <Check className='size-3' aria-hidden='true' />
      </span>
    );
  if (status === 'failed')
    return (
      <span
        role='img'
        aria-label={label}
        className={`${base} bg-destructive/10 text-destructive`}
      >
        <X className='size-3' aria-hidden='true' />
      </span>
    );
  return (
    <span
      role='img'
      aria-label={label}
      className={`${base} bg-muted text-muted-foreground`}
    >
      <Minus className='size-3' aria-hidden='true' />
    </span>
  );
}

function stepDetail(
  step: CheckResult['steps'][number],
  disk: StorageDisk,
  t: Translate,
  locale: string,
): ReactNode {
  if (step.status === 'failed') {
    const reason = step.reason ?? 'unknown';
    const detail =
      reason === 'CONFIG_INCOMPLETE'
        ? problemsText(disk, t, locale)
        : undefined;
    const text = t(`storage.check.reasons.${reason}`, {
      detail,
      defaultValue: t('storage.check.reasons.unknown'),
    });
    const summary = step.errorName ? `${text} (${step.errorName})` : text;
    // A failed delete leaves the temporary file behind; its key lets the operator remove it by hand.
    if (reason === 'DELETE_FAILED' && step.detail)
      return (
        <>
          {summary}
          <br />
          <CodeText
            text={t('storage.check.leftBehind', { key: `\`${step.detail}\`` })}
          />
        </>
      );
    return summary;
  }
  if (step.status === 'skipped') return t('storage.check.details.skipped');
  switch (step.step) {
    case 'write':
      return step.detail ?? '';
    case 'read':
      return t('storage.check.details.bytes', { bytes: step.detail });
    case 'url':
      return t(`storage.check.details.${step.detail ?? 'APPLICATION'}`);
    default:
      return t('storage.check.details.deleted');
  }
}

function Notes({
  t,
  items,
}: {
  readonly t: Translate;
  readonly items: readonly string[];
}): ReactElement {
  return (
    <div className='text-sm text-muted-foreground'>
      <ul className='list-disc space-y-1 pl-5'>
        {items.map((item) => (
          <li key={item}>
            <CodeText text={t(`storage.notes.${item}`)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function DefaultBadge({ t }: { readonly t: Translate }): ReactElement {
  return <StatusBadge tone='info'>{t('storage.default')}</StatusBadge>;
}

/** Renders `code` spans written in backticks inside a translated sentence. */
function CodeText({ text }: { readonly text: string }): ReactElement {
  // Keyed by where each part starts in the sentence, which stays the same while the sentence does.
  const parts = text
    .split('`')
    .reduce<{ part: string; code: boolean; start: number }[]>(
      (list, part, position) => {
        const previous = list.at(-1);
        const start = previous ? previous.start + previous.part.length + 1 : 0;
        return [...list, { part, code: position % 2 === 1, start }];
      },
      [],
    );
  return (
    <>
      {parts.map(({ part, code, start }) =>
        code ? (
          <code key={start} className={`${codeClass} wrap-anywhere`}>
            {part}
          </code>
        ) : (
          <span key={start}>{part}</span>
        ),
      )}
    </>
  );
}

const codeClass = 'rounded bg-muted px-1 py-px font-mono text-xs';
// A status inside a table cell wraps within its column instead of running into the next one.
const cellBadge =
  'h-auto min-h-5 max-w-full justify-start text-left whitespace-normal';

function locationText(disk: StorageDisk, t: Translate): string {
  const { location } = disk;
  if (disk.driver === 'fs') {
    if (location.outsideApp) return t('storage.location.outsideApp');
    return location.path
      ? t('storage.location.inApp', { path: location.path })
      : t('storage.problems.LOCATION_MISSING');
  }
  if (disk.driver === 'custom') return t('storage.location.unknown');
  return [
    location.bucket ?? t('storage.location.bucketMissing'),
    location.region,
    location.endpointHost &&
      t(
        disk.driver === 'oss'
          ? 'storage.location.domain'
          : 'storage.location.endpoint',
        { host: location.endpointHost },
      ),
  ]
    .filter(Boolean)
    .join(' · ');
}

function problemsText(disk: StorageDisk, t: Translate, locale: string): string {
  return formatList(
    disk.problems.map((problem) => t(`storage.problems.${problem}`)),
    locale,
  );
}

function usageTitle(usage: StorageUsage, t: Translate): string {
  if (typeof usage.title === 'string') return usage.title;
  return t(usage.title.key, {
    ns: usage.title.ns ?? FILE_NAMESPACE,
    defaultValue: usage.title.defaultValue ?? usage.title.key,
  });
}

function usageDiskText(
  usage: StorageUsage,
  view: FileStorageView,
  t: Translate,
): string {
  if (usage.diskSource === 'config' && usage.configPath)
    return usage.followsDefault
      ? t('storage.diskConfigDefault', {
          path: usage.configPath,
          disk: view.defaultDisk,
        })
      : t('storage.diskConfig', { path: usage.configPath, disk: usage.disk });
  if (usage.diskSource === 'default')
    return t('storage.diskDefault', { disk: usage.disk });
  return usage.disk;
}

/** `@nocobase/app-plugin-notification` reads as `notification`. */
function pluginName(plugin: string): string {
  return plugin.replace(/^@nocobase\/app-plugin-/, '');
}
