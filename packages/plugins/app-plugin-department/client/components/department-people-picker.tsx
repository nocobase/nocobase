/**
 * The "Choose people" dialog. On wide screens the left column lists Everyone and the department tree, and the right
 * column lists the people of the chosen group with a search and "Select all". On phones a switch at the top moves
 * between the people list and the department tree. People the caller rules out, and people already in
 * `departmentId`, stay in the list, dimmed, with the reason. The list loads more people as it scrolls to the end. The
 * chosen people are listed at the bottom, the first ten by name and username, until Confirm applies them. With `multiple={false}`
 * the same dialog picks one person: a click on a row applies it, with no checkboxes, "Select all" or chosen list.
 *
 * By default it serves business forms: it reads the departments every signed-in person sees and the enabled people
 * the caller's `users.view` shows, by name and username, so it needs no department permission. The department
 * management pages pass `data='management'` for the management directory: head counts, Unassigned, disabled people
 * and each person's primary department and job title.
 */
import { ApiClientError } from '@nocobase/app-client';
import { cn } from 'cn';
import { UsersIcon, XIcon } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import {
  useAsyncData,
  useDepartmentOptions,
  useDepartmentTree,
} from '../hooks/use-department-data.js';
import { useDepartmentDirectory } from '../lib/directory-context.js';
import {
  CANDIDATES_BATCH_LIMIT,
  type DepartmentDirectoryClient,
  type DepartmentPerson,
  type ListCandidatesInput,
  type ListPeopleInput,
  type PeoplePage,
} from '../lib/directory.js';
import { useDepartmentTranslation } from '../lib/i18n.js';
import {
  personText,
  usePersonNameStore,
  type PersonText,
} from '../lib/person-names.js';
import { buildTree, type TreeItem } from '../lib/picker-tree.js';
import { DepartmentTreeList } from './department-tree-list.js';
import { PersonLabel } from './person-label.js';
import {
  ListEmpty,
  ListFailed,
  ListLoading,
  PickerDialog,
  PickerSearch,
} from './picker-parts.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group.js';

interface PickerPerson extends DepartmentPerson {
  readonly disabledReason?: string;
}

/** A management flow with its own candidate rules. Browse the same tree, but search across groups. */
interface ManagementCandidates {
  readonly initialDepartmentId?: string;
  readonly selectedName: (id: string) => string | undefined;
  readonly limit: number;
  readonly limitLabel: string;
  readonly unavailable?: string;
  readonly load: (input: ListPeopleInput) => Promise<{
    readonly items: readonly PickerPerson[];
    readonly total: number;
  }>;
}

export interface DepartmentPeoplePickerProps {
  readonly value: readonly string[];
  /** Applies the choice; the second argument carries what the picker knows about each chosen person. */
  readonly onChange: (
    userIds: string[],
    people: readonly DepartmentPerson[],
  ) => void;
  /** People who cannot be chosen, each with the reason shown beside them. */
  readonly disabledUserIds?: Readonly<Record<string, string>>;
  readonly multiple?: boolean;
  /**
   * The department the chosen people join. People who already work directly in it are marked "Already in this
   * department" and kept out of the choice, whichever group the list shows.
   */
  readonly departmentId?: string;
  readonly title?: string;
  /** Opens the dialog from outside; leave it out to render the picker's own button. */
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly disabled?: boolean;
  /**
   * Which directory the dialog reads. `business`, the default, needs only `users.view`: enabled people by name and
   * username, without head counts or Unassigned. `management` is for the department management pages, which already
   * require department read access: the management tree with head counts, Unassigned, disabled people and each
   * person's primary department and job title. Supply a candidate loader for a management flow with its own eligibility checks.
   */
  readonly data?: 'business' | 'management' | ManagementCandidates;
}

type Group =
  | { readonly kind: 'all' }
  | { readonly kind: 'unassigned' }
  | { readonly kind: 'department'; readonly department: TreeItem };

const PAGE_SIZE = CANDIDATES_BATCH_LIMIT;
/** How many chosen people the strip at the bottom names. */
const CHOSEN_SHOWN = 10;

