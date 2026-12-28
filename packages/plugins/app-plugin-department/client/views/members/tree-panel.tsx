import { ListError, ListNoResults, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  Building2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  EllipsisIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react';
import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
  type SyntheticEvent,
} from 'react';
import { useLocation, useNavigate } from 'react-router';

import { Button } from '../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Spinner } from '../../components/ui/spinner.js';
import { useIsMobile } from '../../hooks/use-mobile.js';
import type { SearchTextInputProps } from '../../hooks/use-search-text.js';
import {
  useDepartmentApi,
  useLoad,
  type DepartmentTree,
  type DirectorySearch,
  type TreeDepartment,
} from '../../lib/api.js';
import { pointOut } from '../../lib/point-out.js';
import type { DepartmentIndex } from '../../lib/tree.js';
import type { DepartmentHighlight } from '../../lib/workspace.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';

/** What the tree selects: everyone, one department, or one person found by searching. */
export type TreeSelection =
  | { readonly kind: 'all' }
  | { readonly kind: 'department'; readonly id: string }
  | { readonly kind: 'person'; readonly id: string };

/** A person as the search results list them. */
export type FoundPerson = Pick<
  DirectorySearch['people']['items'][number],
  'id' | 'name' | 'username' | 'primaryDepartmentPath'
>;

/** Opens a department's panel; `false` when it only explained why it cannot, such as Delete with sub-departments. */
type DepartmentAction = (department: TreeDepartment) => boolean;

/** Edit department details and Delete for any department, opening their panels over the list. */
function useDepartmentActionHandlers(
  index: DepartmentIndex,
  onOpen?: () => void,
): { readonly edit: DepartmentAction; readonly remove: DepartmentAction } {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const navigate = useNavigate();
  const { search } = useLocation();
  const toaster = useToaster();
  return {
    edit: (department) => {
      onOpen?.();
      void navigate({
        pathname: `departments/${encodeURIComponent(department.id)}`,
        search,
      });
      return true;
    },
    remove: (department) => {
      // A department with sub-departments cannot be deleted; say so instead of opening the panel (the server checks too).
      if (index.children(department.id).length > 0) {
        toaster.show({
          type: 'warning',
          title: t('errors.DEPARTMENT_HAS_CHILDREN'),
        });
        return false;
      }
      onOpen?.();
      void navigate({
        pathname: `departments/${encodeURIComponent(department.id)}/remove`,
        search,
      });
      return true;
    },
  };
}

// The menu and the sheet render in portals, but React still bubbles their clicks and keys to the tree row around the
// "⋯" button, whose selection would replace the route the action just opened; keep clicks and the row's own keys
// (Enter and Space) inside the actions. Other keys, such as Escape, still reach the panels around the tree.
const contain = (event: SyntheticEvent) => event.stopPropagation();
const containRowKeys = (event: KeyboardEvent) => {
  if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
};

