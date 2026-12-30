import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import {
  memo,
  useCallback,
  useId,
  useMemo,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '../../components/ui/button.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import {
  buildTree,
  type TreeItem,
  type TreeNode,
} from '../../lib/picker-tree.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';

/** Departments as a tree in the first of three columns. On a phone the cells of a row go below each other. */
export function DepartmentTable<T extends TreeItem>({
  items,
  columns,
  isMuted,
  startsFolded,
  revealed,
  labelsOnPhone,
  renderCells,
}: {
  readonly items: readonly T[];
  readonly columns: readonly [string, string, string];
  /** Only shows where others are. */
  readonly isMuted: (item: T) => boolean;
  readonly startsFolded: (node: TreeNode<T>) => boolean;
  /** An item to bring into sight; another object does it again. */
  readonly revealed?: { readonly id: string };
  /** Names the cells on a phone, where the header is hidden; for cells that do not explain themselves. */
  readonly labelsOnPhone?: boolean;
  /** The other two cells, null when empty, or nothing when the name has the row to itself. Every row is rendered again when the function changes. */
  readonly renderCells: (item: T) => readonly [ReactNode, ReactNode] | null;
}): ReactElement {
  const tableId = useId();
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set());
  const tree = useMemo(() => buildTree(items), [items]);

  const [seen, setSeen] = useState(revealed);
  if (revealed !== seen) {
    setSeen(revealed);
    if (revealed) {
      const next = new Set(toggled);
      const open = (node: TreeNode<T>): boolean => {
        if (node.item.id === revealed.id) return true;
        if (!node.children.some(open)) return false;
        if (startsFolded(node)) next.add(node.item.id);
        else next.delete(node.item.id);
        return true;
      };
      tree.some(open);
      setToggled(next);
    }
  }

  const rows: { readonly node: TreeNode<T>; readonly open: boolean }[] = [];
  const visit = (node: TreeNode<T>) => {
    const open = startsFolded(node) === toggled.has(node.item.id);
    rows.push({ node, open });
    if (open) node.children.forEach(visit);
  };
  tree.forEach(visit);
  const toggle = useCallback(
    (id: string) =>
      setToggled((current) => {
        const next = new Set(current);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    [],
  );
  const [, second, third] = columns;
  const labels = useMemo(() => [second, third], [second, third]);
  const nested = tree.some(({ children }) => children.length > 0);
  return (
    <div className='overflow-hidden rounded-lg border'>
      {/* Rows of a plain table have no level and cannot be expanded. */}
      <Table role='treegrid' className='max-md:block'>
        <TableHeader className='max-md:sr-only'>
          <TableRow>
            {columns.map((column, index) => (
              <TableHead
                key={column}
                id={`${tableId}-${index}`}
                className={index === 1 ? 'w-1/4' : 'w-3/8'}
              >
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className='max-md:block'>
          {rows.map(({ node, open }) => (
            <DepartmentRow
              key={node.item.id}
              node={node}
              open={open}
              nested={nested}
              muted={isMuted(node.item)}
              labels={labels}
              labelsOnPhone={labelsOnPhone}
              renderCells={renderCells}
              onToggle={toggle}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface DepartmentRowProps<T extends TreeItem> {
  readonly node: TreeNode<T>;
  readonly open: boolean;
  readonly nested: boolean;
  readonly muted: boolean;
  /** The names of the other two columns. */
  readonly labels: readonly string[];
  readonly labelsOnPhone: boolean | undefined;
  readonly renderCells: (item: T) => readonly [ReactNode, ReactNode] | null;
  readonly onToggle: (id: string) => void;
}

/** Not rendered again when another row changes: there can be thousands. */
const DepartmentRow = memo(function DepartmentRow<T extends TreeItem>({
  node: { item, depth, children },
  open,
  nested,
  muted,
  labels,
  labelsOnPhone,
  renderCells,
  onToggle,
}: DepartmentRowProps<T>): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const cells = renderCells(item);
  // Deep trees stay readable on a phone.
  const indent = `min(${depth * 1.25}rem, 35%)`;
  return (
    <TableRow
      aria-level={depth + 1}
      aria-expanded={children.length ? open : undefined}
      className='not-hover:has-aria-expanded:bg-transparent max-md:block max-md:py-1'
    >
      <TableCell
        colSpan={cells ? undefined : labels.length + 1}
        className='align-top whitespace-normal max-md:block'
      >
        <div
          className='flex items-start gap-1'
          style={{ paddingInlineStart: indent }}
        >
          {children.length ? (
            <Button
              variant='ghost'
              size='icon-sm'
              className='shrink-0 text-muted-foreground'
              aria-label={t(open ? 'parent.collapse' : 'parent.expand', {
                name: item.name,
              })}
              aria-expanded={open}
              onClick={() => onToggle(item.id)}
            >
              {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
            </Button>
          ) : nested ? (
            <span className='size-7 shrink-0' aria-hidden='true' />
          ) : null}
          <span
            className={cn(
              'min-w-0 py-0.5 wrap-anywhere',
              muted ? 'text-muted-foreground' : 'font-medium',
            )}
          >
            {item.name}
          </span>
        </div>
      </TableCell>
      {cells?.map((cell, index) => (
        <TableCell
          key={labels[index]}
          className={cn(
            'align-top whitespace-normal max-md:block',
            cell === null && 'max-md:hidden',
          )}
        >
          {/* Below the name at every level, beside the button that folds it; the theme sets the padding of the cell itself. */}
          <div
            className='max-md:ps-(--indent)'
            style={{ '--indent': indent } as CSSProperties}
          >
            <div className={cn(nested && 'max-md:ps-8')}>
              {labelsOnPhone ? (
                <span className='mb-1 block text-xs text-muted-foreground md:hidden'>
                  {labels[index]}
                </span>
              ) : null}
              {cell ?? <span className='text-muted-foreground'>—</span>}
            </div>
          </div>
        </TableCell>
      ))}
    </TableRow>
  );
}) as <T extends TreeItem>(props: DepartmentRowProps<T>) => ReactElement;
