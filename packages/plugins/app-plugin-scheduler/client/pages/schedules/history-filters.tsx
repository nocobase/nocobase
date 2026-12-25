/**
 * The filters of a run history: the task (application-wide history only), the status, the trigger and the time range,
 * each a standard select, followed by Reset while any differs from its default. The range starts when it is chosen,
 * so paging does not shift it as time passes.
 */
import {
  ListEmpty,
  ListNoResults,
  type ListPlaceholderDensity,
} from '@nocobase/app-client';
import { HistoryIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { useIsPhone } from '../../hooks/use-is-phone.js';
import type { ScheduleView } from '../../lib/api.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { STATUS_FILTERS } from '../../lib/schedule-state.js';
import {
  ALL,
  HISTORY_RANGES,
  initialFilters,
  narrowed,
  showsAllRuns,
  withRange,
  type HistoryFilterState,
  type HistoryRange,
  type HistoryFilters,
} from './history-state.js';
import { ResetButton } from './parts.js';

interface Option {
  readonly value: string;
  readonly label: string;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  className,
}: {
  readonly label: string;
  readonly value: string;
  readonly options: readonly Option[];
  readonly onChange: (value: string) => void;
  readonly className?: string;
}): ReactElement {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => {
        if (typeof next === 'string') onChange(next);
      }}
    >
      <SelectTrigger aria-label={label} className={className ?? 'font-normal'}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** What a history without a run says: none yet, none in the time range, or none matching the filters. */
export function HistoryEmpty({
  filters,
  density,
}: {
  readonly filters: HistoryFilters;
  readonly density?: ListPlaceholderDensity;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const { state, setState, defaultRange } = filters;
  const clear = () => setState(initialFilters(defaultRange));
  if (narrowed(state))
    return (
      <ListNoResults
        density={density}
        title={t('runs.noRuns')}
        onClear={clear}
      />
    );
  if (showsAllRuns(filters))
    return (
      <ListEmpty
        density={density}
        icon={<HistoryIcon />}
        title={t('runs.empty')}
        description={t('runs.emptyHint')}
      />
    );
  // Earlier runs may exist. Clearing helps only where it widens the range.
  return (
    <ListNoResults
      density={density}
      icon={<HistoryIcon />}
      title={t('runs.emptyInRange')}
      description={t('runs.emptyInRangeHint')}
      onClear={emptyClears(filters) ? clear : undefined}
    />
  );
}

/** Whether `HistoryEmpty` offers to clear the filters. */
function emptyClears({ state, defaultRange }: HistoryFilters): boolean {
  return narrowed(state) || (state.range !== 'all' && defaultRange === 'all');
}

export function HistoryFilterBar({
  filters,
  schedules,
  empty = false,
}: {
  readonly filters: HistoryFilters;
  /** Offers the task select when given. */
  readonly schedules?: readonly ScheduleView[];
  /** `HistoryEmpty` shows below, so the bar leaves the reset to it where it offers one. */
  readonly empty?: boolean;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const isPhone = useIsPhone();
  const { state, setState, defaultRange } = filters;
  const changed =
    state.scheduleId !== '' ||
    state.status !== ALL ||
    state.trigger !== ALL ||
    state.range !== defaultRange;
  const filterCount =
    (state.scheduleId !== '' ? 1 : 0) +
    (state.status !== ALL ? 1 : 0) +
    (state.trigger !== ALL ? 1 : 0);
  const taskOptions = schedules
    ? [
        { value: ALL, label: t('runs.allTasks') },
        ...schedules.map((schedule) => ({
          value: schedule.id,
          label: schedule.title,
        })),
      ]
    : undefined;
  const statusOptions = [
    { value: ALL, label: t('runs.allStatuses') },
    ...STATUS_FILTERS.map((status) => ({
      value: status,
      label: t(`status.${status}`),
    })),
  ];
  const triggerOptions = [
    { value: ALL, label: t('runs.allTriggers') },
    { value: 'scheduled', label: t('trigger.scheduled') },
    { value: 'manual', label: t('trigger.manual') },
  ];
  const rangeOptions = (Object.keys(HISTORY_RANGES) as HistoryRange[]).map(
    (range) => ({
      value: range,
      label: t(`runs.ranges.${range}`),
    }),
  );
  if (isPhone) {
    return (
      <div className='flex w-full min-w-0 items-center gap-2'>
        <FilterSelect
          label={t('runs.range')}
          className='min-w-0 flex-1 font-normal'
          value={state.range}
          onChange={(value) => {
            const { from: _previous, ...rest } = state;
            setState({ ...rest, ...withRange(value as HistoryRange) });
          }}
          options={rangeOptions}
        />
        <MobileFilterSheet
          title={t('page.filters')}
          count={filterCount}
          clearLabel={t('page.reset')}
          onClear={() => setState(initialFilters(defaultRange))}
        >
          {taskOptions ? (
            <MobileFilterField label={t('runs.task')}>
              <FilterSelect
                label={t('runs.task')}
                className='w-full font-normal'
                value={state.scheduleId || ALL}
                onChange={(value) =>
                  setState({ ...state, scheduleId: value === ALL ? '' : value })
                }
                options={taskOptions}
              />
            </MobileFilterField>
          ) : null}
          <MobileFilterField label={t('runs.status')}>
            <FilterSelect
              label={t('runs.status')}
              className='w-full font-normal'
              value={state.status}
              onChange={(value) =>
                setState({
                  ...state,
                  status: value as HistoryFilterState['status'],
                })
              }
              options={statusOptions}
            />
          </MobileFilterField>
          <MobileFilterField label={t('runs.trigger')}>
            <FilterSelect
              label={t('runs.trigger')}
              className='w-full font-normal'
              value={state.trigger}
              onChange={(value) =>
                setState({
                  ...state,
                  trigger: value as HistoryFilterState['trigger'],
                })
              }
              options={triggerOptions}
            />
          </MobileFilterField>
        </MobileFilterSheet>
      </div>
    );
  }
  return (
    <div className='flex flex-wrap items-center gap-2'>
      {taskOptions ? (
        <FilterSelect
          label={t('runs.task')}
          className='max-w-64 font-normal'
          value={state.scheduleId || ALL}
          onChange={(value) =>
            setState({ ...state, scheduleId: value === ALL ? '' : value })
          }
          options={taskOptions}
        />
      ) : null}
      <FilterSelect
        label={t('runs.status')}
        value={state.status}
        onChange={(value) =>
          setState({ ...state, status: value as HistoryFilterState['status'] })
        }
        options={statusOptions}
      />
      <FilterSelect
        label={t('runs.trigger')}
        value={state.trigger}
        onChange={(value) =>
          setState({
            ...state,
            trigger: value as HistoryFilterState['trigger'],
          })
        }
        options={triggerOptions}
      />
      <FilterSelect
        label={t('runs.range')}
        value={state.range}
        onChange={(value) => {
          const { from: _previous, ...rest } = state;
          setState({ ...rest, ...withRange(value as HistoryRange) });
        }}
        options={rangeOptions}
      />
      {changed && !(empty && emptyClears(filters)) ? (
        <ResetButton onClick={() => setState(initialFilters(defaultRange))} />
      ) : null}
    </div>
  );
}
