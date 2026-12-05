import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { LdapSettings } from './config.js';
import type { AuthLdapService, LdapDirectoryAccess } from './service.js';

/**
 * The LDAP sign-in service: the effective settings (`view()`), the connection test, and `onSignIn(listener)`, which
 * tells an application about every LDAP sign-in with the directory user and their groups, before the session exists.
 */
export const authLdapServiceToken: ServiceToken<AuthLdapService> =
  createServiceToken<AuthLdapService>('@nocobase/app-plugin-auth-ldap/service');

/**
 * How the plugin reaches the directory, as a function of the effective settings. Unbound, it opens a real LDAP
 * connection; bind it before the application starts to substitute a directory, as the plugin's own tests do.
 */
export const ldapDirectoryFactoryToken: ServiceToken<
  (settings: LdapSettings) => LdapDirectoryAccess
> = createServiceToken<(settings: LdapSettings) => LdapDirectoryAccess>(
  '@nocobase/app-plugin-auth-ldap/directory-factory',
);