/** The business people list, as the picker shows it; a directory without `candidates` cannot back it. */
async function readCandidates(
  directory: DepartmentDirectoryClient,
  input: ListCandidatesInput,
): Promise<PeoplePage> {
  if (!directory.candidates)
    throw new Error('This department directory cannot list people.');
  const result = await directory.candidates(input);
  return {
    items: result.items.map((person) => ({
      id: person.id,
      name: person.name,
      username: person.username ?? '',
      disabled: false,
    })),
    total: result.total,
  };
}

/** The people `ids` name that the caller may still view, for naming a choice made earlier. */
async function viewablePeople(
  directory: DepartmentDirectoryClient,
  ids: readonly string[],
): Promise<readonly DepartmentPerson[]> {
  const people: DepartmentPerson[] = [];
  for (let start = 0; start < ids.length; start += CANDIDATES_BATCH_LIMIT) {
    const result = await readCandidates(directory, {
      ids: ids.slice(start, start + CANDIDATES_BATCH_LIMIT),
      page: 1,
      pageSize: CANDIDATES_BATCH_LIMIT,
    });
    people.push(...result.items);
  }
  return people;
}

/** Everyone who works directly in `departmentId`, read page by page. */
async function directMembers(
  directory: DepartmentDirectoryClient,
  departmentId: string,
  business: boolean,
): Promise<ReadonlySet<string>> {
  const ids = new Set<string>();
  for (let page = 1; ; page += 1) {
    const result = business
      ? await readCandidates(directory, {
          departmentId,
          includeDescendants: false,
          page,
          pageSize: PAGE_SIZE,
        })
      : await directory.people({
          scope: 'department',
          departmentId,
          includeDescendants: false,
          page,
          pageSize: PAGE_SIZE,
        });
    for (const person of result.items) ids.add(person.id);
    if (result.items.length < PAGE_SIZE || page * PAGE_SIZE >= result.total)
      return ids;
  }
}

const statusOf = (error: unknown) =>
  error instanceof ApiClientError ? error.status : undefined;

export function DepartmentPeoplePicker(
  props: DepartmentPeoplePickerProps,
): ReactElement {
  const { t } = useDepartmentTranslation();
  const [ownOpen, setOwnOpen] = useState(false);
  const names = usePersonNameStore();
  const controlled = props.open !== undefined;
  const open = controlled ? Boolean(props.open) : ownOpen;
  const setOpen = (next: boolean) => {
    if (!controlled) setOwnOpen(next);
    props.onOpenChange?.(next);
  };
  // What the management picker has seen of each person, kept while it stays mounted: reopened, it still names and
  // applies the people chosen on a page or in a search it has not read again. The business picker keeps nothing
  // between openings, so it never names someone the caller may no longer view.
  const [known, setKnown] = useState<ReadonlyMap<string, DepartmentPerson>>(
    () => new Map(),
  );
  const remember = (people: readonly DepartmentPerson[]) => {
    if (people.length === 0) return;
    names.remember(people);
    setKnown((current) => {
      const next = new Map(current);
      for (const person of people) next.set(person.id, person);
      return next;
    });
  };
  return (
    <>
      {!controlled && (
        <Button
          variant='outline'
          aria-haspopup='dialog'
          disabled={props.disabled}
          onClick={() => setOpen(true)}
        >
          <UsersIcon />
          {props.value.length > 0
            ? t('peoplePicker.selected', { total: props.value.length })
            : (props.title ?? t('peoplePicker.title'))}
        </Button>
      )}
      {open && (
        <PeopleDialog
          {...props}
          open
          onOpenChange={setOpen}
          known={known}
          remember={remember}
        />
      )}
    </>
  );
}

