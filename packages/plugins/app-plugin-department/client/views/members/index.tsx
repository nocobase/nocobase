import { ListEmpty, ListError, resolveListState } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  Building2Icon,
  ChevronDownIcon,
  PlusIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from 'lucide-react';
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import {
  Outlet,
  useLocation,
  useNavigate,
  useResolvedPath,
  useSearchParams,
  type NavigateOptions,
} from 'react-router';

import { LoadingRows, NoAccess } from '../../components/department-frame.js';
import { useDepartmentFrameActions } from '../../components/department-frame-actions.js';
import { RefreshButton } from '../../components/refresh-button.js';
import { DirectoryLoading } from '../../components/directory-loading.js';
import { DataTable } from '../../components/data-table/index.js';
import { SegmentedFilter } from '../../components/segmented-filter.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Switch } from '../../components/ui/switch.js';
import { useDepartmentWorkspace } from '../../hooks/use-department-workspace.js';
import { useDirectorySearch } from '../../hooks/use-directory-search.js';
import { useIsMobile } from '../../hooks/use-mobile.js';
import {
  useLocatedPerson,
  useRowHighlight,
} from '../../hooks/use-row-highlight.js';
import { useSearchText } from '../../hooks/use-search-text.js';
import {
  readTableUrlState,
  useTableUrlState,
} from '../../hooks/use-table-url-state.js';
import { useDepartmentAccess } from '../../lib/access.js';
import {
  useDepartmentApi,
  useLoad,
  type AssignmentFilter,
  type MemberOrder,
} from '../../lib/api.js';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../lib/pagination.js';
import { indexDepartments } from '../../lib/tree.js';
import { createButtonVariant } from '../../lib/workspace.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { MemberActionButtons } from './member-action-buttons.js';
import { MemberName } from './member-cells.js';
import { useMemberColumns } from './use-member-columns.js';
import type { MembersOutletContext } from './context.js';
import {
  DepartmentActions,
  DepartmentTreeView,
  DirectorySearchBox,
  DirectorySearchResults,
  type TreeSelection,
} from './tree-panel.js';

const FILTERS: readonly AssignmentFilter[] = ['all', 'assigned', 'unassigned'];

const TABLE_URL = {
  defaultPageSize: DEFAULT_PAGE_SIZE,
  pageSizeOptions: PAGE_SIZES,
  sortColumns: ['name'],
  sortFormat: 'orderBy',
} as const;

/**
 * The list's state in the URL, so a link, a refresh and Back restore the selected department, the search, the filter,
 * the sort and the page. `person` narrows the list to one person found by the search `q` and counts only together with
 * it; `department` stays beside both as what the list returns to once the search is cleared.
 */
function useListParams() {
  const [params, setParams] = useSearchParams();
  const department = params.get('department');
  const query = (params.get('q') ?? '').trim();
  const person = (query && params.get('person')) || null;
  const assignmentParam = params.get('assignment');
  const assignment: AssignmentFilter = FILTERS.includes(
    assignmentParam as AssignmentFilter,
  )
    ? (assignmentParam as AssignmentFilter)
    : 'all';
  const includeDescendants = params.get('descendants') !== '0';
  const { paginationState, sortingState } = readTableUrlState(
    params,
    TABLE_URL,
  );
  const orderBy: MemberOrder | undefined = sortingState[0]
    ? sortingState[0].desc
      ? 'name desc'
      : 'name'
    : undefined;
  const update = useCallback(
    (changes: Record<string, string | null>, options: NavigateOptions = {}) => {
      setParams((current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes))
          if (value === null) next.delete(key);
          else next.set(key, value);
        return next;
      }, options);
    },
    [setParams],
  );
  return {
    department,
    person,
    query,
    assignment,
    includeDescendants,
    page: paginationState.pageIndex + 1,
    pageSize: paginationState.pageSize,
    orderBy,
    update,
  };
}

