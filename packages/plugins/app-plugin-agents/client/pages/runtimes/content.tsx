/**
 * Route `/runtimes`: the runtimes that run agents (a runner on a server, a VM or someone's own device). The list is an
 * overview, one row per runtime: its name with its system, its state with the slots it uses, its coding tools by
 * whether each is signed in and its quota, whether it is personal or shared with all users, whether its runner is the
 * latest version or upgradable, and when it was last seen. Clicking a row, or "Edit" in its menu, opens the runtime's sheet
 * (`runner-sheet.tsx`), which holds every setting; the menu also revokes it, or deletes it once revoked. Revoked
 * runtimes sit folded below until deleted. The list is read whole, then searched (name, machine, owner), filtered by
 * state, sharing and coding tool, and paged in the browser. The open runtime is the `?runtime=` parameter, so the
 * browser's back and forward open and close its sheet and a link opens it directly.
 *
 * Mirrors NocoProject's runtimes page (`nocoproject/client/pages/np/runtimes/index.tsx`): a runner is now both the
 * runtime and its key.
 */
import {
  ApiClientError,
  ListEmpty,
  ListError,
  ListNoResults,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AgentTool } from '@nocobase/agent-protocol';
import {
  ChevronRightIcon,
  MonitorIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, Outlet, useSearchParams } from 'react-router';

import { WorkspaceDiskTag } from './workspace-diagnostics.js';
import type { RunnerListItem } from '../../../shared/runners.js';
import { agentsKeys } from '../../api/keys.js';
import { AgListSkeleton } from '../../components/ag-states.js';
import { AgTag } from '../../components/ag-tag.js';
import { ListPagination } from '../../components/list-pagination.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import { useClientPage } from '../../hooks/use-client-page.js';
import { useIsPhone } from '../../hooks/use-is-phone.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Spinner } from '../../components/ui/spinner.js';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useFormatters } from '../../lib/format.js';
import {
  RunnerStatusCell,
  RunnerToolsCell,
  RunnerVersionCell,
} from './runner-cells.js';
import { RunnerSheet } from './runner-sheet.js';

interface Confirming {
  readonly kind: 'revoke' | 'delete';
  readonly runner: RunnerListItem;
}

const ALL = '__all';
const PHONE_ICON =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';
const STATUS_FILTERS = ['online', 'offline', 'upgrade_required'] as const;
const TRUST_FILTERS = ['team', 'ownerOnly'] as const;

/** The coding tools a runtime has: those it reports and those chosen for it. */
function toolsOf(runner: RunnerListItem): readonly AgentTool[] {
  return [
    ...new Set([
      ...runner.tools.map((tool) => tool.kind),
      ...(runner.enabledTools ?? []),
    ]),
  ];
}

import type { PageLayoutComponent } from '../page-layout.js';
import { RefreshButton } from '../../components/refresh-button.js';

