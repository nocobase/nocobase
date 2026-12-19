import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import tableViewsGetSettings from './settings/get.js';
import tableViewsSaveSettings from './settings/save.js';
import tableViewsResetSettings from './settings/reset.js';
import tableViewsSaveDefault from './defaults/save.js';
import tableViewsResetDefault from './defaults/reset.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  tableViewsGetSettings,
  tableViewsSaveSettings,
  tableViewsResetSettings,
  tableViewsSaveDefault,
  tableViewsResetDefault,
];
export default routes;
