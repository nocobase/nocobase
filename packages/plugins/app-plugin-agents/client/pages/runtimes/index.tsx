/**
 * Route `/runtimes`: the machines agents on machines run on. From the top: the header with "Add runtime", four stat
 * cards (online, running, queued, idle slots), an alert for each paused runtime and for an offline one while
 * conversations queue, a toolbar (tabs by whom a runtime runs work for, a search), the table and the revoked runtimes
 * folded below it. A row opens the runtime's sheet (`runner-sheet.tsx`), which holds its settings; the row's menu
 * pauses or resumes it and revokes it, or deletes it once revoked. "Add runtime" opens the child route `connect`
 * (`connect.tsx`).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronRightIcon,
  ClockIcon,
  LoaderIcon,
  MonitorIcon,
  MoreHorizontalIcon,
  PauseIcon,
  PlusIcon,
  SearchIcon,
  ServerIcon,
  TriangleAlertIcon,
  ZapIcon,
} from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Link, Outlet } from 'react-router';

import type { RunnerListItem } from '../../../shared/runners.js';
import { agentsKeys } from '../../api/keys.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../../components/ag-states.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import { Button } from '../../components/ui/button.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useFormatters } from '../../lib/format.js';
import {
  activeOf,
  inRuntimeTab,
  matchesRuntime,
  osName,
  RUNTIME_TABS,
  runtimeStats,
  sortRuntimes,
  strandedQueue,
  type RuntimeTab,
} from './model.js';
import { RunnerSheet } from './runner-sheet.js';
import {
  RuntimeQuotaCell,
  RuntimeStateTag,
  RuntimeToolsCell,
  RuntimeVersionCell,
} from './runtime-cells.js';
import { WorkspaceDiskTag } from './workspace-diagnostics.js';

interface Confirming {
  readonly kind: 'revoke' | 'delete';
  readonly runner: RunnerListItem;
}

/** The conversations queued for any runtime the viewer can see, counted for the stat card. */
const QUEUED_KEY = ['agents', 'runs', 'queued-runtimes'] as const;

