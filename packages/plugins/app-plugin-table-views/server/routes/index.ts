import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppRouteContribution } from '@nocobase/app-server/router';

import tableViews from './table-views.js';

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  tableViews,
];

export default routes;
