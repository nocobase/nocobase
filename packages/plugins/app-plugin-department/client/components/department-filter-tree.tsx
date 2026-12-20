/**
 * Filters a business list by department. `sidebar` is a tree beside the list: click a department to filter by it, or
 * "All departments" to clear. `bar` is a button for a filter bar that opens the department dialog, where several
 * departments can be chosen. Both carry an "Include sub-departments" switch. Phones always get the bar, since a
 * sidebar has no room there. The list passes the value to its own API, which builds the condition with
 * `departmentScopeServiceToken.departmentFilter({ scope: 'departments', … })` so it matches the role's data scope.
 */
import { cn } from 'cn';
import { Building2Icon, ChevronDownIcon } from 'lucide-react';
import { useId, useMemo, useState, type ReactElement } from 'react';

import { useDepartmentOptions } from '../hooks/use-department-data.js';
import { useDepartmentTranslation } from '../lib/i18n.js';
import { buildTree, filterTree } from '../lib/picker-tree.js';
import { DepartmentPickerDialog } from './department-picker-dialog.js';
import { DepartmentTreeList } from './department-tree-list.js';
import {
  ListEmpty,
  ListFailed,
  ListLoading,
  PickerSearch,
} from './picker-parts.js';
import { Button } from './ui/button.js';
import { Switch } from './ui/switch.js';

export interface DepartmentFilterValue {
  readonly departmentIds: readonly string[];
  readonly includeDescendants: boolean;
}

export interface DepartmentFilterTreeProps {
  readonly value: DepartmentFilterValue;
  readonly onChange: (value: DepartmentFilterValue) => void;
  /** The business department source key; `any` by default. */
  readonly source?: string;
  readonly variant?: 'sidebar' | 'bar';
  readonly className?: string;
}

export function DepartmentFilterTree({
  value,
  onChange,
  source = 'any',
  variant = 'sidebar',
  className,
}: DepartmentFilterTreeProps): ReactElement {
  const options = useDepartmentOptions(source);
  const descendants = (
    <IncludeDescendants
      checked={value.includeDescendants}
      onChange={(includeDescendants) =>
        onChange({ ...value, includeDescendants })
      }
    />
  );
  const bar = (
    <FilterBar
      value={value}
      onChange={onChange}
      options={options}
      includeDescendants={descendants}
    />
  );
  if (variant === 'bar') return <div className={className}>{bar}</div>;
  return (
    <div className={className}>
      <div className='sm:hidden'>{bar}</div>
      <FilterSidebar
        value={value}
        onChange={onChange}
        options={options}
        includeDescendants={descendants}
      />
    </div>
  );
}

type Options = ReturnType<typeof useDepartmentOptions>;

interface PartProps {
  readonly value: DepartmentFilterValue;
  readonly onChange: (value: DepartmentFilterValue) => void;
  readonly options: Options;
  readonly includeDescendants: ReactElement;
}

function IncludeDescendants({
  checked,
  onChange,
}: {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}): ReactElement {
  const { t } = useDepartmentTranslation();
  const id = useId();
  return (
    <div className='flex shrink-0 items-center gap-2 text-sm'>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <label htmlFor={id}>{t('filter.includeDescendants')}</label>
    </div>
  );
}

function FilterSidebar({
  value,
  onChange,
  options,
  includeDescendants,
}: PartProps): ReactElement {
  const { t } = useDepartmentTranslation();
  const [search, setSearch] = useState('');
  const nodes = useMemo(
    () => buildTree(filterTree(options.data ?? [], search)),
    [options.data, search],
  );
  const selected = new Set(value.departmentIds);
  const all = (
    <li>
      <Button
        variant='ghost'
        aria-pressed={selected.size === 0}
        className={cn(
          'h-auto min-h-9 w-full justify-start gap-2 px-2 font-normal',
          selected.size === 0 && 'bg-primary/10 text-primary',
        )}
        onClick={() => onChange({ ...value, departmentIds: [] })}
      >
        <Building2Icon />
        {t('filter.all')}
      </Button>
    </li>
  );
  let body: ReactElement;
  if (options.failed) body = <ListFailed onRetry={options.reload} />;
  else if (!options.data) body = <ListLoading />;
  else if (search.trim() && nodes.length === 0)
    body = <ListEmpty text={t('select.noMatch')} />;
  else
    body = (
      <DepartmentTreeList
        nodes={nodes}
        selected={selected}
        onChoose={(item) => onChange({ ...value, departmentIds: [item.id] })}
        disabledReason={(item) =>
          item.selectable === false ? t('select.notSelectable') : undefined
        }
        expandAll={Boolean(search.trim())}
        leading={search.trim() ? null : all}
        label={t('filter.label')}
      />
    );
  return (
    <aside
      aria-label={t('filter.label')}
      className='flex h-full min-h-0 flex-col gap-3 rounded-lg border bg-card p-3 max-sm:hidden'
    >
      <PickerSearch
        value={search}
        onChange={setSearch}
        placeholder={t('select.search')}
      />
      <div className='min-h-0 flex-1 overflow-y-auto'>{body}</div>
      <div className='border-t pt-3'>{includeDescendants}</div>
    </aside>
  );
}

function FilterBar({
  value,
  onChange,
  options,
  includeDescendants,
}: PartProps): ReactElement {
  const { t } = useDepartmentTranslation();
  const [open, setOpen] = useState(false);
  const byId = new Map((options.data ?? []).map((item) => [item.id, item]));
  const names = value.departmentIds.map(
    (id) => byId.get(id)?.name ?? t('name.unknown'),
  );
  let summary = t('filter.all');
  if (names.length === 1) summary = names[0] ?? summary;
  else if (names.length > 1)
    summary = t('filter.several', { first: names[0], more: names.length - 1 });
  return (
    <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
      <Button
        variant='outline'
        aria-haspopup='dialog'
        className='min-w-0 max-w-full justify-between gap-2 max-sm:h-11 max-sm:w-full'
        onClick={() => setOpen(true)}
      >
        <Building2Icon />
        <span className='truncate'>
          {t('filter.department', { name: summary })}
        </span>
        <ChevronDownIcon className='text-muted-foreground' />
      </Button>
      {includeDescendants}
      <DepartmentPickerDialog
        open={open}
        onOpenChange={setOpen}
        departments={options.data}
        failed={options.failed}
        onRetry={options.reload}
        value={value.departmentIds}
        multiple
        title={t('filter.label')}
        onConfirm={(departmentIds) => onChange({ ...value, departmentIds })}
      />
    </div>
  );
}
