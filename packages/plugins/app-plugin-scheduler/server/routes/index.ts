import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import schedulerListAllOccurrences from './occurrences/list.js';
import schedulerListSchedules from './schedules/list.js';
import schedulerGetSchedule from './schedules/get.js';
import schedulerListOccurrences from './schedules/list-occurrences.js';
import schedulerEnableSchedule from './schedules/enable.js';
import schedulerDisableSchedule from './schedules/disable.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  schedulerListAllOccurrences,
  schedulerListSchedules,
  schedulerGetSchedule,
  schedulerListOccurrences,
  schedulerEnableSchedule,
  schedulerDisableSchedule,
];
export default routes;
