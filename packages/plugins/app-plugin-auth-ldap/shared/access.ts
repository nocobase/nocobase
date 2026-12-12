/**
 * The permission about LDAP a role grants, declared once for the server, which registers it, and the browser, which
 * asks for it: the `authLdap.directory` settings item and its `testConnection` action, which runs the connection test.
 * Reading the LDAP settings needs only the Authentication settings `read` permission.
 */

/** The settings item that holds the connection-test permission. */
export const LDAP_DIRECTORY_SETTINGS = 'authLdap.directory' as const;

/** The action on `LDAP_DIRECTORY_SETTINGS` that runs the connection test. */
export const LDAP_TEST_CONNECTION_ACTION = 'testConnection' as const;

/** The connection-test permission as the browser checks it. */
export const LDAP_CONNECTION_TEST_PERMISSION: {
  readonly resource: {
    readonly type: 'settings';
    readonly id: typeof LDAP_DIRECTORY_SETTINGS;
  };
  readonly action: typeof LDAP_TEST_CONNECTION_ACTION;
} = {
  resource: { type: 'settings', id: LDAP_DIRECTORY_SETTINGS },
  action: LDAP_TEST_CONNECTION_ACTION,
};