/** Load and manage the runtimes displayed in the route layout. */
export function RuntimesContent({
  layout: Layout,
}: {
  readonly layout: PageLayoutComponent;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const openId = params.get('runtime');
  // Opening and closing a sheet are entries in the browser's history, so back closes it and forward opens it again.
  const setOpenId = (id: string | null): void => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set('runtime', id);
      else next.delete('runtime');
      return next;
    });
  };
  const [confirming, setConfirming] = useState<Confirming | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [trustFilter, setTrustFilter] = useState<string>(ALL);
  const [toolFilter, setToolFilter] = useState<string>(ALL);

  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
  });
  // A retry of a failed first load clears the query's error while it runs; keep showing the failure until it settles.
  const [retriedError, setRetriedError] = useState<unknown>();
  const loadError = runners.data ? null : (runners.error ?? retriedError);
  const loadStatus =
    loadError instanceof ApiClientError ? loadError.status : undefined;
  const retryLoad = async (): Promise<void> => {
    setRetriedError(runners.error);
    await runners.refetch();
    setRetriedError(undefined);
  };
  const settled = (): void => {
    void queryClient.invalidateQueries({ queryKey: agentsKeys.runners });
    void queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
  };
  const revoke = useMutation({
    mutationFn: (runner: RunnerListItem) => api.revokeRunner(runner.id),
    onSuccess: (runner) => {
      setConfirming(null);
      notify.success(t('runtimes.revoke.done', { name: runner.name }));
    },
    onError: (error) => notify.error(error),
    onSettled: settled,
  });
  const remove = useMutation({
    mutationFn: async (runner: RunnerListItem) => {
      await api.deleteRunner(runner.id);
      return runner;
    },
    onSuccess: (runner) => {
      setConfirming(null);
      if (openId === runner.id) setOpenId(null);
      notify.success(t('runtimes.delete.done', { name: runner.name }));
    },
    onError: (error) => notify.error(error),
    onSettled: settled,
  });
  const isPhone = useIsPhone();
  const confirmPending = revoke.isPending || remove.isPending;
  const needle = search.trim().toLowerCase();
  const filterCount =
    (statusFilter !== ALL ? 1 : 0) +
    (trustFilter !== ALL ? 1 : 0) +
    (toolFilter !== ALL ? 1 : 0);
  const filtered =
    needle !== '' ||
    statusFilter !== ALL ||
    trustFilter !== ALL ||
    toolFilter !== ALL;
  const matches = (runner: RunnerListItem): boolean =>
    (statusFilter === ALL || runner.status === statusFilter) &&
    (trustFilter === ALL || runner.trust === trustFilter) &&
    (toolFilter === ALL || toolsOf(runner).includes(toolFilter as AgentTool)) &&
    (!needle ||
      [runner.name, runner.hostname, runner.os, runner.ownerName ?? '']
        .join('\n')
        .toLowerCase()
        .includes(needle));
  const all = runners.data ?? [];
  const current = all.filter(
    (runner) => runner.status !== 'revoked' && matches(runner),
  );
  const revoked = all.filter(
    (runner) => runner.status === 'revoked' && matches(runner),
  );
  const page = useClientPage(
    current,
    [needle, statusFilter, trustFilter, toolFilter].join('\u0000'),
  );
  const toolItems = [
    { value: ALL, label: t('runtimes.filters.allTools') },
    ...[...new Set(all.flatMap(toolsOf))].sort().map((tool) => ({
      value: tool,
      label: t(`tools.${tool}`, { defaultValue: tool }),
    })),
  ];
  const statusItems = [
    { value: ALL, label: t('runtimes.filters.allStatuses') },
    ...STATUS_FILTERS.map((status) => ({
      value: status,
      label: t(`runtimes.status.${status}`),
    })),
  ];
  const trustItems = [
    { value: ALL, label: t('runtimes.filters.allSharing') },
    ...TRUST_FILTERS.map((trust) => ({
      value: trust,
      label: t(`runtimes.trust.${trust}`),
    })),
  ];
  const clearFilters = (): void => {
    setSearch('');
    setStatusFilter(ALL);
    setTrustFilter(ALL);
    setToolFilter(ALL);
  };

  let content: ReactElement;
  if (loadError)
    content = (
      <ListError
        title={t('runtimes.loadFailed')}
        description={t(
          loadStatus === 403
            ? 'common.forbidden'
            : loadStatus === 404
              ? 'common.notFound'
              : 'common.requestFailed',
        )}
        // Retrying cannot fix a refusal.
        onRetry={loadStatus === 403 ? undefined : () => void retryLoad()}
        retrying={runners.isFetching}
      />
    );
  else if (!runners.data) content = <AgListSkeleton />;
  else if (runners.data.length === 0)
    content = (
      <ListEmpty
        icon={<MonitorIcon />}
        title={t('runtimes.emptyTitle')}
        description={t('runtimes.emptyDescription')}
      />
    );
  else {
    const table = (list: readonly RunnerListItem[]) => (
      <RunnerTable
        runners={list}
        onOpen={(runner) => setOpenId(runner.id)}
        onRevoke={(runner) => setConfirming({ kind: 'revoke', runner })}
        onDelete={(runner) => setConfirming({ kind: 'delete', runner })}
      />
    );
    const filter = (
      label: string,
      testId: string,
      items: readonly { readonly value: string; readonly label: string }[],
      value: string,
      onChange: (value: string) => void,
      triggerClass = 'h-9 min-w-0 flex-1 sm:w-fit sm:max-w-64 sm:min-w-40 sm:flex-none',
    ) => (
      <Select
        items={items}
        value={value}
        onValueChange={(next: string | null) => onChange(next ?? ALL)}
      >
        <SelectTrigger
          className={triggerClass}
          aria-label={label}
          data-testid={testId}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
    content = (
      <div className='space-y-3'>
        {isPhone ? (
          <div className='flex items-center gap-2'>
            <InputGroup className='h-9 min-w-0 flex-1'>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('runtimes.search')}
                aria-label={t('runtimes.search')}
                data-testid='runtimes-search'
              />
            </InputGroup>
            <MobileFilterSheet
              title={t('common.filters')}
              count={filterCount}
              clearLabel={t('runtimes.filters.clear')}
              onClear={() => {
                setStatusFilter(ALL);
                setTrustFilter(ALL);
                setToolFilter(ALL);
              }}
            >
              <MobileFilterField label={t('runtimes.filters.status')}>
                {filter(
                  t('runtimes.filters.status'),
                  'runtimes-status-filter',
                  statusItems,
                  statusFilter,
                  setStatusFilter,
                  'h-9 w-full',
                )}
              </MobileFilterField>
              <MobileFilterField label={t('runtimes.filters.sharing')}>
                {filter(
                  t('runtimes.filters.sharing'),
                  'runtimes-trust-filter',
                  trustItems,
                  trustFilter,
                  setTrustFilter,
                  'h-9 w-full',
                )}
              </MobileFilterField>
              <MobileFilterField label={t('runtimes.filters.tool')}>
                {filter(
                  t('runtimes.filters.tool'),
                  'runtimes-tool-filter',
                  toolItems,
                  toolFilter,
                  setToolFilter,
                  'h-9 w-full',
                )}
              </MobileFilterField>
            </MobileFilterSheet>
          </div>
        ) : (
          <div className='flex flex-wrap items-center gap-2'>
            <InputGroup className='h-9 w-full sm:w-80'>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('runtimes.search')}
                aria-label={t('runtimes.search')}
                data-testid='runtimes-search'
              />
            </InputGroup>
            {filter(
              t('runtimes.filters.status'),
              'runtimes-status-filter',
              statusItems,
              statusFilter,
              setStatusFilter,
            )}
            {filter(
              t('runtimes.filters.sharing'),
              'runtimes-trust-filter',
              trustItems,
              trustFilter,
              setTrustFilter,
            )}
            {filter(
              t('runtimes.filters.tool'),
              'runtimes-tool-filter',
              toolItems,
              toolFilter,
              setToolFilter,
            )}
          </div>
        )}
        {current.length > 0 ? (
          <>
            {table(page.rows)}
            <ListPagination page={page} label={t('runtimes.title')} />
          </>
        ) : filtered && revoked.length > 0 ? null : filtered ? (
          // Matches only among the revoked runtimes below: those are the result, not "nothing matches".
          <ListNoResults
            description={t('runtimes.noMatch')}
            onClear={clearFilters}
          />
        ) : (
          <p className='text-sm text-muted-foreground'>
            {t('runtimes.noneConnected')}
          </p>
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
              {t('runtimes.revokedList', { count: revoked.length })}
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
    <Layout
      actions={
        <>
          {/* Offered once the list is known, not while it first loads or after that load failed. */}
          {runners.data ? (
            <Button
              className={PHONE_ICON}
              aria-label={t('runtimes.add')}
              nativeButton={false}
              render={<Link to='connect' />}
            >
              <PlusIcon data-icon='inline-start' />
              <span className='max-sm:sr-only'>{t('runtimes.add')}</span>
            </Button>
          ) : null}
          <RefreshButton
            refreshing={runners.isFetching}
            onRefresh={() => runners.refetch()}
          />
        </>
      }
    >
      {content}
      <RunnerSheet runner={opened} onClose={() => setOpenId(null)} />
      <AlertDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          // The question stays until the answer arrives, so its outcome is not missed.
          if (!open && !confirmPending) setConfirming(null);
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
            <AlertDialogCancel disabled={confirmPending}>
              {t('actions.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              disabled={confirmPending}
              onClick={() => {
                if (confirming?.kind === 'revoke')
                  revoke.mutate(confirming.runner);
                else if (confirming?.kind === 'delete')
                  remove.mutate(confirming.runner);
              }}
            >
              {confirmPending ? <Spinner data-icon='inline-start' /> : null}
              {confirming ? t(`runtimes.${confirming.kind}.confirm`) : null}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Outlet />
    </Layout>
  );
}

function RunnerTable({
  runners,
  onOpen,
  onRevoke,
  onDelete,
}: {
  readonly runners: readonly RunnerListItem[];
  readonly onOpen: (runner: RunnerListItem) => void;
  readonly onRevoke: (runner: RunnerListItem) => void;
  readonly onDelete: (runner: RunnerListItem) => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const format = useFormatters();
  return (
    <div className='min-w-0 overflow-x-auto rounded-lg border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('runtimes.columns.name')}</TableHead>
            <TableHead>{t('runtimes.columns.status')}</TableHead>
            <TableHead>{t('runtimes.columns.tools')}</TableHead>
            <TableHead>{t('runtimes.columns.sharing')}</TableHead>
            <TableHead className='w-28'>
              {t('runtimes.columns.version')}
            </TableHead>
            <TableHead>{t('runtimes.columns.lastSeen')}</TableHead>
            <TableHead className='w-10' />
          </TableRow>
        </TableHeader>
        <TableBody>
          {runners.map((runner) => (
            <TableRow
              key={runner.id}
              data-testid={`runner-${runner.id}`}
              className='cursor-pointer'
              onClick={() => onOpen(runner)}
            >
              <TableCell>
                <div className='min-w-0 leading-tight'>
                  <button
                    type='button'
                    className='block max-w-full cursor-pointer truncate text-left font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(runner);
                    }}
                  >
                    {runner.name}
                  </button>
                  <div className='truncate text-xs text-muted-foreground'>
                    {runner.os} · {runner.arch}
                  </div>
                  <WorkspaceDiskTag runner={runner} />
                </div>
              </TableCell>
              <TableCell>
                <RunnerStatusCell runner={runner} />
              </TableCell>
              <TableCell className='whitespace-normal'>
                <RunnerToolsCell runner={runner} />
              </TableCell>
              <TableCell>
                <AgTag tone={runner.trust === 'team' ? 'violet' : 'grey'}>
                  {t(`runtimes.trust.${runner.trust}`)}
                </AgTag>
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                <RunnerVersionCell runner={runner} />
              </TableCell>
              <TableCell
                className='text-xs text-muted-foreground'
                title={format.dateTime(runner.lastSeenAt)}
              >
                {format.relative(runner.lastSeenAt)}
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                {runner.canRevoke ? (
                  <RunnerActions
                    runner={runner}
                    onEdit={() => onOpen(runner)}
                    onRevoke={() => onRevoke(runner)}
                    onDelete={() => onDelete(runner)}
                  />
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function RunnerActions({
  runner,
  onEdit,
  onRevoke,
  onDelete,
}: {
  readonly runner: RunnerListItem;
  readonly onEdit: () => void;
  readonly onRevoke: () => void;
  readonly onDelete: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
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
        {revoked || (!runner.canManage && !runner.canManageTools) ? null : (
          <>
            <DropdownMenuItem onClick={onEdit}>
              {t('runtimes.edit.button')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {revoked ? (
          <DropdownMenuItem variant='destructive' onClick={onDelete}>
            {t('runtimes.delete.confirm')}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem variant='destructive' onClick={onRevoke}>
            {t('runtimes.revoke.confirm')}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
