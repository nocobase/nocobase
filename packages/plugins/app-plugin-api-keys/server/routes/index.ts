import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import administrationListMemberKeys from './administration/list-member-keys.js';
import administrationRevokeMemberKey from './administration/revoke-member-key.js';
import administrationGetRules from './administration/get-rules.js';
import administrationSaveRules from './administration/save-rules.js';
import personalKeysListGrantable from './personal-keys/list-grantable.js';
import personalKeysListScopeOptions from './personal-keys/list-scope-options.js';
import personalKeysListScopeObjects from './personal-keys/list-scope-objects.js';
import personalKeysListObjects from './personal-keys/list-objects.js';
import personalKeysListScopeRecords from './personal-keys/list-scope-records.js';
import personalKeysListKeys from './personal-keys/list-keys.js';
import personalKeysGetKey from './personal-keys/get-key.js';
import personalKeysCreateKey from './personal-keys/create-key.js';
import personalKeysGetKeyCatalog from './personal-keys/get-key-catalog.js';
import personalKeysRotateKey from './personal-keys/rotate-key.js';
import personalKeysRevokeKey from './personal-keys/revoke-key.js';
import systemKeysListSystemKeys from './system-keys/list-system-keys.js';
import systemKeysCreateSystemKey from './system-keys/create-system-key.js';
import systemKeysGetSystemKey from './system-keys/get-system-key.js';
import systemKeysUpdateSystemKey from './system-keys/update-system-key.js';
import systemKeysSetSystemKeyPermissions from './system-keys/set-system-key-permissions.js';
import systemKeysRotateSystemKey from './system-keys/rotate-system-key.js';
import systemKeysDisableSystemKey from './system-keys/disable-system-key.js';
import systemKeysEnableSystemKey from './system-keys/enable-system-key.js';
import systemKeysDeleteSystemKey from './system-keys/delete-system-key.js';
import systemKeysListSystemKeyEvents from './system-keys/list-system-key-events.js';

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  administrationListMemberKeys,
  administrationRevokeMemberKey,
  administrationGetRules,
  administrationSaveRules,
  personalKeysListGrantable,
  personalKeysListScopeOptions,
  personalKeysListScopeObjects,
  personalKeysListObjects,
  personalKeysListScopeRecords,
  personalKeysListKeys,
  personalKeysGetKey,
  personalKeysCreateKey,
  personalKeysGetKeyCatalog,
  personalKeysRotateKey,
  personalKeysRevokeKey,
  systemKeysListSystemKeys,
  systemKeysCreateSystemKey,
  systemKeysGetSystemKey,
  systemKeysUpdateSystemKey,
  systemKeysSetSystemKeyPermissions,
  systemKeysRotateSystemKey,
  systemKeysDisableSystemKey,
  systemKeysEnableSystemKey,
  systemKeysDeleteSystemKey,
  systemKeysListSystemKeyEvents,
];

export default routes;