export default function RuntimesPage(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [openId, setOpenId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('runtime'),
  );
  const [confirming, setConfirming] = useState<Confirming | null>(null);
  const [tab, setTab] = useState<RuntimeTab>('all');
  const [q, setQ] = useState('');

  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
  });
  const queued = useQuery({
    queryKey: QUEUED_KEY,
    queryFn: async () =>
      (await api.runs({ status: 'queued', pageSize: 100 }))
        .filter((run) => run.agentType === 'runner')
        .map((run) => run.tool),
  });
  const settled = (): void => {
    void queryClient.invalidateQueries({ queryKey: agentsKeys.runners });
    void queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
  };
  const revoke = useMutation({
    mutationFn: (runner: RunnerListItem) => api.revokeRunner(runner.id),
    onSuccess: (runner) =>
      notify.success(t('runtimes.revoke.done', { name: runner.name })),
    onError: (error) => notify.error(error),
    onSettled: settled,
  });
  const remove = useMutation({
    mutationFn: async (runner: RunnerListItem) => {
      await api.deleteRunner(runner.id);
      return runner;
    },
    onSuccess: (runner) =>
      notify.success(t('runtimes.delete.done', { name: runner.name })),
    onError: (error) => notify.error(error),
    onSettled: settled,
  });
  const pause = useMutation({
    mutationFn: (input: { runner: RunnerListItem; paused: boolean }) =>
      api.updateRunner(input.runner.id, { paused: input.paused }),
    onSuccess: (saved, input) =>
      notify.success(
        t(
          input.paused
            ? 'runtimesPage.pause.paused'
            : 'runtimesPage.pause.resumed',
          {
            name: saved.name,
          },
        ),
      ),
    onError: (error) => notify.error(error),
    onSettled: (_saved, _error, input) => {
      settled();
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.runner(input.runner.id),
      });
    },
  });

  const addButton = (
    <Button
      nativeButton={false}
      className='max-sm:w-full'
      render={<Link to='connect' />}
    >
      <PlusIcon data-icon='inline-start' />
      {t('runtimes.add')}
    </Button>
  );

  let content: ReactElement;
  if (runners.isError && !runners.data)
    content = (
      <AgLoadError
        title={t('runtimes.loadFailed')}
        error={runners.error}
        onRetry={() => void runners.refetch()}
      />
    );
  else if (!runners.data) content = <AgListSkeleton />;
  else if (runners.data.length === 0)
    content = (
      <AgEmpty
        icon={<MonitorIcon />}
        title={t('runtimes.emptyTitle')}
        description={t('runtimes.emptyDescription')}
        action={addButton}
      />
    );
  else {
    const current = sortRuntimes(
      runners.data.filter((runner) => runner.status !== 'revoked'),
    );
    const revoked = runners.data.filter(
      (runner) => runner.status === 'revoked',
    );
    const shown = current.filter(
      (runner) =>
        inRuntimeTab(runner, tab) &&
        matchesRuntime(runner, (tool) => t(`tools.${tool}`), q),
    );
    const table = (list: readonly RunnerListItem[]) => (
      <RunnerTable
        runners={list}
        onOpen={(runner) => setOpenId(runner.id)}
        onPause={(runner, paused) => pause.mutate({ runner, paused })}
        onRevoke={(runner) => setConfirming({ kind: 'revoke', runner })}
        onDelete={(runner) => setConfirming({ kind: 'delete', runner })}
      />
    );
    content = (
      <div className='space-y-4'>
        <StatCards runners={runners.data} queued={queued.data} />
        <RuntimeAlerts
          runners={current}
          queued={queued.data ?? []}
          onOpen={(runner) => setOpenId(runner.id)}
        />
        <div className='flex flex-wrap items-center gap-2'>
          <Tabs
            value={tab}
            onValueChange={(value) => {
              const next = RUNTIME_TABS.find((item) => item === value);
              if (next) setTab(next);
            }}
            className='max-sm:w-full'
          >
            <TabsList
              aria-label={t('runtimesPage.tabs.label')}
              className='max-sm:w-full'
            >
              {RUNTIME_TABS.map((value) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  data-testid={`runtimes-tab-${value}`}
                >
                  {t(`runtimesPage.tabs.${value}`)}
                  <span className='text-xs text-muted-foreground tabular-nums'>
                    {
                      current.filter((runner) => inRuntimeTab(runner, value))
                        .length
                    }
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <InputGroup className='w-full sm:w-60'>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder={t('runtimesPage.search')}
              aria-label={t('runtimesPage.search')}
            />
          </InputGroup>
        </div>
        {current.length === 0 ? (
          <p className='text-sm text-muted-foreground'>
            {t('runtimes.noneConnected')}
          </p>
        ) : shown.length === 0 ? (
          <div className='rounded-lg border bg-card'>
            <AgEmpty icon={<MonitorIcon />} title={t('runtimesPage.noMatch')} />
          </div>
        ) : (
          table(shown)
        )}
        {revoked.length > 0 ? (
          <Collapsible>
            <CollapsibleTrigger
              render={
                <Button
                  variant='ghost'
                  size='sm'
                  className='group/fold -ml-2 gap-1.5 px-2 text-muted-foreground'
                />
              }
            >
              <ChevronRightIcon
                data-icon='inline-start'
                className='transition-transform group-data-panel-open/fold:rotate-90'
              />
              {t('runtimesPage.revoked', { count: revoked.length })}
            </CollapsibleTrigger>
            <CollapsibleContent className='pt-3'>
              {table(revoked)}
            </CollapsibleContent>
          </Collapsible>
        ) : null}
      </div>
    );
  }

  const target = confirming?.runner;
  const opened = runners.data?.find((runner) => runner.id === openId) ?? null;
  return (
    <PageContainer>
      <PageHeader
        title={t('runtimes.title')}
        description={t('runtimesPage.description')}
        actions={runners.data && runners.data.length > 0 ? addButton : null}
      />
      {content}
      <RunnerSheet
        runner={opened}
        onClose={() => setOpenId(null)}
        onRevoke={(runner) => setConfirming({ kind: 'revoke', runner })}
      />
      <AlertDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirming
                ? t(`runtimes.${confirming.kind}.title`, {
                    name: target?.name ?? '',
                  })
                : null}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirming ? t(`runtimes.${confirming.kind}.description`) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              onClick={() => {
                if (confirming?.kind === 'revoke')
                  revoke.mutate(confirming.runner);
                else if (confirming?.kind === 'delete') {
                  remove.mutate(confirming.runner);
                  if (openId === confirming.runner.id) setOpenId(null);
                }
                setConfirming(null);
              }}
            >
              {confirming ? t(`runtimes.${confirming.kind}.confirm`) : null}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Outlet />
    </PageContainer>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  testId,
}: {
  readonly icon: ReactNode;
  readonly label: string;
  readonly value: ReactNode;
  readonly hint: string;
  readonly testId: string;
}): ReactElement {
  return (
    <div
      className='min-w-0 rounded-xl border bg-card p-4 shadow-xs'
      data-testid={testId}
    >
      <div className='flex items-center gap-1.5 text-sm text-muted-foreground [&_svg]:size-3.5'>
        {icon}
        {label}
      </div>
      <div className='mt-1 text-2xl font-semibold tabular-nums'>{value}</div>
      <div className='mt-1 truncate text-xs text-muted-foreground' title={hint}>
        {hint}
      </div>
    </div>
  );
}

