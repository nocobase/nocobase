/**
 * The body of the Members page (`/settings/organization/members`). On the left, "All people"
 * with the number of people, then the department tree with each department's members including sub-departments; the
 * search box above finds departments and people and lists them as two groups. "All people" is selected by default;
 * `?department=<id>` selects that department. On the right, the people of the selection, with "All" and "No
 * department" tabs for everyone, and "Include sub-departments" and "This department only" for a department; a search
 * lists the matching people and a picked person shows alone. With `organization:manage`, every person's "Change
 * departments" saves their departments at once, checked people are moved together with "Change departments in
 * bulk", and "Add members" adds people to the selected department. There are no dates and positions never
 * appear.
 */
import { useToaster } from '@nocobase/app-client';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  SearchIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useSearchParams } from 'react-router';

import { cn } from 'cn';
import { AddMembersDialog } from './add-members-dialog.js';
import { DepartmentTree } from './department-tree.js';
import { ErrorAlert } from './dialogs.js';
import { EditDepartmentsDialog } from './edit-departments-dialog.js';
import { Panel, TwoPanes } from './panel.js';
import { OrganizationSetupNotice } from './setup-notice.js';
import { StatusBadge } from './status-badge.js';
import { TransferDialog } from './transfer-dialog.js';
import { Button } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './ui/empty.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from './ui/input-group.js';
import { Skeleton } from './ui/skeleton.js';
import { Spinner } from './ui/spinner.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table.js';
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';
import { useCanManage } from '../lib/access.js';
import {
  useLoad,
  useOrganizationApi,
  type MemberPage,
  type MemberView,
  type OrganizationSearch,
  type UserDepartment,
} from '../lib/api.js';
import { useErrorMessage, useOrganizationTranslation } from '../lib/i18n.js';
import { buildTree, departmentPath } from '../lib/tree.js';

const PAGE_SIZE = 20;
const ALL = 'all';

/** A person picked from the search results: the table shows them alone. */
type SearchedUser = OrganizationSearch['users'][number];

/** The picked person as the table's only row, built from the search result rather than a second, fuzzy query. */
function personPage(user: SearchedUser): MemberPage {
  return {
    data: [
      {
        user: {
          id: user.id,
          nickname: user.nickname,
          username: user.username,
          email: user.email,
        },
        isHead: user.departments.some((row) => row.isHead),
        isMain: user.departments.some((row) => row.isMain),
        departments: [...user.departments].sort(
          (a, b) => Number(b.isMain) - Number(a.isMain),
        ),
      },
    ],
    meta: { total: 1, page: 1, pageSize: PAGE_SIZE },
  };
}

