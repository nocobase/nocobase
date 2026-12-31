/**
 * The department dialog of the management pages (props as in the design's section 6.1): a dialog (a bottom sheet on a
 * phone) to pick from the department tree. People are chosen with the shared `DepartmentPeoplePicker`, the same
 * dialog business pages and the reporting page use.
 */
import { useSwipeDismiss } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { CheckIcon, SearchIcon } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';

import { useIsMobile } from '../hooks/use-mobile.js';
import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from './ui/input-group.js';
import { Spinner } from './ui/spinner.js';

/** One department the dialog lists, as the shared `DepartmentPickerItem`. */
export interface DepartmentPickerItem {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  /** False for a department shown only to keep its descendants in place. */
  readonly selectable?: boolean;
}

/** The shared `DepartmentPickerDialog` props; the stand-in accepts nothing more. */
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
  /** Departments that cannot be chosen here, with the reason shown under each. */
  readonly disabledReasons?: Readonly<Record<string, string>>;
  /** Adds a first row that chooses no department, such as "No parent department". */
  readonly noneLabel?: string;
  /** Shown after each name, such as the number of people. */
  readonly counts?: Readonly<Record<string, number>>;
  readonly failed?: boolean;
  readonly onRetry?: () => void;
}

/** The departments in tree order with their depth; a department whose parent is missing goes to the top. */
function ordered(
  items: readonly DepartmentPickerItem[],
): { readonly item: DepartmentPickerItem; readonly depth: number }[] {
  const ids = new Set(items.map((item) => item.id));
  const children = new Map<string | null, DepartmentPickerItem[]>();
  for (const item of items) {
    const parent =
      item.parentId !== null && ids.has(item.parentId) ? item.parentId : null;
    children.set(parent, [...(children.get(parent) ?? []), item]);
  }
  const result: { item: DepartmentPickerItem; depth: number }[] = [];
  const seen = new Set<string>();
  const visit = (parent: string | null, depth: number) => {
    for (const item of children.get(parent) ?? []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      result.push({ item, depth });
      visit(item.id, depth + 1);
    }
  };
  visit(null, 0);
  return result;
}

/**
 * "Choose a department": one choice closes the dialog on click, several are confirmed. A department that cannot be
 * chosen stays in the list, dimmed, with its reason; Cancel changes nothing. A full-height sheet on a phone.
 */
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
  disabledReasons = {},
  noneLabel,
  counts,
  failed = false,
  onRetry,
}: DepartmentPickerDialogProps): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const mobile = useIsMobile();
  // Full screen on a phone, it goes back to the form below by a drag to the right, as the form itself does.
  const swipeRef = useSwipeDismiss({
    side: mobile ? 'right' : undefined,
    onDismiss: () => onOpenChange(false),
  });
  const [filter, setFilter] = useState('');
  const [draft, setDraft] = useState<ReadonlySet<string>>(() => new Set(value));
  const rows = useMemo(() => ordered(departments ?? []), [departments]);
  const paths = useMemo(() => {
    const byId = new Map((departments ?? []).map((item) => [item.id, item]));
    const path = (id: string): string => {
      const names: string[] = [];
      const seen = new Set<string>();
      for (
        let current = byId.get(id);
        current && !seen.has(current.id);
        current = current.parentId ? byId.get(current.parentId) : undefined
      ) {
        seen.add(current.id);
        names.unshift(current.name);
      }
      return names.join('/');
    };
    return new Map((departments ?? []).map((item) => [item.id, path(item.id)]));
  }, [departments]);
  const needle = filter.trim().toLowerCase();
  const shown = rows.filter(
    ({ item }) =>
      !needle || (paths.get(item.id) ?? '').toLowerCase().includes(needle),
  );
  const reasonOf = (item: DepartmentPickerItem) =>
    disabledReasons[item.id] ??
    (item.selectable === false ? t('picker.notSelectable') : undefined);
  const pick = (item: DepartmentPickerItem) => {
    if (reasonOf(item)) return;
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
  const selected = (id: string) =>
    multiple ? draft.has(id) : value.includes(id);
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        ref={swipeRef}
        className={cn(
          'flex max-h-[80dvh] flex-col gap-3 sm:max-w-lg',
          mobile &&
            'top-auto bottom-0 h-[100dvh] max-h-[100dvh] max-w-full translate-y-0 rounded-none',
        )}
      >
        <DialogHeader>
          <DialogTitle>{title ?? t('picker.departmentTitle')}</DialogTitle>
        </DialogHeader>
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder={t('picker.searchDepartments')}
            aria-label={t('picker.searchDepartments')}
          />
        </InputGroup>
        {/* ui-component-exception: listbox options of the stand-in picker, replaced by the shared component at integration */}
        <div
          role='listbox'
          aria-multiselectable={multiple || undefined}
          aria-label={title ?? t('picker.departmentTitle')}
          className='min-h-0 flex-1 overflow-y-auto rounded-lg border'
        >
          {noneLabel && !needle ? (
            <Button
              variant='ghost'
              role='option'
              aria-selected={value.length === 0}
              onClick={() => {
                onConfirm([]);
                onOpenChange(false);
              }}
              className='flex h-auto min-h-9 w-full items-center justify-start gap-2 rounded-none border-b px-3 text-start text-sm font-normal whitespace-normal hover:bg-muted'
            >
              {noneLabel}
              {value.length === 0 ? (
                <CheckIcon className='ms-auto size-4 text-primary' />
              ) : null}
            </Button>
          ) : null}
          {!departments && !failed ? (
            <div className='flex justify-center p-4'>
              <Spinner />
            </div>
          ) : null}
          {failed ? (
            <div className='space-y-2 p-4 text-center text-sm'>
              <p className='text-destructive'>{t('common.loadFailed')}</p>
              {onRetry ? (
                <Button variant='outline' size='sm' onClick={onRetry}>
                  {t('common.retry')}
                </Button>
              ) : null}
            </div>
          ) : null}
          {shown.map(({ item, depth }) => {
            const reason = reasonOf(item);
            return (
              <Button
                variant='ghost'
                key={item.id}
                role='option'
                aria-selected={selected(item.id)}
                aria-disabled={reason ? true : undefined}
                onClick={() => pick(item)}
                style={
                  needle
                    ? undefined
                    : { paddingInlineStart: `${0.75 + depth * 1.25}rem` }
                }
                className={cn(
                  'flex h-auto min-h-9 w-full items-center justify-start gap-2 rounded-none px-3 py-1.5 text-start text-sm font-normal whitespace-normal hover:bg-muted',
                  reason &&
                    'cursor-not-allowed text-muted-foreground hover:bg-transparent',
                )}
              >
                <span className='min-w-0 flex-1'>
                  <span className='block truncate'>
                    {needle ? paths.get(item.id) : item.name}
                    {counts?.[item.id] !== undefined ? (
                      <span className='ms-1 text-xs text-muted-foreground'>
                        ({counts[item.id]})
                      </span>
                    ) : null}
                  </span>
                  {reason ? (
                    <span className='block text-xs text-muted-foreground'>
                      {reason}
                    </span>
                  ) : null}
                </span>
                {selected(item.id) ? (
                  <CheckIcon className='size-4 text-primary' />
                ) : null}
              </Button>
            );
          })}
          {departments && shown.length === 0 ? (
            <p className='p-4 text-center text-sm text-muted-foreground'>
              {t('picker.noDepartments')}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          {multiple ? (
            <Button
              onClick={() => {
                onConfirm([...draft]);
                onOpenChange(false);
              }}
            >
              {t('common.confirm')}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