function StatCards({
  runners,
  queued,
}: {
  readonly runners: readonly RunnerListItem[];
  readonly queued: readonly (string | null)[] | undefined;
}): ReactElement {
  const { t } = useTranslation();
  const format = useFormatters();
  const stats = runtimeStats(runners);
  const stranded = queued ? strandedQueue(runners, queued) : null;
  const [firstOffline] = stats.offline;
  const [onlyRunning] = stats.runningOn;
  return (
    <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
      <StatCard
        testId='runtimes-stat-online'
        icon={<ServerIcon />}
        label={t('runtimesPage.stats.online')}
        value={`${stats.online} / ${stats.total}`}
        hint={
          stats.offline.length === 1 && firstOffline
            ? t('runtimesPage.stats.offlineOne', {
                name: firstOffline.name,
                time: format.relative(firstOffline.lastSeenAt),
              })
            : stats.offline.length > 1
              ? t('runtimesPage.stats.offlineMany', {
                  count: stats.offline.length,
                })
              : t('runtimesPage.stats.offlineMany', { count: 0 })
        }
      />
      <StatCard
        testId='runtimes-stat-running'
        icon={<LoaderIcon />}
        label={t('runtimesPage.stats.running')}
        value={stats.running}
        hint={
          stats.runningOn.length === 1 && onlyRunning
            ? t('runtimesPage.stats.runningOn', { name: onlyRunning.name })
            : stats.runningOn.length > 1
              ? t('runtimesPage.stats.runningSpread', {
                  count: stats.runningOn.length,
                })
              : t('runtimesPage.stats.runningNone')
        }
      />
      <StatCard
        testId='runtimes-stat-queued'
        icon={<ClockIcon />}
        label={t('runtimesPage.stats.queued')}
        value={queued ? queued.length : '—'}
        hint={
          stranded
            ? t('runtimesPage.stats.queuedFor', {
                tool: t(`tools.${stranded.tool}`),
                name: stranded.runner.name,
              })
            : queued && queued.length > 0
              ? t('runtimesPage.stats.queuedHint')
              : t('runtimesPage.stats.queuedNone')
        }
      />
      <StatCard
        testId='runtimes-stat-idle'
        icon={<ZapIcon />}
        label={t('runtimesPage.stats.idle')}
        value={stats.idle}
        hint={t('runtimesPage.stats.idleHint', { slots: stats.slots })}
      />
    </div>
  );
}

