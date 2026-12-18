import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { SearchCheck, ShieldUser, UsersRound } from 'lucide-react';
import { ROLE_ACTIONS, ROLES_PAGE } from '../shared.js';

/**
 * Roles and permissions, in the Accounts category of the system settings. Each top tab of the page is a page of this
 * module with its own address; the route names and their `authz` ids are what stored page grants and links refer to,
 * so they stay as they were when the application owned these pages.
 */
export function authorizationSettingsRoutes(): AppClientSystemSettingsRoutesContribution {
  return defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.account,
      name: 'permissionManagement',
      kind: 'module',
      navigation: {
        title: 'settings.permissionManagement',
        description: 'settings.permissionManagementDescription',
        order: 200,
        // The shield with a person: the plain shield is the sidebar footer's brand mark.
        icon: ShieldUser,
      },
      breadcrumb: { title: 'settings.permissionManagement' },
      children: [
        {
          name: 'settingsRoles',
          path: '/roles',
          auth: 'required',
          authz: ROLES_PAGE,
          navigation: { title: 'settings.roles', icon: UsersRound },
          breadcrumb: { title: 'settings.roles' },
          componentLoader: () => import('./settings/roles.js'),
          children: [
            {
              name: 'settingsRoleCreate',
              path: 'create',
              authz: ROLE_ACTIONS.create,
              breadcrumb: { title: 'settings.newRole' },
              // Opens the New role dialog over the list; the address stays for links and stored page grants.
              componentLoader: () => import('./settings/role-create.js'),
            },
            {
              name: 'settingsRoleEdit',
              path: ':key/edit',
              breadcrumb: { title: 'settings.editRole' },
              componentLoader: () => import('./settings/role-form.js'),
            },
          ],
        },
        // Reads anyone's permissions, so only an unrestricted role opens it, as the inspector it reads requires.
        {
          name: 'settingsPermissionCheck',
          path: '/permission-check',
          auth: 'required',
          authz: 'unrestricted',
          navigation: {
            order: 100,
            title: 'settings.permissionCheck.title',
            icon: SearchCheck,
          },
          breadcrumb: { title: 'settings.permissionCheck.title' },
          componentLoader: () => import('./settings/permission-check.js'),
        },
      ],
    },
  ]);
}
