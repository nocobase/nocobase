import {
  copyText,
  resolveListState,
  usePendingFeedback,
  type ListState,
} from '@nocobase/app-client';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  CircleAlert,
  CodeXml,
  Copy,
  FolderOpen,
  Info,
  Minus,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';

import { BrandLoadingMark } from '../../components/brand-loading-mark.js';
import {
  ListFeedback,
  ListFeedbackActions,
} from '../../components/list-feedback.js';
import { PageHeader } from '../../components/page-header.js';
import { RecordLink } from '../../components/record-link.js';
import { RefreshButton } from '../../components/refresh-button.js';
import { RowActions } from '../../components/row-actions.js';
import { StatusBadge } from '../../components/status-badge.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { Button, buttonVariants } from '../../components/ui/button.js';
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '../../components/ui/card.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { FILE_NAMESPACE } from '../../namespace.js';
import { useFileStorageChecks } from './use-file-storage-checks.js';
import {
  formatAgo,
  formatBytes,
  formatCount,
  formatDuration,
  formatList,
  formatMegabytes,
  configSnippet,
  useFileStorage,
  type CheckResult,
  type FileStorageView,
  type StorageDisk,
  type StorageUsage,
} from './data.js';

import type { FileStorageChecks, RunCheck } from './use-file-storage-checks.js';
import type { FileStorageTab } from './use-file-storage-navigation.js';

type Translate = (key: string, options?: Record<string, unknown>) => string;
type SettingSource = StorageDisk['sources']['driver'];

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
    <RefreshButton
      label={t('storage.refresh')}
      refreshing={reloading}
      onRefresh={onReload}
    />
  );
}

/**
 * A page header's check action, left of Refresh. Its label never changes, so the header keeps its width while a check
 * runs; on a phone only the icon shows.
 */
function CheckButton({
  label,
  busy,
  onCheck,
}: {
  readonly label: string;
  readonly busy: boolean;
  readonly onCheck: () => void;
}): ReactElement {
  const pending = usePendingFeedback(busy);
  return (
    <Button
      type='button'
      variant='outline'
      className='max-sm:size-8 max-sm:px-0'
      aria-busy={busy}
      disabled={busy}
      focusableWhenDisabled
      onClick={() => {
        if (!busy) onCheck();
      }}
    >
      {pending.visible ? (
        <BrandLoadingMark className='size-4 text-current' />
      ) : (
        <ShieldCheck aria-hidden='true' />
      )}
      <span className='max-sm:sr-only'>{label}</span>
    </Button>
  );
}

