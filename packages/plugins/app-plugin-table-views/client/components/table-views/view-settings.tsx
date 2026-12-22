import { errorToastOptions, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  CheckIcon,
  GripVerticalIcon,
  PencilIcon,
  PlusIcon,
  XIcon,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from 'cn';

import { TABLE_VIEWS_NS } from '../../locales/namespace.js';
import { DatePicker } from '../date-picker.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog.js';
import { Button } from '../ui/button.js';
import { Checkbox } from '../ui/checkbox.js';
import { Input } from '../ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '../ui/sheet.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.js';
import { viewErrorMessage } from './view-errors.js';

import {
  CURRENT_USER,
  MAX_FROZEN_COLUMNS,
  MAX_RELATIVE_DAYS,
  MAX_VIEW_FILTERS,
  MAX_VIEW_SORTS,
  TABLE_VIEW_DENSITIES,
  TABLE_VIEW_PAGE_SIZES,
  TABLE_VIEW_RELATIVE_RANGES,
  boundDay,
  dayBound,
  fieldFilterOps,
  frozenCount,
  takesNoValue,
  type TableViewColumn,
  type TableViewConfig,
  type TableViewFilter,
  type TableViewFilterOp,
} from '../../../shared/table-views.js';
import type { TableSettingsTab, TableViewsController } from './table-views.js';

const TABS: readonly TableSettingsTab[] = [
  'columns',
  'sort',
  'filters',
  'display',
];

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** A select of `items` whose trigger shows the chosen item's label. */
function Choice<T extends string>({
  label,
  value,
  items,
  onChange,
  className,
}: {
  readonly label: string;
  readonly value: T;
  readonly items: readonly { readonly value: T; readonly label: string }[];
  readonly onChange: (value: T) => void;
  readonly className?: string;
}): ReactElement {
  return (
    <Select
      items={[...items]}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectTrigger aria-label={label} className={cn('w-full', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Two or three buttons of which one is chosen, such as Ascending / Descending. */
function Segmented<T extends string>({
  label,
  value,
  items,
  onChange,
  className,
}: {
  readonly label: string;
  readonly value: T;
  readonly items: readonly { readonly value: T; readonly label: string }[];
  readonly onChange: (value: T) => void;
  readonly className?: string;
}): ReactElement {
  return (
    <div
      role='group'
      aria-label={label}
      className={cn('inline-flex rounded-lg bg-muted p-[3px]', className)}
    >
      {items.map((item) => (
        <button
          key={item.value}
          type='button'
          aria-pressed={item.value === value}
          className={cn(
            'h-7 flex-1 rounded-md px-2.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-colors hover:text-foreground',
            item.value === value && 'bg-background text-foreground shadow-sm',
          )}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Rows reordered by dragging their handle with a mouse, a pen or a finger, or with the arrow keys while the handle has
 * focus. `onMove` is called while the row passes the middle of another.
 */
function useReorder(
  count: number,
  onMove: (from: number, to: number) => void,
): {
  readonly dragging: number | undefined;
  readonly rowRef: (index: number) => (element: HTMLElement | null) => void;
  readonly handleProps: (index: number) => {
    readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  };
} {
  const rows = useRef<(HTMLElement | null)[]>([]);
  const [dragging, setDragging] = useState<number>();
  const moveRef = useRef(onMove);
  useEffect(() => {
    moveRef.current = onMove;
  });
  return {
    dragging,
    rowRef: (index) => (element) => {
      rows.current[index] = element;
    },
    handleProps: (index) => ({
      onPointerDown: (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        let at = index;
        setDragging(at);
        const pointerMove = (next: globalThis.PointerEvent) => {
          for (let target = 0; target < count; target += 1) {
            const box = rows.current[target]?.getBoundingClientRect();
            if (!box || target === at) continue;
            const middle = box.top + box.height / 2;
            if (
              (target < at && next.clientY < middle) ||
              (target > at && next.clientY > middle)
            ) {
              moveRef.current(at, target);
              at = target;
              setDragging(at);
              break;
            }
          }
        };
        const end = () => {
          window.removeEventListener('pointermove', pointerMove);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', end);
          setDragging(undefined);
        };
        window.addEventListener('pointermove', pointerMove);
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
      },
      onKeyDown: (event) => {
        const to =
          event.key === 'ArrowUp'
            ? index - 1
            : event.key === 'ArrowDown'
              ? index + 1
              : undefined;
        if (to === undefined || to < 0 || to >= count) return;
        event.preventDefault();
        moveRef.current(index, to);
        // Keep the focus on the handle of the row that moved.
        requestAnimationFrame(() =>
          rows.current[to]
            ?.querySelector<HTMLElement>('[data-slot="reorder-handle"]')
            ?.focus(),
        );
      },
    }),
  };
}

function Handle({
  label,
  ...props
}: {
  readonly label: string;
} & ReturnType<ReturnType<typeof useReorder>['handleProps']>): ReactElement {
  return (
    <button
      type='button'
      data-slot='reorder-handle'
      aria-label={label}
      className='flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing'
      {...props}
    >
      <GripVerticalIcon className='size-4' aria-hidden='true' />
    </button>
  );
}

/**
 * Table settings: a drawer from the right on desktop (a full-screen panel on a phone) with four tabs — columns, sort,
 * default conditions and display. Every change applies to the table at once and is saved for this person alone.
 * The footer restores the default; someone with the publish permission can also make these settings everyone's
 * default, or restore the table's own. The result of a save is a toast, also when the drawer has been closed by then.
 */
export function TableViewSettings<TData>({
  views,
  phone,
}: {
  readonly views: TableViewsController<TData>;
  readonly phone: boolean;
}): ReactElement {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  useSaveToast(views);
  return (
    <Sheet
      open={views.settingsOpen}
      onOpenChange={(open) => {
        if (!open) views.closeSettings();
      }}
    >
      <SheetContent
        side={phone ? 'bottom' : 'right'}
        data-slot='table-settings'
        className={cn(
          'gap-0',
          phone
            ? 'data-[side=bottom]:h-dvh data-[side=bottom]:max-h-dvh'
            : 'w-full data-[side=right]:w-full data-[side=right]:sm:max-w-[560px]',
        )}
      >
        <SheetHeader className='pr-12'>
          <SheetTitle>{t('tableViews.drawer.title')}</SheetTitle>
          <SheetDescription>
            {t('tableViews.drawer.description')}
          </SheetDescription>
        </SheetHeader>
        {views.settingsOpen ? (
          <SettingsBody views={views} phone={phone} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

const SAVE_TOAST_ID = 'table-settings-save';

/** Reports each finished save in one toast, which the next result replaces; a failed one offers to retry. */
function useSaveToast<TData>(views: TableViewsController<TData>): void {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const toaster = useToaster();
  const { saveState, saveError, retrySave } = views;
  // The state last reported, so that a new `t` (another language) does not repeat the toast.
  const reported = useRef(saveState);
  useEffect(() => {
    if (reported.current === saveState) return;
    reported.current = saveState;
    if (saveState === 'saving') return;
    // Also when the settings were reset ("idle"): there is nothing left to retry.
    toaster.close(SAVE_TOAST_ID);
    if (saveState === 'saved') {
      toaster.show({
        id: SAVE_TOAST_ID,
        type: 'success',
        title: t('tableViews.drawer.saved'),
      });
    } else if (saveState === 'failed') {
      toaster.show({
        ...errorToastOptions(saveError),
        id: SAVE_TOAST_ID,
        type: 'error',
        title: viewErrorMessage(saveError, t),
        action: { label: t('tableViews.retry'), onClick: retrySave },
      });
    }
  }, [saveState, saveError, retrySave, t, toaster]);
}

function SettingsBody<TData>({
  views,
  phone,
}: {
  readonly views: TableViewsController<TData>;
  readonly phone: boolean;
}): ReactElement {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  return (
    <>
      <Tabs
        value={views.settingsTab}
        onValueChange={(value) =>
          views.setSettingsTab(value as TableSettingsTab)
        }
        className='min-h-0 flex-1 gap-0'
      >
        <div className='px-4'>
          {/* The line is on the list itself: an application that also underlines its line tabs still shows one. The open
              tab's underline sits on it, with or without such a rule. */}
          <TabsList
            variant='line'
            className='w-full justify-start border-b p-0'
          >
            {TABS.map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className='h-full flex-none group-data-horizontal/tabs:after:bottom-[-1px]'
              >
                {t(`tableViews.drawer.tabs.${tab}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <div className='min-h-0 flex-1 overflow-y-auto p-4'>
          <TabsContent value='columns'>
            <ColumnsTab views={views} phone={phone} />
          </TabsContent>
          <TabsContent value='sort'>
            <SortTab views={views} />
          </TabsContent>
          <TabsContent value='filters'>
            {/* Rebuilt when the settings are replaced (reset, a new default), so its rows follow them. */}
            <FiltersTab key={views.revision} views={views} />
          </TabsContent>
          <TabsContent value='display'>
            <DisplayTab views={views} />
          </TabsContent>
        </div>
      </Tabs>
      <SettingsFooter views={views} phone={phone} />
    </>
  );
}

function ColumnsTab<TData>({
  views,
  phone,
}: {
  readonly views: TableViewsController<TData>;
  readonly phone: boolean;
}): ReactElement {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const { draft } = views;
  const [editing, setEditing] = useState<string>();
  const [text, setText] = useState('');
  const setColumns = (columns: TableViewColumn[]) =>
    views.setDraft({ ...draft, columns });
  const reorder = useReorder(draft.columns.length, (from, to) =>
    setColumns(move(views.draft.columns, from, to)),
  );
  const rename = (id: string, label: string) =>
    setColumns(
      draft.columns.map((column) => {
        if (column.id !== id) return column;
        const { label: _label, ...rest } = column;
        return label.trim() && label.trim() !== views.nameOf(id)
          ? { ...rest, label: label.trim() }
          : rest;
      }),
    );
  const visible = draft.columns.filter((column) => column.visible).length;
  return (
    <div className='flex flex-col gap-4'>
      <ul className='flex flex-col gap-1' data-slot='table-settings-columns'>
        {draft.columns.map((column, index) => {
          const name = views.nameOf(column.id);
          const shown = column.label ?? name;
          return (
            <li
              key={column.id}
              ref={reorder.rowRef(index)}
              data-column={column.id}
              className={cn(
                'flex min-h-10 items-center gap-2 rounded-md border bg-background px-1.5 py-1',
                reorder.dragging === index && 'border-primary shadow-sm',
              )}
            >
              <Handle
                label={t('tableViews.drawer.drag', { name: shown })}
                {...reorder.handleProps(index)}
              />
              <Checkbox
                checked={column.visible}
                aria-label={t('tableViews.drawer.show', { name: shown })}
                onCheckedChange={(checked) =>
                  setColumns(
                    draft.columns.map((item) =>
                      item.id === column.id
                        ? { ...item, visible: checked }
                        : item,
                    ),
                  )
                }
              />
              {editing === column.id ? (
                <form
                  className='flex min-w-0 flex-1 items-center gap-1'
                  onSubmit={(event) => {
                    event.preventDefault();
                    rename(column.id, text);
                    setEditing(undefined);
                  }}
                >
                  <Input
                    // Opened by the person's own click on the pencil, so taking the focus is expected.
                    autoFocus
                    className='h-8 min-w-0 flex-1'
                    value={text}
                    placeholder={name}
                    maxLength={100}
                    aria-label={t('tableViews.drawer.label', { name })}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.stopPropagation();
                        setEditing(undefined);
                      }
                    }}
                    onBlur={() => {
                      rename(column.id, text);
                      setEditing(undefined);
                    }}
                  />
                  <Button
                    type='submit'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('tableViews.drawer.confirmLabel')}
                    onMouseDown={(event) => event.preventDefault()}
                  >
                    <CheckIcon />
                  </Button>
                </form>
              ) : (
                <>
                  <span className='flex min-w-0 flex-1 flex-col'>
                    <span className='truncate text-sm'>{shown}</span>
                    {column.label ? (
                      <span className='truncate text-xs text-muted-foreground'>
                        {t('tableViews.drawer.originalName', { name })}
                      </span>
                    ) : null}
                  </span>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('tableViews.drawer.rename', { name: shown })}
                    onClick={() => {
                      setText(column.label ?? '');
                      setEditing(column.id);
                    }}
                  >
                    <PencilIcon />
                  </Button>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <div className='flex items-center justify-between gap-3'>
        <span className='text-sm'>{t('tableViews.drawer.freeze')}</span>
        <Choice
          label={t('tableViews.drawer.freeze')}
          value={String(frozenCount(draft))}
          className='w-44'
          items={Array.from(
            { length: Math.min(MAX_FROZEN_COLUMNS, visible) + 1 },
            (_, count) => ({
              value: String(count),
              label:
                count === 0
                  ? t('tableViews.drawer.freezeNone')
                  : t('tableViews.drawer.freezeCount', { count }),
            }),
          )}
          onChange={(value) =>
            views.setDraft({
              ...draft,
              freezeCount: Number(value),
              freezeFirst: Number(value) > 0,
            })
          }
        />
      </div>
      {views.setColumnWidth && !phone ? (
        <p className='text-xs text-muted-foreground'>
          {t('tableViews.drawer.widthHint')}
        </p>
      ) : null}
    </div>
  );
}

function SortTab<TData>({
  views,
}: {
  readonly views: TableViewsController<TData>;
}): ReactElement {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const { draft } = views;
  const sortable = Object.entries(views.source.fields)
    .filter(([, field]) => field.sort)
    .map(([name]) => name);
  const setSort = (sort: TableViewConfig['sort']) =>
    views.setDraft({ ...draft, sort });
  const reorder = useReorder(draft.sort.length, (from, to) =>
    setSort(move(views.draft.sort, from, to)),
  );
  return (
    <div className='flex flex-col gap-3'>
      {draft.sort.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          {t('tableViews.drawer.noSort')}
        </p>
      ) : null}
      <ul className='flex flex-col gap-2' data-slot='table-settings-sort'>
        {draft.sort.map((item, index) => (
          <li
            key={item.id}
            ref={reorder.rowRef(index)}
            className={cn(
              'flex items-center gap-2 rounded-md border bg-background p-1.5',
              reorder.dragging === index && 'border-primary shadow-sm',
            )}
          >
            <Handle
              label={t('tableViews.drawer.drag', {
                name: views.nameOf(item.id),
              })}
              {...reorder.handleProps(index)}
            />
            <Choice
              label={t('tableViews.drawer.sortField')}
              value={item.id}
              className='min-w-0 flex-1'
              items={sortable
                .filter(
                  (name) =>
                    name === item.id ||
                    !draft.sort.some((other) => other.id === name),
                )
                .map((name) => ({ value: name, label: views.nameOf(name) }))}
              onChange={(value) =>
                setSort(
                  draft.sort.map((sort, at) =>
                    at === index ? { ...sort, id: value } : sort,
                  ),
                )
              }
            />
            <Segmented
              label={t('tableViews.drawer.direction')}
              value={item.desc ? 'desc' : 'asc'}
              className='shrink-0'
              items={[
                { value: 'asc', label: t('tableViews.drawer.ascending') },
                { value: 'desc', label: t('tableViews.drawer.descending') },
              ]}
              onChange={(value) =>
                setSort(
                  draft.sort.map((sort, at) =>
                    at === index ? { ...sort, desc: value === 'desc' } : sort,
                  ),
                )
              }
            />
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label={t('tableViews.drawer.remove')}
              onClick={() =>
                setSort(draft.sort.filter((_, at) => at !== index))
              }
            >
              <XIcon />
            </Button>
          </li>
        ))}
      </ul>
      {sortable.some((name) => !draft.sort.some((s) => s.id === name)) &&
      draft.sort.length < MAX_VIEW_SORTS ? (
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='self-start'
          onClick={() =>
            setSort([
              ...draft.sort,
              {
                id: sortable.find(
                  (name) => !draft.sort.some((s) => s.id === name),
                )!,
                desc: false,
              },
            ])
          }
        >
          <PlusIcon />
          {t('tableViews.drawer.addSort')}
        </Button>
      ) : null}
    </div>
  );
}

type DayFieldType = 'date' | 'datetime' | 'datetimeTz';
const isDayField = (type: string | undefined): type is DayFieldType =>
  type === 'date' || type === 'datetime' || type === 'datetimeTz';

/** The bound a picked local day becomes (see `dayBound`). */
function dayValue(
  type: DayFieldType,
  op: TableViewFilterOp,
  day: Date,
): string | undefined {
  return dayBound(type, op, {
    year: day.getFullYear(),
    month: day.getMonth() + 1,
    day: day.getDate(),
  });
}

/** The local day a date or time condition shows in its picker. */
function valueDay(
  type: DayFieldType,
  value: string | number,
): Date | undefined {
  const day = boundDay(type, value);
  return day ? new Date(day.year, day.month - 1, day.day) : undefined;
}

function FiltersTab<TData>({
  views,
}: {
  readonly views: TableViewsController<TData>;
}): ReactElement {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const id = useId();
  // The rows being edited, including ones not complete yet; only complete conditions reach the table.
  const [rows, setRows] = useState<readonly TableViewFilter[]>(
    views.draft.filters,
  );
  const fields = Object.entries(views.source.fields);
  const filterable = fields
    .filter(([, field]) => fieldFilterOps(field).length)
    .map(([name]) => name);
  const optionsOf = (field: string) =>
    views.columns.find((column) => column.id === field)?.options;
  const complete = (filter: TableViewFilter) =>
    takesNoValue(filter.op) ||
    !(typeof filter.value === 'string' && !filter.value.trim());
  const commit = (next: readonly TableViewFilter[]) => {
    setRows(next);
    views.setDraft({ ...views.draft, filters: next.filter(complete) });
  };
  const initialValue = (
    field: string,
    op: TableViewFilterOp,
  ): string | number => {
    const declared = views.source.fields[field];
    if (takesNoValue(op)) return '';
    if (op === 'within') return 'thisMonth';
    if (declared?.type === 'enum') return declared.values?.[0] ?? '';
    if (declared?.type === 'user') return CURRENT_USER;
    if (declared?.type === 'number') return 0;
    if (isDayField(declared?.type))
      return dayValue(declared.type, op, new Date()) ?? '';
    return '';
  };
  const setRow = (index: number, filter: TableViewFilter) =>
    commit(rows.map((item, at) => (at === index ? filter : item)));

  return (
    <div className='flex flex-col gap-3'>
      <p className='text-sm text-muted-foreground'>
        {t('tableViews.drawer.filtersHint')}
      </p>
      {rows.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          {t('tableViews.drawer.noFilters')}
        </p>
      ) : null}
      {rows.map((filter, index) => {
        const declared = views.source.fields[filter.field];
        const ops = fieldFilterOps(declared);
        const valueLabel = t('tableViews.drawer.value');
        const relative =
          filter.op === 'within'
            ? typeof filter.value === 'number'
              ? 'lastDays'
              : String(filter.value)
            : undefined;
        let editor: ReactNode;
        if (takesNoValue(filter.op)) editor = null;
        else if (filter.op === 'within')
          editor = (
            <div className='flex gap-2'>
              <Choice
                label={valueLabel}
                value={relative ?? 'thisMonth'}
                items={[
                  ...TABLE_VIEW_RELATIVE_RANGES.map((range) => ({
                    value: range as string,
                    label: t(`tableViews.ranges.${range}`),
                  })),
                  {
                    value: 'lastDays',
                    label: t('tableViews.ranges.lastNDays'),
                  },
                ]}
                onChange={(value) =>
                  setRow(index, {
                    ...filter,
                    value: value === 'lastDays' ? 7 : value,
                  })
                }
              />
              {typeof filter.value === 'number' ? (
                <Input
                  type='number'
                  min={1}
                  max={MAX_RELATIVE_DAYS}
                  className='w-24 shrink-0'
                  aria-label={t('tableViews.drawer.days')}
                  value={String(filter.value)}
                  onChange={(event) =>
                    setRow(index, {
                      ...filter,
                      value: Math.min(
                        MAX_RELATIVE_DAYS,
                        Math.max(
                          1,
                          Math.round(Number(event.target.value)) || 1,
                        ),
                      ),
                    })
                  }
                />
              ) : null}
            </div>
          );
        else if (declared?.type === 'enum')
          editor = (
            <Choice
              label={valueLabel}
              value={String(filter.value)}
              items={(declared.values ?? []).map((value) => ({
                value,
                label:
                  optionsOf(filter.field)?.find(
                    (option) => option.value === value,
                  )?.label ?? value,
              }))}
              onChange={(value) => setRow(index, { ...filter, value })}
            />
          );
        else if (declared?.type === 'user')
          editor = (
            <Choice
              label={valueLabel}
              value={CURRENT_USER}
              items={[{ value: CURRENT_USER, label: t('tableViews.me') }]}
              onChange={(value) => setRow(index, { ...filter, value })}
            />
          );
        else if (isDayField(declared?.type))
          editor = (
            <DatePicker
              id={`${id}-filter-${index}`}
              value={valueDay(declared.type, filter.value)}
              className='w-full'
              onChange={(date) => {
                const value = dayValue(
                  declared.type as DayFieldType,
                  filter.op,
                  date ?? new Date(),
                );
                if (value !== undefined) setRow(index, { ...filter, value });
              }}
            />
          );
        else if (declared?.type === 'number')
          editor = (
            <Input
              type='number'
              aria-label={valueLabel}
              value={String(filter.value)}
              onChange={(event) =>
                setRow(index, {
                  ...filter,
                  value: Number(event.target.value) || 0,
                })
              }
            />
          );
        else
          editor = (
            <Input
              aria-label={valueLabel}
              value={String(filter.value)}
              maxLength={200}
              onChange={(event) =>
                setRow(index, { ...filter, value: event.target.value })
              }
            />
          );
        return (
          <div
            // Conditions have no identity of their own and every control in a row is controlled, so the position is
            // a sufficient key.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={index}
            data-slot='table-settings-filter'
            className='grid grid-cols-[1fr_auto] gap-2 rounded-md border p-2'
          >
            <div className='grid min-w-0 gap-2 sm:grid-cols-2'>
              <Choice
                label={t('tableViews.drawer.filterField')}
                value={filter.field}
                items={filterable.map((name) => ({
                  value: name,
                  label: views.nameOf(name),
                }))}
                onChange={(field) => {
                  const op = fieldFilterOps(views.source.fields[field])[0];
                  setRow(index, { field, op, value: initialValue(field, op) });
                }}
              />
              <Choice<TableViewFilterOp>
                label={t('tableViews.drawer.operator')}
                value={filter.op}
                items={ops.map((op) => ({
                  value: op,
                  label: t(`tableViews.ops.${op}`),
                }))}
                onChange={(op) => {
                  // A day keeps its day; a time bound moves to the start or the end of it with the condition.
                  const type = declared?.type;
                  const day =
                    isDayField(type) && !takesNoValue(filter.op)
                      ? filter.op === 'within'
                        ? undefined
                        : valueDay(type, filter.value)
                      : undefined;
                  const value =
                    day &&
                    isDayField(type) &&
                    !takesNoValue(op) &&
                    op !== 'within'
                      ? dayValue(type, op, day)
                      : undefined;
                  setRow(index, {
                    ...filter,
                    op,
                    value: value ?? initialValue(filter.field, op),
                  });
                }}
              />
              {editor ? <div className='sm:col-span-2'>{editor}</div> : null}
            </div>
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label={t('tableViews.drawer.remove')}
              onClick={() => commit(rows.filter((_, at) => at !== index))}
            >
              <XIcon />
            </Button>
          </div>
        );
      })}
      {filterable.length && rows.length < MAX_VIEW_FILTERS ? (
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='self-start'
          onClick={() => {
            const field = filterable[0];
            const op = fieldFilterOps(views.source.fields[field])[0];
            commit([...rows, { field, op, value: initialValue(field, op) }]);
          }}
        >
          <PlusIcon />
          {t('tableViews.drawer.addFilter')}
        </Button>
      ) : null}
    </div>
  );
}

function DisplayTab<TData>({
  views,
}: {
  readonly views: TableViewsController<TData>;
}): ReactElement {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const { draft } = views;
  return (
    <div className='flex flex-col gap-5'>
      <div className='flex flex-col gap-2'>
        <span className='text-sm'>{t('tableViews.drawer.density')}</span>
        <Segmented
          label={t('tableViews.drawer.density')}
          value={draft.density}
          className='w-full sm:w-auto'
          items={TABLE_VIEW_DENSITIES.map((density) => ({
            value: density,
            label: t(`tableViews.drawer.densities.${density}`),
          }))}
          onChange={(density) => views.setDraft({ ...draft, density })}
        />
      </div>
      <div className='flex items-center justify-between gap-2'>
        <span className='text-sm'>{t('tableViews.drawer.pageSize')}</span>
        <Choice
          label={t('tableViews.drawer.pageSize')}
          value={String(draft.pageSize)}
          className='w-24'
          items={TABLE_VIEW_PAGE_SIZES.map((size) => ({
            value: String(size),
            label: String(size),
          }))}
          onChange={(value) =>
            views.setDraft({ ...draft, pageSize: Number(value) })
          }
        />
      </div>
    </div>
  );
}

function SettingsFooter<TData>({
  views,
  phone,
}: {
  readonly views: TableViewsController<TData>;
  readonly phone: boolean;
}): ReactElement {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const [confirm, setConfirm] = useState<'publish' | 'restore'>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await action();
      setConfirm(undefined);
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  };
  return (
    <SheetFooter
      className={cn(
        'gap-2 border-t',
        phone
          ? 'pb-[max(1rem,env(safe-area-inset-bottom))]'
          : 'flex-row flex-wrap items-center',
      )}
    >
      {error && !confirm ? (
        <p role='alert' className='w-full text-xs text-destructive'>
          {viewErrorMessage(error, t)}
        </p>
      ) : null}
      <div
        className={cn(
          'flex flex-wrap gap-2',
          phone ? 'w-full' : 'ml-auto justify-end',
        )}
      >
        <Button
          type='button'
          variant='outline'
          className={cn(phone && 'flex-1')}
          disabled={!views.personalized || busy}
          onClick={() => void run(views.resetToDefault)}
        >
          {t('tableViews.drawer.reset')}
        </Button>
        {views.canPublish ? (
          <Button
            type='button'
            variant='outline'
            className={cn(phone && 'flex-1')}
            onClick={() => setConfirm('publish')}
          >
            {t('tableViews.drawer.setEveryoneDefault')}
          </Button>
        ) : null}
        {views.canPublish && views.settings?.tableDefault ? (
          <Button
            type='button'
            variant='ghost'
            className={cn(phone && 'flex-1')}
            onClick={() => setConfirm('restore')}
          >
            {t('tableViews.drawer.restoreOwnDefault')}
          </Button>
        ) : null}
      </div>
      <AlertDialog
        open={confirm !== undefined}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(undefined);
            setError(undefined);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === 'restore'
                ? t('tableViews.drawer.restoreTitle')
                : t('tableViews.drawer.publishTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === 'restore'
                ? t('tableViews.drawer.restoreDescription')
                : t('tableViews.drawer.publishDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && confirm ? (
            <p role='alert' className='text-sm text-destructive'>
              {viewErrorMessage(error, t)}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t('tableViews.drawer.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={() =>
                void run(
                  confirm === 'restore'
                    ? views.restoreOwnDefault
                    : views.setEveryoneDefault,
                )
              }
            >
              {confirm === 'restore'
                ? t('tableViews.drawer.restoreConfirm')
                : t('tableViews.drawer.publishConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SheetFooter>
  );
}
