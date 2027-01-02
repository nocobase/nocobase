/**
 * One source of the approval center (waiting, started, handled, copied, or an extension's, such as delegated tasks):
 * its list on the left and the selected document on the right. Below 1024px one of the two shows at a time. The
 * approval (`approval`), the tab (`status`) and the selected document (`item`, with `task` where one document can stand
 * in the list twice) live in the address; the search and the page do not. It draws no page title, and it changes
 * only those parameters, so an extension's page embeds it as the center does. That page names the list in the
 * breadcrumb; while a document covers the list, the view names the document there and links the list.
 */
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { overlayEntryDepth, usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { FileText, ListChecks, Search } from 'lucide-react';
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { CountText } from '#components/box-count';
import { Button } from '#components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#components/ui/empty';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import { Spinner } from '#components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useApprovalSlots } from '#extensions/slots';
import {
  TaskPagination,
  useTaskTime,
} from '#extensions/nocobase-task-center-ui/index';
import { useApprovalApi } from '#hooks/use-approval-api';
import { useIsWide } from '#hooks/use-mobile';
import { useTaskCounts } from '#hooks/use-task-counts';
import { errorMessage } from '#lib/errors';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { refreshApprovals } from '#lib/query-keys';
import type {
  ApprovalDocument,
  ApprovalDocumentSummary,
  ApprovalTaskListItem,
} from '../../../shared/views.js';
import { OFFERS_BATCH } from './batch-entry.js';
import { BatchBar, BatchToolbar } from './batch.js';
import { boxTabOf, boxTabs, groupsOf, totalsOf, type BoxTab } from './boxes.js';
import { CenterRow } from './center-row.js';
import { ListScrollArea } from './list-scroll-area.js';
import { documentRow, taskRow, type CenterRowData } from './row-data.js';
import { DocumentDetail } from './document-content.js';
import {
  documentName,
  MINE_QUERY_KEY,
  OPENED_FROM_LIST,
  openedFromList,
  TASKS_QUERY_KEY,
  useBoxLabel,
  useCopyFocus,
  useSingleListEntry,
} from './shared.js';
import {
  PAGE_SIZE,
  useListSearch,
  useRefreshOnCounts,
  useTaskGroups,
  type ListSearchState,
} from './task-list-data.js';

export interface ApprovalTaskBoxViewProps {
  /** One of the center's sources, or an extension's (`TaskBoxProvider.box`). */
  readonly box: string;
  /** Replaces the empty list's wording, such as an extension's box in its own namespace. */
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
  /** @deprecated Ignored: a document opens beside the list instead of on a page of its own. */
  readonly from?: string;
  /** @deprecated Ignored, as `from`. */
  readonly selectionRouteId?: string;
  /** The list's name in the breadcrumb of a document that covers it, instead of the name its source registered. */
  readonly breadcrumbLabel?: string;
  /** @deprecated Ignored: the approvals under each source are in the sidebar. */
  readonly showFlowFilter?: boolean;
}

interface Rows {
  readonly rows: readonly CenterRowData[];
  readonly pending: boolean;
  readonly error: unknown;
  readonly retry: () => void;
  readonly refreshing: boolean;
  /** Lists read by cursor. */
  readonly more?: { readonly loading: boolean; readonly load: () => void };
  /** Lists read by page number. */
  readonly pages?: {
    readonly page: number;
    readonly count: number;
    readonly total: number;
    readonly go: (page: number) => void;
  };
}

/** The rows of a source: "Started by me" and "Handled by me" by page number, the others by cursor. */
function useRows(
  box: string,
  tab: BoxTab,
  approvalKey: string,
  q: string,
): Rows {
  const { i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const { taskSummaries, documentBadges } = useApprovalSlots();
  // Another search starts at its first page.
  const [paging, setPaging] = useState({ q, page: 1 });
  const page = paging.q === q ? paging.page : 1;
  const setPage = (next: number): void => setPaging({ q, page: next });
  const language = i18n.language;
  const numbered = box === 'mine' || box === 'done';
  const common = {
    locale: language,
    pageSize: PAGE_SIZE,
    ...(q ? { q } : {}),
    ...(approvalKey ? { approvalKey } : {}),
  };
  const { documents, ...filter } = tab.filter ?? {};
  const taskQuery = {
    ...common,
    box,
    ...filter,
    ...(!tab.filter && tab.value !== 'all' ? { status: tab.value } : {}),
  };
  const key = [language, box, q, approvalKey, tab.value];
  const cursor = useInfiniteQuery({
    queryKey: [...TASKS_QUERY_KEY, ...key],
    enabled: !numbered,
    refetchOnWindowFocus: box === 'cc',
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.tasks({
        ...taskQuery,
        ...(pageParam ? { pageToken: pageParam } : {}),
      }),
    getNextPageParam: (last) => last.meta.nextPageToken,
  });
  const pages = useQuery({
    queryKey: [
      ...(box === 'mine' ? MINE_QUERY_KEY : TASKS_QUERY_KEY),
      ...key,
      page,
    ],
    enabled: numbered,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{
      rows: readonly CenterRowData[];
      total: number;
    }> => {
      if (box === 'mine') {
        const result = await api.documents({
          ...common,
          mine: true,
          page,
          ...(documents ? { status: documents } : {}),
        });
        return {
          rows: result.data.map((document: ApprovalDocumentSummary) =>
            documentRow(document, documentBadges),
          ),
          total: result.meta.total,
        };
      }
      const result = await api.tasks({ ...taskQuery, page });
      return {
        rows: result.data.map((item: ApprovalTaskListItem) =>
          taskRow(item, box, taskSummaries),
        ),
        total: result.meta.total ?? result.data.length,
      };
    },
  });
  if (numbered) {
    const total = pages.data?.total ?? 0;
    const count = Math.max(1, Math.ceil(total / PAGE_SIZE));
    // Handling the last item of the last page leaves that page behind.
    if (pages.isSuccess && !pages.isPlaceholderData && page > count)
      setPage(count);
    return {
      rows: pages.data?.rows ?? [],
      pending: pages.isPending,
      error: pages.data ? null : pages.error,
      retry: () => void pages.refetch(),
      refreshing: pages.isPlaceholderData,
      pages: { page, count, total, go: setPage },
    };
  }
  return {
    rows: (cursor.data?.pages ?? []).flatMap((part) =>
      part.data.map((item) => taskRow(item, box, taskSummaries)),
    ),
    pending: cursor.isPending,
    error: cursor.data ? null : cursor.error,
    retry: () => void cursor.refetch(),
    refreshing: false,
    ...(cursor.hasNextPage
      ? {
          more: {
            loading: cursor.isFetchingNextPage,
            load: () => void cursor.fetchNextPage(),
          },
        }
      : {}),
  };
}

const DAY = 86_400_000;
type DayGroup = 'today' | 'yesterday' | 'earlier';

function dayOf(time: string | null, now: Date): DayGroup {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const at = time ? new Date(time).getTime() : 0;
  if (at >= start.getTime()) return 'today';
  return at >= start.getTime() - DAY ? 'yesterday' : 'earlier';
}

/** Rows under the day headings, or in one run without them (`all`). */
function byDay(
  rows: readonly CenterRowData[],
  grouped: boolean,
): ReadonlyMap<DayGroup | 'all', readonly CenterRowData[]> {
  const days = new Map<DayGroup | 'all', CenterRowData[]>();
  const now = new Date();
  for (const row of rows) {
    const day = grouped ? dayOf(row.time, now) : 'all';
    days.set(day, [...(days.get(day) ?? []), row]);
  }
  return days;
}

/** A source's list and the document selected in it; see the file's description. */
export function ApprovalTaskBoxView(
  props: ApprovalTaskBoxViewProps,
): ReactElement {
  return <Box key={props.box} {...props} />;
}

function Box(props: ApprovalTaskBoxViewProps): ReactElement {
  const [search] = useSearchParams();
  // Another approval or tab is another list, so its page, selection and batch mode start over; the search stays.
  const listSearch = useListSearch();
  return (
    <BoxWorkspace
      key={[search.get('approval'), search.get('status')].join('|')}
      listSearch={listSearch}
      {...props}
    />
  );
}

function BoxWorkspace({
  box,
  emptyTitle,
  emptyDescription,
  breadcrumbLabel,
  listSearch,
}: ApprovalTaskBoxViewProps & {
  readonly listSearch: ListSearchState;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  const { centerNavItems, preload } = useApprovalSlots();
  const [search, setSearch] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const wide = useIsWide();
  const counts = useTaskCounts();
  const groups = useTaskGroups();
  useRefreshOnCounts(counts);
  useCopyFocus(box === 'cc');
  const time = useTaskTime();

  const approvalKey = search.get('approval') ?? '';
  const extension = centerNavItems.find((item) => item.key === box);
  const tabs = boxTabs(box, extension?.tabs);
  const tab = boxTabOf(tabs, box, search.get('status'));
  const tabLabel = (item: BoxTab): string =>
    extension?.namespace
      ? tGlobal(item.labelKey, { ns: extension.namespace })
      : t(item.labelKey);
  const totals = totalsOf(groups, box, approvalKey);
  const list = useRows(box, tab, approvalKey, listSearch.q);
  const { rows } = list;

  const update = (
    next: Readonly<Record<string, string>>,
    replace: boolean,
    state?: Readonly<Record<string, unknown>>,
  ): void =>
    setSearch(
      (current) => {
        const params = new URLSearchParams(current);
        for (const [name, value] of Object.entries(next))
          if (value) params.set(name, value);
          else params.delete(name);
        return params;
      },
      { replace, state },
    );

  // On a wide screen the first document shows without being chosen. It is held here rather than read from the list each
  // time, so a list that refreshes does not replace the document someone is reading or typing in.
  const [held, setHeld] = useState<CenterRowData>();
  const chosenId = search.get('item');
  const chosenTask = search.get('task');
  const chosen = chosenId
    ? rows.find(
        (row) =>
          row.document.id === chosenId &&
          (!chosenTask || row.taskId === chosenTask),
      )
    : undefined;
  // What was just decided may still be listed until the list is read again.
  const [decided, setDecided] = useState<ReadonlySet<string>>(() => new Set());
  const first = rows.find((row) => !decided.has(row.key));
  if (wide && !chosenId && !held && first) setHeld(first);
  const automatic = wide && !chosenId ? held : undefined;
  const selectedKey =
    chosen?.key ??
    rows.find((row) => row.key === automatic?.key)?.key ??
    undefined;
  const documentId = chosenId ?? automatic?.document.id;
  const taskId = chosenTask ?? automatic?.taskId;
  const showsDetail = Boolean(chosenId);
  const [loaded, setLoaded] = useState<ApprovalDocument>();
  const boxLabel = useBoxLabel(box);
  const listParams = new URLSearchParams(search);
  listParams.delete('item');
  listParams.delete('task');
  usePageBreadcrumb(
    !wide && showsDetail
      ? [
          { label: t('nav.center') },
          {
            label: breadcrumbLabel ?? boxLabel ?? t('center.list.label'),
            to: {
              pathname: location.pathname,
              search: listParams.toString(),
            },
          },
          {
            label:
              documentName(loaded?.id === documentId ? loaded : undefined) ||
              t('center.detail.title'),
          },
        ]
      : undefined,
  );
  useSingleListEntry(showsDetail);
  const [operation, setOperation] = useState<CenterRowData['open']>();
  // How often the document on show was chosen again. One the address names was opened too; the preselected one was not.
  const [reopened, setReopened] = useState(0);

  const select = (row: CenterRowData, open?: CenterRowData['open']): void => {
    setOperation(open);
    // Choosing the open document again asks for its latest state; another one is read as it opens.
    if (
      row.document.id === documentId &&
      (row.taskId ?? null) === (taskId ?? null)
    ) {
      setReopened((count) => count + 1);
      refreshApprovals(queryClient);
    }
    // Moving along the list is not a step back through it; on a phone the document is a page of its own.
    update(
      { item: row.document.id, task: row.taskId ?? '' },
      wide,
      wide ? undefined : OPENED_FROM_LIST,
    );
  };
  // A decision closes the document while its dialog still owns a history entry on a phone. The dialog removes that
  // entry itself once it has closed; only then is the entry before this one the list.
  const [closing, setClosing] = useState<object>();
  const closed = useRef<object>(undefined);
  const overlaid = overlayEntryDepth(location.state) > 0;
  const close = (): void => {
    setHeld(undefined);
    setOperation(undefined);
    setClosing({});
  };
  const toList = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    toList.current = () => {
      if (openedFromList(location.state)) void navigate(-1);
      else update({ item: '', task: '' }, true);
    };
  });
  useLayoutEffect(() => {
    if (!closing || overlaid || closed.current === closing) return;
    closed.current = closing;
    toList.current();
  }, [closing, overlaid]);
  const index = rows.findIndex((row) => row.key === selectedKey);
  const leave = (keys: readonly string[]): void =>
    setDecided((previous) => new Set([...previous, ...keys]));
  /** After a decision: the next document on a wide screen, the list on a narrow one. */
  const handled = (): void => {
    // Elsewhere the document stays in the list, and so does its reader.
    if (box === 'mine' || box === 'done' || box === 'cc') return;
    if (selectedKey) leave([selectedKey]);
    const next = [...rows.slice(index + 1), ...rows.slice(0, index).reverse()];
    const row = next.find(
      (item) => !decided.has(item.key) && item.document.id !== documentId,
    );
    if (wide && index >= 0 && row) select(row);
    else close();
  };

  /** The document no longer exists, so whatever list it stood in shows its next one. */
  const removed = (): void => {
    if (selectedKey) leave([selectedKey]);
    close();
  };

  const [batching, setBatching] = useState(false);
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set());
  const eligible = rows.filter((row) => row.batch);
  const checkedRows = eligible.filter((row) => checked.has(row.key));
  const toggle = (key: string): void =>
    setChecked((previous) => {
      const next = new Set(previous);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const batchDone = (keys: readonly string[]): void => {
    setChecked((previous) => {
      const next = new Set(previous);
      for (const key of keys) next.delete(key);
      return next;
    });
    leave(keys);
    if (selectedKey && keys.includes(selectedKey)) close();
  };

  const listRef = useRef<HTMLDivElement | null>(null);
  // A hidden list loses its scroll position, so it is put back when a narrow window shows the list again.
  const listTop = useRef(0);
  useLayoutEffect(() => {
    if (!showsDetail && listRef.current)
      listRef.current.scrollTop = listTop.current;
  }, [showsDetail]);
  // J and K move along the list while nothing is being typed and no dialog or menu is open.
  const move = useRef<(step: number) => void>(() => undefined);
  useLayoutEffect(() => {
    move.current = (step) => {
      const row = rows[index < 0 ? 0 : index + step];
      if (!row) return;
      select(row);
      listRef.current
        ?.querySelector(`[data-row="${CSS.escape(row.key)}"]`)
        ?.scrollIntoView?.({ block: 'nearest' });
    };
  });
  useEffect(() => {
    if (!wide) return undefined;
    const onKey = (event: KeyboardEvent): void => {
      const step = { j: 1, k: -1 }[event.key.toLowerCase()];
      if (
        !step ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.isComposing
      )
        return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest?.(
          'input,textarea,select,[contenteditable=""],[contenteditable="true"],[role=dialog],[role=menu],[role=listbox]',
        ) ||
        // A toast is a dialog too, and blocks nothing.
        document.querySelector(
          '[role=dialog]:not([aria-modal=false]),[role=alertdialog]',
        )
      )
        return;
      event.preventDefault();
      move.current(step);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wide]);

  const flowName = groupsOf(groups, box).find(
    (group) => group.approvalKey === approvalKey,
  )?.name;
  // The totals describe the whole tab, so they say how much is left only while nothing is searched for.
  const total = listSearch.q
    ? undefined
    : (list.pages?.total ??
      (tab.value === 'all'
        ? box === 'pending'
          ? totals.count
          : undefined
        : tab.count?.(totals)));
  const days = byDay(rows, box === 'pending' || box === 'cc');

  return (
    <div className='flex h-full min-h-0 w-full flex-1'>
      <section
        aria-label={t('center.list.label')}
        className={cn(
          'flex min-h-0 w-full flex-col border-r bg-card lg:w-[24rem] lg:shrink-0 xl:w-[26rem]',
          showsDetail && 'max-lg:hidden',
        )}
      >
        {tabs.length > 1 ? (
          <Tabs
            className='shrink-0 overflow-x-auto border-b px-4'
            value={tab.value}
            onValueChange={(value) =>
              update(
                {
                  status: value === 'all' ? '' : String(value),
                  item: '',
                  task: '',
                },
                true,
              )
            }
          >
            <TabsList variant='line' className='h-10 gap-4 border-b-0! p-0'>
              {tabs.map((item) => {
                const number = item.count?.(totals) ?? 0;
                return (
                  <TabsTrigger
                    key={item.value}
                    value={item.value}
                    className='h-10 flex-none px-0 group-data-horizontal/tabs:after:bottom-0'
                  >
                    {tabLabel(item)}
                    {number > 0 ? (
                      <span className='text-xs tabular-nums'>
                        <CountText
                          count={number}
                          alert={item.alert?.(totals) ?? 0}
                        />
                      </span>
                    ) : null}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        ) : null}
        <div className='flex shrink-0 items-center gap-2 border-b px-3 py-2.5'>
          <ListSearch
            text={listSearch.text}
            onChange={listSearch.setText}
            placeholder={
              flowName
                ? t('center.filters.searchIn', { name: flowName })
                : t('center.filters.search')
            }
          />
          {OFFERS_BATCH && box === 'pending' ? (
            <Button
              variant={batching ? 'secondary' : 'outline'}
              size='sm'
              aria-pressed={batching}
              onClick={() => {
                setBatching(!batching);
                setChecked(new Set());
              }}
            >
              <ListChecks aria-hidden />
              {t(batching ? 'center.batch.exit' : 'center.batch.enter')}
            </Button>
          ) : total !== undefined ? (
            <span className='shrink-0 text-xs text-muted-foreground'>
              {t('center.list.total', { count: total })}
            </span>
          ) : null}
        </div>
        {batching ? (
          <BatchToolbar
            eligible={eligible.length}
            selected={checkedRows.length}
            onSelectAll={() =>
              setChecked(new Set(eligible.map((row) => row.key)))
            }
            onClear={() => setChecked(new Set())}
          />
        ) : null}
        <ListScrollArea
          viewportRef={listRef}
          onScroll={(event) => {
            listTop.current = event.currentTarget.scrollTop;
          }}
          className={cn(list.refreshing && 'opacity-70')}
        >
          {list.pending ? (
            <ListSkeleton />
          ) : list.error ? (
            <ListError error={list.error} retry={list.retry} />
          ) : !rows.length ? (
            <ListEmpty
              box={box}
              filtered={Boolean(listSearch.q)}
              narrowed={tab.value !== 'all' || Boolean(approvalKey)}
              search={listSearch}
              title={emptyTitle}
              description={emptyDescription}
              onShowAll={() =>
                update({ status: '', approval: '', item: '', task: '' }, false)
              }
            />
          ) : (
            [...days].map(([day, items]) => (
              <Fragment key={day}>
                {day === 'all' ? null : (
                  <h2 className='sticky top-0 z-20 flex gap-2 border-b bg-muted px-3.5 py-1.5 text-xs text-muted-foreground'>
                    {t(`taskCenterUi.groups.${day}`)}
                    <span className='tabular-nums'>{items.length}</span>
                  </h2>
                )}
                <ul className='divide-y border-b'>
                  {items.map((row) => (
                    <CenterRow
                      key={row.key}
                      row={row}
                      selected={row.key === selectedKey}
                      time={time}
                      {...(batching
                        ? {
                            batch: {
                              checked: checked.has(row.key),
                              onToggle: () => toggle(row.key),
                            },
                          }
                        : {})}
                      onOpen={() => select(row, row.open)}
                      onPreload={() => {
                        if (row.ui) for (const load of preload) load(row.ui);
                      }}
                    />
                  ))}
                </ul>
              </Fragment>
            ))
          )}
          {list.more ? (
            <div className='flex justify-center p-3'>
              <Button
                variant='ghost'
                size='sm'
                className='text-muted-foreground'
                disabled={list.more.loading}
                onClick={list.more.load}
              >
                {list.more.loading ? <Spinner /> : null}
                {total !== undefined && total > rows.length
                  ? t('center.list.loadMoreCount', {
                      count: total - rows.length,
                    })
                  : t('center.list.loadMore')}
              </Button>
            </div>
          ) : null}
        </ListScrollArea>
        {list.pages && list.pages.count > 1 ? (
          <div className='shrink-0 border-t px-3 py-2'>
            <TaskPagination
              page={list.pages.page}
              pageCount={list.pages.count}
              total={list.pages.total}
              onPageChange={(page) => {
                list.pages?.go(page);
                listRef.current?.scrollTo?.({ top: 0 });
              }}
            />
          </div>
        ) : null}
        {batching ? (
          <BatchBar rows={checkedRows} onDone={batchDone} />
        ) : rows.length ? (
          <div className='hidden shrink-0 items-center justify-between border-t px-3.5 py-2 text-xs text-muted-foreground lg:flex'>
            <span className='flex items-center gap-1'>
              <kbd className='rounded bg-muted px-1.5 font-sans'>J</kbd>
              <kbd className='rounded bg-muted px-1.5 font-sans'>K</kbd>
              {t('center.list.switch')}
            </span>
            <span>
              {total !== undefined && !list.pages
                ? t('center.list.shownOf', {
                    shown: rows.length,
                    total: Math.max(total, rows.length),
                  })
                : t('center.list.shown', { shown: rows.length })}
            </span>
          </div>
        ) : null}
      </section>
      <section
        aria-label={t('center.detail.title')}
        className={cn(
          'min-h-0 min-w-0 flex-1 overflow-y-auto bg-background',
          !showsDetail && 'max-lg:hidden',
        )}
      >
        {documentId ? (
          <DocumentDetail
            key={`${documentId}|${taskId ?? ''}`}
            id={documentId}
            source={{ box, ...(taskId ? { taskId } : {}), ...operation }}
            opening={chosenId ? reopened : null}
            onDocumentLoaded={setLoaded}
            onBack={close}
            onHandled={handled}
            onRemoved={removed}
          />
        ) : wide && !list.pending ? (
          <Empty className='h-full'>
            <EmptyHeader>
              <EmptyMedia variant='icon'>
                <FileText aria-hidden />
              </EmptyMedia>
              <EmptyTitle>{t('center.detail.none')}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : null}
      </section>
    </div>
  );
}

function ListSkeleton(): ReactElement {
  return (
    <div aria-busy className='divide-y'>
      {[0, 1, 2, 3, 4].map((index) => (
        <div key={index} className='flex flex-col gap-2 px-3.5 py-3'>
          <Skeleton className='h-4 w-2/3' />
          <Skeleton className='h-3 w-full' />
          <Skeleton className='h-3 w-1/2' />
        </div>
      ))}
    </div>
  );
}

/** The list's own search, by title or number: sent once typing settles for 300 ms. */
function ListSearch({
  text,
  placeholder,
  onChange,
}: {
  text: string;
  placeholder: string;
  onChange: (value: string) => void;
}): ReactElement {
  return (
    <div className='relative min-w-0 flex-1'>
      <Search
        aria-hidden
        className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
      />
      <Input
        type='search'
        className='h-8 pl-8'
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function ListError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{t('center.list.failed')}</EmptyTitle>
        <EmptyDescription>{errorMessage(t, error)}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant='outline' onClick={retry}>
          {t('center.list.retry')}
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function ListEmpty({
  box,
  filtered,
  narrowed,
  search,
  title,
  description,
  onShowAll,
}: {
  box: string;
  /** A search found nothing. */
  filtered: boolean;
  /** A tab or one approval holds nothing. */
  narrowed: boolean;
  search: ListSearchState;
  title: string | undefined;
  description: string | undefined;
  onShowAll: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  // A registered source words its empty list in its own namespace (`center.empty.<key>`, `center.emptyHint.<key>`).
  const ns = useApprovalSlots().centerNavItems.find(
    (item) => item.key === box,
  )?.namespace;
  const text = (key: string): string => (ns ? tGlobal(key, { ns }) : t(key));
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          {filtered || narrowed
            ? t('center.list.noMatches')
            : (title ?? text(`center.empty.${box}`))}
        </EmptyTitle>
        {narrowed && !filtered ? null : (
          <EmptyDescription>
            {filtered
              ? t('center.emptyHint.filtered')
              : (description ?? text(`center.emptyHint.${box}`))}
          </EmptyDescription>
        )}
      </EmptyHeader>
      {filtered || narrowed ? (
        <EmptyContent>
          <Button
            variant='outline'
            size='sm'
            onClick={filtered ? search.clear : onShowAll}
          >
            {t(filtered ? 'center.filters.clearSearch' : 'center.list.showAll')}
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
}
