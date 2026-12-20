/**
 * The department tree the pickers and the filter tree share. Every department starts expanded; a chevron folds it.
 * A department that cannot be chosen stays in place, dimmed, with the reason under its name, so the hierarchy keeps
 * its shape. In `multiple` mode each row has a checkbox; otherwise a click chooses the row.
 */
import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { useDepartmentTranslation } from '../lib/i18n.js';
import type { TreeItem, TreeNode } from '../lib/picker-tree.js';
import { Button } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';

export interface DepartmentTreeListProps<T extends TreeItem> {
  readonly nodes: readonly TreeNode<T>[];
  readonly selected: ReadonlySet<string>;
  readonly multiple?: boolean;
  readonly onChoose: (item: T) => void;
  /** Why a department cannot be chosen, or undefined when it can. */
  readonly disabledReason?: (item: T) => string | undefined;
  /** Shown after the name, such as the number of people. */
  readonly count?: (item: T) => number | undefined;
  /** Expand everything, such as while a search narrows the tree. */
  readonly expandAll?: boolean;
  /** Open just the path to the initial selection in a large management tree. */
  readonly collapseUnselected?: boolean;
  readonly leading?: ReactNode;
  readonly label: string;
}

export function DepartmentTreeList<T extends TreeItem>({
  nodes,
  selected,
  multiple = false,
  onChoose,
  disabledReason,
  count,
  expandAll = false,
  collapseUnselected = false,
  leading,
  label,
}: DepartmentTreeListProps<T>): ReactElement {
  const { t } = useDepartmentTranslation();
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => {
    const folded = new Set<string>();
    function visit(node: TreeNode<T>): boolean {
      let show = selected.has(node.item.id);
      for (const child of node.children) if (visit(child)) show = true;
      if (!show && node.children.length) folded.add(node.item.id);
      return show;
    }
    if (collapseUnselected) nodes.forEach(visit);
    return folded;
  });
  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const render = (node: TreeNode<T>): ReactElement => {
    const { item } = node;
    const open = expandAll || !collapsed.has(item.id);
    const reason = disabledReason?.(item);
    const isSelected = selected.has(item.id);
    const value = count?.(item);
    const name = (
      <span className='flex min-w-0 flex-1 flex-col items-start text-start'>
        <span className='flex min-w-0 max-w-full items-baseline gap-1'>
          <span className='truncate'>{item.name}</span>{' '}
          {value !== undefined && (
            <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
              ({value})
            </span>
          )}
        </span>
        {reason && (
          <span className='text-xs font-normal text-muted-foreground'>
            {reason}
          </span>
        )}
      </span>
    );
    return (
      <li key={item.id}>
        <div
          data-department={item.id}
          className={cn(
            'flex min-h-9 items-center gap-1 rounded-md pe-2 max-sm:min-h-11',
            isSelected && !multiple && 'bg-primary/10 text-primary',
          )}
          style={{
            paddingInlineStart: collapseUnselected
              ? `min(${node.depth * 1.25}rem, 35%)`
              : `${node.depth * 1.25}rem`,
          }}
        >
          {node.children.length > 0 ? (
            <Button
              variant='ghost'
              size='icon-sm'
              className='text-muted-foreground'
              aria-label={t(open ? 'tree.collapse' : 'tree.expand', {
                name: item.name,
              })}
              aria-expanded={open}
              disabled={expandAll}
              onClick={() => toggle(item.id)}
            >
              {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
            </Button>
          ) : (
            <span className='size-7 shrink-0' aria-hidden='true' />
          )}
          {multiple ? (
            <label
              className={cn(
                'flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1 text-sm',
                reason && 'cursor-not-allowed text-muted-foreground',
              )}
            >
              <Checkbox
                checked={isSelected}
                disabled={Boolean(reason)}
                onCheckedChange={() => onChoose(item)}
              />
              {name}
            </label>
          ) : (
            <Button
              variant='ghost'
              className={cn(
                'h-auto min-h-8 min-w-0 flex-1 justify-start px-2 py-1 font-normal hover:bg-transparent max-sm:text-base',
                isSelected && 'text-primary hover:text-primary',
              )}
              aria-pressed={isSelected}
              disabled={Boolean(reason)}
              onClick={() => onChoose(item)}
            >
              {name}
              {isSelected && <CheckIcon className='text-primary' />}
            </Button>
          )}
        </div>
        {open && node.children.length > 0 && (
          <ul>{node.children.map(render)}</ul>
        )}
      </li>
    );
  };

  return (
    <ul aria-label={label} className='flex flex-col gap-0.5'>
      {leading}
      {nodes.map(render)}
    </ul>
  );
}
