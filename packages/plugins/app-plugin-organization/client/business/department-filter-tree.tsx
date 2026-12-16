import { cn } from 'cn';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  SearchIcon,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from 'react';

import { Button } from '../components/ui/button.js';
import { Checkbox } from '../components/ui/checkbox.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../components/ui/input-group.js';
import { Switch } from '../components/ui/switch.js';
import { useDepartmentFilter, useDepartmentTree } from './hooks.js';
import { useBusinessTranslation } from './i18n.js';
import { DepartmentNotice } from './notice.js';
import { coveredIds } from './tree.js';
import type {
  DepartmentFilterValue,
  DepartmentSelection,
  DepartmentSourceOptions,
  DepartmentTreeNode,
} from './types.js';

export interface DepartmentFilterTreeProps extends DepartmentSourceOptions {
  /** The application-registered source, usually the list's filter source. */
  readonly source: string;
  /** Controlled value; pair with `onChange`, for example from `useDepartmentFilter()`. */
  readonly value?: DepartmentFilterValue;
  readonly defaultValue?: Partial<DepartmentFilterValue>;
  /** Called with the new value and the selection to send, `undefined` when cleared. */
  readonly onChange?: (
    value: DepartmentFilterValue,
    selection: DepartmentSelection | undefined,
  ) => void;
  /** Check several departments instead of choosing one. */
  readonly multiple?: boolean;
  /**
   * Record counts the application computed under its own business permissions, by department ID. Nothing is counted
   * by default; the tree never shows member counts.
   */
  readonly counts?: Readonly<Record<string, number>>;
  /** Shown beside “All departments”, such as the unfiltered record count. */
  readonly allCount?: number;
  /** Defaults to true. */
  readonly searchable?: boolean;
  /** Shows the “Include sub-departments” switch. Defaults to true. */
  readonly showIncludeDescendants?: boolean;
  /** Levels expanded at first: 1 shows the roots and their children. Defaults to 1. */
  readonly defaultExpandDepth?: number;
  /** The tree's accessible name. Defaults to “Departments”. */
  readonly label?: string;
  readonly className?: string;
}

interface Row {
  readonly node: DepartmentTreeNode;
  readonly open: boolean;
  readonly parentId: string | null;
}

/**
 * The department tree on the left of a business list: All, search, expand and collapse, single or multiple
 * selection, an “Include sub-departments” switch and Clear. Selecting changes only the filter value; the list sends
 * `selection` to its own route, which applies the source's filter under the list's permissions.
 */