export function MembersView(): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const access = useDepartmentAccess();
  const api = useDepartmentApi();
  const navigate = useNavigate();
  const location = useLocation();
  // The page's own route path: drawers return here, also under a business menu path such as /hr/departments.
  const listPath = useResolvedPath('.').pathname;
  const mobile = useIsMobile();
  const { createButton, addMembersButton, revision, highlight } =
    useDepartmentWorkspace();
  const list = useListParams();
  const applySearch = (query: string) =>
    list.update(
      { q: query || null, person: null },
      // Typing is one step in the history, but leaving a person is one of its own, so Back returns to them.
      { replace: !list.person },
    );
  const search = useSearchText(list.query, applySearch);
  const searching = Boolean(search.text.trim());
  const searchRef = useRef<HTMLInputElement>(null);
  const clearSearch = () => {
    search.clear();
    // The button that cleared the search leaves with it.
    searchRef.current?.focus();
  };
  const [sheet, setSheet] = useState(false);
  const tree = useLoad(() => api.tree(), 'tree', {
    enabled: access.read,
    revision,
  });
  // The last tree that arrived, kept while a reload is on its way, so the page decides between the empty box and the
  // list from known data instead of showing the list's toolbar before the first answer.
  const [knownTree, setKnownTree] = useState(tree.data);
  if (tree.data && tree.data !== knownTree) setKnownTree(tree.data);
  const index = useMemo(
    () => indexDepartments(tree.data?.departments ?? []),
    [tree.data],
  );
  // A department that no longer exists (deleted elsewhere) falls back to Everyone once the tree has loaded.
  const department =
    list.department && (!tree.data || index.byId.has(list.department))
      ? list.department
      : null;
  const selection: TreeSelection = list.person
    ? { kind: 'person', id: list.person }
    : department
      ? { kind: 'department', id: department }
      : { kind: 'all' };
  // A person's row is in no department's list, so it carries no department's badges and defaults.
  const listedDepartment =
    selection.kind === 'department' ? selection.id : null;
  const membersKey = JSON.stringify([
    selection,
    list.assignment,
    list.includeDescendants,
    list.page,
    list.pageSize,
    list.orderBy,
  ]);
  const members = useLoad(
    () =>
      api.members(
        selection.kind === 'person'
          ? { userId: selection.id, page: 1, pageSize: list.pageSize }
          : selection.kind === 'department'
            ? {
                departmentId: selection.id,
                includeDescendants: list.includeDescendants,
                orderBy: list.orderBy,
                page: list.page,
                pageSize: list.pageSize,
              }
            : {
                assignment: list.assignment,
                orderBy: list.orderBy,
                page: list.page,
                pageSize: list.pageSize,
              },
      ),
    membersKey,
    { enabled: access.read, revision },
  );
  const results = useDirectorySearch(list.query, {
    enabled: access.read,
    revision,
  });
  // The members can arrive before the tree, while the page still shows its placeholder instead of the list, and before
  // the search results, which push the list down on a phone.
  const settled =
    (knownTree || tree.failure) &&
    (!list.query || results.data || results.failure);
  const listRef = useRowHighlight(
    useLocatedPerson(highlight, list.person),
    settled ? members.data : undefined,
  );
  const table = useTableUrlState({
    ...TABLE_URL,
    rowCount:
      members.loading || members.error ? undefined : members.data?.meta.total,
  });
  const reloadTree = tree.reload;
  const reloadMembers = members.reload;
  const reloadResults = results.reload;
  const reload = useCallback(() => {
    reloadTree();
    reloadMembers();
    reloadResults();
  }, [reloadTree, reloadMembers, reloadResults]);
  // Members can be added once a list of them has been read; a later one that loads or fails keeps the button.
  const [membersRead, setMembersRead] = useState(false);
  if (members.data && !membersRead) setMembersRead(true);
  // The organization has no department the viewer can read.
  const noDepartments = knownTree?.departments.length === 0 && !tree.failure;
  // A department belongs in a tree that has been read; without one nobody knows what it is added to.
  const canAddDepartment = access.manage && Boolean(knownTree);
  const { search: listSearch } = location;
  const addDepartment = useCallback(
    () => void navigate({ pathname: 'departments/new', search: listSearch }),
    [navigate, listSearch],
  );
  const openAction = useCallback(
    (key: string) =>
      void navigate({
        pathname: `actions/${encodeURIComponent(key)}`,
        search: listSearch,
      }),
    [navigate, listSearch],
  );
  const addLabel = t('department.add');
  const firstVariant = createButtonVariant(createButton, 'default');
  const refreshLabel = t('common.refresh');
  const refreshing = tree.loading || members.loading;
  const headerActions = useMemo(
    () =>
      access.read ? (
        <>
          {noDepartments ? (
            <MemberActionButtons emptyOnly onOpen={openAction} />
          ) : null}
          {/* The first department is added from the header; later ones beside the tree they join. */}
          {canAddDepartment && noDepartments ? (
            <Button variant={firstVariant} onClick={addDepartment}>
              <PlusIcon />
              {addLabel}
            </Button>
          ) : null}
          <RefreshButton
            label={refreshLabel}
            refreshing={refreshing}
            onRefresh={reload}
          />
        </>
      ) : null,
    [
      access.read,
      addDepartment,
      addLabel,
      canAddDepartment,
      firstVariant,
      noDepartments,
      openAction,
      refreshLabel,
      refreshing,
      reload,
    ],
  );
  const framed = useDepartmentFrameActions(headerActions);
  const { discard } = search;
  /** Selects in the tree, which leaves the search. */
  const select = useCallback(
    (next: TreeSelection) => {
      discard();
      setSheet(false);
      list.update({
        q: null,
        department: next.kind === 'department' ? next.id : null,
        person: null,
        page: null,
      });
    },
    [list, discard],
  );
  /** Selects a search result, which keeps the search and, under a person, the department to return to. */
  const selectResult = (next: TreeSelection) => {
    if (next.kind === 'all') return;
    if (selection.kind === next.kind && selection.id === next.id) return;
    list.update(
      next.kind === 'person'
        ? { person: next.id, page: null }
        : { department: next.id, person: null, page: null },
    );
  };
  const outlet: MembersOutletContext = {
    reload,
    select: (id) => select(id ? { kind: 'department', id } : { kind: 'all' }),
    tree: tree.data,
    selectedDepartmentId: listedDepartment,
    canManage: access.manage,
    listPath,
  };
  const columns = useMemberColumns(access.manage, listedDepartment);
  if (!access.loading && !access.read) return <NoAccess />;

  const hasChildren = department
    ? index.children(department).length > 0
    : false;
  const selectedDepartment = department
    ? index.byId.get(department)
    : undefined;
  // Drawers keep the list's query, so closing one returns to the same department, filter and page.
  const open = (pathname: string) =>
    void navigate({ pathname, search: location.search });
  const addMembers = () => open('add');

  // The scope is named once for the desktop toolbar and the phone's department bar; the pager states the count. Under a
  // person it is what clearing the search returns to: the phone's bar keeps naming it and the toolbar leaves it out.
  const scopeName = department
    ? (selectedDepartment?.name ?? '')
    : list.assignment === 'all'
      ? t('tree.allPeople')
      : // Assigned or Unassigned under Everyone: the list shows only those people, so the scope says so.
        t(`members.filter.${list.assignment}`);
  const ScopeIcon = department ? Building2Icon : UsersIcon;
  const scope = (
    <span
      data-member-scope=''
      className='flex min-w-0 items-center gap-1.5 text-sm font-semibold'
      title={department ? index.path(department) || undefined : undefined}
    >
      <ScopeIcon className='size-4 shrink-0 text-primary' />
      <span className='truncate'>{scopeName}</span>
    </span>
  );

  const filter =
    selection.kind === 'department' ? (
      <label
        className='flex items-center gap-2 text-sm'
        title={hasChildren ? undefined : t('members.noSubDepartments')}
      >
        <Switch
          // A department without sub-departments has nothing to include; the switch stays off and says why.
          checked={hasChildren && list.includeDescendants}
          disabled={!hasChildren}
          onCheckedChange={(checked) =>
            list.update({ descendants: checked ? null : '0', page: null })
          }
        />
        {t('members.includeDescendants')}
        {hasChildren ? null : (
          <span className='text-xs text-muted-foreground'>
            {t('members.noSubDepartments')}
          </span>
        )}
      </label>
    ) : selection.kind === 'person' ? null : (
      <SegmentedFilter
        label={t('members.filter.label')}
        value={list.assignment}
        options={FILTERS.map((value) => ({
          value,
          label: t(`members.filter.${value}`),
          count: tree.data?.totals[value],
        }))}
        onChange={(value) =>
          list.update({
            assignment: value === 'all' ? null : value,
            page: null,
          })
        }
        className={cn(mobile && 'w-full')}
      />
    );

  const toolbarActions = (
    <>
      <MemberActionButtons
        onOpen={openAction}
        className={cn(mobile && 'block empty:hidden')}
      />
      {access.manage && membersRead ? (
        <Button
          // A workspace that styles only the buttons adding a department keeps this one secondary to them.
          variant={createButtonVariant(
            addMembersButton ?? (createButton && 'outline'),
            'default',
          )}
          onClick={addMembers}
          className={cn(mobile && 'w-full')}
        >
          <UserPlusIcon />
          {t('addMembers.title')}
        </Button>
      ) : null}
    </>
  );

  const rows = members.data?.data ?? [];
  // What narrows the list below everyone in the scope; Clear filters undoes it.
  const narrowed =
    selection.kind === 'person' ||
    (selection.kind === 'all'
      ? list.assignment !== 'all'
      : hasChildren && !list.includeDescendants);
  const clearFilters = () =>
    selection.kind === 'person'
      ? clearSearch()
      : list.update({ assignment: null, descendants: null, page: null });
  const body = (
    <DataTable
      {...table}
      columns={columns}
      data={rows}
      getRowId={(row) => row.user.id}
      manualPagination
      manualSorting
      rowCount={members.data?.meta.total ?? 0}
      showSelectedCount={false}
      paginationSummary={
        members.data
          ? t('pager.total.people', { count: members.data.meta.total })
          : undefined
      }
      loading={members.loading}
      loadingIdentity={membersKey}
      listState={resolveListState(
        {
          data: members.data,
          error: table.error ?? members.failure,
          isPending: members.loading && !members.data,
        },
        members.data?.meta.total ?? 0,
        narrowed,
      )}
      placeholder={{
        empty: { icon: <UsersIcon />, title: t('empty.noMembers') },
        noResults:
          selection.kind === 'all' && list.assignment === 'unassigned'
            ? { title: t('empty.allAssigned'), description: null }
            : selection.kind === 'department'
              ? { title: t('empty.noMembers') }
              : undefined,
      }}
      onRetry={members.reload}
      onClearFilters={narrowed && !rows.length ? clearFilters : undefined}
      // A phone has no header to sort from: its filter leads the row that holds the table's own Sort menu.
      search={mobile ? (filter ?? undefined) : undefined}
      getColumnLabel={() => t('members.columns.name')}
      renderCard={({ original: row }, card) => (
        <article
          aria-label={row.user.name}
          className='flex items-start gap-3 rounded-lg border p-4'
        >
          <div className='min-w-0 flex-1 space-y-1'>
            <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
              <MemberName row={row} departmentId={listedDepartment} />
              <span className='font-mono text-sm text-muted-foreground'>
                {row.user.username}
              </span>
            </div>
            {row.assignments.length === 0 ? (
              <p className='text-sm text-muted-foreground'>
                {t('people.noDepartment')}
              </p>
            ) : (
              row.assignments.map((item, position) => (
                <p
                  key={item.id}
                  className={cn(
                    'flex flex-wrap items-center gap-1 text-sm',
                    position > 0 && 'text-muted-foreground',
                  )}
                >
                  <span>{item.departmentPath}</span>
                  {item.jobTitleName ? (
                    <span className='text-muted-foreground'>
                      · {item.jobTitleName}
                    </span>
                  ) : null}
                  {!item.isPrimary ? (
                    <StatusBadge>{t('members.concurrentTag')}</StatusBadge>
                  ) : null}
                </p>
              ))
            )}
          </div>
          {card.actions}
        </article>
      )}
    />
  );

  const treeBody = tree.failure ? (
    <ListError density='inline' onRetry={tree.reload} retrying={tree.loading} />
  ) : !tree.data ? (
    <LoadingRows rows={8} />
  ) : (
    <DepartmentTreeView
      tree={tree.data}
      index={index}
      selection={selection}
      onSelect={select}
      canManage={access.manage}
      onAction={() => setSheet(false)}
      highlight={highlight?.kind === 'department' ? highlight : undefined}
    />
  );

  const searchBox = (
    <DirectorySearchBox
      inputRef={searchRef}
      inputProps={search.inputProps}
      onClear={clearSearch}
    />
  );
  const found = selection.kind === 'person' ? rows[0] : undefined;
  const searchResults = (
    <DirectorySearchResults
      text={search.text}
      search={results}
      selection={selection}
      selectedPerson={
        found && {
          ...found.user,
          primaryDepartmentPath: found.assignments.find(
            (item) => item.isPrimary,
          )?.departmentPath,
        }
      }
      onSelect={selectResult}
      onClear={clearSearch}
    />
  );

  let layout: ReactElement;
  // Until the first tree arrives the page shows a neutral placeholder, so neither the list's actions nor the empty box
  // flash. The organization has no department the viewer can read: one message replaces the page's whole content, and
  // its header offers the first department. A filter, a reload, a failure or departments without people keep the page as it is; a failed
  // reload shows the tree's retry even when the last known tree was empty.
  if (!knownTree && !tree.failure) {
    layout = <DirectoryLoading label={t('common.loading')} />;
  } else if (noDepartments) {
    layout = (
      <ListEmpty
        icon={<Building2Icon />}
        title={t('empty.departmentsTitle')}
        description={t(
          access.manage ? 'empty.departmentsHint' : 'empty.departmentsReadOnly',
        )}
        // Embedded without the module's header, the page offers the first department and the other plugins' actions itself.
        action={
          !framed ? (
            <div className='flex flex-wrap items-center justify-center gap-2 empty:hidden'>
              <MemberActionButtons emptyOnly onOpen={openAction} />
              {canAddDepartment ? (
                <Button variant={firstVariant} onClick={addDepartment}>
                  <PlusIcon />
                  {addLabel}
                </Button>
              ) : null}
            </div>
          ) : undefined
        }
      />
    );
  } else if (mobile) {
    layout = (
      <div className='space-y-3'>
        <div className='flex gap-2'>
          <Button
            variant='outline'
            className='min-w-0 flex-1 justify-between gap-2'
            aria-label={t('tree.switch')}
            onClick={() => setSheet(true)}
          >
            <span className='flex min-w-0 items-center gap-2'>
              <ScopeIcon />
              <span className='truncate font-semibold'>{scopeName}</span>
            </span>
            <ChevronDownIcon />
          </Button>
          {selectedDepartment ? (
            <DepartmentActions
              department={selectedDepartment}
              index={index}
              canManage={access.manage}
            />
          ) : null}
          {canAddDepartment ? (
            <Button
              variant={createButtonVariant(createButton, 'outline')}
              size='icon'
              aria-label={t('department.add')}
              onClick={addDepartment}
            >
              <PlusIcon />
            </Button>
          ) : null}
        </div>
        {searchBox}
        {searching ? (
          // Scrolls on its own, so the list stays in reach below a long result.
          <div className='max-h-[42dvh] overflow-y-auto rounded-xl border bg-card p-2'>
            {searchResults}
          </div>
        ) : null}
        <section
          ref={listRef}
          aria-label={t('members.listLabel')}
          className='space-y-3'
        >
          <div className='space-y-3 empty:hidden'>{toolbarActions}</div>
          {body}
        </section>
        <Sheet open={sheet} onOpenChange={setSheet}>
          <SheetContent
            side='bottom'
            showCloseButton={false}
            // The side variant, as the sheet's own bottom height is; a plain height loses to it and a long tree grows past the screen.
            className='gap-0 rounded-t-xl p-0 data-[side=bottom]:h-[90dvh]'
          >
            <SheetHeader className='flex-row items-center justify-between border-b px-4 py-3'>
              <SheetTitle className='text-lg'>{t('tree.title')}</SheetTitle>
              <div className='flex items-center gap-2'>
                {canAddDepartment ? (
                  <Button
                    variant={createButtonVariant(createButton, 'default')}
                    onClick={() => {
                      setSheet(false);
                      addDepartment();
                    }}
                  >
                    <PlusIcon />
                    {t('department.add')}
                  </Button>
                ) : null}
                <Button
                  variant='ghost'
                  size='icon-sm'
                  className='max-sm:size-[44px]'
                  aria-label={t('actions.close')}
                  onClick={() => setSheet(false)}
                >
                  <XIcon />
                </Button>
              </div>
            </SheetHeader>
            <div className='min-h-0 flex-1 overflow-y-auto p-2'>{treeBody}</div>
          </SheetContent>
        </Sheet>
      </div>
    );
  } else {
    layout = (
      // The tree takes less of a page that shares the window with a panel of the host's.
      <div className='@container'>
        <div className='grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)] @min-[56rem]:grid-cols-[22.5rem_minmax(0,1fr)]'>
          <section
            aria-label={t('tree.title')}
            className='flex max-h-[calc(100dvh-12rem)] min-h-96 flex-col overflow-hidden rounded-xl border bg-card lg:sticky lg:top-4'
          >
            <div className='flex items-center justify-between gap-2 border-b px-4 py-3'>
              <h2 className='font-semibold'>{t('tree.title')}</h2>
              {canAddDepartment ? (
                <Button
                  variant={createButtonVariant(createButton, 'outline')}
                  size='sm'
                  onClick={addDepartment}
                >
                  <PlusIcon />
                  {t('department.add')}
                </Button>
              ) : null}
            </div>
            <div className='p-3 pb-2'>{searchBox}</div>
            <div className='min-h-0 flex-1 overflow-y-auto px-2 pb-3'>
              {searching ? searchResults : treeBody}
            </div>
          </section>
          {/* Laid out like the Users list: the toolbar above the table, its pagination below. */}
          <section
            ref={listRef}
            aria-label={t('members.listLabel')}
            className='flex min-w-0 flex-col gap-4'
          >
            {/* One toolbar row: the current scope, its filter, and the actions on the far side. */}
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='flex min-w-0 flex-wrap items-center gap-3'>
                {selection.kind === 'person' ? null : scope}
                {selection.kind === 'department' ? (
                  <span aria-hidden className='h-4 w-px bg-border' />
                ) : null}
                {filter}
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                {toolbarActions}
              </div>
            </div>
            {body}
          </section>
        </div>
      </div>
    );
  }

  // The drawers stay at one place in the tree whichever layout shows, so switching between the phone and the desktop
  // layout keeps an open drawer's state (an import's chosen file and check result) and its focus.
  return (
    <>
      {layout}
      <Outlet context={outlet} />
    </>
  );
}
