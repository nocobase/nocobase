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
import userSyncListIgnoredItems from './list-ignored-items.js';
import userSyncRestoreIgnored from './restore-ignored.js';
import userSyncStartSync from './start-sync.js';
import userSyncGetRun from './get-run.js';
import userSyncGetReview from './get-review.js';
import userSyncCheckReview from './check-review.js';
import userSyncPreviewRun from './preview-run.js';
import userSyncListRunItems from './list-run-items.js';
import userSyncConfirmRun from './confirm-run.js';
import userSyncCancelRun from './cancel-run.js';
import userSyncSettleInterrupted from './settle-interrupted.js';
import userSyncListRuns from './list-runs.js';
import userSyncListRunSources from './list-run-sources.js';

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
  userSyncListIgnoredItems,
  userSyncRestoreIgnored,
  userSyncStartSync,
  userSyncGetRun,
  userSyncGetReview,
  userSyncCheckReview,
  userSyncPreviewRun,
  userSyncListRunItems,
  userSyncConfirmRun,
  userSyncCancelRun,
  userSyncSettleInterrupted,
  userSyncListRuns,
  userSyncListRunSources,
];

export default routes;
