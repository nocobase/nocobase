/**
 * The approval center's lists (ui.md 4.3): waiting, handled, started and copied, each its own path
 * (`/approvals/pending`). The application shell draws the center's sidebar (`route.sidebar` on `/approvals`), so the
 * page shows the box's title over a one-row toolbar (the approval filter and the search by title or number) and the
 * list. In a shell without that sidebar the page links the boxes itself and offers "Start an approval". The approval
 * and the status tab live in the query; the search stays on the page. Tasks nobody was found for are listed in
 * approval management, not here.
 */
import { usePageBreadcrumb, useRouteSidebarActive } from '@nocobase/app-client';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { useRef, useState, type ReactElement } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';

import { ButtonLink } from '#components/button-link';
import { Badge } from '#components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useApprovalSlots } from '#extensions/slots';
import {
  TaskList,
  TaskListSkeleton,
  TaskPagination,
} from '#extensions/nocobase-task-center-ui/index';
import { useApprovalApi } from '#hooks/use-approval-api';
import { useTaskCounts } from '#hooks/use-task-counts';
import { approvalIcon } from '#lib/approval-icons';
import { useApprovalFlowsTranslation, type Translate } from '#lib/i18n';
import type { ApprovalDocumentSummary } from '../../../shared/views.js';
import {
  CENTER_BOXES,
  CENTER_ROUTE_ID,
  startPath,
  tasksPath,
  type CenterBox,
} from '../../paths.js';
import { MINE_QUERY_KEY } from './shared.js';
import {
  ApprovalTaskBoxView,
  DocumentSummary,
  ListEmpty,
  ListError,
  ListToolbar,
} from './task-box-view.js';
import {
  PAGE_SIZE,
  documentStatus,
  saveListReturn,
  useCardLinks,
  useListReturn,
  useListReturnKey,
  useListSearch,
  useRefreshOnCounts,
  useRestoreScroll,
  useTaskGroups,
  type ListCard,
  type ListReturn,
} from './task-list-data.js';
import { ApprovalFlowFilter } from './flow-filter.js';

/** "Started by me" splits by status; drafts have a tab of their own. */
type MineTab = 'all' | 'pending' | 'draft' | 'closed';
const MINE_TABS: readonly MineTab[] = ['all', 'pending', 'draft', 'closed'];
const MINE_TAB_LABELS: Readonly<Record<MineTab, string>> = {
  all: 'taskCenterUi.tabs.all',
  pending: 'center.statusTabs.inProgress',
  draft: 'center.statusTabs.draft',
  closed: 'center.statusTabs.finished',
};
/** What each tab asks `documents` for; all asks for every status. */
const MINE_STATUSES: Readonly<Record<Exclude<MineTab, 'all'>, string>> = {
  pending: 'running,returned',
  draft: 'draft',
  closed: 'approved,rejected,withdrawn,terminated',
};
const mineTabOf = (value: string | null): MineTab =>
  MINE_TABS.find((tab) => tab === value) ?? 'all';

export default function ApprovalTasksPage(): ReactElement {
  const { centerNavItems } = useApprovalSlots();
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  const location = useLocation();
  const counts = useTaskCounts();
  // The shell draws the center's sidebar; without it (another shell, or `sidebarMenus` turned it off) the page links
  // the boxes itself.
  const inRouteSidebar = useRouteSidebarActive() === CENTER_ROUTE_ID;
  // Each source is its own route, so the box is the path's last segment (`/approvals/done/` included).
  const visibleBoxes = [
    ...new Set([...CENTER_BOXES, ...centerNavItems.map((item) => item.key)]),
  ];
  const box = visibleBoxes.find(
    (value) =>
      location.pathname.replace(/\/+$/, '').split('/').at(-1) === value,
  );
  // A registered source names itself, in its own namespace when it gives one.
  const boxLabel = (value: CenterBox): string => {
    const extra = centerNavItems.find((item) => item.key === value);
    if (!extra) return t(`center.tabs.${value}`);
    return extra.namespace
      ? tGlobal(extra.labelKey, { ns: extra.namespace })
      : t(extra.labelKey);
  };
  usePageBreadcrumb(
    box
      ? [
          { label: t('nav.center'), to: tasksPath('pending') },
          { label: boxLabel(box) },
        ]
      : undefined,
  );
  if (!box) return <Navigate replace to={tasksPath('pending')} />;
  const sourceCount = (value: CenterBox): number | undefined => {
    if (value === 'pending') return counts?.pending;
    if (value === 'cc') return counts?.ccUnread;
    return centerNavItems
      .find((item) => item.key === value)
      ?.badge?.({ ...counts });
  };
  return (
    <div className='flex w-full flex-col gap-4 p-4 md:p-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h1 className='text-xl font-semibold'>{boxLabel(box)}</h1>
        {inRouteSidebar ? null : (
          <ButtonLink to={startPath()}>{t('center.start.action')}</ButtonLink>
        )}
      </div>
      {inRouteSidebar ? null : (
        <nav
          aria-label={t('nav.center')}
          className='-mt-1 flex gap-1 overflow-x-auto'
        >
          {visibleBoxes.map((value) => {
            const registered = centerNavItems.find(
              (item) => item.key === value,
            );
            const count = sourceCount(value);
            const current = value === box;
            return (
              <Link
                key={value}
                to={registered ? registered.path : tasksPath(value)}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                  current && 'bg-accent font-medium text-accent-foreground',
                )}
              >
                {boxLabel(value)}
                {count ? (
                  <Badge
                    variant={value === 'cc' ? 'secondary' : 'destructive'}
                    className='tabular-nums'
                  >
                    {count}
                  </Badge>
                ) : null}
              </Link>
            );
          })}
        </nav>
      )}
      {box === 'mine' ? (
        <MineView />
      ) : (
        <ApprovalTaskBoxView key={box} box={box} />
      )}
    </div>
  );
}