export function DepartmentFilterTree({
  source,
  recordId,
  enabled,
  value,
  defaultValue,
  onChange,
  multiple = false,
  counts,
  allCount,
  searchable = true,
  showIncludeDescendants = true,
  defaultExpandDepth = 1,
  label,
  className,
}: DepartmentFilterTreeProps): ReactElement {
  const { t } = useBusinessTranslation();
  const tree = useDepartmentTree(source, { recordId, enabled });
  const filter = useDepartmentFilter({ value, defaultValue, onChange });
  const [search, setSearch] = useState('');
  const [toggled, setToggled] = useState<ReadonlySet<string>>(() => new Set());
  const [focusedId, setFocusedId] = useState<string>();
  const items = useRef(new Map<string, HTMLDivElement>());
  const treeLabel = label ?? t('business.departments');
  const switchId = useId();

  const term = search.trim().toLowerCase();
  // While searching, show matches and the visible ancestors that lead to them, all expanded.
  const shown = useMemo(() => {
    if (!term) return undefined;
    const keep = new Set<string>();
    for (const node of tree.nodes.values()) {
      if (!node.department.name.toLowerCase().includes(term)) continue;
      for (
        let current: DepartmentTreeNode | undefined = node;
        current && !keep.has(current.department.id);
        current = current.department.parentId
          ? tree.nodes.get(current.department.parentId)
          : undefined
      )
        keep.add(current.department.id);
    }
    return keep;
  }, [term, tree.nodes]);

  const isOpen = (node: DepartmentTreeNode) =>
    shown !== undefined ||
    node.depth < defaultExpandDepth !== toggled.has(node.department.id);

  const rows = useMemo(() => {
    const list: Row[] = [];
    const visit = (
      nodes: readonly DepartmentTreeNode[],
      parentId: string | null,
    ) => {
      for (const node of nodes) {
        if (shown && !shown.has(node.department.id)) continue;
        const open = isOpen(node);
        list.push({ node, open, parentId });
        if (open && node.children.length)
          visit(node.children, node.department.id);
      }
    };
    visit(tree.roots, null);
    return list;
    // `isOpen` reads `shown`, `toggled` and `defaultExpandDepth`.
  }, [tree.roots, shown, toggled, defaultExpandDepth]);

  const selected = useMemo(
    () => new Set(filter.departmentIds),
    [filter.departmentIds],
  );
  const covered = useMemo(
    () =>
      coveredIds(tree.nodes, filter.departmentIds, filter.includeDescendants),
    [tree.nodes, filter.departmentIds, filter.includeDescendants],
  );

  // Keep keyboard focus on a row that still exists.
  const focusable =
    focusedId && rows.some((row) => row.node.department.id === focusedId)
      ? focusedId
      : (rows.find((row) => selected.has(row.node.department.id)) ?? rows[0])
          ?.node.department.id;
  const pendingFocus = useRef<string>(undefined);
  useEffect(() => {
    if (pendingFocus.current === undefined) return;
    items.current.get(pendingFocus.current)?.focus();
    pendingFocus.current = undefined;
  });

  const setOpen = (node: DepartmentTreeNode, open: boolean) => {
    if (shown || isOpen(node) === open) return;
    setToggled((current) => {
      const next = new Set(current);
      if (next.has(node.department.id)) next.delete(node.department.id);
      else next.add(node.department.id);
      return next;
    });
  };

  const expandAll = (open: boolean) => {
    const next = new Set<string>();
    for (const node of tree.nodes.values())
      if (node.children.length && node.depth < defaultExpandDepth !== open)
        next.add(node.department.id);
    setToggled(next);
  };

  const choose = (id: string) => filter.toggle(id, multiple);

  const move = (id: string | undefined) => {
    if (!id) return;
    setFocusedId(id);
    pendingFocus.current = id;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = rows.findIndex((row) => row.node.department.id === focusable);
    const row = rows[index];
    if (!row) return;
    const { node } = row;
    let handled = true;
    switch (event.key) {
      case 'ArrowDown':
        move(rows[index + 1]?.node.department.id);
        break;
      case 'ArrowUp':
        move(rows[index - 1]?.node.department.id);
        break;
      case 'Home':
        move(rows[0]?.node.department.id);
        break;
      case 'End':
        move(rows.at(-1)?.node.department.id);
        break;
      case 'ArrowRight':
        if (node.children.length && !row.open) setOpen(node, true);
        else if (row.open) {
          // The first child still shown: a search can hide the earlier ones.
          const next = rows[index + 1];
          if (next?.parentId === node.department.id)
            move(next.node.department.id);
        }
        break;
      case 'ArrowLeft':
        if (node.children.length && row.open && !shown) setOpen(node, false);
        else move(row.parentId ?? undefined);
        break;
      case 'Enter':
      case ' ':
        choose(node.department.id);
        break;
      default:
        handled = false;
    }
    if (handled) event.preventDefault();
  };

  const body = () => {
    if (tree.status === 'idle') return null;
    if (
      tree.status === 'loading' ||
      (tree.status === 'error' && !tree.departments.length)
    )
      return (
        <DepartmentNotice
          loading={tree.status === 'loading'}
          error={tree.error}
          onRetry={tree.reload}
        />
      );
    if (!tree.departments.length)
      return <DepartmentNotice empty={t('business.empty')} />;
    if (!rows.length)
      return <DepartmentNotice empty={t('business.noMatches')} />;
    return (
      <div
        role='tree'
        aria-label={treeLabel}
        aria-multiselectable={multiple || undefined}
        onKeyDown={onKeyDown}
        className='flex flex-col gap-px'
      >
        {rows.map(({ node, open }) => {
          const { department } = node;
          const id = department.id;
          const isSelected = selected.has(id);
          const isCovered = !isSelected && covered.has(id);
          const count = counts?.[id];
          return (
            <div
              key={id}
              ref={(element) => {
                if (element) items.current.set(id, element);
                else items.current.delete(id);
              }}
              role='treeitem'
              aria-level={node.depth + 1}
              aria-selected={isSelected}
              aria-expanded={node.children.length ? open : undefined}
              aria-label={department.path.join(' / ') || department.name}
              tabIndex={id === focusable ? 0 : -1}
              data-department={id}
              onFocus={() => setFocusedId(id)}
              onClick={() => choose(id)}
              className={cn(
                'group flex min-h-9 cursor-pointer items-center gap-1 rounded-md pr-2 text-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50',
                isSelected
                  ? 'bg-accent font-medium text-accent-foreground'
                  : isCovered
                    ? 'bg-accent/40'
                    : 'hover:bg-muted/60',
              )}
              style={{ paddingLeft: `${node.depth * 0.875 + 0.25}rem` }}
            >
              {node.children.length ? (
                <Button
                  type='button'
                  tabIndex={-1}
                  variant='ghost'
                  size='icon-xs'
                  className='text-muted-foreground'
                  aria-label={t(
                    open ? 'business.collapse' : 'business.expand',
                    {
                      name: department.path.join(' / ') || department.name,
                    },
                  )}
                  disabled={shown !== undefined}
                  onClick={(event) => {
                    event.stopPropagation();
                    setOpen(node, !open);
                  }}
                >
                  {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
                </Button>
              ) : (
                <span className='size-6 shrink-0' />
              )}
              {multiple ? (
                <Checkbox
                  tabIndex={-1}
                  aria-hidden
                  className='mr-1 pointer-events-none'
                  checked={isSelected}
                />
              ) : null}
              <span
                className='min-w-0 flex-1 truncate'
                title={department.path.join(' / ')}
              >
                {/* A child sits under its parent; a top-level row whose ancestors the source does not offer names
                    them instead, without making them rows of their own. */}
                {node.depth === 0 && department.path.length > 1 ? (
                  <span className='font-normal text-muted-foreground'>
                    {department.path.slice(0, -1).join(' / ') + ' / '}
                  </span>
                ) : null}
                {department.name}
              </span>
              {count !== undefined ? (
                <span className='shrink-0 text-xs tabular-nums text-muted-foreground'>
                  {count}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section
      aria-label={treeLabel}
      className={cn('flex min-h-0 min-w-0 flex-col gap-2', className)}
    >
      <div className='flex items-center gap-1'>
        {searchable ? (
          <InputGroup className='h-8 min-w-0 flex-1'>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              type='search'
              value={search}
              aria-label={t('business.search')}
              placeholder={t('business.search')}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>
        ) : (
          <span className='flex-1' />
        )}
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          aria-label={t('business.expandAll')}
          title={t('business.expandAll')}
          disabled={shown !== undefined || !tree.departments.length}
          onClick={() => expandAll(true)}
        >
          <ChevronsUpDownIcon />
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          aria-label={t('business.collapseAll')}
          title={t('business.collapseAll')}
          disabled={shown !== undefined || !tree.departments.length}
          onClick={() => expandAll(false)}
        >
          <ChevronsDownUpIcon />
        </Button>
      </div>
      <button
        type='button'
        aria-pressed={!filter.isActive}
        onClick={filter.clear}
        className={cn(
          'flex min-h-9 items-center justify-between gap-2 rounded-md px-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
          filter.isActive
            ? 'hover:bg-muted/60'
            : 'bg-accent font-medium text-accent-foreground',
        )}
      >
        <span className='truncate'>{t('business.allDepartments')}</span>
        {allCount !== undefined ? (
          <span className='shrink-0 text-xs tabular-nums text-muted-foreground'>
            {allCount}
          </span>
        ) : null}
      </button>
      <div className='min-h-0 flex-1 overflow-y-auto'>{body()}</div>
      {tree.status === 'error' && tree.departments.length ? (
        <DepartmentNotice error={tree.error} onRetry={tree.reload} />
      ) : null}
      <div className='flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm'>
        {showIncludeDescendants ? (
          <label htmlFor={switchId} className='flex items-center gap-2'>
            <Switch
              id={switchId}
              size='sm'
              checked={filter.includeDescendants}
              onCheckedChange={(checked) =>
                filter.setIncludeDescendants(checked)
              }
            />
            {t('business.includeDescendants')}
          </label>
        ) : (
          <span />
        )}
        <span className='flex items-center gap-2'>
          {multiple && filter.isActive ? (
            <span className='text-xs text-muted-foreground'>
              {t('business.selectedCount', { n: filter.departmentIds.length })}
            </span>
          ) : null}
          <Button
            type='button'
            variant='ghost'
            size='sm'
            disabled={!filter.isActive}
            onClick={filter.clear}
          >
            {t('business.clear')}
          </Button>
        </span>
      </div>
    </section>
  );
}