/** The phone's bottom sheet of a department's actions. */
function DepartmentActionSheet({
  department,
  onClose,
  onEdit,
  onRemove,
}: {
  readonly department: TreeDepartment | null;
  readonly onClose: () => void;
  readonly onEdit: DepartmentAction;
  readonly onRemove: DepartmentAction;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  // The sheet keeps showing the department while it slides away.
  const [shown, setShown] = useState(department);
  if (department && department !== shown) setShown(department);
  return (
    <Sheet
      open={department !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <SheetContent
        side='bottom'
        showCloseButton={false}
        className='gap-0 rounded-t-xl p-0'
      >
        <SheetHeader className='border-b px-4 py-3'>
          <SheetTitle className='text-center'>{shown?.name}</SheetTitle>
        </SheetHeader>
        <div className='flex flex-col p-2'>
          <Button
            variant='ghost'
            className='justify-center'
            onClick={() => {
              onClose();
              if (department) onEdit(department);
            }}
          >
            {t('department.edit')}
          </Button>
          <Button
            variant='ghost'
            className='justify-center text-destructive'
            onClick={() => {
              onClose();
              if (department) onRemove(department);
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
        <div className='border-t p-2'>
          <Button variant='ghost' className='w-full' onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** The desktop menu of a department's actions, for the trigger that opened it. */
function DepartmentActionMenuContent({
  department,
  anchor,
  onEdit,
  onRemove,
}: {
  readonly department: TreeDepartment | undefined;
  /** The tree's "⋯" button the menu opened from; a menu with its own trigger leaves it out. */
  readonly anchor?: HTMLElement;
  readonly onEdit: DepartmentAction;
  readonly onRemove: DepartmentAction;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  // An action that opened its panel leaves the focus to that panel; returning it to "⋯" behind the panel would race
  // the panel taking it. Escape, a click elsewhere and a refused Delete return it to "⋯".
  const opened = useRef(false);
  const run = (action: DepartmentAction) => {
    opened.current = department ? action(department) : false;
  };
  return (
    <DropdownMenuContent
      align='end'
      anchor={anchor}
      finalFocus={() => {
        const leave = opened.current;
        opened.current = false;
        return leave ? false : (anchor ?? true);
      }}
    >
      <DropdownMenuItem onClick={() => run(onEdit)}>
        {t('department.edit')}
      </DropdownMenuItem>
      <DropdownMenuItem variant='destructive' onClick={() => run(onRemove)}>
        {t('common.delete')}
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}

/** The "⋯" actions of one department: Edit department details and Delete, or a sheet of them on a phone. */
export function DepartmentActions({
  department,
  index,
  canManage,
  onOpen,
}: {
  readonly department: TreeDepartment;
  readonly index: DepartmentIndex;
  readonly canManage: boolean;
  /** Called when an action opens its panel, such as to close the phone's department switcher around the tree. */
  readonly onOpen?: () => void;
}): ReactElement | null {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const mobile = useIsMobile();
  const [sheet, setSheet] = useState(false);
  const { edit, remove } = useDepartmentActionHandlers(index, onOpen);
  if (!canManage) return null;
  const label = t('tree.actionsOf', { name: department.name });
  if (mobile)
    return (
      <span className='contents' onClick={contain} onKeyDown={containRowKeys}>
        <Button
          variant='outline'
          size='icon'
          className='shrink-0 text-muted-foreground'
          aria-label={label}
          onClick={() => setSheet(true)}
        >
          <EllipsisIcon />
        </Button>
        <DepartmentActionSheet
          department={sheet ? department : null}
          onClose={() => setSheet(false)}
          onEdit={edit}
          onRemove={remove}
        />
      </span>
    );
  return (
    <span className='contents' onClick={contain} onKeyDown={containRowKeys}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant='ghost'
              size='icon-sm'
              className='shrink-0 text-muted-foreground'
              aria-label={label}
            />
          }
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DepartmentActionMenuContent
          department={department}
          onEdit={edit}
          onRemove={remove}
        />
      </DropdownMenu>
    </span>
  );
}

/**
 * How the rows reach the tree's one actions menu or sheet. A large tree renders every department, so each row keeps
 * only a plain "⋯" button instead of a menu of its own.
 */
interface RowActions {
  readonly mobile: boolean;
  readonly open: (department: TreeDepartment, button: HTMLElement) => void;
}

const TreeRow = memo(function TreeRow({
  department,
  depth,
  path,
  childCount,
  open,
  selected,
  actions,
  onSelect,
  toggle,
}: {
  readonly department: TreeDepartment;
  readonly depth: number;
  readonly path: string;
  readonly childCount: number;
  readonly open: boolean;
  readonly selected: boolean;
  /** Absent without department.manage. */
  readonly actions: RowActions | null;
  readonly onSelect: (selection: TreeSelection) => void;
  readonly toggle: (id: string) => void;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const actionsLabel = t('tree.actionsOf', { name: department.name });
  return (
    // ui-component-exception: treeitem of the department tree; the UI Library has no tree primitive
    <div
      role='treeitem'
      aria-level={depth + 1}
      aria-selected={selected}
      aria-expanded={childCount ? open : undefined}
      aria-label={path}
      data-department-id={department.id}
      tabIndex={0}
      onClick={() => onSelect({ kind: 'department', id: department.id })}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect({ kind: 'department', id: department.id });
        }
      }}
      className={cn(
        'group flex min-h-9 cursor-pointer items-center gap-1 rounded-lg pe-1 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
        selected && 'bg-primary/8 text-primary hover:bg-primary/10',
      )}
      style={{ paddingInlineStart: `${0.25 + depth * 1.25}rem` }}
    >
      {childCount ? (
        <Button
          variant='ghost'
          size='icon-sm'
          className='text-muted-foreground'
          aria-label={t(open ? 'tree.collapse' : 'tree.expand', {
            name: department.name,
          })}
          onClick={(event) => {
            event.stopPropagation();
            toggle(department.id);
          }}
        >
          {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
        </Button>
      ) : (
        <span className='inline-block size-7 shrink-0' />
      )}
      <span className='min-w-0 flex-1 truncate'>
        {department.name}
        <span className='ms-1 text-xs text-muted-foreground'>
          ({department.headcount})
        </span>
      </span>
      {actions === null ? null : (
        <Button
          variant='ghost'
          size={actions.mobile ? 'icon' : 'icon-sm'}
          className='shrink-0 text-muted-foreground'
          aria-label={actionsLabel}
          aria-haspopup={actions.mobile ? 'dialog' : 'menu'}
          onClick={(event) => {
            event.stopPropagation();
            actions.open(department, event.currentTarget);
          }}
          onKeyDown={containRowKeys}
        >
          <EllipsisIcon />
        </Button>
      )}
    </div>
  );
});

function TreeRows({
  items,
  depth,
  index,
  selectedId,
  onSelect,
  collapsed,
  toggle,
  actions,
  shown,
}: {
  readonly items: readonly TreeDepartment[];
  readonly depth: number;
  readonly index: DepartmentIndex;
  readonly selectedId: string | null;
  readonly onSelect: (selection: TreeSelection) => void;
  readonly collapsed: ReadonlySet<string>;
  readonly toggle: (id: string) => void;
  readonly actions: RowActions | null;
  /** The departments this render shows, a prefix in display order; `null` shows them all. */
  readonly shown: ReadonlySet<string> | null;
}): ReactElement {
  return (
    <>
      {items.map((department) => {
        if (shown && !shown.has(department.id)) return null;
        const children = index.children(department.id);
        const open = !collapsed.has(department.id);
        return (
          // ui-component-exception: a department tree node; the UI Library has no tree primitive
          <li key={department.id} role='none'>
            <TreeRow
              department={department}
              depth={depth}
              path={index.path(department.id)}
              childCount={children.length}
              open={open}
              selected={selectedId === department.id}
              actions={actions}
              onSelect={onSelect}
              toggle={toggle}
            />
            {children.length &&
            open &&
            (!shown || shown.has(children[0].id)) ? (
              <ul role='group'>
                <TreeRows
                  items={children}
                  depth={depth + 1}
                  index={index}
                  selectedId={selectedId}
                  onSelect={onSelect}
                  collapsed={collapsed}
                  toggle={toggle}
                  actions={actions}
                  shown={shown}
                />
              </ul>
            ) : null}
          </li>
        );
      })}
    </>
  );
}

/** The rows the tree shows before the rest of a large tree, more than a tall window holds. */
const FIRST_ROWS = 60;

/** "Everyone" and the department tree with headcounts; empty when there is no department yet. */
export function DepartmentTreeView({
  tree,
  index,
  selection,
  onSelect,
  canManage,
  onAction,
  highlight,
}: {
  readonly tree: DepartmentTree;
  readonly index: DepartmentIndex;
  readonly selection: TreeSelection;
  readonly onSelect: (selection: TreeSelection) => void;
  readonly canManage: boolean;
  /** Called when a department's Edit or Delete opens its panel. */
  readonly onAction?: () => void;
  /** A department to open the tree down to and point out. */
  readonly highlight?: DepartmentHighlight;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const mobile = useIsMobile();
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  // The department whose actions are open, and the "⋯" button the menu sits at and returns focus to. It stays set
  // while the menu closes, so the menu does not jump away during its exit animation.
  const [target, setTarget] = useState<{
    readonly department: TreeDepartment;
    readonly button: HTMLElement;
  } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetFor, setSheetFor] = useState<TreeDepartment | null>(null);
  const toggle = useCallback(
    (id: string) =>
      setCollapsed((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [],
  );
  // The page hands a new selection handler on most renders (it changes with the URL); the rows get one that stays the
  // same and calls the latest, so the memoized rows do not all render again with every page render.
  const latestSelect = useRef(onSelect);
  useLayoutEffect(() => {
    latestSelect.current = onSelect;
  });
  const selectRow = useCallback(
    (next: TreeSelection) => latestSelect.current(next),
    [],
  );
  // One object per mode, so the memoized rows render again only when the mode changes.
  const rowActions = useMemo<RowActions | null>(
    () =>
      !canManage
        ? null
        : mobile
          ? { mobile, open: (department) => setSheetFor(department) }
          : {
              mobile,
              open: (department, button) => {
                setTarget({ department, button });
                setMenuOpen(true);
              },
            },
    [canManage, mobile],
  );
  const { edit, remove } = useDepartmentActionHandlers(index, onAction);
  // A large tree shows its first rows at once and the rest in a background render React can interrupt, so the page
  // answers typing and clicks while thousands of departments are still being laid out.
  const complete = useDeferredValue(true, false);
  const firstRows = useMemo(
    () =>
      complete
        ? null
        : new Set(
            index.ordered
              .slice(0, FIRST_ROWS)
              .map(({ department }) => department.id),
          ),
    [complete, index],
  );
  const everyone = selection.kind === 'all';
  const selectedId = selection.kind === 'department' ? selection.id : null;
  const treeRef = useRef<HTMLUListElement>(null);
  // Bring the selected department into view, such as one just added at the end of a long tree.
  useEffect(() => {
    if (!selectedId) return;
    treeRef.current
      ?.querySelector(`[data-department-id="${CSS.escape(selectedId)}"]`)
      ?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedId, index, complete]);
  // The branches above the department to point out open first; the effect below runs once its row is there.
  const [revealed, setRevealed] = useState<DepartmentHighlight>();
  if (highlight && highlight !== revealed && index.byId.has(highlight.id)) {
    setRevealed(highlight);
    const next = new Set(collapsed);
    for (
      let parent = index.byId.get(highlight.id)?.parentId;
      parent;
      parent = index.byId.get(parent)?.parentId
    )
      next.delete(parent);
    setCollapsed(next);
  }
  const pointedOut = useRef<DepartmentHighlight>(undefined);
  useEffect(() => {
    if (!highlight || pointedOut.current === highlight) return;
    const row = treeRef.current?.querySelector(
      `[data-department-id="${CSS.escape(highlight.id)}"]`,
    );
    if (!row) return;
    pointedOut.current = highlight;
    pointOut(row);
  }, [highlight, index, collapsed, complete]);
  return (
    <>
      {/* ui-component-exception: the department tree (role tree); the UI Library has no tree primitive */}
      <ul
        ref={treeRef}
        role='tree'
        aria-label={t('tree.title')}
        className='space-y-0.5'
      >
        <li role='none'>
          {/* ui-component-exception: treeitem of the department tree; the UI Library has no tree primitive */}
          <div
            role='treeitem'
            aria-level={1}
            aria-selected={everyone}
            tabIndex={0}
            onClick={() => onSelect({ kind: 'all' })}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect({ kind: 'all' });
              }
            }}
            className={cn(
              'flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
              everyone && 'bg-primary/8 text-primary hover:bg-primary/10',
            )}
          >
            <Building2Icon className='size-4' />
            {t('tree.allPeople')}
            <span className='text-xs font-normal text-muted-foreground'>
              ({tree.totals.all})
            </span>
          </div>
        </li>
        <TreeRows
          items={index.roots}
          depth={0}
          index={index}
          selectedId={selectedId}
          onSelect={selectRow}
          collapsed={collapsed}
          toggle={toggle}
          actions={rowActions}
          shown={firstRows}
        />
        {index.roots.length === 0 ? (
          <li className='px-2 py-6 text-center text-sm text-muted-foreground'>
            {t('empty.noDepartments')}
          </li>
        ) : null}
      </ul>
      {canManage && !mobile ? (
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DepartmentActionMenuContent
            department={target?.department}
            anchor={target?.button}
            onEdit={edit}
            onRemove={remove}
          />
        </DropdownMenu>
      ) : null}
      {canManage && mobile ? (
        <DepartmentActionSheet
          department={sheetFor}
          onClose={() => setSheetFor(null)}
          onEdit={edit}
          onRemove={remove}
        />
      ) : null}
    </>
  );
}

export function DirectorySearchBox({
  inputRef,
  inputProps,
  onClear,
}: {
  readonly inputRef?: Ref<HTMLInputElement>;
  readonly inputProps: SearchTextInputProps;
  readonly onClear: () => void;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  return (
    <InputGroup>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        {...inputProps}
        type='search'
        enterKeyHint='search'
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        // The button below clears on every browser, phones included; WebKit's own would be a second one.
        className='[&::-webkit-search-cancel-button]:appearance-none'
      />
      {inputProps.value ? (
        <InputGroupAddon align='inline-end'>
          <InputGroupButton
            size='icon-xs'
            aria-label={t('search.clear')}
            onClick={onClear}
          >
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}

const RESULT_CLASS =
  'flex h-auto min-h-9 w-full flex-col items-start justify-center gap-0.5 rounded-lg px-2 py-1.5 text-start text-sm font-normal whitespace-normal hover:bg-muted';
const CHOSEN_CLASS = 'bg-primary/8 text-primary hover:bg-primary/10';

/**
 * The search results that replace the tree while the box holds text: departments and people, five of each until
 * expanded, with the selected one marked. Searching never changes the selection, so a search without matches says so
 * once and offers to clear it.
 */
export function DirectorySearchResults({
  text,
  query,
  revision,
  selection,
  selectedPerson,
  onSelect,
  onClear,
}: {
  /** What the box holds, ahead of `query` while typing. */
  readonly text: string;
  /** The applied search. */
  readonly query: string;
  /** Another value reads the results again in place. */
  readonly revision: string;
  readonly selection: TreeSelection;
  /** The selected person once read, listed first when the search has more matches than it shows and leaves them out. */
  readonly selectedPerson?: FoundPerson;
  readonly onSelect: (selection: TreeSelection) => void;
  readonly onClear: () => void;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  // Showing all of one section belongs to the query it was asked for; a new query starts collapsed.
  const [expandedFor, setExpandedFor] = useState<{
    readonly query: string;
    readonly section: 'departments' | 'people';
  } | null>(null);
  const expanded = expandedFor?.query === query ? expandedFor.section : null;
  const setExpanded = (section: 'departments' | 'people') =>
    setExpandedFor({ query, section });
  const limit = expanded ? 50 : 5;
  const result = useLoad(() => api.search(query, limit), `${query}#${limit}`, {
    enabled: query.length > 0,
    revision,
  });
  // Results show only for the words in the box: while typing, or while the new query loads, the old ones are gone.
  const stale = query !== text.trim();
  const waiting = stale || result.loading;
  if (result.failure && !stale)
    return (
      <ListError
        density='inline'
        onRetry={result.reload}
        retrying={result.loading}
      />
    );
  if (stale || !result.data)
    return (
      <div className='flex justify-center p-6' role='status'>
        <Spinner />
      </div>
    );
  const data = result.data;
  if (!data) return <></>;
  if (data.departments.total === 0 && data.people.total === 0)
    return (
      <div className={cn(waiting && 'opacity-60')}>
        <ListNoResults
          density='inline'
          title={t('search.noMatchTitle')}
          description={t('search.noMatchHint')}
          onClear={onClear}
        />
      </div>
    );
  const section = (
    key: 'departments' | 'people',
    title: string,
    total: number,
    rows: ReactElement[],
  ) => (
    <section aria-label={title} className='space-y-1.5'>
      <h3 className='px-2 pt-1 text-xs leading-5 font-medium text-muted-foreground'>
        {title} · {total}
      </h3>
      {rows.length ? (
        <ul className='space-y-0.5'>{rows}</ul>
      ) : (
        <p className='px-2 py-1.5 text-sm text-muted-foreground'>
          {t('search.none')}
        </p>
      )}
      {total > rows.length && expanded !== key ? (
        <Button
          variant='link'
          size='sm'
          className='px-2'
          onClick={() => setExpanded(key)}
        >
          {t('search.showAll', { count: total })}
        </Button>
      ) : null}
    </section>
  );
  const take = <T,>(items: readonly T[], key: 'departments' | 'people') =>
    expanded === key ? items : items.slice(0, 5);
  const matches: readonly FoundPerson[] = take(data.people.items, 'people');
  // One of many people with the same name may be past the ones shown; the selected one always is.
  const people =
    selectedPerson &&
    data.people.total > matches.length &&
    !matches.some((item) => item.id === selectedPerson.id)
      ? [selectedPerson, ...matches.slice(0, -1)]
      : matches;
  const chosen = (kind: TreeSelection['kind'], id: string) =>
    selection.kind !== 'all' && selection.kind === kind && selection.id === id;
  return (
    <div className={cn('space-y-3', waiting && 'opacity-60')}>
      {section(
        'departments',
        t('search.departments'),
        data.departments.total,
        take(data.departments.items, 'departments').map((item) => (
          <li key={item.id}>
            <Button
              variant='ghost'
              onClick={() => onSelect({ kind: 'department', id: item.id })}
              aria-current={chosen('department', item.id) || undefined}
              className={cn(
                RESULT_CLASS,
                chosen('department', item.id) && CHOSEN_CLASS,
              )}
            >
              <span className='w-full leading-5 font-medium wrap-anywhere'>
                {item.name}
              </span>
              <span className='w-full text-xs leading-4 text-muted-foreground wrap-anywhere'>
                {item.path}
              </span>
            </Button>
          </li>
        )),
      )}
      {section(
        'people',
        t('search.people'),
        data.people.total,
        people.map((item) => (
          // ui-component-exception: a search result that selects the person, inside the tree panel
          <li key={item.id}>
            <Button
              variant='ghost'
              onClick={() => onSelect({ kind: 'person', id: item.id })}
              aria-current={chosen('person', item.id) || undefined}
              className={cn(
                RESULT_CLASS,
                chosen('person', item.id) && CHOSEN_CLASS,
              )}
            >
              <span className='w-full leading-5 font-medium wrap-anywhere'>
                {item.name}{' '}
                <span className='font-mono text-xs font-normal text-muted-foreground'>
                  {item.username}
                </span>
              </span>
              <span className='w-full text-xs leading-4 text-muted-foreground wrap-anywhere'>
                {item.primaryDepartmentPath || t('people.noDepartment')}
              </span>
            </Button>
          </li>
        )),
      )}
    </div>
  );
}
