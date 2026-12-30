import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import {
  useId,
  useMemo,
  useState,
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
import { useRunText } from './run-text.js';

/** How many rows are added at a time: a source can have thousands of departments. */
const ROWS = 200;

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
  /** The other two cells, null when empty, or nothing when the name has the row to itself. */
  readonly renderCells: (item: T) => readonly [ReactNode, ReactNode] | null;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const tableId = useId();
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set());
  const [limit, setLimit] = useState(ROWS);
  const tree = useMemo(() => buildTree(items), [items]);

  const rowsWith = (changed: ReadonlySet<string>) => {
    const rows: { readonly node: TreeNode<T>; readonly open: boolean }[] = [];
    const visit = (node: TreeNode<T>) => {
      const open = startsFolded(node) === changed.has(node.item.id);
      rows.push({ node, open });
      if (open) node.children.forEach(visit);
    };
    tree.forEach(visit);
    return rows;
  };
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
      const index = rowsWith(next).findIndex(
        ({ node }) => node.item.id === revealed.id,
      );
      setLimit((current) => Math.max(current, index + 1));
    }
  }

  const rows = rowsWith(toggled);
  const toggle = (id: string) =>
    setToggled((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const more = rows.length - limit;
  const nested = tree.some(({ children }) => children.length > 0);
  return (
    <div className='space-y-3'>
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
            {rows.slice(0, limit).map(({ node, open }) => {
              const { item, depth, children } = node;
              const muted = isMuted(item);
              const cells = renderCells(item);
              return (
                <TableRow
                  key={item.id}
                  aria-level={depth + 1}
                  aria-expanded={children.length ? open : undefined}
                  className='not-hover:has-aria-expanded:bg-transparent max-md:block max-md:py-1'
                >
                  <TableCell
                    colSpan={cells ? undefined : columns.length}
                    className='align-top whitespace-normal max-md:block'
                  >
                    <div
                      className='flex items-start gap-1'
                      // Deep trees stay readable on a phone.
                      style={{
                        paddingInlineStart: `min(${depth * 1.25}rem, 35%)`,
                      }}
                    >
                      {children.length ? (
                        <Button
                          variant='ghost'
                          size='icon-xs'
                          className='shrink-0 text-muted-foreground max-md:size-7'
                          aria-label={t(
                            open ? 'parent.collapse' : 'parent.expand',
                            { name: item.name },
                          )}
                          aria-expanded={open}
                          onClick={() => toggle(item.id)}
                        >
                          {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
                        </Button>
                      ) : nested ? (
                        <span
                          className='size-6 shrink-0 max-md:size-7'
                          aria-hidden='true'
                        />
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
                      key={columns[index + 1]}
                      className={cn(
                        'align-top whitespace-normal max-md:block',
                        cell === null && 'max-md:hidden',
                      )}
                    >
                      {/* Below the name, beside the button that folds it; the theme sets the padding of the cell itself. */}
                      <div className={cn(nested && 'max-md:ps-8')}>
                        {labelsOnPhone ? (
                          <span className='mb-1 block text-xs text-muted-foreground md:hidden'>
                            {columns[index + 1]}
                          </span>
                        ) : null}
                        {cell ?? (
                          <span className='text-muted-foreground'>—</span>
                        )}
                      </div>
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {more > 0 ? (
        <Button
          variant='outline'
          onClick={() => setLimit((current) => current + ROWS)}
        >
          {t('tree.more', { value: text.number(Math.min(more, ROWS)) })}
        </Button>
      ) : null}
    </div>
  );
}
