import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import permissionsGet from './permissions/get.js';
import permissionSetsListPermissionSetOptions from './permission-sets/list-permission-set-options.js';
import permissionSetsListGrantableOptions from './permission-sets/list-grantable-options.js';
import permissionSetsListPermissionSetSubjects from './permission-sets/list-permission-set-subjects.js';
import permissionSetsResolvePermissionSetSubjects from './permission-sets/resolve-permission-set-subjects.js';
import permissionSetsListPermissionSets from './permission-sets/list-permission-sets.js';
import permissionSetsCreatePermissionSet from './permission-sets/create-permission-set.js';
import permissionSetsListPermissionSetAssignments from './permission-sets/list-permission-set-assignments.js';
import permissionSetsAssignPermissionSet from './permission-sets/assign-permission-set.js';
import permissionSetsRevokePermissionSetAssignment from './permission-sets/revoke-permission-set-assignment.js';
import permissionSetsGetPermissionSet from './permission-sets/get-permission-set.js';
import permissionSetsUpdatePermissionSet from './permission-sets/update-permission-set.js';
import permissionSetsDeletePermissionSet from './permission-sets/delete-permission-set.js';
import inspectorListInspectorOptions from './inspector/list-inspector-options.js';
import inspectorListInspectorSubjects from './inspector/list-inspector-subjects.js';
import inspectorResolveInspectorSubjects from './inspector/resolve-inspector-subjects.js';
import inspectorDecideAccess from './inspector/decide-access.js';
import inspectorBatchDecideAccess from './inspector/batch-decide-access.js';
import inspectorInspectRecords from './inspector/inspect-records.js';
import inspectorGetConfiguredAccess from './inspector/get-configured-access.js';
import inspectorGetConfigurationHealth from './inspector/get-configuration-health.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  permissionsGet,
  permissionSetsListPermissionSetOptions,
  permissionSetsListGrantableOptions,
  permissionSetsListPermissionSetSubjects,
  permissionSetsResolvePermissionSetSubjects,
  permissionSetsListPermissionSets,
  permissionSetsCreatePermissionSet,
  permissionSetsListPermissionSetAssignments,
  permissionSetsAssignPermissionSet,
  permissionSetsRevokePermissionSetAssignment,
  permissionSetsGetPermissionSet,
  permissionSetsUpdatePermissionSet,
  permissionSetsDeletePermissionSet,
  inspectorListInspectorOptions,
  inspectorListInspectorSubjects,
  inspectorResolveInspectorSubjects,
  inspectorDecideAccess,
  inspectorBatchDecideAccess,
  inspectorInspectRecords,
  inspectorGetConfiguredAccess,
  inspectorGetConfigurationHealth,
];

export default routes;
