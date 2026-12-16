import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import fileGetStorage from './storage/get.js';
import fileCheckDisk from './storage/check-disk.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  fileGetStorage,
  fileCheckDisk,
];
export default routes;
