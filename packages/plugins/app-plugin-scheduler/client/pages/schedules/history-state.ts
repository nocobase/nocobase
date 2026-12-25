/** The state of a run history's filters and the query it asks the API for; `history-filters.tsx` renders them. */
import { useState } from 'react';

import type {
  OccurrenceFilters,
  OccurrenceStatus,
  ScheduleTriggerType,
} from '../../lib/api.js';

export const HISTORY_RANGES = {
  day: 1,
  week: 7,
  month: 30,
  quarter: 90,
  all: 0,
} as const;
export type HistoryRange = keyof typeof HISTORY_RANGES;
const DAY_MS = 24 * 60 * 60 * 1000;
export const ALL = 'all';

export interface HistoryFilterState {
  readonly scheduleId: string;
  readonly status: OccurrenceStatus | typeof ALL;
  readonly trigger: ScheduleTriggerType | typeof ALL;
  readonly range: HistoryRange;
  /** When the range was chosen; absent for all time. */
  readonly from?: string;
}

export function withRange(
  range: HistoryRange,
): Pick<HistoryFilterState, 'range' | 'from'> {
  return range === 'all'
    ? { range }
    : {
        range,
        from: new Date(
          Date.now() - HISTORY_RANGES[range] * DAY_MS,
        ).toISOString(),
      };
}

export function initialFilters(range: HistoryRange): HistoryFilterState {
  return { scheduleId: '', status: ALL, trigger: ALL, ...withRange(range) };
}

export interface HistoryFilters {
  readonly state: HistoryFilterState;
  readonly setState: (next: HistoryFilterState) => void;
  readonly query: OccurrenceFilters;
  readonly defaultRange: HistoryRange;
}

/** The history filters, with their state, and the query they ask the API for. */
export function useHistoryFilters(defaultRange: HistoryRange): HistoryFilters {
  const [state, setState] = useState(() => initialFilters(defaultRange));
  const query: OccurrenceFilters = {
    ...(state.scheduleId ? { scheduleId: state.scheduleId } : {}),
    ...(state.status === ALL ? {} : { statuses: [state.status] }),
    ...(state.trigger === ALL ? {} : { triggerType: state.trigger }),
    ...(state.from ? { from: state.from } : {}),
  };
  return { state, setState, query, defaultRange };
}

/** Whether a history shows every run there is: no filter and no time range narrows it. */
export function showsAllRuns({ state }: HistoryFilters): boolean {
  return !narrowed(state) && state.range === 'all';
}

/** Whether a filter besides the time range narrows the history. */
export function narrowed(state: HistoryFilterState): boolean {
  return (
    state.scheduleId !== '' || state.status !== ALL || state.trigger !== ALL
  );
}
