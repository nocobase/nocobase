/**
 * The usage toolbar: the quick ranges (today, 7 days, 30 days, this month) and a custom range in one segmented control,
 * a Filter button holding the group, agent and person filters, a removable tag per active filter, and on the right
 * when the report was read with a refresh button.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { ListFilterIcon, RefreshCwIcon, XIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { Button } from '../../components/ui/button.js';
import { Field, FieldGroup, FieldLabel } from '../../components/ui/field.js';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../../components/ui/popover.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { useFormatters } from '../../lib/format.js';
import { cn } from 'cn';
import { DateRangePicker } from './date-range-picker.js';
import {
  USAGE_PRESETS,
  presetOf,
  usagePresetRange,
  type UsagePreset,
} from './model.js';
import type { UpdateUsageParams, UsageParams } from './use-usage-params.js';
import { useFilterOptions, type Option } from './use-usage-names.js';

const ALL = '__all__';

function OptionSelect({
  id,
  allLabel,
  options,
  value,
  onChange,
}: {
  readonly id: string;
  readonly allLabel: string;
  readonly options: readonly Option[];
  readonly value: string | undefined;
  readonly onChange: (value: string | null) => void;
}): ReactElement {
  const items = [
    { value: ALL, label: allLabel },
    ...options.map((option) => ({ value: option.id, label: option.name })),
  ];
  if (value && !items.some((item) => item.value === value))
    items.push({ value, label: value });
  return (
    <Select
      items={items}
      value={value ?? ALL}
      onValueChange={(next: string | null) =>
        onChange(!next || next === ALL ? null : next)
      }
    >
      <SelectTrigger id={id} className='w-full'>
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

export function UsageToolbar({
  params,
  update,
  groupTitle,
  updatedAt,
  onRefresh,
}: {
  readonly params: UsageParams;
  readonly update: UpdateUsageParams;
  readonly groupTitle: string;
  /** When the report shown was read (ms); 0 before it was. */
  readonly updatedAt: number;
  readonly onRefresh: () => Promise<unknown>;
}): ReactElement {
  const { t } = useTranslation();
  const format = useFormatters();
  const options = useFilterOptions(params);
  const [refreshing, setRefreshing] = useState(false);
  const preset = presetOf(params.from, params.to);
  const choose = (next: UsagePreset) => update(usagePresetRange(next));
  const nameOf = (list: readonly Option[], id: string) =>
    list.find((option) => option.id === id)?.name ?? id;
  const chips = [
    params.groupId
      ? {
          param: 'group',
          label: groupTitle,
          value: nameOf(options.groups, params.groupId),
        }
      : null,
    params.agentId
      ? {
          param: 'agent',
          label: t('usagePage.filters.agent'),
          value: nameOf(options.agents, params.agentId),
        }
      : null,
    params.userId
      ? {
          param: 'person',
          label: t('usagePage.filters.person'),
          value: nameOf(options.people, params.userId),
        }
      : null,
  ].filter((chip) => chip !== null);
  const segment = (active: boolean) =>
    cn(
      'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
      active && 'bg-background text-foreground shadow-sm',
    );
  return (
    <div
      className='flex flex-wrap items-center gap-2'
      data-testid='usage-toolbar'
    >
      <div
        role='group'
        aria-label={t('usagePage.range')}
        className='inline-flex max-w-full items-center overflow-x-auto rounded-lg bg-muted p-[3px]'
      >
        {USAGE_PRESETS.map((item) => (
          <button
            key={item}
            type='button'
            aria-pressed={preset === item}
            className={segment(preset === item)}
            onClick={() => choose(item)}
          >
            {t(`usagePage.presets.${item}`)}
          </button>
        ))}
        <DateRangePicker
          from={params.from}
          to={params.to}
          onChange={(range) => update(range)}
          trigger={{
            className: segment(preset === 'custom'),
            pressed: preset === 'custom',
            label: t('usagePage.presets.custom'),
          }}
        />
      </div>
      <Popover>
        <PopoverTrigger
          render={<Button variant='outline' size='sm' />}
          data-testid='usage-filter'
        >
          <ListFilterIcon data-icon='inline-start' />
          {t('usagePage.filters.button')}
        </PopoverTrigger>
        <PopoverContent align='start' className='w-72'>
          <FieldGroup className='gap-3'>
            <Field>
              <FieldLabel htmlFor='ag-usage-filter-group'>
                {groupTitle}
              </FieldLabel>
              <OptionSelect
                id='ag-usage-filter-group'
                allLabel={t('usage.filters.allGroups', { group: groupTitle })}
                options={options.groups}
                value={params.groupId}
                onChange={(value) => update({ group: value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='ag-usage-filter-agent'>
                {t('usagePage.filters.agent')}
              </FieldLabel>
              <OptionSelect
                id='ag-usage-filter-agent'
                allLabel={t('usage.filters.allAgents')}
                options={options.agents}
                value={params.agentId}
                onChange={(value) => update({ agent: value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor='ag-usage-filter-person'>
                {t('usagePage.filters.person')}
              </FieldLabel>
              <OptionSelect
                id='ag-usage-filter-person'
                allLabel={t('usage.filters.allPeople')}
                options={options.people}
                value={params.userId}
                onChange={(value) => update({ person: value })}
              />
            </Field>
          </FieldGroup>
        </PopoverContent>
      </Popover>
      {chips.map((chip) => (
        <span
          key={chip.param}
          className='inline-flex h-7 items-center gap-1 rounded-md bg-muted pr-1 pl-2.5 text-sm'
          data-testid={`usage-chip-${chip.param}`}
        >
          {t('usagePage.filters.chip', {
            label: chip.label,
            value: chip.value,
          })}
          <Button
            variant='ghost'
            size='icon-xs'
            aria-label={t('usagePage.filters.remove', { label: chip.label })}
            onClick={() => update({ [chip.param]: null })}
          >
            <XIcon />
          </Button>
        </span>
      ))}
      <div className='ml-auto flex items-center gap-1'>
        {updatedAt ? (
          <span className='hidden text-xs text-muted-foreground sm:inline'>
            {t('usagePage.updated', {
              time: format.relative(new Date(updatedAt).toISOString()),
            })}
          </span>
        ) : null}
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label={t('common.refresh')}
          aria-busy={refreshing}
          onClick={() => {
            if (refreshing) return;
            setRefreshing(true);
            void onRefresh()
              .catch(() => undefined)
              .finally(() => setRefreshing(false));
          }}
        >
          <RefreshCwIcon className={cn(refreshing && 'animate-spin')} />
        </Button>
      </div>
    </div>
  );
}
