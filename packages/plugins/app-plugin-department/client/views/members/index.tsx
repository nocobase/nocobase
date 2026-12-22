import { useService } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  Building2Icon,
  ChevronDownIcon,
  PlusIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from 'lucide-react';
import {
  Fragment,
  useCallback,
  useMemo,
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
import {
  DirectoryEmpty,
  DirectoryLoading,
} from '../../components/directory-empty.js';
import { Pager } from '../../components/pager.js';
import { pageSizeParam, parsePageSize } from '../../lib/pagination.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '../../components/ui/empty.js';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import {
  ToggleGroup,
  ToggleGroupItem,
} from '../../components/ui/toggle-group.js';
import { departmentClientExtensionsToken } from '../../extensions.js';
import { useIsMobile } from '../../hooks/use-mobile.js';
import { useDepartmentAccess } from '../../lib/access.js';
import {
  useDepartmentApi,
  useLoad,
  type AssignmentFilter,
  type MemberRow,
} from '../../lib/api.js';
import { indexDepartments } from '../../lib/tree.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import type { MembersOutletContext } from './context.js';
import {
  DepartmentActions,
  DepartmentTreeView,
  DirectorySearchBox,
  DirectorySearchResults,
  type TreeSelection,
} from './tree-panel.js';

const FILTERS: readonly AssignmentFilter[] = ['all', 'assigned', 'unassigned'];

/** The list's state in the URL, so a link, a refresh and Back restore the selected department, filter and page. */
function useListParams() {
  const [params, setParams] = useSearchParams();
  const department = params.get('department');
  const person = params.get('person');
  const assignmentParam = params.get('assignment');
  const assignment: AssignmentFilter = FILTERS.includes(
    assignmentParam as AssignmentFilter,
  )
    ? (assignmentParam as AssignmentFilter)
    : 'all';
  const includeDescendants = params.get('descendants') !== '0';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const pageSize = parsePageSize(params.get('pageSize'));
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
    personName: params.get('personName'),
    assignment,
    includeDescendants,
    page,
    pageSize,
    update,
  };
}

