import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { LdapClientCertificate, LdapSettings } from './config.js';
import type { AuthLdapService, LdapDirectoryAccess } from './service.js';

/**
 * The LDAP sign-in service: the effective settings (`view()`), the connection test, `onBeforeSignIn(check)`, which may
 * refuse a sign-in before anything is written, and `onSignIn(listener)`, which reports every completed LDAP sign-in
 * with the directory user and their groups.
 */
export const authLdapServiceToken: ServiceToken<AuthLdapService> =
  createServiceToken<AuthLdapService>('@nocobase/app-plugin-auth-ldap/service');

/**
 * How the plugin reaches the directory, as a function of the effective settings. Unbound, it opens a real LDAP
 * connection; bind it before the application starts to substitute a directory, as the plugin's own tests do.
 */
export const ldapDirectoryFactoryToken: ServiceToken<LdapDirectoryFactory> =
  createServiceToken<LdapDirectoryFactory>(
    '@nocobase/app-plugin-auth-ldap/directory-factory',
  );

/**
 * Opens the directory for the effective settings; `certificateAuthority` returns the CA certificates to trust, and
 * `clientCertificate` the client certificate and key to present, when one is configured.
 */
export type LdapDirectoryFactory = (
  settings: LdapSettings,
  certificateAuthority: () => string | undefined,
  clientCertificate?: () => LdapClientCertificate | undefined,
) => LdapDirectoryAccess;