/** One alert per paused runtime, and one for the offline runtimes while conversations queue. */
function RuntimeAlerts({
  runners,
  queued,
  onOpen,
}: {
  readonly runners: readonly RunnerListItem[];
  readonly queued: readonly (string | null)[];
  readonly onOpen: (runner: RunnerListItem) => void;
}): ReactElement | null {
  const { t } = useTranslation();
  const paused = runners.filter((runner) => runner.paused);
  const stranded = strandedQueue(runners, queued);
  const [firstOffline] = runtimeStats(runners).offline;
  const offline = stranded?.runner ?? firstOffline;
  const toolName = stranded ? t(`tools.${stranded.tool}`) : '';
  if (paused.length === 0 && !(offline && queued.length > 0)) return null;
  return (
    <div className='space-y-3'>
      {paused.map((runner) => {
        const active = activeOf(runner);
        return (
          <Alert key={runner.id} data-testid={`runtime-paused-${runner.id}`}>
            <PauseIcon />
            <AlertTitle>
              {t('runtimesPage.pausedAlert.title', { name: runner.name })}
            </AlertTitle>
            <AlertDescription>
              {active > 0
                ? t('runtimesPage.pausedAlert.description', { count: active })
                : t('runtimesPage.pausedAlert.descriptionIdle')}
            </AlertDescription>
          </Alert>
        );
      })}
      {offline && queued.length > 0 ? (
        <Alert
          className='border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
          data-testid='runtimes-offline-alert'
        >
          <TriangleAlertIcon />
          <AlertTitle>
            {stranded
              ? t('runtimesPage.offlineAlert.toolTitle', {
                  name: offline.name,
                  tool: toolName,
                  count: queued.length,
                })
              : t('runtimesPage.offlineAlert.title', {
                  name: offline.name,
                  count: queued.length,
                })}
          </AlertTitle>
          <AlertDescription className='text-amber-800 dark:text-amber-300'>
            <p>
              {stranded
                ? t('runtimesPage.offlineAlert.toolDescription', {
                    name: offline.name,
                    tool: toolName,
                  })
                : t('runtimesPage.offlineAlert.description')}
              <Button
                variant='link'
                size='sm'
                className='ml-1 h-auto p-0 align-baseline'
                onClick={() => onOpen(offline)}
              >
                {t('runtimesPage.offlineAlert.view', { name: offline.name })}
              </Button>
            </p>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}

function RunnerTable({
  runners,
  onOpen,
  onPause,
  onRevoke,
  onDelete,
}: {
  readonly runners: readonly RunnerListItem[];
  readonly onOpen: (runner: RunnerListItem) => void;
  readonly onPause: (runner: RunnerListItem, paused: boolean) => void;
  readonly onRevoke: (runner: RunnerListItem) => void;
  readonly onDelete: (runner: RunnerListItem) => void;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <div className='overflow-hidden rounded-lg border bg-card'>
      <Table aria-label={t('runtimes.title')}>
        <TableHeader className='bg-muted/50 max-sm:hidden'>
          <TableRow>
            <TableHead className='w-[28%]'>
              {t('runtimesPage.columns.runtime')}
            </TableHead>
            <TableHead>{t('runtimesPage.columns.status')}</TableHead>
            <TableHead>{t('runtimesPage.columns.tools')}</TableHead>
            <TableHead className='hidden lg:table-cell'>
              {t('runtimesPage.columns.quota')}
            </TableHead>
            <TableHead className='hidden md:table-cell'>
              {t('runtimesPage.columns.version')}
            </TableHead>
            <TableHead className='w-12' />
          </TableRow>
        </TableHeader>
        <TableBody>
          {runners.map((runner) => (
            <RunnerRow
              key={runner.id}
              runner={runner}
              onOpen={() => onOpen(runner)}
              onPause={(paused) => onPause(runner, paused)}
              onRevoke={() => onRevoke(runner)}
              onDelete={() => onDelete(runner)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function RunnerRow({
  runner,
  onOpen,
  onPause,
  onRevoke,
  onDelete,
}: {
  readonly runner: RunnerListItem;
  readonly onOpen: () => void;
  readonly onPause: (paused: boolean) => void;
  readonly onRevoke: () => void;
  readonly onDelete: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const muted = runner.status === 'offline' || runner.status === 'revoked';
  const purpose = [
    `${osName(runner.os)} ${runner.arch}`,
    runner.trust === 'team'
      ? t('runtimesPage.shared')
      : t('runtimesPage.personal'),
    runner.trust === 'ownerOnly' ? runner.ownerName : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <TableRow
      data-testid={`runner-${runner.id}`}
      aria-label={runner.name}
      className='cursor-pointer max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto_auto] max-sm:items-start max-sm:py-1'
      onClick={onOpen}
    >
      <TableCell className='max-sm:order-1 max-sm:pb-0'>
        <div className='flex min-w-0 items-center gap-3'>
          <span
            aria-hidden='true'
            className='inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground'
          >
            <MonitorIcon
              className={muted ? 'size-4 text-muted-foreground' : 'size-4'}
            />
          </span>
          <div className='min-w-0 leading-tight'>
            <button
              type='button'
              className={
                muted
                  ? 'block max-w-full cursor-pointer truncate text-left font-medium text-muted-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
                  : 'block max-w-full cursor-pointer truncate text-left font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
              }
              onClick={(event) => {
                event.stopPropagation();
                onOpen();
              }}
            >
              {runner.name}
            </button>
            <div className='truncate text-xs text-muted-foreground'>
              {purpose}
            </div>
            <WorkspaceDiskTag runner={runner} />
          </div>
        </div>
      </TableCell>
      <TableCell className='max-sm:order-2 max-sm:pb-0'>
        <RuntimeStateTag runner={runner} />
      </TableCell>
      <TableCell className='whitespace-normal max-sm:order-4 max-sm:col-span-full max-sm:pl-13'>
        <RuntimeToolsCell runner={runner} />
      </TableCell>
      <TableCell className='hidden lg:table-cell'>
        <RuntimeQuotaCell runner={runner} />
      </TableCell>
      <TableCell
        className='hidden md:table-cell'
        onClick={(event) => event.stopPropagation()}
      >
        <RuntimeVersionCell runner={runner} />
      </TableCell>
      <TableCell
        className='max-sm:order-3 max-sm:pb-0'
        onClick={(event) => event.stopPropagation()}
      >
        {runner.canRevoke || runner.canManage ? (
          <RunnerActions
            runner={runner}
            onOpen={onOpen}
            onPause={onPause}
            onRevoke={onRevoke}
            onDelete={onDelete}
          />
        ) : null}
      </TableCell>
    </TableRow>
  );
}

function RunnerActions({
  runner,
  onOpen,
  onPause,
  onRevoke,
  onDelete,
}: {
  readonly runner: RunnerListItem;
  readonly onOpen: () => void;
  readonly onPause: (paused: boolean) => void;
  readonly onRevoke: () => void;
  readonly onDelete: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const revoked = runner.status === 'revoked';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={t('runtimes.actionsFor', { name: runner.name })}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-auto min-w-40'>
        <DropdownMenuItem onClick={onOpen}>
          {t('runtimesPage.menu.open')}
        </DropdownMenuItem>
        {!revoked && runner.canManage ? (
          <DropdownMenuItem onClick={() => onPause(!runner.paused)}>
            {runner.paused
              ? t('runtimesPage.menu.resume')
              : t('runtimesPage.menu.pause')}
          </DropdownMenuItem>
        ) : null}
        {runner.canRevoke ? (
          <>
            <DropdownMenuSeparator />
            {revoked ? (
              <DropdownMenuItem variant='destructive' onClick={onDelete}>
                {t('runtimesPage.menu.delete')}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem variant='destructive' onClick={onRevoke}>
                {t('runtimesPage.menu.revoke')}
              </DropdownMenuItem>
            )}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
