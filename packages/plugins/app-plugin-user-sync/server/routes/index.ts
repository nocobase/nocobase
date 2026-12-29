import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import userSyncListSources from './list-sources.js';
import userSyncCreateSource from './create-source.js';
import userSyncGetSource from './get-source.js';
import userSyncUpdateSource from './update-source.js';
import userSyncDeleteSource from './delete-source.js';
import userSyncTestConnection from './test-connection.js';
import userSyncListSourceTypes from './list-source-types.js';
import userSyncPreviewDefaults from './preview-defaults.js';
import userSyncListParentDepartments from './list-parent-departments.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  userSyncListSources,
  userSyncCreateSource,
  userSyncGetSource,
  userSyncUpdateSource,
  userSyncDeleteSource,
  userSyncTestConnection,
  userSyncListSourceTypes,
  userSyncPreviewDefaults,
  userSyncListParentDepartments,
];

export default routes;