export function MembersView(): ReactElement {
  const { t } = useOrganizationTranslation();
  const api = useOrganizationApi();
  const toaster = useToaster();
  const message = useErrorMessage();
  const canManage = useCanManage();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [person, setPerson] = useState<SearchedUser>();
  const [unassigned, setUnassigned] = useState(false);
  // Remembered while moving between departments.
  const [includeDescendants, setIncludeDescendants] = useState(true);
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set());
  const [editing, setEditing] = useState<MemberView>();
  const [transferring, setTransferring] = useState(false);
  const [adding, setAdding] = useState(false);
  // The page re-renders the header while the dialog is open, so focus is sent back to the button explicitly.
  const addButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const departments = useLoad(() => api.departments(), 'departments');
  const tree = useMemo(
    () => buildTree(departments.data ?? []),
    [departments.data],
  );
  const hasDepartments = tree.roots.length > 0;
  // Each save counts up; a list or a search remembers the count when it was asked for, so one asked for before a save
  // is old.
  const saves = useRef(0);
  const askedAt = useRef(new WeakMap<object, number>());
  const remember = <T extends object>(answer: T, at: number): T => {
    askedAt.current.set(answer, at);
    return answer;
  };
  const results = useLoad(
    () => {
      const at = saves.current;
      return api.search(search).then((found) => remember(found, at));
    },
    `search:${search}`,
    { enabled: search.length > 0 },
  );
  const requested = params.get('department');
  const selected =
    requested && requested !== ALL ? tree.byId.get(requested) : undefined;
  // `?department=<id>` waits for the tree to tell which department it names instead of first listing everyone.
  const resolving =
    Boolean(requested && requested !== ALL) && !departments.data;
  const hasChildren = selected
    ? (tree.children.get(selected.id)?.length ?? 0) > 0
    : false;
  const descendants = hasChildren && includeDescendants;
  const mode = person
    ? 'person'
    : search
      ? 'search'
      : selected
        ? 'department'
        : 'all';
  // The number beside "All people" counts accounts, which no change on this page alters: it is kept from the everyone
  // list once seen. A department opened first, such as through `?department=<id>`, has its own list bring it along.
  const [allCount, setAllCount] = useState<number>();
  const members = useLoad(
    () => {
      const at = saves.current;
      const fresh = (listed: MemberPage) => remember(listed, at);
      if (mode === 'department' && selected)
        return api
          .members(selected.id, {
            includeDescendants: descendants,
            ...(allCount === undefined ? { includePeopleTotal: true } : {}),
            page,
            pageSize: PAGE_SIZE,
          })
          .then(fresh);
      return api
        .allMembers({
          ...(mode === 'search' ? { q: search } : {}),
          unassigned: mode === 'all' && unassigned,
          page,
          pageSize: PAGE_SIZE,
        })
        .then(fresh);
    },
    `${mode}:${selected?.id ?? ''}:${search}:${descendants}:${unassigned}:${page}`,
    { enabled: mode !== 'person' && !resolving },
  );
  // A person picked from a search before any list answered has no list to bring the number, so it is asked for once.
  const everyone = useLoad(
    () => api.allMembers({ page: 1, pageSize: 1 }),
    'everyone',
    { enabled: mode === 'person' && allCount === undefined },
  );
  const listed =
    mode === 'all'
      ? members.data?.meta.counts?.all
      : mode === 'department'
        ? members.data?.meta.peopleTotal
        : undefined;
  const asked = everyone.data?.meta.counts?.all;
  useEffect(() => {
    if (listed !== undefined) setAllCount(listed);
  }, [listed]);
  useEffect(() => {
    if (asked !== undefined) setAllCount((known) => known ?? asked);
  }, [asked]);
  const total = listed ?? allCount ?? asked;
  const counts = members.data?.meta.counts;
  // A page past the end, such as after moving the last person on the last page, falls back to the last page left.
  const lastPage = members.data
    ? Math.max(1, Math.ceil(members.data.meta.total / PAGE_SIZE))
    : page;
  useEffect(() => {
    if (mode !== 'person' && page > lastPage) setPage(lastPage);
  }, [mode, page, lastPage]);
  const shown = person ? personPage(person) : members.data;
  const writable = canManage && hasDepartments;

  // After a save, the whole table is out of date until a read asked for after the save answers: a list asked for
  // after it, or the picked person's departments read again by ID. A save can change people besides the one edited,
  // such as a department manager it replaces, so until then nothing on the table can be checked, edited or moved in
  // bulk, and the page says it is refreshing. A list or a search answered before the save is never used to start an
  // edit. The checked people the save did not change stay checked, and a bulk change moves exactly the checked people.
  const [lastSave, setLastSave] = useState(0);
  const [personRead, setPersonRead] = useState<{
    readonly id: string;
    readonly failed: boolean;
  }>();
  const reads = useRef(0);
  // Only a list asked for after the latest save and answered unlocks the table: no list at all, such as while a read
  // fails or its retry is pending, is not a fresh one.
  const listFresh = Boolean(
    members.data && (askedAt.current.get(members.data) ?? -1) >= lastSave,
  );
  const listOld = lastSave > 0 && !listFresh;
  const locked = person ? personRead !== undefined : listOld;
  const readPerson = (current: SearchedUser) => {
    // Only the latest read counts: an earlier one answering late is dropped.
    const read = ++reads.current;
    setPersonRead({ id: current.id, failed: false });
    api.userDepartments(current.id).then(
      (rows) => {
        if (read !== reads.current) return;
        setPerson((shown) =>
          shown?.id === current.id
            ? { ...shown, departments: [...rows] }
            : shown,
        );
        setPersonRead(undefined);
      },
      () => {
        if (read === reads.current)
          setPersonRead({ id: current.id, failed: true });
      },
    );
  };
  const pickPerson = (user?: SearchedUser) => {
    setPerson(user);
    // A search answered before the latest save may show departments it replaced: read the person again by ID.
    const at = results.data ? (askedAt.current.get(results.data) ?? -1) : -1;
    if (user && at < saves.current) readPerson(user);
    else {
      reads.current++;
      setPersonRead(undefined);
    }
  };
  const saved = (ids: readonly string[]) => {
    setLastSave(++saves.current);
    // A changed person is unchecked: checking them again starts from what was saved.
    setPicked((current) => {
      const next = new Set(current);
      for (const id of ids) next.delete(id);
      return next;
    });
  };
  const movable = [...picked];
  // A failed list shows its own error and retry in place of the refreshing note.
  const refreshing =
    writable && locked && (person ? !personRead?.failed : !members.error);
  // A list that fails to load again shows its error and retry in place of its rows; a picked person keeps the row.
  const refreshFailed = Boolean(person && personRead?.failed);

  // Changing the department, the tab or the search clears the selection; turning pages keeps it.
  const reset = () => {
    setPage(1);
    setPicked(new Set());
  };
  const select = (id: string) => {
    pickPerson(undefined);
    setQuery('');
    setSearch('');
    reset();
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (id === ALL) next.delete('department');
        else next.set('department', id);
        return next;
      },
      { replace: true },
    );
  };
  // Reloading keeps the shown rows until the answer arrives, so focus returns to the button that opened a dialog.
  const refresh = () => {
    members.reload();
    departments.reload();
  };
  const versioned = (title: string, version?: number | null) =>
    version ? t('toasts.versioned', { title, version }) : title;

  let left: ReactNode;
  if (departments.error && !departments.data) {
    left = (
      <div className='space-y-3'>
        <ErrorAlert message={message(departments.error)} />
        <Button variant='outline' onClick={departments.reload}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  } else if (!departments.data) {
    left = <Skeleton className='h-48 w-full' />;
  } else if (search) {
    left = (
      <SearchResults
        results={results.data}
        error={results.error}
        onDepartment={select}
        onPerson={(user) => {
          pickPerson(user);
          setQuery('');
          setSearch('');
          reset();
        }}
      />
    );
  } else {
    left = (
      <div className='space-y-1'>
        <Button
          variant='ghost'
          aria-pressed={mode === 'all'}
          className={cn(
            'h-auto min-h-9 w-full justify-between px-2 font-normal',
            mode === 'all' && 'bg-accent font-medium text-accent-foreground',
          )}
          onClick={() => select(ALL)}
        >
          <span className='flex items-center gap-2'>
            <UsersIcon className='size-4 text-muted-foreground' />
            {t('members.allPeople')}
          </span>
          {total !== undefined ? (
            <span className='text-xs text-muted-foreground tabular-nums'>
              {total}
            </span>
          ) : null}
        </Button>
        {hasDepartments ? (
          <>
            <div className='border-t' role='separator' />
            <DepartmentTree
              label={t('tree.title')}
              roots={tree.roots}
              {...(selected && mode === 'department'
                ? { selectedId: selected.id }
                : {})}
              onSelect={(department) => select(department.id)}
              count={(department) => department.totalMemberCount}
            />
          </>
        ) : null}
      </div>
    );
  }

  const title =
    mode === 'person'
      ? t('members.personTitle', { name: person?.nickname ?? '' })
      : mode === 'search'
        ? t('members.searchTitle', { q: search })
        : mode === 'department'
          ? (selected?.name ?? '')
          : t('members.allPeople');
  const tab =
    mode === 'all'
      ? unassigned
        ? 'unassigned'
        : 'all'
      : descendants
        ? 'tree'
        : 'own';
  const tabs =
    mode === 'all'
      ? [
          { value: 'all', label: t('members.tabs.all'), count: counts?.all },
          {
            value: 'unassigned',
            label: t('members.unassigned'),
            count: counts?.unassigned,
          },
        ]
      : mode === 'department'
        ? [
            ...(hasChildren
              ? [
                  {
                    value: 'tree',
                    label: t('members.includeDescendants'),
                    count: counts?.withDescendants,
                  },
                ]
              : []),
            { value: 'own', label: t('members.tabs.own'), count: counts?.own },
          ]
        : [];

  return (
    <>
      {/* Everyone stays listed and searchable; only the ways to arrange them wait for the first department. */}
      {departments.data && !hasDepartments ? <OrganizationSetupNotice /> : null}
      <TwoPanes>
        <Panel title={t('tree.title')} labelledBy='department-tree-title'>
          <div className='space-y-3'>
            <InputGroup>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                type='search'
                value={query}
                placeholder={t('members.search')}
                aria-label={t('members.search')}
                onChange={(event) => {
                  // A new search replaces the person picked from the last one.
                  pickPerson(undefined);
                  setQuery(event.target.value);
                  reset();
                }}
              />
            </InputGroup>
            {left}
          </div>
        </Panel>
        <Panel
          labelledBy='organization-members-title'
          title={title}
          actions={
            mode === 'person' ? (
              <Button
                variant='outline'
                size='sm'
                onClick={() => {
                  pickPerson(undefined);
                  reset();
                }}
              >
                <XIcon />
                {t('members.clearPerson')}
              </Button>
            ) : writable && mode === 'department' ? (
              <Button ref={addButton} size='sm' onClick={() => setAdding(true)}>
                <UserPlusIcon />
                {t('members.add')}
              </Button>
            ) : null
          }
        >
          <div className='space-y-3'>
            {tabs.length ? (
              <ToggleGroup
                aria-label={t('members.scope')}
                variant='outline'
                size='sm'
                value={[tab]}
                onValueChange={(value) => {
                  const next = value[0];
                  if (!next) return;
                  if (mode === 'all') setUnassigned(next === 'unassigned');
                  else setIncludeDescendants(next === 'tree');
                  reset();
                }}
                className='flex-wrap'
              >
                {tabs.map((item) => (
                  <ToggleGroupItem
                    key={item.value}
                    value={item.value}
                    className='rounded-full px-3 data-pressed:bg-primary data-pressed:text-primary-foreground'
                  >
                    {item.label}
                    {item.count !== undefined ? (
                      <span className='tabular-nums'>{item.count}</span>
                    ) : null}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            ) : null}
            {writable && picked.size ? (
              <div className='flex flex-wrap items-center gap-2 text-sm'>
                <span>{t('members.picked', { count: movable.length })}</span>
                <Button
                  size='sm'
                  disabled={locked || !movable.length}
                  onClick={() => setTransferring(true)}
                >
                  {t('changes.batchTitle')}
                </Button>
                <Button
                  size='sm'
                  variant='outline'
                  onClick={() => setPicked(new Set())}
                >
                  {t('members.clearPicked')}
                </Button>
              </div>
            ) : null}
            {refreshing ? (
              <p
                role='status'
                className='flex items-center gap-2 text-sm text-muted-foreground'
              >
                <Spinner />
                {t('members.refreshing')}
              </p>
            ) : null}
            {refreshFailed ? (
              <div className='flex flex-wrap items-center gap-2'>
                <ErrorAlert message={t('members.refreshFailed')} />
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => person && readPerson(person)}
                >
                  {t('actions.retry')}
                </Button>
              </div>
            ) : null}
            <MembersTable
              loading={
                mode !== 'person' &&
                ((members.loading && !members.data) || page > lastPage)
              }
              error={mode === 'person' ? undefined : members.error}
              {...(shown ? { page: shown } : {})}
              canManage={writable}
              picked={picked}
              onPick={(ids, checked) =>
                setPicked((current) => {
                  const next = new Set(current);
                  for (const id of ids)
                    if (checked) next.add(id);
                    else next.delete(id);
                  return next;
                })
              }
              path={(id) => departmentPath(tree, id)}
              onRetry={members.reload}
              onPage={setPage}
              locked={locked}
              onEdit={setEditing}
            />
          </div>
        </Panel>
      </TwoPanes>
      <EditDepartmentsDialog
        {...(editing ? { member: editing } : {})}
        roots={tree.roots}
        onClose={() => setEditing(undefined)}
        onSaved={(result) => {
          const name = editing?.user.nickname ?? '';
          toaster.show({
            type: 'success',
            title: versioned(
              t('toasts.departmentsSaved', { name }),
              result.version,
            ),
          });
          if (editing) saved([editing.user.id]);
          // A picked person is read again: the save may also have changed them as a replaced department manager.
          if (person) readPerson(person);
          refresh();
        }}
      />
      <TransferDialog
        open={transferring && !locked}
        userIds={movable}
        roots={tree.roots}
        onClose={() => setTransferring(false)}
        onSaved={(result) => {
          toaster.show({
            type: 'success',
            title: versioned(
              t('toasts.transferred', {
                count: result.done.length,
                skipped: result.skipped.length,
              }),
              result.version,
            ),
          });
          saved(movable);
          if (person) readPerson(person);
          setPicked(new Set());
          refresh();
        }}
      />
      <AddMembersDialog
        open={adding}
        departmentId={selected?.id ?? ''}
        departmentName={selected?.name ?? ''}
        departmentPath={selected ? departmentPath(tree, selected.id) : []}
        onClose={() => setAdding(false)}
        finalFocus={addButton}
        onSubmit={async (users) => {
          if (!selected) return;
          const result = await api.addMembers(
            selected.id,
            users.map((user) => user.id),
          );
          toaster.show({
            type: 'success',
            title: t(
              result.skipped.length ? 'toasts.addedSkipped' : 'toasts.added',
              {
                added: result.added.length,
                skipped: result.skipped.length,
                department: selected.name,
              },
            ),
          });
          saved([]);
          refresh();
        }}
      />
    </>
  );
}

function SearchResults({
  results,
  error,
  onDepartment,
  onPerson,
}: {
  readonly results?: OrganizationSearch;
  readonly error?: unknown;
  readonly onDepartment: (id: string) => void;
  readonly onPerson: (user: OrganizationSearch['users'][number]) => void;
}): ReactElement {
  const { t } = useOrganizationTranslation();
  const message = useErrorMessage();
  if (error && !results) return <ErrorAlert message={message(error)} />;
  if (!results) return <Skeleton className='h-24 w-full' />;
  if (!results.departments.length && !results.users.length)
    return (
      <p className='py-6 text-center text-sm text-muted-foreground'>
        {t('search.empty')}
      </p>
    );
  const item =
    'h-auto w-full min-w-0 flex-col items-start gap-0 px-2 py-1.5 text-left font-normal whitespace-normal';
  return (
    <div className='space-y-4'>
      {results.departments.length ? (
        <section aria-labelledby='organization-search-departments'>
          <h3
            id='organization-search-departments'
            className='mb-1 px-2 text-xs font-medium text-muted-foreground'
          >
            {t('search.departments')}
          </h3>
          <ul>
            {results.departments.map((department) => (
              <li key={department.id}>
                <Button
                  variant='ghost'
                  className={item}
                  onClick={() => onDepartment(department.id)}
                >
                  <span className='max-w-full truncate text-sm'>
                    {department.name}
                  </span>
                  <span className='max-w-full truncate text-xs text-muted-foreground'>
                    {department.path.join(' / ')}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {results.users.length ? (
        <section aria-labelledby='organization-search-people'>
          <h3
            id='organization-search-people'
            className='mb-1 px-2 text-xs font-medium text-muted-foreground'
          >
            {t('search.people')}
          </h3>
          <ul>
            {results.users.map((user) => (
              <li key={user.id}>
                <Button
                  variant='ghost'
                  className={item}
                  onClick={() => onPerson(user)}
                >
                  <span className='max-w-full truncate text-sm'>
                    {user.nickname}
                    {user.username ? (
                      <span className='ml-2 text-xs text-muted-foreground'>
                        {user.username}
                      </span>
                    ) : null}
                  </span>
                  <span className='max-w-full truncate text-xs text-muted-foreground'>
                    {user.departments.length
                      ? user.departments
                          .map((department) => department.name)
                          .join(t('details.separator'))
                      : t('search.noDepartment')}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** A department's name; hovering or focusing it shows the path from the root, and its head is marked. */
function DepartmentName({
  department,
  path,
}: {
  readonly department: UserDepartment;
  readonly path: readonly string[];
}): ReactElement {
  const { t } = useOrganizationTranslation();
  const full = (department.path.length ? department.path : path).join(' / ');
  return (
    <span className='inline-flex flex-wrap items-center gap-x-1.5 gap-y-1'>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              tabIndex={0}
              className='rounded-sm whitespace-nowrap underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50'
            />
          }
          aria-label={full}
        >
          {department.name}
        </TooltipTrigger>
        <TooltipContent>{full}</TooltipContent>
      </Tooltip>
      {department.isHead ? (
        <StatusBadge tone='neutral'>{t('members.headBadge')}</StatusBadge>
      ) : null}
    </span>
  );
}

function MembersTable({
  loading,
  error,
  page,
  canManage,
  picked,
  onPick,
  path,
  onRetry,
  onPage,
  locked,
  onEdit,
}: {
  readonly loading: boolean;
  readonly error?: unknown;
  readonly page?: MemberPage;
  readonly canManage: boolean;
  readonly picked: ReadonlySet<string>;
  readonly onPick: (ids: readonly string[], checked: boolean) => void;
  readonly path: (id: string) => readonly string[];
  readonly onRetry: () => void;
  readonly onPage: (page: number) => void;
  /** Whether the rows are out of date after a save: nothing can be checked or edited until they are read again. */
  readonly locked: boolean;
  readonly onEdit: (member: MemberView) => void;
}): ReactElement {
  const { t } = useOrganizationTranslation();
  const message = useErrorMessage();
  if (error && !page)
    return (
      <div className='space-y-3'>
        <ErrorAlert message={message(error)} />
        <Button variant='outline' onClick={onRetry}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  if (loading || !page) return <Skeleton className='h-40 w-full' />;
  if (!page.data.length)
    return (
      <Empty className='py-10'>
        <EmptyHeader>
          <EmptyMedia variant='icon'>
            <UsersIcon />
          </EmptyMedia>
          <EmptyTitle>{t('members.empty.title')}</EmptyTitle>
          <EmptyDescription>
            {t(
              canManage
                ? 'members.empty.description'
                : 'members.empty.readOnly',
            )}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  const pages = Math.max(1, Math.ceil(page.meta.total / PAGE_SIZE));
  const ids = page.data.map((member) => member.user.id);
  const all = ids.length > 0 && ids.every((id) => picked.has(id));
  const some = ids.some((id) => picked.has(id));
  return (
    <div className='space-y-3'>
      <Table className='min-w-[36rem]'>
        <TableHeader>
          {/* The sticky header cell takes the header's background from the host stylesheet. */}
          <TableRow className='bg-inherit hover:bg-inherit'>
            {canManage ? (
              <TableHead className='w-10'>
                <Checkbox
                  aria-label={t('members.pickPage')}
                  checked={all}
                  indeterminate={some && !all}
                  disabled={locked || !ids.length}
                  onCheckedChange={() => onPick(ids, !all)}
                />
              </TableHead>
            ) : null}
            <TableHead>{t('columns.name')}</TableHead>
            <TableHead>{t('columns.username')}</TableHead>
            <TableHead className='whitespace-normal'>
              {t('columns.mainDepartment')}
            </TableHead>
            <TableHead className='whitespace-normal'>
              {t('columns.otherDepartments')}
            </TableHead>
            {canManage ? (
              <TableHead className='sticky right-0 w-px bg-inherit'>
                <span className='sr-only'>{t('columns.actions')}</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {page.data.map((member) => {
            const main = member.departments.find((row) => row.isMain);
            const others = member.departments.filter((row) => !row.isMain);
            return (
              <TableRow key={member.user.id}>
                {canManage ? (
                  <TableCell>
                    <Checkbox
                      aria-label={t('members.pick', {
                        name: member.user.nickname,
                      })}
                      checked={picked.has(member.user.id)}
                      disabled={locked}
                      onCheckedChange={(checked) =>
                        onPick([member.user.id], checked === true)
                      }
                    />
                  </TableCell>
                ) : null}
                <TableCell className='font-medium'>
                  {member.user.nickname}
                </TableCell>
                <TableCell className='text-muted-foreground'>
                  {member.user.username ?? member.user.email}
                </TableCell>
                <TableCell className='whitespace-normal'>
                  {main ? (
                    <DepartmentName department={main} path={path(main.id)} />
                  ) : (
                    <span className='text-muted-foreground'>
                      {t('members.unassigned')}
                    </span>
                  )}
                </TableCell>
                <TableCell className='whitespace-normal'>
                  {others.length ? (
                    <ul className='space-y-1'>
                      {others.map((row) => (
                        <li key={row.id}>
                          <DepartmentName
                            department={row}
                            path={path(row.id)}
                          />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className='text-muted-foreground'>—</span>
                  )}
                </TableCell>
                {canManage ? (
                  <TableCell className='sticky right-0 bg-card text-right'>
                    <Button
                      variant='outline'
                      size='sm'
                      aria-label={t('changes.editFor', {
                        name: member.user.nickname,
                      })}
                      disabled={locked}
                      onClick={() => onEdit(member)}
                    >
                      {t('changes.edit')}
                    </Button>
                  </TableCell>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <div className='flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground'>
        <span>{t('members.total', { count: page.meta.total })}</span>
        <div className='flex items-center gap-2'>
          <Button
            variant='outline'
            size='icon-sm'
            aria-label={t('pagination.previous')}
            disabled={page.meta.page <= 1}
            onClick={() => onPage(page.meta.page - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <span className='tabular-nums'>
            {t('pagination.page', { page: page.meta.page, pages })}
          </span>
          <Button
            variant='outline'
            size='icon-sm'
            aria-label={t('pagination.next')}
            disabled={page.meta.page >= pages}
            onClick={() => onPage(page.meta.page + 1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>
    </div>
  );
}
