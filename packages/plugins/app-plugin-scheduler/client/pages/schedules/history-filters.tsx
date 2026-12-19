/**
 * The filters of a run history: the task (application-wide history only), the status, the trigger and the time range,
 * each a standard select, followed by Reset while any differs from its default. The range starts when it is chosen,
 * so paging does not shift it as time passes.
 */
import type { ReactElement } from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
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
  const { state, setState, defaultRange } = filters;
  const changed =
    state.scheduleId !== '' ||
    state.status !== ALL ||
    state.trigger !== ALL ||
    state.range !== defaultRange;
  return (
    <div className='flex flex-wrap items-center gap-2'>
      {schedules ? (
        <FilterSelect
          label={t('runs.task')}
          className='max-w-64 font-normal'
          value={state.scheduleId || ALL}
          onChange={(value) =>
            setState({ ...state, scheduleId: value === ALL ? '' : value })
          }
          options={[
            { value: ALL, label: t('runs.allTasks') },
            ...schedules.map((schedule) => ({
              value: schedule.id,
              label: schedule.title,
            })),
          ]}
        />
      ) : null}
      <FilterSelect
        label={t('runs.status')}
        value={state.status}
        onChange={(value) =>
          setState({ ...state, status: value as HistoryFilterState['status'] })
        }
        options={[
          { value: ALL, label: t('runs.allStatuses') },
          ...STATUS_FILTERS.map((status) => ({
            value: status,
            label: t(`status.${status}`),
          })),
        ]}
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
        options={[
          { value: ALL, label: t('runs.allTriggers') },
          { value: 'scheduled', label: t('trigger.scheduled') },
          { value: 'manual', label: t('trigger.manual') },
        ]}
      />
      <FilterSelect
        label={t('runs.range')}
        value={state.range}
        onChange={(value) => {
          const { from: _previous, ...rest } = state;
          setState({ ...rest, ...withRange(value as HistoryRange) });
        }}
        options={(Object.keys(HISTORY_RANGES) as HistoryRange[]).map(
          (range) => ({
            value: range,
            label: t(`runs.ranges.${range}`),
          }),
        )}
      />
      {changed ? (
        <ResetButton onClick={() => setState(initialFilters(defaultRange))} />
      ) : null}
    </div>
  );
}