/** "Check all disks", for the page header beside Refresh; nothing when the reader may not check or no disk exists. */
export function FileStorageCheckAllButton({
  view,
  checks,
  t,
}: {
  readonly view: FileStorageView;
  readonly checks: FileStorageChecks;
  readonly t: Translate;
}): ReactElement | null {
  if (!view.canCheck || view.disks.length === 0) return null;
  return (
    <CheckButton
      label={t('storage.check.all')}
      busy={checks.running.size > 0}
      onCheck={() => void checks.runAll(view.disks.map((disk) => disk.name))}
    />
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
  checks: pageChecks,
  reloadError,
}: {
  readonly view: FileStorageView;
  readonly tab: FileStorageTab;
  readonly selectTab: (tab: FileStorageTab) => void;
  readonly t: Translate;
  readonly locale: string;
  /** Runs a disk's check; enables the check actions when the reader may check. */
  readonly check?: RunCheck;
  /**
   * The page's own `useFileStorageChecks`, when its header shows `FileStorageCheckAllButton`. Without it, a page that
   * passes only `check` keeps "Check all disks" above the list.
   */
  readonly checks?: FileStorageChecks;
} & Pick<FileStorageReloadProps, 'reloadError'>): ReactElement {
  const ownChecks = useFileStorageChecks(check, t);
  const checks = pageChecks ?? ownChecks;
  const canCheck =
    view.canCheck && (pageChecks !== undefined || check !== undefined);
  return (
    <div className='space-y-4'>
      <RefreshError error={reloadError} t={t} />
      <Tabs
        className='gap-6'
        value={tab}
        onValueChange={(value) => selectTab(value as FileStorageTab)}
      >
        <div className='-mx-1 max-w-full overflow-x-auto px-1'>
          <TabsList
            variant='line'
            activateOnFocus
            aria-label={t('storage.title')}
          >
            {(['disks', 'usages'] as const).map((name) => (
              <TabsTrigger key={name} value={name}>
                {t(`storage.tabs.${name}`)}
                <span className='text-xs font-normal text-muted-foreground'>
                  {name === 'usages' ? view.usages.length : view.disks.length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value='disks' className='space-y-4'>
          {canCheck && !pageChecks && view.disks.length > 0 && (
            <div className='flex justify-end'>
              <FileStorageCheckAllButton view={view} checks={checks} t={t} />
            </div>
          )}
          <Hints view={view} t={t} locale={locale} />
          <DiskList
            view={view}
            t={t}
            locale={locale}
            checks={checks}
            canCheck={canCheck}
          />
          {view.disks.length > 1 && (
            <p className='text-sm text-muted-foreground'>
              {t('storage.notes.changeDefault')}
            </p>
          )}
        </TabsContent>
        <TabsContent value='usages' className='space-y-4'>
          {view.usages.length === 0 ? (
            <EmptyUsages view={view} t={t} />
          ) : (
            <>
              <UsageList
                label={t('storage.tabs.usages')}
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
      <p role='status' className='sr-only'>
        {checks.announcement}
      </p>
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

/** The frame of a table, which scrolls sideways inside it on a narrow screen. */
const tableFrame = 'overflow-hidden rounded-lg border';

function DiskList({
  view,
  t,
  locale,
  checks,
  canCheck,
}: {
  readonly view: FileStorageView;
  readonly t: Translate;
  readonly locale: string;
  readonly checks: FileStorageChecks;
  readonly canCheck: boolean;
}): ReactElement {
  if (view.disks.length === 0)
    return (
      <div className={tableFrame}>
        <ListFeedback
          state='empty'
          empty={<CodeText text={t('storage.emptyDisks')} />}
        />
      </div>
    );
  return (
    <div className={tableFrame}>
      <Table aria-label={t('storage.tabs.disks')}>
        <TableHeader>
          <TableRow>
            <TableHead>{t('storage.columns.name')}</TableHead>
            <TableHead>{t('storage.columns.type')}</TableHead>
            <TableHead>{t('storage.columns.visibility')}</TableHead>
            <TableHead>{t('storage.columns.maxFileSize')}</TableHead>
            <TableHead>{t('storage.columns.usages')}</TableHead>
            <TableHead>{t('storage.columns.status')}</TableHead>
            <TableHead>
              <span className='sr-only'>{t('storage.columns.actions')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {view.disks.map((disk) => {
            const search = `?disk=${encodeURIComponent(disk.name)}`;
            const running = checks.running.has(disk.name);
            const location = locationText(disk, t);
            return (
              <TableRow key={disk.name} data-disk={disk.name}>
                <TableCell>
                  <div className='flex items-center gap-2'>
                    <RecordLink
                      to={{ search }}
                      title={disk.name}
                      className='max-w-64 truncate'
                    >
                      {disk.name}
                    </RecordLink>
                    {disk.isDefault && <DefaultBadge t={t} />}
                  </div>
                </TableCell>
                <TableCell>
                  <div>{t(`storage.drivers.${disk.driver}`)}</div>
                  <div
                    className='max-w-80 truncate text-xs text-muted-foreground'
                    title={location}
                  >
                    <span className='font-mono'>{disk.driver}</span> ·{' '}
                    {location}
                  </div>
                </TableCell>
                <TableCell>
                  {disk.visibility
                    ? t(`storage.visibility.${disk.visibility}`)
                    : t('storage.visibility.unknown')}
                </TableCell>
                <TableCell>
                  {formatMegabytes(disk.maxFileSizeMb, locale)}
                </TableCell>
                <TableCell>
                  {t('storage.usageCount', {
                    count: view.usages.filter(
                      (usage) => usage.disk === disk.name,
                    ).length,
                  })}
                </TableCell>
                <TableCell>
                  <DiskStatus
                    disk={disk}
                    running={running}
                    t={t}
                    locale={locale}
                  />
                  {checks.failed.has(disk.name) && (
                    <p
                      role='alert'
                      className='max-w-64 text-xs whitespace-normal text-destructive'
                    >
                      {t('storage.check.failed')}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  <RowActions
                    label={t('storage.rowActions', { disk: disk.name })}
                    actions={[
                      canCheck && {
                        key: 'check',
                        label: (
                          <>
                            <ShieldCheck aria-hidden='true' />
                            {t('storage.checkAction')}
                          </>
                        ),
                        disabled: running,
                        onClick: () => void checks.run(disk.name),
                      },
                      {
                        key: 'view',
                        label: (
                          <>
                            <Info aria-hidden='true' />
                            {t('storage.viewDetails')}
                          </>
                        ),
                        render: <Link to={{ search }} />,
                      },
                    ]}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

/** A disk's health in one badge: being checked, not fully configured, not checked, or its latest check's result. */
function DiskStatusBadge({
  disk,
  running,
  t,
}: {
  readonly disk: StorageDisk;
  readonly running: boolean;
  readonly t: Translate;
}): ReactElement {
  const dot = (
    <span aria-hidden='true' className='size-1.5 rounded-full bg-current' />
  );
  if (running)
    return (
      <StatusBadge tone='info'>
        {dot}
        {t('storage.check.running')}
      </StatusBadge>
    );
  if (!disk.complete)
    return (
      <StatusBadge tone='warning'>
        {dot}
        {t('storage.status.incomplete')}
      </StatusBadge>
    );
  if (!disk.lastCheck)
    return (
      <StatusBadge>
        {dot}
        {t('storage.status.unchecked')}
      </StatusBadge>
    );
  if (disk.lastCheck.ok)
    return (
      <StatusBadge tone='success'>
        {dot}
        {t('storage.status.ok')}
      </StatusBadge>
    );
  return (
    <StatusBadge className='bg-destructive/10 text-destructive dark:bg-destructive/20'>
      {dot}
      {t('storage.status.failed')}
    </StatusBadge>
  );
}

/** When a disk was last checked, in the reader's words. */
function checkedAgo(result: CheckResult, t: Translate, locale: string): string {
  return t('storage.status.checkedAgo', {
    time: formatAgo(result.checkedAt, locale, undefined, t('storage.justNow')),
  });
}

function DiskStatus({
  disk,
  running,
  t,
  locale,
}: {
  readonly disk: StorageDisk;
  readonly running: boolean;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  const note = running
    ? null
    : !disk.complete
      ? problemsText(disk, t, locale)
      : disk.lastCheck && checkedAgo(disk.lastCheck, t, locale);
  return (
    <div className='space-y-0.5'>
      <DiskStatusBadge disk={disk} running={running} t={t} />
      {note && (
        <div className='max-w-64 text-xs whitespace-normal text-muted-foreground'>
          {note}
        </div>
      )}
    </div>
  );
}

function UsageList({
  usages,
  view,
  t,
  locale,
  label,
}: {
  readonly usages: readonly StorageUsage[];
  readonly view: FileStorageView;
  readonly t: Translate;
  readonly locale: string;
  readonly label: string;
}): ReactElement {
  return (
    <div className={tableFrame}>
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            <TableHead>{t('storage.columns.feature')}</TableHead>
            <TableHead>{t('storage.columns.collection')}</TableHead>
            <TableHead>{t('storage.columns.disk')}</TableHead>
            <TableHead>{t('storage.columns.download')}</TableHead>
            <TableHead className='text-right'>
              {t('storage.columns.files')}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {usages.map((usage) => (
            <TableRow key={usage.id} data-usage={usage.id}>
              <TableCell>
                <div className='max-w-72 truncate' title={usageTitle(usage, t)}>
                  {usageTitle(usage, t)}
                </div>
                <div className='text-xs text-muted-foreground'>
                  {usage.plugin
                    ? t('storage.plugin', { plugin: pluginName(usage.plugin) })
                    : t('storage.application')}
                </div>
              </TableCell>
              <TableCell className='font-mono text-xs'>
                {usage.collection}
              </TableCell>
              <TableCell>{usageDiskText(usage, view, t)}</TableCell>
              <TableCell>
                <StatusBadge
                  tone={usage.download === 'public' ? 'warning' : 'success'}
                >
                  {t(`storage.download.${usage.download}`)}
                </StatusBadge>
              </TableCell>
              <TableCell className='text-right tabular-nums'>
                {usage.stats ? (
                  t('storage.filesValue', {
                    count: usage.stats.files,
                    files: formatCount(usage.stats.files, locale),
                    size: formatBytes(usage.stats.bytes, locale),
                  })
                ) : (
                  <span className='text-muted-foreground'>
                    {t('storage.filesUnavailable')}
                  </span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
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
  ...props
}: {
  readonly name: string;
  readonly view: FileStorageView;
  readonly check: RunCheck;
  readonly t: Translate;
  readonly locale: string;
} & FileStorageReloadProps): ReactElement {
  const { t } = props;
  const disk = props.view.disks.find((item) => item.name === name);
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
  // Keyed by the disk's name, so switching disks starts over: no check, message or opened section carries over.
  return <DiskDetail key={disk.name} disk={disk} {...props} />;
}

function DiskDetail({
  disk,
  view,
  check,
  t,
  locale,
  onReload,
  reloading,
  reloadError,
}: {
  readonly disk: StorageDisk;
  readonly view: FileStorageView;
  readonly check: RunCheck;
  readonly t: Translate;
  readonly locale: string;
} & FileStorageReloadProps): ReactElement {
  const usages = view.usages.filter((usage) => usage.disk === disk.name);
  const diskCheck = useDiskCheck(disk, check, t);
  return (
    <div className='space-y-6'>
      <div className='space-y-2'>
        <BackToList t={t} />
        <PageHeader
          title={
            <span className='flex flex-wrap items-center gap-2 wrap-anywhere'>
              {disk.name}
              <span className='flex flex-wrap items-center gap-2 tracking-normal'>
                {disk.isDefault && <DefaultBadge t={t} />}
                <DiskStatusBadge
                  disk={disk}
                  running={diskCheck.running}
                  t={t}
                />
              </span>
            </span>
          }
          description={`${t(`storage.drivers.${disk.driver}`)} · ${
            disk.isDefault
              ? t('storage.defaultSubtitle')
              : t('storage.notDefaultSubtitle')
          }`}
          actions={
            view.canCheck || onReload ? (
              <>
                {view.canCheck && (
                  <CheckButton
                    label={t('storage.check.run')}
                    busy={diskCheck.running}
                    onCheck={diskCheck.run}
                  />
                )}
                {onReload && (
                  <FileStorageRefreshButton
                    onReload={onReload}
                    reloading={reloading}
                    t={t}
                  />
                )}
              </>
            ) : undefined
          }
        />
      </div>
      <RefreshError error={reloadError} t={t} />
      <DiskConfiguration disk={disk} t={t} locale={locale} />
      <CheckPanel disk={disk} state={diskCheck} t={t} locale={locale} />
      <section className='space-y-3' aria-label={t('storage.usedBy')}>
        <div className='flex flex-wrap items-baseline gap-x-2'>
          <h2 className='font-heading text-base font-medium'>
            {t('storage.usedBy')}
          </h2>
          <span className='text-sm text-muted-foreground'>
            {t('storage.usageCount', { count: usages.length })}
          </span>
        </div>
        {usages.length === 0 ? (
          <p className='text-sm text-muted-foreground'>
            {t('storage.noUsagesOnDisk')}
          </p>
        ) : (
          <UsageList
            label={t('storage.usedBy')}
            usages={usages}
            view={view}
            t={t}
            locale={locale}
          />
        )}
      </section>
    </div>
  );
}

/** The disk's settings, each with where its value comes from, and how to change them. */
function DiskConfiguration({
  disk,
  t,
  locale,
}: {
  readonly disk: StorageDisk;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  const { sources } = disk;
  const items: [label: string, value: string, source: SettingSource][] = [
    [
      'driver',
      `${t(`storage.drivers.${disk.driver}`)} (\`${disk.driver}\`)`,
      sources.driver,
    ],
    ['location', locationText(disk, t, asCode), sources.location],
    [
      'visibility',
      disk.visibility
        ? t(`storage.visibility.${disk.visibility}Long`)
        : t('storage.visibility.unknown'),
      sources.visibility,
    ],
    [
      'maxFileSize',
      formatMegabytes(disk.maxFileSizeMb, locale),
      sources.maxFileSizeMb,
    ],
    ['urls', t(`storage.urls.${disk.urls}`), sources.urls],
  ];
  return (
    <Collapsible render={<Card />}>
      <CardHeader className='items-center border-b'>
        <CardTitle>
          <h2>{t('storage.configuration')}</h2>
        </CardTitle>
        <CardAction className='row-span-1 self-center'>
          <CollapsibleTrigger
            render={
              <Button variant='ghost' size='sm' className='group/how-to' />
            }
          >
            <CodeXml aria-hidden='true' />
            {t('storage.howToChange')}
            <ChevronDown
              aria-hidden='true'
              className='transition-transform group-aria-expanded/how-to:rotate-180 motion-reduce:transition-none'
            />
          </CollapsibleTrigger>
        </CardAction>
      </CardHeader>
      <CardContent className='@container'>
        <dl className='grid gap-x-6 gap-y-4 @xl:grid-cols-2 @4xl:grid-cols-3'>
          {items.map(([key, value, source]) => (
            <div key={key} className='min-w-0 space-y-1'>
              <dt className='flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
                {t(`storage.settings.${key}`)}
                <StatusBadge>{t(`storage.sources.${source}`)}</StatusBadge>
              </dt>
              <dd className='wrap-anywhere'>
                <CodeText text={value} plain />
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CollapsibleContent>
        <CardContent className='space-y-3 border-t pt-(--card-spacing)'>
          <p className='text-muted-foreground'>
            <CodeText
              text={t('storage.howToChangeIntro', { disk: disk.name })}
            />
          </p>
          <ConfigSnippet text={configSnippet(disk, t)} t={t} />
          <p className='text-xs text-muted-foreground'>
            <CodeText text={t('storage.howToChangeNote')} />
          </p>
        </CardContent>
      </CollapsibleContent>
    </Collapsible>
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
    <div className='relative'>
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

interface DiskCheck {
  readonly running: boolean;
  /** The latest check could not be run at all. */
  readonly failed: boolean;
  readonly announcement: string;
  /** The answer of the latest check run here and how long it took, from the request to its answer. */
  readonly timed: { readonly checkedAt: string; readonly ms: number } | null;
  readonly run: () => void;
}

/** One disk's check, started from its details. An answer arriving after they left the page is dropped. */
function useDiskCheck(
  disk: StorageDisk,
  check: RunCheck,
  t: Translate,
): DiskCheck {
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [timed, setTimed] = useState<DiskCheck['timed']>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const run = () => {
    setRunning(true);
    setFailed(false);
    setAnnouncement('');
    const started = performance.now();
    check(disk.name).then(
      (answer) => {
        if (!mounted.current) return;
        setRunning(false);
        setTimed({
          checkedAt: answer.checkedAt,
          ms: performance.now() - started,
        });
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
  return { running, failed, announcement, timed, run };
}

/** What the latest check found, step by step; a short notice while the disk has not been checked. */
function CheckPanel({
  disk,
  state,
  t,
  locale,
}: {
  readonly disk: StorageDisk;
  readonly state: DiskCheck;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  // The page's data holds the latest check: a check's answer replaces it there.
  const result = disk.lastCheck;
  const { timed } = state;
  return (
    <section aria-label={t('storage.check.title')} className='space-y-3'>
      {state.failed && (
        <Alert variant='destructive'>
          <CircleAlert aria-hidden='true' />
          <AlertDescription>{t('storage.check.failed')}</AlertDescription>
        </Alert>
      )}
      <p role='status' className='sr-only'>
        {state.announcement}
      </p>
      {result ? (
        <Card>
          <CardHeader className='items-center'>
            <CardTitle>
              <h2>{t('storage.check.title')}</h2>
            </CardTitle>
            <CardAction className='row-span-1 self-center text-xs text-muted-foreground'>
              {checkedAgo(result, t, locale)}
              {timed?.checkedAt === result.checkedAt &&
                ` · ${formatDuration(timed.ms, locale)}`}
            </CardAction>
          </CardHeader>
          <CardContent className='@container space-y-4'>
            <ol className='grid gap-x-6 gap-y-3 @xl:grid-cols-2 @4xl:grid-cols-4'>
              {result.steps.map((step) => (
                <li key={step.step} className='flex min-w-0 items-start gap-2'>
                  <StepIcon status={step.status} t={t} />
                  <div className='min-w-0'>
                    <div>{t(`storage.check.steps.${step.step}`)}</div>
                    <div
                      className={`text-xs wrap-anywhere ${step.status === 'failed' ? 'text-destructive' : 'text-muted-foreground'}`}
                    >
                      {stepDetail(step, disk, t, locale)}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <p className='text-xs text-muted-foreground'>
              <CodeText text={t('storage.check.scope')} />
            </p>
          </CardContent>
        </Card>
      ) : (
        <Alert role='note'>
          <ShieldCheck aria-hidden='true' className='text-muted-foreground' />
          <AlertTitle>
            {t(state.running ? 'storage.check.running' : 'storage.check.never')}
          </AlertTitle>
          <AlertDescription className='text-xs'>
            <CodeText text={t('storage.check.scope')} />
          </AlertDescription>
        </Alert>
      )}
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

/** Renders `code` spans written in backticks inside a translated sentence; `plain` leaves out their ground. */
function CodeText({
  text,
  plain = false,
}: {
  readonly text: string;
  readonly plain?: boolean;
}): ReactElement {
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
          <code
            key={start}
            className={`${plain ? 'font-mono' : codeClass} wrap-anywhere`}
          >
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
/** Marks an identifier for `CodeText`. */
function asCode(text: string): string {
  return `\`${text}\``;
}

function locationText(
  disk: StorageDisk,
  t: Translate,
  mark: (identifier: string) => string = (identifier) => identifier,
): string {
  const { location } = disk;
  if (disk.driver === 'fs') {
    if (location.outsideApp) return t('storage.location.outsideApp');
    return location.path
      ? t('storage.location.inApp', { path: mark(location.path) })
      : t('storage.problems.LOCATION_MISSING');
  }
  if (disk.driver === 'custom') return t('storage.location.unknown');
  return [
    location.bucket
      ? mark(location.bucket)
      : t('storage.location.bucketMissing'),
    location.region && mark(location.region),
    location.endpointHost &&
      t(
        disk.driver === 'oss'
          ? 'storage.location.domain'
          : 'storage.location.endpoint',
        { host: mark(location.endpointHost) },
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
