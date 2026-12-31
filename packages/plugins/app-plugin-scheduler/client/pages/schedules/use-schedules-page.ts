/**
 * Route `/settings/automation/schedules`: the tasks plugins and the application register with `@nocobase/jobs` and
 * show here (`meta.visibility`). Three tabs, kept in `?tab=`: Tasks, Runs and Configuration. `?schedule=<id>` opens a
 * task's detail in place of the tabs, and `?run=<id>` the run drawer over either, so the browser's Back button closes
 * the drawer and leaves the detail.
 *
 * The route stands behind `scheduler.schedules` read. Controls appear only where the task's code allows them and the
 * list says the reader holds `manage` (`meta.canManage`); the API checks both again.
 */
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import {
  useLoad,
  useSchedulerApi,
  type Loaded,
  type OccurrenceView,
  type ScheduleView,
  type SchedulesAnswer,
} from '../../lib/api.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import type { OpenRun } from './run-sheet.js';
import { useNow } from './use-now.js';
import { useSearchParam } from './use-search-param.js';

const TABS = ['tasks', 'runs', 'config'] as const;
export type SchedulesTab = (typeof TABS)[number];

export interface SchedulesPageState {
  readonly now: number;
  readonly tab: SchedulesTab;
  readonly scheduleId: string | undefined;
  readonly run: OpenRun | undefined;
  readonly canManage: boolean;
  readonly list: Loaded<SchedulesAnswer>;
  readonly schedules: readonly ScheduleView[];
  /** Bumps after an action, so the histories on screen load again. */
  readonly revision: number;
  readonly scheduleOf: (id: string) => ScheduleView | undefined;
  readonly openRun: (occurrence: OccurrenceView) => void;
  readonly closeRun: () => void;
  readonly openSchedule: (id?: string) => void;
  readonly selectTab: (tab: SchedulesTab) => void;
  /** Reloads the list and the histories, after a change or on Refresh. */
  readonly refresh: () => void;
}

/** Loads the tasks and keeps the selected tab, task and run in the URL. */
export function useSchedulesPage(): SchedulesPageState {
  const { t } = useSchedulerTranslation();
  const api = useSchedulerApi();
  const now = useNow();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [tabParam, setTab] = useSearchParam('tab');
  const tab: SchedulesTab = TABS.find((item) => item === tabParam) ?? 'tasks';
  const [scheduleId, setScheduleId] = useSearchParam('schedule');
  const [runId, setRunId] = useSearchParam('run');
  const [opened, setOpened] = useState<OccurrenceView>();
  const [revision, setRevision] = useState(0);
  // Whether this page pushed the history entry the drawer is on, so closing can step back instead of adding one.
  const pushed = useRef(false);
  const list = useLoad(() => api.listSchedules(), 'schedules');
  const schedules = list.data?.schedules ?? [];
  const scheduleOf = (id: string) =>
    schedules.find((schedule) => schedule.id === id);
  // An open task replaces the tabs, so the header names it and leads back to the list, with the rest of the URL kept.
  const listParams = new URLSearchParams(search);
  listParams.delete('schedule');
  listParams.delete('run');
  usePageBreadcrumb(
    scheduleId
      ? [
          {
            label: t('nav.schedules'),
            to: { pathname, search: listParams.toString() },
          },
          { label: scheduleOf(scheduleId)?.title ?? t('runs.task') },
        ]
      : null,
  );
  const occurrence = opened && runId === opened.id ? opened : undefined;
  return {
    now,
    tab,
    scheduleId,
    run: occurrence
      ? {
          occurrence,
          ...(scheduleOf(occurrence.scheduleId)
            ? { schedule: scheduleOf(occurrence.scheduleId) }
            : {}),
        }
      : undefined,
    canManage: list.data?.meta.canManage ?? false,
    list,
    schedules,
    revision,
    scheduleOf,
    openRun: (value) => {
      setOpened(value);
      // A run opened over another replaces it, so one Back still closes the drawer.
      if (runId === undefined) pushed.current = true;
      setRunId(value.id, runId !== undefined);
    },
    closeRun: () => {
      if (pushed.current) {
        pushed.current = false;
        void navigate(-1);
      } else setRunId(undefined, true);
    },
    openSchedule: (id) => setScheduleId(id),
    selectTab: (value) => setTab(value === 'tasks' ? undefined : value, true),
    refresh: () => {
      list.reload();
      setRevision((value) => value + 1);
    },
  };
}
