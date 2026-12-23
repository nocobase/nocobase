/**
 * The filters of a run history: the task (application-wide history only), the status, the trigger and the time range,
 * each a standard select, followed by Reset while any differs from its default. The range starts when it is chosen,
 * so paging does not shift it as time passes.
 */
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

export function HistoryFilterBar({
  filters,
  schedules,
}: {
  readonly filters: HistoryFilters;
  /** Offers the task select when given. */
  readonly schedules?: readonly ScheduleView[];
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
      {changed ? (
        <ResetButton onClick={() => setState(initialFilters(defaultRange))} />
      ) : null}
    </div>
  );
}
