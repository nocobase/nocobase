/**
 * The "Choose a department" dialog. With one choice, a click picks the department and closes the dialog, so the
 * footer only has Cancel; with several, rows have checkboxes and Confirm applies them. A department that cannot be
 * chosen stays in the tree, dimmed, with its reason. On phones it opens as a full-height sheet from the bottom.
 */
import { cn } from 'cn';
import { useMemo, useState, type ReactElement } from 'react';

import { useDepartmentTranslation } from '../lib/i18n.js';
import { buildTree, filterTree, type TreeItem } from '../lib/picker-tree.js';
import { DepartmentTreeList } from './department-tree-list.js';
import {
  ListEmpty,
  ListFailed,
  ListLoading,
  PickerDialog,
  PickerSearch,
} from './picker-parts.js';
import { Button } from './ui/button.js';

export interface DepartmentPickerItem extends TreeItem {
  /** False for a department shown only to keep its descendants in place. */
  readonly selectable?: boolean;
}

export interface DepartmentPickerDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The departments to show, in display order; an ancestor missing from the list moves its children to the top. */
  readonly departments: readonly DepartmentPickerItem[] | undefined;
  readonly value: readonly string[];
  /** Applies the choice; called with an empty list when `noneLabel` is chosen. */
  readonly onConfirm: (ids: readonly string[]) => void;
  readonly multiple?: boolean;
  readonly title?: string;
  /** Departments that cannot be chosen here, with the reason shown under each, such as a department's own sub-tree. */
  readonly disabledReasons?: Readonly<Record<string, string>>;
  /** Adds a first row that chooses no department, such as "No parent department". */
  readonly noneLabel?: string;
  /** Shown after each name, such as the number of people. */
  readonly counts?: Readonly<Record<string, number>>;
  readonly failed?: boolean;
  readonly onRetry?: () => void;
}

export function DepartmentPickerDialog(
  props: DepartmentPickerDialogProps,
): ReactElement | null {
  // The content mounts on each opening, so it starts from the field's value and an empty search.
  return props.open ? <PickerContent {...props} /> : null;
}

function PickerContent({
  onOpenChange,
  departments,
  value,
  onConfirm,
  multiple = false,
  title,
  disabledReasons,
  noneLabel,
  counts,
  failed = false,
  onRetry,
}: DepartmentPickerDialogProps): ReactElement {
  const { t } = useDepartmentTranslation();
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<ReadonlySet<string>>(() => new Set(value));

  const nodes = useMemo(
    () => buildTree(filterTree(departments ?? [], search)),
    [departments, search],
  );
  const reason = (item: DepartmentPickerItem) =>
    disabledReasons?.[item.id] ??
    (item.selectable === false ? t('select.notSelectable') : undefined);

  const choose = (item: DepartmentPickerItem) => {
    if (!multiple) {
      onConfirm([item.id]);
      onOpenChange(false);
      return;
    }
    setDraft((current) => {
      const next = new Set(current);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  };

  const none = noneLabel ? (
    <li className='border-b border-dashed pb-1'>
      <Button
        variant='ghost'
        aria-pressed={value.length === 0}
        className={cn(
          'h-auto min-h-9 w-full justify-start ps-9 font-normal max-sm:min-h-11 max-sm:text-base',
          value.length === 0 && 'text-primary',
        )}
        onClick={() => {
          onConfirm([]);
          onOpenChange(false);
        }}
      >
        {noneLabel}
      </Button>
    </li>
  ) : null;

  let body: ReactElement;
  if (failed) body = <ListFailed onRetry={() => onRetry?.()} />;
  else if (!departments) body = <ListLoading />;
  else if (nodes.length === 0 && !none)
    body = (
      <ListEmpty
        text={search.trim() ? t('select.noMatch') : t('select.empty')}
      />
    );
  else
    body = (
      <DepartmentTreeList
        nodes={nodes}
        selected={multiple ? draft : new Set(value)}
        multiple={multiple}
        onChoose={choose}
        disabledReason={reason}
        count={counts ? (item) => counts[item.id] : undefined}
        expandAll={Boolean(search.trim())}
        leading={search.trim() ? null : none}
        label={title ?? t('select.title')}
      />
    );

  return (
    <PickerDialog
      open
      onOpenChange={onOpenChange}
      title={title ?? t('select.title')}
      footer={
        <>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          {multiple && (
            <Button
              disabled={failed || !departments}
              onClick={() => {
                // Only departments this list offers and allows are applied, in the order of the tree rather than of
                // the clicks, so a department another source offered earlier never comes back.
                onConfirm(
                  (departments ?? [])
                    .filter((item) => draft.has(item.id) && !reason(item))
                    .map((item) => item.id),
                );
                onOpenChange(false);
              }}
            >
              {t('common.confirm')}
            </Button>
          )}
        </>
      }
    >
      <PickerSearch
        value={search}
        onChange={setSearch}
        placeholder={t('select.search')}
      />
      <div className='min-h-0 flex-1 overflow-y-auto rounded-lg border bg-muted/30 p-1'>
        {body}
      </div>
    </PickerDialog>
  );
}