function PeopleDialog({
  value,
  onChange,
  disabledUserIds,
  multiple = true,
  departmentId,
  title,
  onOpenChange,
  known: managementKnown,
  remember: rememberManagement,
  data = 'business',
}: DepartmentPeoplePickerProps & {
  readonly onOpenChange: (open: boolean) => void;
  readonly known: ReadonlyMap<string, DepartmentPerson>;
  readonly remember: (people: readonly DepartmentPerson[]) => void;
}): ReactElement {
  const { t } = useDepartmentTranslation();
  const directory = useDepartmentDirectory();
  const pageNames = usePersonNameStore();
  const candidates = typeof data === 'object' ? data : undefined;
  const business = data !== 'management' && !candidates;
  const options = useDepartmentOptions('any', business);
  const tree = useDepartmentTree(!business);
  const departments: readonly TreeItem[] | undefined = business
    ? options.data
    : tree.data?.departments;
  const groups = business ? options : tree;
  // The business picker names only people it read during this opening, under the access it has now.
  const [seen, setSeen] = useState<ReadonlyMap<string, DepartmentPerson>>(
    () => new Map(),
  );
  // Bumped when the caller loses access or the directory, and with it the identity, changes. An answer to a request
  // sent before is dropped, so a late answer never names or lists someone again.
  const generation = useRef(0);
  // Set when a business read answers 401 or 403: the list says so and the choice keeps IDs only.
  const [denied, setDenied] = useState(false);
  const known = business ? seen : managementKnown;
  const remember = (people: readonly DepartmentPerson[], token: number) => {
    if (!business) return rememberManagement(people);
    if (people.length === 0 || token !== generation.current) return;
    setSeen((current) => {
      const next = new Map(current);
      for (const person of people) next.set(person.id, person);
      return next;
    });
  };
  const isDenial = (status: number | undefined) =>
    business && (status === 401 || status === 403);
  const forget = () => {
    generation.current += 1;
    setSeen(new Map());
  };
  // Refused access closes the list as well: no rows, total or "Select all" until a read succeeds again.
  const deny = () => {
    forget();
    setDenied(true);
    setRows(undefined);
  };
  const [pickedGroup, setPickedGroup] = useState<Group>();
  // Shown after the chosen department disappeared, until another group is chosen.
  const [notice, setNotice] = useState<string>();
  const [mobileView, setMobileView] = useState<'people' | 'departments'>(
    'people',
  );
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const initial =
    !pickedGroup && candidates?.initialDepartmentId
      ? departments?.find((item) => item.id === candidates.initialDepartmentId)
      : undefined;
  // Search temporarily leaves the current department. Clearing it restores the last browsed group.
  const group: Group =
    candidates && query
      ? { kind: 'all' }
      : (pickedGroup ??
        (initial
          ? { kind: 'department', department: initial }
          : { kind: 'all' }));
  // If the tree fails, the candidate endpoint still checks its own permission and can serve Everyone.
  const waitingForTree = Boolean(
    candidates?.initialDepartmentId && !pickedGroup && !query && groups.loading,
  );
  const [chosen, setChosen] = useState<readonly string[]>(value);
  // A chosen person: from what the picker read, else, on management pages, from the names the page showed.
  const personOf = (id: string): PersonText =>
    known.get(id) ??
    (candidates || business ? undefined : pageNames.get(id)) ?? {
      name: candidates?.selectedName(id) ?? id,
    };
  const [attempt, setAttempt] = useState(0);
  const groupKey =
    group.kind === 'department' ? group.department.id : group.kind;
  const listKey = JSON.stringify([group.kind, groupKey, query, attempt]);
  // Each read of a list from its first page is a batch of its own, and its later pages carry its number. Only the
  // latest batch may change the list, so a late page never reaches a list read again, even for the same group.
  const batch = useRef(0);
  // Every answer names the list it belongs to, so a slow answer for an earlier search is never shown.
  const [rows, setRows] = useState<{
    readonly key: string;
    readonly items: readonly PickerPerson[];
    readonly total: number;
    readonly page: number;
    readonly failed: boolean;
    readonly status?: number;
    readonly batch: number;
  }>();
  // The batch whose next page is on its way, so a list shown later never waits on it.
  const [loadingMore, setLoadingMore] = useState<number>();
  // Who already works in the department the people join, independent of the group being browsed.
  const [membersError, setMembersError] = useState<number>();
  const members = useAsyncData(
    () => {
      const token = generation.current;
      return directMembers(directory, departmentId ?? '', business).catch(
        (error: unknown) => {
          const status = statusOf(error);
          setMembersError(status);
          if (token === generation.current && isDenial(status)) deny();
          throw error;
        },
      );
    },
    `members:${departmentId ?? ''}`,
    Boolean(departmentId),
  );

  const read = (page: number) => {
    const department =
      group.kind === 'department'
        ? { departmentId: group.department.id, includeDescendants: true }
        : {};
    const input = { ...department, search: query, page, pageSize: PAGE_SIZE };
    if (business) return readCandidates(directory, input);
    const management = { ...input, scope: group.kind };
    return candidates
      ? candidates.load(management)
      : directory.people(management);
  };
  // What a failed read of any page of list `key` leaves: no access, a department deleted meanwhile, or a list that
  // failed. A failed list shows no people, total or "Select all" until it is read again from its first page.
  const failList = (
    key: string,
    from: number,
    error: unknown,
    token: number,
  ) => {
    if (token !== generation.current) return;
    const status = statusOf(error);
    if (isDenial(status)) return deny();
    // An answer for an earlier batch, such as a late page after switching group, changes nothing.
    if (from !== batch.current) return;
    // The chosen department was deleted meanwhile: say so and show everyone instead.
    if (business && status === 404 && group.kind === 'department') {
      setNotice(t('peoplePicker.departmentGone'));
      setPickedGroup({ kind: 'all' });
      return;
    }
    setRows({
      key,
      items: [],
      total: 0,
      page: 1,
      failed: true,
      status,
      batch: from,
    });
  };
  // A new directory is a new identity: forget what the previous one could see. Declared before the reads so they
  // start under the new generation.
  const shownDirectory = useRef(directory);
  useEffect(() => {
    if (shownDirectory.current === directory) return;
    shownDirectory.current = directory;
    forget();
    setDenied(false);
    setRows(undefined);
  }, [directory]);
  // Names the earlier choice afresh with the caller's current access: someone no longer viewable shows as an ID.
  const valueKey = value.join(',');
  useEffect(() => {
    if (!business || value.length === 0) return;
    let active = true;
    const token = generation.current;
    viewablePeople(directory, value).then(
      (people) => {
        if (active) remember(people, token);
      },
      (error: unknown) => {
        if (active && token === generation.current && isDenial(statusOf(error)))
          deny();
      },
    );
    return () => {
      active = false;
    };
  }, [valueKey, directory]); // oxlint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let active = true;
    const token = generation.current;
    if (waitingForTree || candidates?.unavailable) return;
    batch.current += 1;
    const from = batch.current;
    read(1).then(
      (result) => {
        if (!active || token !== generation.current) return;
        remember(result.items, token);
        setDenied(false);
        setRows({
          key: listKey,
          items: result.items,
          total: result.total,
          page: 1,
          failed: false,
          batch: from,
        });
      },
      (error: unknown) => {
        if (active) failList(listKey, from, error, token);
      },
    );
    return () => {
      active = false;
    };
  }, [listKey, directory, waitingForTree, candidates?.unavailable]); // oxlint-disable-line react-hooks/exhaustive-deps
  const listed = rows?.key === listKey ? rows : undefined;
  const failed = (listed?.failed ?? false) || members.failed;
  // Until the join target's members are known, nobody can be offered, and a failed list offers nobody.
  const current =
    (departmentId && !members.data) || listed?.failed || denied
      ? undefined
      : listed;
  // Without users.view nothing can be listed, and retrying does not change that.
  const forbidden =
    denied ||
    (listed?.failed && listed.status === 403) ||
    (members.failed && membersError === 403);
  const hasMore = Boolean(current && current.items.length < current.total);

  const loadMore = () => {
    if (!current || loadingMore === current.batch) return;
    const key = listKey;
    const from = current.batch;
    const page = current.page + 1;
    const token = generation.current;
    setLoadingMore(from);
    const done = () =>
      setLoadingMore((latest) => (latest === from ? undefined : latest));
    read(page).then(
      (result) => {
        done();
        if (token !== generation.current || from !== batch.current) return;
        remember(result.items, token);
        // An answer for an earlier batch, such as after switching group or search, is dropped.
        setRows((latest) =>
          latest?.batch === from && latest.page === page - 1 && !latest.failed
            ? {
                ...latest,
                items: [...latest.items, ...result.items],
                total: result.total,
                page,
              }
            : latest,
        );
      },
      (error: unknown) => {
        done();
        failList(key, from, error, token);
      },
    );
  };

  // Loads the next page when the end of the list scrolls into view; the button stays for keyboards and old browsers.
  const end = useRef<HTMLLIElement>(null);
  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  });
  useEffect(() => {
    const target = end.current;
    if (!target || !hasMore || typeof IntersectionObserver === 'undefined')
      return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMoreRef.current();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, listKey, current?.page]);

  const reasonOf = (person: PickerPerson) =>
    person.disabledReason ??
    disabledUserIds?.[person.id] ??
    (members.data?.has(person.id) ? t('peoplePicker.alreadyIn') : undefined);
  const chosenSet = new Set(chosen);
  const apply = (ids: readonly string[]) => {
    onChange(
      [...ids],
      ids.flatMap((id) => {
        const person = known.get(id);
        return person ? [person] : [];
      }),
    );
    onOpenChange(false);
  };
  const toggle = (person: DepartmentPerson) => {
    setChosen(
      chosenSet.has(person.id)
        ? chosen.filter((id) => id !== person.id)
        : [...chosen, person.id],
    );
  };
  const selectable = (current?.items ?? []).filter(
    (person) => !reasonOf(person) && !chosenSet.has(person.id),
  );

  const counts = useMemo(
    () =>
      Object.fromEntries(
        (tree.data?.departments ?? []).map((item) => [item.id, item.headcount]),
      ),
    [tree.data],
  );
  const nodes = useMemo(() => buildTree(departments ?? []), [departments]);
  const pickGroup = (next: Group) => {
    if (candidates) {
      setSearch('');
      setQuery('');
    }
    setPickedGroup(next);
    setNotice(undefined);
    setMobileView('people');
  };
  const groupTitle =
    group.kind === 'all'
      ? t('peoplePicker.all')
      : group.kind === 'unassigned'
        ? t('peoplePicker.unassigned')
        : group.department.name;

  const groupButton = (
    kind: 'all' | 'unassigned',
    label: string,
    total: number | undefined,
  ): ReactNode => (
    <li>
      <Button
        variant='ghost'
        aria-pressed={group.kind === kind}
        className={cn(
          'h-auto min-h-9 w-full justify-start gap-1 ps-9 font-normal',
          group.kind === kind && 'bg-primary/10 text-primary',
        )}
        onClick={() => pickGroup({ kind })}
      >
        {label}{' '}
        {total !== undefined && (
          <span className='text-xs text-muted-foreground tabular-nums'>
            ({total})
          </span>
        )}
      </Button>
    </li>
  );

  const groupsPanel = (
    <div
      className={cn(
        'min-h-0 overflow-y-auto border-e bg-muted/30 p-1 sm:w-64 sm:shrink-0',
        mobileView === 'people' && 'max-sm:hidden',
        'max-sm:flex-1 max-sm:border-e-0',
      )}
    >
      {groups.failed ? (
        <ListFailed onRetry={groups.reload} />
      ) : !departments ? (
        <ListLoading />
      ) : (
        <DepartmentTreeList
          nodes={nodes}
          collapseUnselected={Boolean(candidates)}
          selected={
            new Set(group.kind === 'department' ? [group.department.id] : [])
          }
          onChoose={(department) =>
            pickGroup({ kind: 'department', department })
          }
          count={business ? undefined : (item) => counts[item.id]}
          label={t('peoplePicker.groups')}
          leading={
            business || !tree.data ? (
              groupButton('all', t('peoplePicker.all'), undefined)
            ) : (
              <>
                {groupButton(
                  'all',
                  t('peoplePicker.all'),
                  tree.data.totals.all,
                )}
                {groupButton(
                  'unassigned',
                  t('peoplePicker.unassigned'),
                  tree.data.totals.unassigned,
                )}
              </>
            )
          }
        />
      )}
    </div>
  );

  let list: ReactElement;
  if (candidates?.unavailable)
    list = <ListEmpty text={candidates.unavailable} />;
  else if (forbidden) list = <ListEmpty text={t('peoplePicker.forbidden')} />;
  else if (failed)
    list = (
      <ListFailed
        onRetry={() => {
          if (members.failed) {
            setMembersError(undefined);
            members.reload();
          }
          if (listed?.failed) setAttempt((value) => value + 1);
        }}
      />
    );
  else if (!current) list = <ListLoading />;
  else if (current.items.length === 0)
    list = (
      <ListEmpty
        text={query ? t('peoplePicker.noMatch') : t('peoplePicker.empty')}
      />
    );
  else
    list = (
      <ul aria-label={groupTitle} className='flex flex-col'>
        {current.items.map((person) => {
          const reason = reasonOf(person);
          const isChosen = chosenSet.has(person.id);
          const disabled =
            Boolean(reason) ||
            (!isChosen &&
              candidates !== undefined &&
              chosen.length >= candidates.limit);
          // Business rows name the person only; management rows add the primary department and job title.
          const detail = business
            ? reason
            : (reason ??
              ([person.primaryDepartmentPath, person.jobTitleName]
                .filter(Boolean)
                .join(' · ') ||
                t('peoplePicker.noDepartment')));
          const text = (
            <span
              className={cn(
                'grid min-w-0 flex-1 gap-x-4 gap-y-0.5 wrap-anywhere',
                detail !== undefined && 'sm:grid-cols-2',
              )}
            >
              <span className='flex min-w-0 flex-wrap items-baseline gap-x-2'>
                <span className='font-medium text-foreground'>
                  {person.name}
                </span>
                <span className='font-mono text-xs text-muted-foreground'>
                  {person.username}
                </span>
                {person.disabled && (
                  <Badge variant='outline'>{t('peoplePicker.disabled')}</Badge>
                )}
              </span>
              {detail !== undefined && (
                <span
                  title={detail}
                  className={cn(
                    'min-w-0 text-sm text-muted-foreground',
                    !person.disabledReason && 'truncate',
                  )}
                >
                  {detail}
                </span>
              )}
            </span>
          );
          const row = cn(
            'flex min-h-12 w-full cursor-pointer items-start gap-3 rounded-md px-3 py-2 text-start text-sm hover:bg-muted/60',
            disabled && 'cursor-not-allowed text-muted-foreground',
          );
          return (
            // ui-component-exception: A checklist inside the people picker dialog, not a record list; DataTable has no checkbox list with a dimmed reason per row and incremental loading.
            <li key={person.id}>
              {multiple ? (
                <label className={row}>
                  <Checkbox
                    className='mt-1'
                    checked={isChosen}
                    disabled={disabled}
                    onCheckedChange={() => toggle(person)}
                  />
                  {text}
                </label>
              ) : (
                // Choosing one person is a single click: it applies the choice and closes, as the field it serves.
                <Button
                  variant='ghost'
                  disabled={disabled}
                  aria-current={isChosen ? 'true' : undefined}
                  className={cn(
                    row,
                    'h-auto justify-start font-normal whitespace-normal',
                    isChosen && 'bg-primary/10',
                  )}
                  onClick={() => apply([person.id])}
                >
                  {text}
                </Button>
              )}
            </li>
          );
        })}
        {hasMore && (
          <li ref={end} className='p-2'>
            <Button
              variant='ghost'
              className='w-full'
              disabled={loadingMore === current?.batch}
              onClick={loadMore}
            >
              {t('peoplePicker.loadMore')}
            </Button>
          </li>
        )}
      </ul>
    );

  const peoplePanel = (
    <div
      className={cn(
        'flex min-h-0 min-w-0 flex-1 flex-col',
        mobileView === 'departments' && 'max-sm:hidden',
      )}
    >
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2'>
        <span className='min-w-0 truncate text-sm'>
          <span className='font-medium'>{groupTitle}</span>
          {current && (
            <span className='text-muted-foreground'>
              {' · '}
              {t('peoplePicker.count', { total: current.total })}
            </span>
          )}
        </span>
        {multiple && !candidates && selectable.length > 0 && (
          <Button
            variant='link'
            size='sm'
            className='shrink-0'
            onClick={() =>
              setChosen([...chosen, ...selectable.map((person) => person.id)])
            }
          >
            {t('peoplePicker.selectAll', { total: selectable.length })}
          </Button>
        )}
      </div>
      {candidates && (
        <p className='border-b px-3 py-2 text-xs text-muted-foreground'>
          {candidates.limitLabel}
        </p>
      )}
      {notice && (
        <p
          role='status'
          className='border-b px-3 py-2 text-sm text-muted-foreground'
        >
          {notice}
        </p>
      )}
      <div className='min-h-0 flex-1 overflow-y-auto'>{list}</div>
    </div>
  );

  return (
    <PickerDialog
      open
      wide
      onOpenChange={onOpenChange}
      title={title ?? t('peoplePicker.title')}
      footer={
        <>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          {multiple && (
            <Button onClick={() => apply(chosen)}>{t('common.confirm')}</Button>
          )}
        </>
      }
    >
      <PickerSearch
        value={search}
        onChange={(text) => {
          setSearch(text);
          if (candidates) setMobileView('people');
        }}
        placeholder={t('peoplePicker.search')}
      />
      <ToggleGroup
        variant='outline'
        spacing={0}
        className='w-full sm:hidden'
        value={[mobileView]}
        onValueChange={(next: unknown[]) => {
          const view = next[0];
          if (view === 'people' || view === 'departments') setMobileView(view);
        }}
      >
        <ToggleGroupItem value='people' className='min-w-0 flex-1'>
          <span className='truncate'>
            {t('peoplePicker.viewPeople', { name: groupTitle })}
          </span>
        </ToggleGroupItem>
        <ToggleGroupItem value='departments' className='flex-1'>
          {t('peoplePicker.viewDepartments')}
        </ToggleGroupItem>
      </ToggleGroup>
      <div className='flex min-h-72 flex-1 overflow-hidden rounded-lg border max-sm:min-h-0'>
        {groupsPanel}
        {peoplePanel}
      </div>
      {multiple && (
        // At most ten names, then "and N more": a large choice never pushes the list out of the dialog. Every chosen
        // person is still applied, including the ones not named and the ones chosen in another group or search.
        <div className='flex shrink-0 items-start gap-2 border-t pt-3 text-sm'>
          <div className='flex max-h-16 min-w-0 flex-1 flex-wrap items-center gap-1.5 overflow-y-auto'>
            <span className='text-muted-foreground'>
              {t('peoplePicker.selected', { total: chosen.length })}
            </span>
            {chosen.length === 0 ? (
              <span className='text-muted-foreground'>
                {t('peoplePicker.noneYet')}
              </span>
            ) : (
              chosen.slice(0, CHOSEN_SHOWN).map((id) => (
                <span
                  key={id}
                  className='inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-md bg-muted ps-2'
                >
                  <PersonLabel person={personOf(id)} />
                  <Button
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('peoplePicker.remove', {
                      name: personText(personOf(id)),
                    })}
                    onClick={() =>
                      setChosen(chosen.filter((item) => item !== id))
                    }
                  >
                    <XIcon />
                  </Button>
                </span>
              ))
            )}
            {chosen.length > CHOSEN_SHOWN && (
              <span className='text-muted-foreground'>
                {t('peoplePicker.more', {
                  count: chosen.length - CHOSEN_SHOWN,
                })}
              </span>
            )}
          </div>
          <Button
            variant='link'
            size='sm'
            className='h-auto shrink-0 px-0 py-0.5'
            disabled={chosen.length === 0}
            onClick={() => setChosen([])}
          >
            {t('peoplePicker.clear')}
          </Button>
        </div>
      )}
    </PickerDialog>
  );
}
