import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import fileGetStorage from './storage/get.js';
import fileCheckDisk from './storage/check-disk.js';
import fileCheckDiskSettings from './storage/check-disk-settings.js';
import fileCreateDisk from './storage/create-disk.js';
import fileUpdateDisk from './storage/update-disk.js';
import fileDeleteDisk from './storage/delete-disk.js';
import fileSetDefaultDisk from './storage/set-default-disk.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  fileGetStorage,
  fileCheckDisk,
  fileCheckDiskSettings,
  fileCreateDisk,
  fileUpdateDisk,
  fileDeleteDisk,
  fileSetDefaultDisk,
];
export default routes;
