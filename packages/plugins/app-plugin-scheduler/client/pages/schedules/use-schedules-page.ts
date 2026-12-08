/**
 * Route `/settings/automation/schedules`: the Schedules plugins and the application define in code. Three tabs, kept
 * in `?tab=`: Tasks (`tasks-tab.tsx`), Runs (`runs-tab.tsx`) and Configuration (`config-tab.tsx`). `?schedule=<id>`
 * opens one Schedule's detail in place of the tabs; a run opens in a side sheet over either.
 *
 * The route stands behind `scheduler.schedules` read. The switch that pauses and resumes appears only for who also
 * has `manage`; the API checks both again.
 */
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useState } from 'react';

import {
  useLoad,
  useSchedulerApi,
  type Loaded,
  type SchedulesAnswer,
  type Occurrence,
  type Schedule,
} from '../../lib/api.js';
import { SCHEDULER_SETTINGS } from '../../routes.js';
import { type OpenRun } from './run-sheet.js';
import { useNow } from './use-now.js';
import { useSearchParam } from './use-search-param.js';

const TABS = ['tasks', 'runs', 'config'] as const;
type Tab = (typeof TABS)[number];

interface SchedulesPageState {
  now: ReturnType<typeof useNow>;
  tab: Tab;
  scheduleId: ReturnType<typeof useSearchParam>[0];
  run: OpenRun | undefined;
  canManage: boolean;
  list: Loaded<SchedulesAnswer>;
  schedules: readonly Schedule[];
  openRun: (occurrence: Occurrence, schedule?: Schedule) => void;
  openSchedule: (id?: string) => void;
  selectTab: (tab: Tab) => void;
  closeRun: () => void;
}

/** Load the schedules and manage the selected tab, schedule and run. */
export function useSchedulesPage(): SchedulesPageState {
  const api = useSchedulerApi();
  const now = useNow();
  const [tabParam, setTab] = useSearchParam('tab');
  const tab: Tab = TABS.find((item) => item === tabParam) ?? 'tasks';
  const [scheduleId, setScheduleId] = useSearchParam('schedule');
  const [run, setRun] = useState<OpenRun>();
  const canManage = useCan({
    resource: { type: 'settings', id: SCHEDULER_SETTINGS },
    action: 'manage',
  }).can;
  const list = useLoad(() => api.listSchedules(), 'schedules');
  const schedules = list.data?.schedules ?? [];
  const openRun = (occurrence: Occurrence, schedule?: Schedule) => {
    const owner =
      schedule ?? schedules.find((item) => item.id === occurrence.scheduleId);
    setRun({
      occurrence,
      title: owner?.title ?? occurrence.scheduleId,
      ...(owner ? { targetLabel: owner.targetSummary.targetLabel } : {}),
    });
  };
  return {
    now,
    tab,
    scheduleId,
    run,
    canManage,
    list,
    schedules,
    openRun,
    openSchedule: (id) => setScheduleId(id),
    selectTab: (value) => setTab(value === 'tasks' ? undefined : value, true),
    closeRun: () => setRun(undefined),
  };
}