/** "Started by me": the status tabs, drafts among them, over the toolbar and the list paged by number. */
function MineView(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const location = useLocation();
  const [search, setSearch] = useSearchParams();
  const groups = useTaskGroups();
  useRefreshOnCounts(useTaskCounts());
  const from = `${location.pathname}${location.search}`;
  const left = useListReturn(useListReturnKey(from));
  // Only the list first shown goes back to the page and the position it was left at.
  const [restore, setRestore] = useState(left);
  const listSearch = useListSearch(left?.q);
  const { q } = listSearch;
  const approvalKey = search.get('approval') ?? '';
  const status = mineTabOf(search.get('status'));
  const update = (
    next: Readonly<Record<string, string>>,
    replace: boolean,
  ): void => {
    setSearch(
      (current) => {
        const params = new URLSearchParams(current);
        for (const [name, value] of Object.entries(next))
          if (value) params.set(name, value);
          else params.delete(name);
        return params;
      },
      { replace },
    );
  };
  // The approval and the search together, in one step; the status tab stays.
  const clearFilters = (): void => {
    listSearch.clear();
    if (approvalKey) update({ approval: '' }, false);
  };
  return (
    <div className='flex flex-col gap-4'>
      <div className='border-b'>
        <Tabs
          value={status}
          onValueChange={(value) =>
            update({ status: value === 'all' ? '' : String(value) }, true)
          }
        >
          <TabsList variant='line' className='h-10 w-full sm:w-fit'>
            {MINE_TABS.map((tab) => (
              <TabsTrigger key={tab} value={tab} className='px-3'>
                {t(MINE_TAB_LABELS[tab])}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <ListToolbar
        search={listSearch}
        onClear={q && approvalKey ? clearFilters : undefined}
      >
        <ApprovalFlowFilter
          loading={groups === undefined}
          // "Started by me" carries no totals per approval, so the filter lists names only.
          options={(groups?.mine ?? []).map((group) => ({
            key: group.approvalKey,
            label: group.name,
          }))}
          value={approvalKey}
          onValueChange={(value) =>
            update({ approval: value, status: '' }, false)
          }
        />
      </ListToolbar>
      <MineList
        key={`${q}|${approvalKey}|${status}`}
        q={q}
        approvalKey={approvalKey}
        status={status}
        from={from}
        restore={restore}
        onRestored={() => setRestore(undefined)}
        onShowAll={() => update({ status: '' }, true)}
        onClearFilters={clearFilters}
      />
    </div>
  );
}

function documentCard(
  t: Translate,
  document: ApprovalDocumentSummary,
): ListCard {
  const open = ['draft', 'running', 'returned'].includes(document.status);
  return {
    documentId: document.id,
    card: {
      id: document.id,
      title: document.title,
      status: open ? 'pending' : 'completed',
      ...documentStatus(t, document),
      // The submission time is in the summary; a draft has none.
      time: '',
      subject: document.approvalKey,
      subjectLabel: document.name,
      icon: approvalIcon(document.icon),
      summary: <DocumentSummary document={document} applicant={false} />,
    },
  };
}

function MineList({
  q,
  approvalKey,
  status,
  from,
  restore,
  onRestored,
  onShowAll,
  onClearFilters,
}: {
  q: string;
  approvalKey: string;
  status: MineTab;
  from: string;
  /** Where the list was left when one of its cards was opened: the page and the scroll position. */
  restore: ListReturn | undefined;
  onRestored: () => void;
  onShowAll: () => void;
  onClearFilters: () => void;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const [page, setPage] = useState(restore?.page ?? 1);
  const statuses = status === 'all' ? undefined : MINE_STATUSES[status];
  const query = useQuery({
    gcTime: 0,
    queryKey: [
      ...MINE_QUERY_KEY,
      i18n.language,
      q,
      approvalKey,
      statuses,
      page,
    ],
    queryFn: () =>
      api.documents({
        locale: i18n.language,
        mine: true,
        page,
        pageSize: PAGE_SIZE,
        ...(q ? { q } : {}),
        ...(approvalKey ? { approvalKey } : {}),
        ...(statuses ? { status: statuses } : {}),
      }),
  });
  const cards = (query.data?.data ?? []).map((document) =>
    documentCard(t, document),
  );
  const listRef = useRef<HTMLDivElement | null>(null);
  const returnKey = useListReturnKey(from);
  const links = useCardLinks(cards, { from, box: 'mine' }, () =>
    saveListReturn(returnKey, listRef.current, { q, page }),
  );
  useRestoreScroll(listRef, restore?.top, query.isSuccess, onRestored);
  if (query.isPending) return <TaskListSkeleton />;
  if (query.isError)
    return <ListError error={query.error} retry={() => void query.refetch()} />;
  const { meta } = query.data;
  if (!cards.length && page === 1)
    return (
      <ListEmpty
        box='mine'
        status={status === 'draft' ? 'pending' : status}
        filtered={Boolean(q || approvalKey)}
        onShowAll={onShowAll}
        onClearFilters={onClearFilters}
      />
    );
  return (
    <div
      ref={listRef}
      className={cn('flex flex-col gap-4', query.isFetching && 'opacity-70')}
      {...links.handlers}
    >
      <TaskList
        tasks={cards.map((item) => item.card)}
        onOpen={links.open}
        showSubject={!approvalKey}
        groupByDay={false}
      />
      <TaskPagination
        page={page}
        pageCount={Math.max(1, Math.ceil(meta.total / meta.pageSize))}
        total={meta.total}
        onPageChange={setPage}
      />
    </div>
  );
}
