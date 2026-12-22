import type { LocaleResource } from '@nocobase/i18n';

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
    humanOnly:
      'The test binds the directory service account; only a person may run it.',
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
  diagnostics: {
    CONNECTION_REFUSED: 'The server refused the connection.',
    HOST_NOT_FOUND: 'The host name could not be resolved.',
    HOST_UNREACHABLE: 'The host cannot be reached.',
    CONNECTION_CLOSED: 'The server closed the connection.',
    TIMEOUT: 'The server did not answer in time.',
    TLS_FAILED:
      'The TLS handshake failed: the server certificate is not trusted or does not match the host name.',
    STARTTLS_FAILED:
      'StartTLS failed: the server refused it, or its certificate is not trusted or does not match the host name.',
    SERVICE_BIND_REFUSED:
      'The directory refused the service account (bindDn / bindPassword).',
    BIND_FAILED: 'The bind failed with LDAP result {{result}}.',
    SEARCH_BASE_MISSING: 'The user search base does not exist.',
    SEARCH_FAILED: 'The search failed with LDAP result {{result}}.',
    GROUPS_FAILED:
      'Reading the user’s groups failed with LDAP result {{result}}.',
    CA_UNREADABLE: 'The CA certificate file cannot be read.',
    INSECURE_TRANSPORT:
      'Server {{index}} is unencrypted and allowInsecureTransport is off.',
    NO_SERVER: 'No usable server URL is configured.',
    DEADLINE_EXCEEDED: 'The directory did not finish within the deadline.',
    LDAP_RESULT: 'The server answered LDAP result {{result}}.',
    UNKNOWN: 'The directory could not be used.',
    USER_NOT_FOUND: 'No user matches the filter.',
    USER_AMBIGUOUS:
      'More than one user matches the filter; make it match one entry.',
    USER_DISABLED: 'The user is disabled in the directory.',
    USER_NO_IDENTIFIER: 'The user has no usable {{attribute}} identifier.',
    USER_REFUSED: 'The user cannot sign in.',
    NOT_REACHED: 'Not reached.',
    RESOLVED: 'Resolved.',
    PARTLY_RESOLVED: 'Resolved; not resolved: {{hosts}}.',
    CONNECTED: 'Connected to {{url}}.',
    CONNECTED_STARTTLS: 'Connected to {{url}} and started TLS.',
    SERVICE_BOUND: 'The service account signed in.',
    ANONYMOUS_BOUND: 'Bound anonymously.',
    NO_SEARCH_BASE: 'No user search base: users bind directly by DN template.',
    SEARCH_BASE_READABLE: 'The user search base can be read.',
    USER_FOUND: 'Found {{dn}}.',
    GROUPS_NOT_READ: 'Groups are not read.',
    GROUPS_COUNTED: '{{count}} group(s).',
    GROUPS_INCOMPLETE:
      'The user’s groups could not be read completely: the directory returned a partial list or referred to another server.',
    GROUPS_USERNAME_MISSING:
      'The group search filter needs the user’s {{attribute}} attribute, which the directory did not return.',
    DN_TEMPLATE_NOT_TESTED:
      'Users bind directly by DN template; enter a user name to read the entry it names.',
    DN_TEMPLATE_UNREADABLE:
      'The entry {{dn}} does not exist or cannot be read without the user’s password, so the lookup and the groups were not tested.',
    GROUPS_MAPPING_AMBIGUOUS:
      'The mapping by name {{group}} matches more than one of the user’s groups, so the user’s sign-in is refused. Map those groups by full DN.',
    STRONGER_AUTH_REQUIRED:
      'The directory refuses a simple bind on this connection (strongerAuthRequired): use ldaps:// or startTls; a domain controller that requires LDAP signing refuses it over unencrypted LDAP.',
    CLIENT_CERT_UNREADABLE:
      'The client certificate or its key (tls.cert, tls.key) cannot be read.',
    CLIENT_CERT_REQUIRED:
      'The server closed the connection during the TLS handshake: it may demand a client certificate, and none is configured (tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      'The server refused the client certificate presented: it does not accept it (not issued by a CA it trusts, expired or revoked).',
    CLIENT_CERT_MAYBE_REJECTED:
      'Every server closed the connection after the client certificate was presented, without saying why: it may not accept that certificate (not issued by a CA it trusts, expired or revoked), or the network dropped the connection.',
  },
};

/** English is the source of truth for this plugin's locale shape. */
export type AuthLdapResource = LocaleResource<typeof enUS>;

export default enUS;
