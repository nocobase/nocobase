/**
 * The permission about LDAP a role grants, as a settings item of the authorization plugin: `authLdap.directory`
 * `testConnection` runs the connection test, which binds the service account and searches the directory. Reading the
 * LDAP settings needs only the Authentication settings `read` permission.
 */
import type { AppAuthorization } from '@nocobase/app-plugin-authorization/server';

import {
  LDAP_DIRECTORY_SETTINGS,
  LDAP_TEST_CONNECTION_ACTION,
} from '../shared/access.js';

export { LDAP_DIRECTORY_SETTINGS, LDAP_TEST_CONNECTION_ACTION };

const NAMESPACE = '@nocobase/app-plugin-auth-ldap';
const text = (key: string) => ({ key, ns: NAMESPACE });

/** The authorization plugin's subsection of administration that holds the Authentication settings item. */
const ACCESS_SECTION = 'authorization';

export function registerLdapSettings(authz: AppAuthorization): void {
  authz.settings.add({
    id: LDAP_DIRECTORY_SETTINGS,
    title: text('permissions.directory'),
    actions: [
      {
        name: LDAP_TEST_CONNECTION_ACTION,
        title: text('permissions.testConnection'),
        humanOnly: text('permissions.humanOnly'),
        risk: 'sensitive',
      },
    ],
  });
  authz.ui.place(
    { type: 'settings', id: LDAP_DIRECTORY_SETTINGS },
    { section: ACCESS_SECTION, order: 11 },
  );
}
