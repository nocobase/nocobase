/**
 * The approval center's lists (ui.md 4.3): waiting, handled, started and copied, each its own path
 * (`/approvals/pending`) and a tab of the center's frame (`layout.tsx`), which shows the title. A list is a toolbar
 * (the approval filter and the search by title or number) over its cards; "Started by me" adds its statuses. The
 * approval and the status live in the query; the search stays on the page. Tasks nobody was found for are listed in
 * approval management, not here.
 */
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { useRef, useState, type ReactElement } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router';

import { TabCount, TabStrip } from '#components/tab-strip';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useApprovalSlots } from '#extensions/slots';
import {
  TaskList,
  TaskListSkeleton,
  TaskPagination,
} from '#extensions/nocobase-task-center-ui/index';
import { useApprovalApi } from '#hooks/use-approval-api';
import { useTaskCounts } from '#hooks/use-task-counts';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { CENTER_BOXES, tasksPath } from '../../paths.js';
import { MINE_QUERY_KEY } from './shared.js';
import { documentCard } from './document-card.js';
import {
  ApprovalTaskBoxView,
  ListEmpty,
  ListError,
  ListToolbar,
} from './task-box-view.js';
import {
  PAGE_SIZE,
  saveListReturn,
  useCardLinks,
  useListReturn,
  useListReturnKey,
  useListSearch,
  useRefreshOnCounts,
  useRestoreScroll,
  useTaskGroups,
  type ListReturn,
} from './task-list-data.js';
import { ApprovalFlowFilter } from './flow-filter.js';

/** "Started by me" splits by status: what was returned waits for the viewer's changes, apart from what is under way. */
type MineTab = 'all' | 'returned' | 'pending' | 'draft' | 'closed';
const MINE_TABS: readonly MineTab[] = [
  'all',
  'returned',
  'pending',
  'draft',
  'closed',
];
const MINE_TAB_LABELS: Readonly<Record<MineTab, string>> = {
  all: 'taskCenterUi.tabs.all',
  returned: 'center.list.toRevise',
  pending: 'center.statusTabs.inProgress',
  draft: 'center.statusTabs.draft',
  closed: 'center.statusTabs.finished',
};
/** What each tab asks `documents` for; all asks for every status. */
const MINE_STATUSES: Readonly<Record<Exclude<MineTab, 'all'>, string>> = {
  returned: 'returned',
  pending: 'running',
  draft: 'draft',
  closed: 'approved,rejected,withdrawn,terminated',
};
const mineTabOf = (value: string | null): MineTab =>
  MINE_TABS.find((tab) => tab === value) ?? 'all';

export default function ApprovalTasksPage(): ReactElement {
  const { centerNavItems } = useApprovalSlots();
  const { pathname } = useLocation();
  // Each source is its own route, so the box is the path's last segment (`/approvals/done/` included).
  const segment = pathname.replace(/\/+$/, '').split('/').at(-1);
  const box = [...CENTER_BOXES, ...centerNavItems.map((item) => item.key)].find(
    (value) => value === segment,
  );
  if (!box) return <Navigate replace to={tasksPath('pending')} />;
  return box === 'mine' ? (
    <MineView />
  ) : (
    <ApprovalTaskBoxView key={box} box={box} />
  );
}

/** How many of the viewer's documents a status tab lists under the current filters. */
function useMineCount(
  status: 'returned' | 'draft',
  q: string,
  approvalKey: string,
): number | undefined {
  const api = useApprovalApi();
  const { data } = useQuery({
    queryKey: [...MINE_QUERY_KEY, 'count', status, q, approvalKey],
    queryFn: () =>
      api.documents({
        mine: true,
        status: MINE_STATUSES[status],
        pageSize: 1,
        ...(q ? { q } : {}),
        ...(approvalKey ? { approvalKey } : {}),
      }),
  });
  return data?.meta.total;
}

/** "Started by me": the statuses beside the toolbar (above it on narrow screens), and the list paged by number. */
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
  const returned = useMineCount('returned', q, approvalKey);
  const drafts = useMineCount('draft', q, approvalKey);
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
  // The approval and the search together, in one step; the status stays.
  const clearFilters = (): void => {
    listSearch.clear();
    if (approvalKey) update({ approval: '' }, false);
  };
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-3 lg:flex-row lg:items-center'>
        <Tabs
          value={status}
          onValueChange={(value) =>
            update({ status: value === 'all' ? '' : String(value) }, true)
          }
        >
          <TabStrip value={status} revision={`${returned}|${drafts}`}>
            <TabsList aria-label={t('center.tabs.mine')}>
              {MINE_TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab} className='px-2.5'>
                  {t(MINE_TAB_LABELS[tab])}
                  {tab === 'returned' ? (
                    <TabCount count={returned} attention />
                  ) : tab === 'draft' ? (
                    <TabCount count={drafts} />
                  ) : null}
                </TabsTrigger>
              ))}
            </TabsList>
          </TabStrip>
        </Tabs>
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
            onValueChange={(value) => update({ approval: value }, false)}
          />
        </ListToolbar>
      </div>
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
        status={status === 'all' || status === 'closed' ? status : 'pending'}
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
