/**
 * The Schedules page as a System settings page in the built-in automation category: `/settings/automation/schedules`.
 * The page requires settings.schedules access. Reading data requires scheduler.schedules/read.
 * Pausing and resuming require scheduler.schedules/manage in both the client and the API.
 * An application replaces the page with routeComponentOverrides under the route id `@nocobase/app-plugin-scheduler:schedules`.
 */
import {
  pageAccess,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { CalendarClock } from 'lucide-react';

export const schedulerSettingsRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    {
      name: 'schedules',
      path: '/automation/schedules',
      parent: SYSTEM_SETTINGS_CATEGORIES.automation,
      auth: 'required',
      authz: pageAccess('settings.schedules'),
      navigation: { title: 'nav.schedules', icon: CalendarClock, order: 100 },
      breadcrumb: { title: 'nav.schedules' },
      componentLoader: () => import('./pages/schedules/index.js'),
    },
  ]);