/** Lets a department path wrap after each "/", so a deep one does not widen its column. */
function breakable(path: string): ReactElement[] {
  return path.split('/').map((name, position, names) => (
    <Fragment key={names.slice(0, position + 1).join('/')}>
      {position > 0 ? (
        <>
          /<wbr />
        </>
      ) : null}
      {name}
    </Fragment>
  ));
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
  const extensions = useService(departmentClientExtensionsToken);
  const list = useListParams();
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState(false);
  const tree = useLoad(() => api.tree(), 'tree', {
    enabled: access.read,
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
    ? { kind: 'person', id: list.person, name: list.personName ?? '' }
    : department
      ? { kind: 'department', id: department }
      : { kind: 'all' };
  const membersKey = JSON.stringify([
    selection,
    list.assignment,
    list.includeDescendants,
    list.page,
    list.pageSize,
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
                page: list.page,
                pageSize: list.pageSize,
              }
            : {
                assignment: list.assignment,
                page: list.page,
                pageSize: list.pageSize,
              },
      ),
    membersKey,
    { enabled: access.read },
  );
  const reloadTree = tree.reload;
  const reloadMembers = members.reload;
  const reload = useCallback(() => {
    reloadTree();
    reloadMembers();
  }, [reloadTree, reloadMembers]);
  const refreshLabel = t('common.refresh');
  const refreshing = tree.loading || members.loading;
  const headerActions = useMemo(
    () =>
      access.read ? (
        <RefreshButton
          label={refreshLabel}
          refreshing={refreshing}
          onRefresh={reload}
        />
      ) : null,
    [access.read, refreshLabel, refreshing, reload],
  );
  useDepartmentFrameActions(headerActions);
  const select = useCallback(
    (next: TreeSelection) => {
      setQuery('');
      setSheet(false);
      list.update({
        department: next.kind === 'department' ? next.id : null,
        person: next.kind === 'person' ? next.id : null,
        personName: next.kind === 'person' ? next.name : null,
        page: null,
      });
    },
    [list],
  );
  const outlet: MembersOutletContext = {
    reload,
    select: (id) => select(id ? { kind: 'department', id } : { kind: 'all' }),
    tree: tree.data,
    selectedDepartmentId: department,
    canManage: access.manage,
    listPath,
  };
  if (!access.loading && !access.read) return <NoAccess />;

  const hasChildren = department
    ? index.children(department).length > 0
    : false;
  const selectedDepartment = department
    ? index.byId.get(department)
    : undefined;
  const actions = extensions.memberListActions.list();
  // Drawers keep the list's query, so closing one returns to the same department, filter and page.
  const open = (pathname: string) =>
    void navigate({ pathname, search: location.search });
  const addDepartment = () => open('departments/new');
  const addMembers = () => open('add');
  const editMember = (row: MemberRow) =>
    open(`users/${encodeURIComponent(row.user.id)}`);

  // What the list shows, named once for the desktop toolbar and the phone's department bar; the pager states the count.
  const scopeName =
    selection.kind === 'department'
      ? (selectedDepartment?.name ?? '')
      : selection.kind === 'person'
        ? selection.name
        : list.assignment === 'all'
          ? t('tree.allPeople')
          : // Assigned or Unassigned under Everyone: the list shows only those people, so the scope says so.
            t(`members.filter.${list.assignment}`);
  const ScopeIcon =
    selection.kind === 'department'
      ? Building2Icon
      : selection.kind === 'person'
        ? UserIcon
        : UsersIcon;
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
    ) : selection.kind === 'person' ? (
      <div className='flex items-center gap-2 text-sm'>
        {mobile ? (
          <span>{t('members.onlyPerson', { name: selection.name })}</span>
        ) : null}
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label={t('members.clearPerson')}
          onClick={() => select({ kind: 'all' })}
        >
          <XIcon />
        </Button>
      </div>
    ) : (
      <ToggleGroup
        aria-label={t('members.filter.label')}
        value={[list.assignment]}
        onValueChange={(next: string[]) => {
          if (next[0])
            list.update({
              assignment: next[0] === 'all' ? null : next[0],
              page: null,
            });
        }}
        variant='outline'
        className={cn('rounded-lg bg-muted p-0.5', mobile && 'w-full')}
      >
        {FILTERS.map((key) => (
          <ToggleGroupItem
            key={key}
            value={key}
            className={cn(
              'border-0 data-pressed:bg-background data-pressed:shadow-sm',
              mobile && 'flex-1',
            )}
          >
            {t(`members.filter.${key}`)}
            <span className='ms-1 text-xs text-muted-foreground'>
              {tree.data?.totals[key] ?? ''}
            </span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    );

  const toolbarActions = (
    <>
      {actions.map((action) => (
        <span
          key={action.key}
          data-member-action={action.key}
          className={cn(mobile && 'block empty:hidden')}
        >
          {action.render({
            open: () => open(`actions/${encodeURIComponent(action.key)}`),
          })}
        </span>
      ))}
      {access.manage ? (
        <Button onClick={addMembers} className={cn(mobile && 'w-full')}>
          <UserPlusIcon />
          {t('addMembers.title')}
        </Button>
      ) : null}
    </>
  );

  const rows = members.data?.data ?? [];
  const leaderHere = (row: MemberRow) =>
    selection.kind === 'department' &&
    row.assignments.some(
      (item) => item.departmentId === selection.id && item.isLeader,
    );
  const emptyText =
    selection.kind === 'all' && list.assignment === 'unassigned'
      ? t('empty.allAssigned')
      : t('empty.noMembers');
  const body = members.error ? (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{t('common.loadFailed')}</EmptyTitle>
        <EmptyDescription>
          <Button variant='outline' onClick={members.reload}>
            {t('common.retry')}
          </Button>
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  ) : !members.data ? (
    <LoadingRows />
  ) : rows.length === 0 ? (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{emptyText}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  ) : mobile ? (
    <ul
      aria-label={t('members.listLabel')}
      className={cn('divide-y', members.loading && 'opacity-60')}
    >
      {rows.map((row) => (
        // ui-component-exception: phone card list paired with the department bar; the plugin has no DataTable dependency
        <li key={row.user.id}>
          {/* ui-component-exception: a whole card opens the editor on a phone, as the design asks */}
          <div
            role='button'
            tabIndex={0}
            onClick={() => editMember(row)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') editMember(row);
            }}
            className='flex items-start gap-3 px-4 py-3 active:bg-muted'
          >
            <div className='min-w-0 flex-1 space-y-1'>
              <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                <span className='font-medium'>{row.user.name}</span>
                <span className='font-mono text-sm text-muted-foreground'>
                  {row.user.username}
                </span>
                {leaderHere(row) ? (
                  <StatusBadge tone='info'>
                    {t('members.leaderTag')}
                  </StatusBadge>
                ) : null}
                {row.user.disabled ? (
                  <StatusBadge>{t('members.disabledTag')}</StatusBadge>
                ) : null}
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
            <Button
              variant='ghost'
              className='shrink-0'
              aria-label={t(
                access.manage ? 'members.editOf' : 'members.viewOf',
                { name: row.user.name },
              )}
              onClick={(event) => {
                event.stopPropagation();
                editMember(row);
              }}
            >
              {access.manage ? t('common.edit') : t('common.view')}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <Table className={cn(members.loading && 'opacity-60')}>
      <TableHeader>
        <TableRow>
          {/* The minimal width shrinks a column to its unwrapped content; department and job title share the rest. */}
          <TableHead className='w-px'>{t('members.columns.name')}</TableHead>
          <TableHead className='w-px'>
            {t('members.columns.username')}
          </TableHead>
          <TableHead>{t('members.columns.department')}</TableHead>
          <TableHead>{t('members.columns.jobTitle')}</TableHead>
          <TableHead className='w-px'>
            <span className='sr-only'>{t('common.actions')}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          // The toolbar already names the selected department, so a direct member's row lists only the others. A member
          // of a sub-department keeps the departments inside the scope.
          const here =
            selection.kind === 'department'
              ? row.assignments.find(
                  (item) => item.departmentId === selection.id,
                )
              : undefined;
          const listed = here ? [] : row.assignments;
          const alsoInScope = here
            ? row.assignments.filter((item) => item !== here)
            : [];
          const others = [...alsoInScope, ...row.otherAssignments];
          // Every job title inside the scope, the selected department's first.
          const titled = here ? [here, ...alsoInScope] : row.assignments;
          return (
            <TableRow key={row.user.id} className='align-top'>
              <TableCell>
                <span className='inline-flex items-center gap-2'>
                  {row.user.name}
                  {leaderHere(row) ? (
                    <StatusBadge tone='info'>
                      {t('members.leaderTag')}
                    </StatusBadge>
                  ) : null}
                  {row.user.disabled ? (
                    <StatusBadge>{t('members.disabledTag')}</StatusBadge>
                  ) : null}
                </span>
              </TableCell>
              <TableCell>{row.user.username}</TableCell>
              <TableCell className='whitespace-normal'>
                {row.assignments.length === 0 ? (
                  <span className='text-muted-foreground'>
                    {t('people.noDepartment')}
                  </span>
                ) : null}
                {listed.map((item, position) => (
                  // ui-component-exception: lines of one cell, one per assignment
                  <div
                    key={item.id}
                    className={cn(position > 0 && 'text-muted-foreground')}
                  >
                    {breakable(item.departmentPath)}
                  </div>
                ))}
                {others.map((item) => (
                  // ui-component-exception: lines of one cell, one per assignment
                  <div key={item.id}>
                    {breakable(
                      t('members.alsoIn', { department: item.departmentPath }),
                    )}
                  </div>
                ))}
              </TableCell>
              <TableCell className='whitespace-normal'>
                {titled.map((item, position) => (
                  // ui-component-exception: lines of one cell, one per assignment
                  <div
                    key={item.id}
                    // A usual title keeps one line however long the paths beside it are; only a long one wraps.
                    className={cn(
                      'w-max max-w-48',
                      position > 0 && 'text-muted-foreground',
                    )}
                  >
                    {item.jobTitleName ?? '—'}
                    {item.jobTitleName && !item.jobTitleEnabled ? (
                      <span className='ms-1 text-xs text-muted-foreground'>
                        ({t('jobTitle.disabledSuffix')})
                      </span>
                    ) : null}
                  </div>
                ))}
              </TableCell>
              <TableCell className='text-end'>
                <Button
                  variant='ghost'
                  size='sm'
                  aria-label={t(
                    access.manage ? 'members.editOf' : 'members.viewOf',
                    { name: row.user.name },
                  )}
                  onClick={() => editMember(row)}
                >
                  {access.manage ? t('common.edit') : t('common.view')}
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );

  const treeBody = tree.error ? (
    <div className='space-y-2 p-4 text-center text-sm'>
      <p className='text-destructive'>{t('common.loadFailed')}</p>
      <Button variant='outline' size='sm' onClick={tree.reload}>
        {t('common.retry')}
      </Button>
    </div>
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
    />
  );

  const pager = members.data ? (
    <Pager
      unit='people'
      total={members.data.meta.total}
      page={list.page}
      pageSize={list.pageSize}
      onPage={(page) => list.update({ page: page === 1 ? null : String(page) })}
      onPageSize={(size) =>
        list.update({ pageSize: pageSizeParam(size), page: null })
      }
    />
  ) : null;

  let layout: ReactElement;
  // Until the first tree arrives the page shows a neutral placeholder, so neither the list's actions nor the empty box
  // flash. The organization has no department the viewer can read: the page's whole content becomes one box offering
  // the first department. A filter, a reload, a failure or departments without people keep the page as it is; a failed
  // reload shows the tree's retry even when the last known tree was empty.
  if (!knownTree && !tree.error) {
    layout = <DirectoryLoading label={t('common.loading')} />;
  } else if (knownTree && knownTree.departments.length === 0 && !tree.error) {
    layout = (
      <DirectoryEmpty
        icon={<Building2Icon className='size-5' />}
        title={t('empty.departmentsTitle')}
        description={t(
          access.manage ? 'empty.departmentsHint' : 'empty.departmentsReadOnly',
        )}
        action={
          access.manage ? (
            <Button onClick={addDepartment}>
              <PlusIcon />
              {t('department.add')}
            </Button>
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
          {access.manage ? (
            <Button
              variant='outline'
              size='icon'
              aria-label={t('department.add')}
              onClick={addDepartment}
            >
              <PlusIcon />
            </Button>
          ) : null}
        </div>
        <DirectorySearchBox value={query} onChange={setQuery} />
        {query.trim() ? (
          <div className='rounded-xl border bg-card p-2'>
            <DirectorySearchResults
              query={query}
              onSelect={select}
              onClear={() => setQuery('')}
            />
          </div>
        ) : (
          <div className='overflow-hidden rounded-xl border bg-card'>
            <div className='space-y-3 border-b p-4'>
              {filter}
              {toolbarActions}
            </div>
            {body}
            {pager}
          </div>
        )}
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
                {access.manage ? (
                  <Button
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
      <div className='grid items-start gap-4 lg:grid-cols-[22.5rem_minmax(0,1fr)]'>
        <section
          aria-label={t('tree.title')}
          className='flex max-h-[calc(100dvh-12rem)] min-h-96 flex-col overflow-hidden rounded-xl border bg-card lg:sticky lg:top-4'
        >
          <div className='flex items-center justify-between gap-2 border-b px-4 py-3'>
            <h2 className='font-semibold'>{t('tree.title')}</h2>
            {access.manage ? (
              <Button variant='outline' size='sm' onClick={addDepartment}>
                <PlusIcon />
                {t('department.add')}
              </Button>
            ) : null}
          </div>
          <div className='p-3 pb-2'>
            <DirectorySearchBox value={query} onChange={setQuery} />
          </div>
          <div className='min-h-0 flex-1 overflow-y-auto px-2 pb-3'>
            {query.trim() ? (
              <DirectorySearchResults
                query={query}
                onSelect={select}
                onClear={() => setQuery('')}
              />
            ) : (
              treeBody
            )}
          </div>
        </section>
        {/* Framed like the Users list: the toolbar above, the table in its own bordered box, the pager below it. */}
        <section
          aria-label={t('members.listLabel')}
          className='flex min-w-0 flex-col gap-4'
        >
          {/* One toolbar row: the current scope, its filter, and the actions on the far side. */}
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex min-w-0 flex-wrap items-center gap-3'>
              {scope}
              {selection.kind === 'department' ? (
                <span aria-hidden className='h-4 w-px bg-border' />
              ) : null}
              {filter}
            </div>
            <div className='flex flex-wrap items-center gap-2'>
              {toolbarActions}
            </div>
          </div>
          <div className='overflow-hidden rounded-lg border'>{body}</div>
          {pager}
        </section>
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
