import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import usersAcceptInvitation from './invitations/accept.js';
import usersInviteUsers from './invitations/invite.js';
import usersListInvitations from './invitations/list.js';
import usersLookupInvitation from './invitations/lookup.js';
import usersResendInvitation from './invitations/resend.js';
import usersRevokeInvitation from './invitations/revoke.js';
import usersListMyPreferences from './preferences/list.js';
import usersRemoveMyPreference from './preferences/remove.js';
import usersSetMyPreference from './preferences/set.js';
import usersUpdateMyPreferences from './preferences/update.js';
import usersListScopeCandidates from './scopes/candidates.js';
import usersResolveScope from './scopes/resolve.js';
import usersListScopeTypes from './scopes/types.js';
import usersCreateUser from './users/create.js';
import usersDeleteUser from './users/delete.js';
import usersDisableUser from './users/disable.js';
import usersEnableUser from './users/enable.js';
import usersGetUser from './users/get.js';
import usersListUsers from './users/list.js';
import usersListUserOptions from './users/options.js';
import usersReplaceUserRoleScope from './users/replace-role-scope.js';
import usersResetUserPassword from './users/reset-password.js';
import usersRevokeUserSessions from './users/revoke-sessions.js';
import usersUpdateUser from './users/update.js';

/**
 * Every endpoint of the plugin, one file each, mounted in this order. A fixed segment such as `/users/options` or
 * `/users/invitations` comes before the `/users/:userId` routes, which would otherwise match it.
 */
const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  usersListMyPreferences,
  usersUpdateMyPreferences,
  usersSetMyPreference,
  usersRemoveMyPreference,
  usersLookupInvitation,
  usersAcceptInvitation,
  usersListScopeTypes,
  usersListScopeCandidates,
  usersResolveScope,
  usersListUserOptions,
  usersListInvitations,
  usersInviteUsers,
  usersResendInvitation,
  usersRevokeInvitation,
  usersListUsers,
  usersCreateUser,
  usersGetUser,
  usersUpdateUser,
  usersDeleteUser,
  usersDisableUser,
  usersEnableUser,
  usersReplaceUserRoleScope,
  usersResetUserPassword,
  usersRevokeUserSessions,
];

export default routes;
