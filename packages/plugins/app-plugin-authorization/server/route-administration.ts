import { AUTHENTICATION_SETTINGS_ID } from '@nocobase/app-plugin-authentication';
import type { Authorization } from '@nocobase/authorization/core';
import type { PermissionSetsAuthorizationApi } from '@nocobase/authorization/permission-sets';
import {
  AUTHORIZATION_NAMESPACE,
  LEGACY_ROLE_ACTIONS,
  ROLES_PAGE_ID,
  ROLES_RESOURCE_ID,
} from '../shared.js';
import type { AuthorizationExtensionHost } from './host.js';
import type { SettingsAuthorizationApi } from './settings.js';
import { AUTHORIZATION_SETTINGS_SECTION } from './ui.js';

const text = (key: string) => ({ key, ns: AUTHORIZATION_NAMESPACE });
const action = (name: string) => ({
  name,
  title: text(`options.actions.${name}`),
});

/**
 * The Permission Set and Authentication settings items, and the Permission Set and inspector routes. The inspector is not a settings item:
 * it is never offered as a grantable permission, and its routes admit only an unrestricted identity.
 */
export function installAuthorizationAdministration(
  authz: Authorization &
    AuthorizationExtensionHost &
    SettingsAuthorizationApi &
    PermissionSetsAuthorizationApi,
): void {
  defineRoleResource(authz);
  // Roles lead the section; rule plugins follow.
  authz.ui.place(
    { type: 'resource', id: ROLES_RESOURCE_ID },
    { section: AUTHORIZATION_SETTINGS_SECTION, order: 0 },
  );
  // Reading the Authentication settings. The authentication plugin owns the page and the route; it cannot
  // depend on this plugin, so the item is declared here and the provider binds its check.
  authz.settings.add({
    id: AUTHENTICATION_SETTINGS_ID,
    title: text('options.settings.authentication-settings'),
    actions: [action('read')],
  });
  authz.ui.place(
    { type: 'settings', id: AUTHENTICATION_SETTINGS_ID },
    { section: AUTHORIZATION_SETTINGS_SECTION, order: 10 },
  );
}

/**
 * Role administration as a resource: `pageAccess('settings.roles')` opens the Roles page and
 * `actionAccess('authorization.roles', action)` guards each operation.
 */
export function defineRoleResource(
  authz: Pick<Authorization, 'resources'>,
): void {
  // Changing a role changes what its members may do, so no credential nor agent may hold any of these, and every write
  // is high risk. The former settings item is an alias, so checks written against it keep their meaning.
  const humanOnly = text('options.roles.humanOnly');
  // Writes keep the boundaries the settings item had: assigning or editing never needed reading the list first, so they
  // require nothing and grant no reading either.
  const write = { humanOnly, risk: 'high' } as const;
  authz.resources.define({
    id: ROLES_RESOURCE_ID,
    surface: 'settings',
    title: text('options.roles.title'),
    usedOn: [ROLES_PAGE_ID],
    humanOnly,
    legacyAliases: [
      {
        type: 'settings',
        id: 'authorization.permission-sets',
        actions: LEGACY_ROLE_ACTIONS,
      },
    ],
    actions: {
      view: {
        title: text('options.roles.view'),
        humanOnly,
        defaultFor: [ROLES_PAGE_ID],
      },
      create: { title: text('options.roles.create'), ...write },
      edit: { title: text('options.roles.edit'), ...write },
      delete: { title: text('options.roles.delete'), ...write },
      assign: { title: text('options.roles.assign'), ...write },
    },
  });
}
