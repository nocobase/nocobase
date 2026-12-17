/**
 * The department tree both pages show on the left. Every department starts expanded; a chevron folds it. With
 * `onMove`, a department can be dragged onto another to move under it; the line under the tree names the target
 * a drop would move it under, or, for a target that is not allowed, the reason, and dropping there reports the reason
 * instead of moving.
 */
import { cn } from 'cn';
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  XIcon,
} from 'lucide-react';
import {
  useState,
  type DragEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import type { DepartmentView } from '../lib/api.js';
import { Button } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';
import { useOrganizationTranslation } from '../lib/i18n.js';
import type { DepartmentNode, MoveBlock } from '../lib/tree.js';

export interface DepartmentTreeProps {
  readonly roots: readonly DepartmentNode[];
  readonly selectedId?: string;
  readonly onSelect: (department: DepartmentView) => void;
  /** Shown after the name, such as the number of members. */
  readonly count?: (department: DepartmentView) => number | undefined;
  /** Shown between the name and the count, such as the department's organization type. */
  readonly adornment?: (department: DepartmentView) => ReactNode;
  /**
   * Enables dragging; returns why a move is not allowed, or undefined. A caller with rules of its own, such as the
   * organization types an extension adds, returns its own reasons and translates them with `describeBlock`.
   */
  readonly canMove?: (
    id: string,
    parentId: string,
  ) => MoveBlock | (string & {}) | undefined;
  readonly onMove?: (department: DepartmentView, parentId: string) => void;
  /** Called when a department is dropped where it cannot go. */
  readonly onBlocked?: (block: string) => void;
  /** The sentence for a block `canMove` returned; the open-source reasons are translated by default. */
  readonly describeBlock?: (block: string) => string;
  /** With `onCheck`, each department has a checkbox; these are the checked ones. */
  readonly checked?: ReadonlySet<string>;
  readonly onCheck?: (department: DepartmentView, checked: boolean) => void;
  /** Whether a department is drawn dimmed, such as a revoked one. */
  readonly dimmed?: (department: DepartmentView) => boolean;
  readonly label: string;
}

export function DepartmentTree({
  roots,
  selectedId,
  onSelect,
  count,
  adornment,
  canMove,
  onMove,
  onBlocked,
  describeBlock,
  checked,
  onCheck,
  dimmed,
  label,
}: DepartmentTreeProps): ReactElement {
  const { t } = useOrganizationTranslation();
  const blockText = (block: string) =>
    describeBlock ? describeBlock(block) : t(`move.blocked.${block}`);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [dragging, setDragging] = useState<DepartmentView>();
  const [target, setTarget] = useState<{
    readonly id: string;
    readonly block?: string;
  }>();
  const draggable = Boolean(canMove && onMove);

  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const endDrag = () => {
    setDragging(undefined);
    setTarget(undefined);
  };

  const over = (event: DragEvent, node: DepartmentNode) => {
    if (!dragging || !canMove) return;
    // Accept the drop everywhere, so a drop on a target that is not allowed can still explain why.
    event.preventDefault();
    const block = canMove(dragging.id, node.department.id);
    event.dataTransfer.dropEffect = 'move';
    if (target?.id !== node.department.id || target.block !== block)
      setTarget({ id: node.department.id, ...(block ? { block } : {}) });
  };

  const drop = (event: DragEvent, node: DepartmentNode) => {
    event.preventDefault();
    const moving = dragging;
    endDrag();
    if (!moving || !canMove || !onMove) return;
    const block = canMove(moving.id, node.department.id);
    if (block === 'SAME_PARENT') return;
    if (block) onBlocked?.(block);
    else onMove(moving, node.department.id);
  };

  const render = (node: DepartmentNode): ReactElement => {
    const { department } = node;
    const open = !collapsed.has(department.id);
    const selected = department.id === selectedId;
    const isTarget = target?.id === department.id && dragging !== undefined;
    const value = count?.(department);
    const extra = adornment?.(department);
    const faded = dimmed?.(department) ?? false;
    return (
      <li
        key={department.id}
        role='treeitem'
        aria-selected={selected}
        aria-expanded={node.children.length ? open : undefined}
        aria-label={department.name}
      >
        <div
          data-department={department.id}
          draggable={draggable && department.parentId !== null}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', department.id);
            setDragging(department);
          }}
          onDragEnd={endDrag}
          onDragOver={(event) => over(event, node)}
          onDragLeave={() => {
            if (target?.id === department.id) setTarget(undefined);
          }}
          onDrop={(event) => drop(event, node)}
          className={cn(
            'group flex min-h-9 items-center gap-1 rounded-md pr-2 text-sm transition-colors',
            selected ? 'bg-accent text-accent-foreground' : 'hover:bg-muted/60',
            isTarget &&
              (target?.block && target.block !== 'SAME_PARENT'
                ? 'ring-2 ring-destructive/50'
                : 'ring-2 ring-primary/50'),
            dragging?.id === department.id && 'opacity-50',
          )}
          style={{ paddingLeft: `${node.depth * 1}rem` }}
        >
          {node.children.length ? (
            <Button
              variant='ghost'
              size='icon-xs'
              className='text-muted-foreground'
              aria-label={t(open ? 'tree.collapse' : 'tree.expand', {
                name: department.name,
              })}
              onClick={() => toggle(department.id)}
            >
              {open ? (
                <ChevronDownIcon className='size-4' />
              ) : (
                <ChevronRightIcon className='size-4' />
              )}
            </Button>
          ) : (
            <span className='size-6 shrink-0' />
          )}
          {onCheck ? (
            <Checkbox
              className='mx-1'
              checked={checked?.has(department.id) ?? false}
              aria-label={t('tree.check', { name: department.name })}
              onCheckedChange={(value) => onCheck(department, value === true)}
            />
          ) : null}
          <Button
            variant='ghost'
            className={cn(
              'h-auto min-h-9 min-w-0 flex-1 justify-between gap-2 px-1 font-normal hover:bg-transparent aria-expanded:bg-transparent',
              faded && 'text-muted-foreground',
            )}
            onClick={() => onSelect(department)}
          >
            <span className='flex min-w-0 items-center gap-1.5'>
              <span className={cn('truncate', selected && 'font-medium')}>
                {department.name}
              </span>
              {extra}
            </span>
            {value !== undefined ? (
              <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
                {value}
              </span>
            ) : null}
          </Button>
        </div>
        {open && node.children.length ? (
          <ul role='group'>{node.children.map(render)}</ul>
        ) : null}
      </li>
    );
  };

  const targetName = target && !target.block ? nameOf(roots, target.id) : '';
  const blocked =
    dragging && target?.block && target.block !== 'SAME_PARENT'
      ? target.block
      : undefined;
  // The hint carries an icon — a grip at rest, a tick where the department can drop, a cross where not.
  const hint = blocked
    ? { icon: XIcon, text: blockText(blocked) }
    : dragging && targetName
      ? {
          icon: CheckIcon,
          text: t('tree.dropHint', { name: dragging.name, target: targetName }),
        }
      : draggable
        ? { icon: GripVerticalIcon, text: t('tree.dragHint') }
        : undefined;

  return (
    <div className='space-y-2'>
      {/* ui-component-exception: no installed shadcn component is a tree view; this list carries the ARIA tree roles and the HTML drag and drop that moving a department needs. */}
      <ul role='tree' aria-label={label} className='space-y-0.5'>
        {roots.map(render)}
      </ul>
      {hint ? (
        <p
          aria-live='polite'
          className={cn(
            'flex items-start gap-1.5 border-t border-dashed pt-2 text-xs',
            blocked
              ? 'text-destructive'
              : dragging && targetName
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-muted-foreground',
          )}
        >
          <hint.icon aria-hidden='true' className='mt-px size-3.5 shrink-0' />
          {hint.text}
        </p>
      ) : null}
    </div>
  );
}

function nameOf(nodes: readonly DepartmentNode[], id: string): string {
  for (const node of nodes) {
    if (node.department.id === id) return node.department.name;
    const found = nameOf(node.children, id);
    if (found) return found;
  }
  return '';
}
