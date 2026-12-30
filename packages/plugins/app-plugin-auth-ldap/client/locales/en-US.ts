import type { LocaleResource } from '@nocobase/i18n';
import server, { type AuthLdapServerResource } from '../../locales/en-US.js';

const enUS = {
  method: {
    title: 'LDAP / Active Directory',
    description: 'Directory user name and password, checked by the LDAP server',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'Directory user name',
    usernamePlaceholder: {
      activeDirectory: 'name, name@domain or DOMAIN\\name',
      openldap: 'user ID (uid)',
    },
    password: 'Password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    submit: 'Sign in',
    usernameRequired: 'Enter your user name.',
    passwordRequired: 'Enter your password.',
  },
  authenticator: {
    connection: 'Connection',
    attributes: 'Attributes',
    users: 'People who sign in',
    required: 'This field is required.',
    choose: 'Choose…',
    locked: 'Set by the deployment, so it cannot be changed here.',
    server: 'Server {{index}}',
    serversHint:
      'ldaps://, or ldap:// upgraded with StartTLS. The servers are tried in order.',
    serverInvalid:
      'Enter an ldaps:// or ldap:// address with a host and an optional port.',
    addServer: 'Add server',
    removeServer: 'Remove server {{index}}',
    bindDnHint:
      'The account that searches for people. Without one, the directory is searched anonymously.',
    keepPassword: 'Leave empty to keep the saved password',
    passwordRequired: 'Enter the password of the service account.',
    caHint:
      'PEM text of the certificates to trust. When empty, the certificates of the system are used.',
    externalIdHint:
      'Recognizes each person in the directory. After a change, linked accounts may no longer sign in and sync sources that have written data can no longer sync.',
    filterHint:
      '{{placeholder}} stands for what was typed. When empty, the filter of the directory type is used.',
    autoCreateHint:
      'When off, only people whose account is already linked, or is linked by the settings below, can sign in.',
    linkBy: {
      username: 'Link an existing account with the same username',
      email: 'Link an existing account with the same email',
    },
    linkWarning:
      'If a username or email is reassigned, its new owner signs in to the existing account.',
    syncEmailHint: 'Also replaces the address used to recover the account.',
    setsNone: 'None',
    setsSearch: 'Search permission sets',
    setsEmpty: 'No permission sets found.',
    setsUnavailable: 'You need permission to view roles to change this.',
    setHidden: 'Saved, cannot be shown',
    setMissing: '{{name}} (does not exist)',
    legacyTitle: 'Uses the accounts of the existing LDAP sign-in',
    legacyDescription:
      'The application already signs people in with LDAP under the name {{name}}. An authenticator with the same name signs in to the accounts linked there.',
    legacyConfirm: 'Use these accounts',
    legacyRequired: 'Confirm this, or choose another name.',
  },
  syncSource: {
    externalIdHint:
      'Recognizes each person and department in the directory. It cannot be changed once data was written.',
    bindDnHint:
      'The account that reads the users and organizational units to sync.',
  },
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
      'Read-only. Change the ldap section of the configuration or the LDAP_* environment variables, then reload the configuration or restart the application.',
    enabled: 'On',
    disabled: 'Off',
    issues: 'Fix the configuration',
    warnings: 'Check the configuration',
    endpointMissing:
      'LDAP sign-in is on, but the application does not serve it: add ldap(runtime) from @nocobase/app-plugin-auth-ldap/server to auth.plugins in server/config/auth.ts.',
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
      insecureAllowed:
        'allowInsecureTransport is on: passwords may cross the network unencrypted. Use it only with a test directory.',
      certificate: 'Server certificate',
      verified: 'Verified',
      verifiedWithCa: 'Verified against the configured CA',
      notVerified: 'Not verified',
      serviceAccount: 'Service account',
      anonymous: 'Anonymous',
      passwordSet: 'password set',
      passwordMissing: 'no password',
      timeouts: 'Timeouts',
      timeoutValue:
        'connect {{connect}} ms, operation {{operation}} ms, whole sign-in {{deadline}} ms',
      clientCertificate: 'Client certificate',
      clientCertificateSet: 'Set (presented to servers that ask for one)',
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
      syncName: 'Update the name at sign-in',
      syncEmail: 'Update the email at sign-in',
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
      matchByName: 'Match groups by name',
      mappings: 'Group mappings',
      missingSet: '(does not exist)',
    },
    test: {
      title: 'Test the connection',
      description:
        'Connects with the settings above, using the service account’s credentials when one is configured. Enter a user name to also find that user and list their groups with the permission sets they give. The user’s own password is not sent and nobody signs in as them.',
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
      noPermission:
        'Testing the connection needs the “Test the connection” permission of the LDAP directory, which your role does not have.',
      groupsTitle: 'The user’s groups and the permission sets they give',
      noSets: 'no permission set',
    },
    enabledWithErrors: 'On, with errors',
  },
  permissions: {
    directory: 'LDAP directory',
    testConnection: 'Test the connection',
  },
  audit: {
    operations: {
      testConnection: 'Test the LDAP connection',
    },
  },
  issues: {
    BOOLEAN: 'must be true or false.',
    TEXT: 'must be text.',
    ONE_OF: 'must be one of: {{values}}.',
    PROVIDER_ID:
      'must start with a lower-case letter and hold only lower-case letters, digits and hyphens (at most 64).',
    NUMBER_RANGE: 'must be a whole number from {{min}} to {{max}}.',
    URL_LIST: 'must be a URL or a list of URLs.',
    URL_INVALID:
      'server {{index}} is not an ldap:// or ldaps:// URL made of a host and an optional port; it must hold no user name, password, path, query or fragment.',
    URL_TOO_MANY: 'lists more than {{max}} servers.',
    URL_INSECURE:
      'server {{index}} is unencrypted ldap:// without startTls, so passwords would cross the network in clear text. Use ldaps:// or startTls, or set allowInsecureTransport for a test directory.',
    STARTTLS_WITH_LDAPS:
      'applies to ldap:// URLs only; an ldaps:// URL is already encrypted.',
    CERTIFICATE_UNCHECKED:
      'is false, so anyone between the application and the directory can read passwords. Configure tls.ca instead, or set allowInsecureTransport for a test directory.',
    INSECURE_ALLOWED:
      'is on: passwords may cross the network unencrypted or reach an unverified server. Use it only with a test directory.',
    PLACEHOLDER_UNKNOWN:
      'uses the placeholder {{name}}; only {{allowed}} can be used.',
    PLACEHOLDER_MISSING:
      'must use {{placeholders}}, or every sign-in matches the same entries.',
    FILTER_SHAPE: 'must be one parenthesized LDAP filter.',
    ATTRIBUTE_NAME: 'must be an attribute name.',
    IDENTIFIER_UNSUPPORTED:
      'must be objectGUID or entryUUID; other attributes, the DN and binary ones such as objectSid among them, are not supported identifiers.',
    LINK_ATTRIBUTES: 'must be a list of username and email.',
    PERMISSION_SETS: 'must be a list of permission set keys.',
    MAPPINGS: 'must be a list of { group, permissionSets }.',
    MAPPING_NOT_DN:
      'entry {{index}} names a group by name; write the group’s full DN, or turn on groups.matchByName.',
    MAPPING_INVALID_DN: 'entry {{index}} is not a valid DN.',
    MATCH_BY_NAME:
      'is on: a mapping by name matches every group of that name, in any organizational unit. Prefer full DNs.',
    REQUIRED: 'is required while LDAP is enabled.',
    SEARCH_BASE_REQUIRED:
      'is required while LDAP is enabled, unless userDnTemplate is set.',
    BIND_PASSWORD_REQUIRED: 'is required with bindDn; set LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      'needs Active Directory; other directories have no transitive membership rule.',
    CA_UNREADABLE: 'is neither PEM text nor a readable file.',
    AUTHORIZATION_MISSING:
      'needs the authorization plugin to assign permission sets; register it or remove the setting.',
    ENDPOINT_MISSING:
      'is true, but auth.plugins has no ldap(runtime) plugin. Add ldap(runtime) from @nocobase/app-plugin-auth-ldap/server to auth.plugins in server/config/auth.ts.',
    ENDPOINT_DUPLICATE:
      'is true, but auth.plugins holds more than one ldap(runtime).',
    PERMISSION_SET_MISSING:
      'names permission sets that do not exist: {{keys}}. Sign-ins of users who would get them are refused until they are created.',
    LABEL: 'must map locales ({{locales}}) to non-empty text.',
    ENDPOINT_FOREIGN:
      'cannot apply: auth.plugins holds an ldap(runtime) that was not made with this application’s runtime. Create it in this application’s server/config/auth.ts as ldap(runtime), with the runtime defineAuthConfig({ defaults: (runtime) => … }) is given, and never share one instance between applications.',
    ENDPOINT_NOT_SERVED:
      'is true, but the authentication service serves no single ldap(runtime) endpoint made for this application. Add ldap(runtime) from @nocobase/app-plugin-auth-ldap/server to auth.plugins in server/config/auth.ts.',
    PROVIDER_ID_RESERVED:
      'is already the account provider id of another sign-in method ({{method}}), whose account links LDAP would share. Give LDAP an id of its own, such as ldap or ldap-corp.',
    CLIENT_CERT_PAIR:
      'needs both tls.cert and tls.key: a client certificate is presented with its private key.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: 'is set, but tls.key is not.',
    CLIENT_CERT_UNREADABLE:
      'is neither PEM text nor a readable file holding a certificate.',
    CLIENT_KEY_UNREADABLE:
      'is neither PEM text nor a readable file holding a private key, or its passphrase (tls.passphrase) is missing or wrong.',
    CLIENT_KEY_MISMATCH:
      'is not the private key of the certificate in tls.cert.',
  },
  diagnostics: server.diagnostics as AuthLdapServerResource['diagnostics'],
};

/** English is the source of truth for this plugin's locale shape. */
export type AuthLdapResource = LocaleResource<typeof enUS>;

export default enUS;
