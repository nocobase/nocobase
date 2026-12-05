import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  method: {
    title: 'LDAP / Active Directory',
    description: 'Directory user name and password, checked by the LDAP server',
  },
  login: {
    label: 'Directory account',
  },
  /** Keyed by the error codes `POST /api/auth/sign-in/ldap` answers with besides Better Auth's own. */
  errors: {
    LDAP_SIGN_IN_DISABLED: 'Directory sign-in is not enabled.',
    LDAP_UNAVAILABLE:
      'The directory cannot be reached. Try again later or contact your administrator.',
    LDAP_USER_NOT_PROVISIONED:
      'Your directory account has no access to this application. Ask an administrator.',
    LDAP_ACCOUNT_CONFLICT:
      'An account with the same email already exists. Ask an administrator to link it.',
    LDAP_SIGN_IN_REFUSED: 'This sign-in was refused. Ask an administrator.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Read-only. Change the ldap section of the configuration or the LDAP_* environment variables, then restart the application.',
    enabled: 'On',
    disabled: 'Off',
    issues: 'Fix the configuration',
    loading: 'Loading',
    loadError: 'The LDAP settings could not be loaded.',
    retry: 'Retry',
    yes: 'Yes',
    no: 'No',
    none: 'None',
    connection: {
      title: 'Connection',
      servers: 'Servers',
      encryption: 'Encryption',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'None (passwords travel in clear text)',
      certificate: 'Server certificate',
      verified: 'Verified',
      verifiedWithCa: 'Verified against the configured CA',
      notVerified: 'Not verified',
      serviceAccount: 'Service account',
      anonymous: 'Anonymous',
      passwordSet: 'password set',
      passwordMissing: 'no password',
      timeouts: 'Timeouts',
      timeoutValue: 'connect {{connect}} ms, operation {{operation}} ms',
    },
    users: {
      title: 'Users',
      searchBase: 'Search base',
      filter: 'Search filter',
      dnTemplate: 'Bind DN template',
      idAttribute: 'Linked by',
      attributes: 'Attributes',
      autoCreate: 'Create users on first sign-in',
      linkExisting: 'Link existing users by',
      updateOnSignIn: 'Update name and email at sign-in',
      defaultPermissionSets: 'Permission sets for new users',
    },
    groups: {
      title: 'Groups and permission sets',
      mode: 'Groups from',
      modes: {
        memberOf: 'Group attribute ({{attribute}})',
        search: 'Group search',
        none: 'Not read',
      },
      nested: 'Nested groups',
      mappings: 'Group mappings',
    },
    test: {
      title: 'Test the connection',
      description:
        'Connects with the settings above and signs the service account in. Enter a user name to also find that user. No password is sent and nobody signs in.',
      username: 'User name (optional)',
      run: 'Test',
      running: 'Testing…',
      ok: 'The directory is usable.',
      failed: 'The test failed.',
      error: 'The test could not run.',
      stages: {
        config: 'Configuration',
        dns: 'Host name',
        connect: 'Connection',
        tls: 'TLS',
        bind: 'Service account',
        search: 'Search',
        groups: 'Groups',
      },
      status: {
        ok: 'Passed',
        failed: 'Failed',
        skipped: 'Skipped',
      },
    },
  },
};

/** English is the source of truth for this plugin's locale shape. */
export type AuthLdapResource = LocaleResource<typeof enUS>;

export default enUS;
