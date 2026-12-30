import type { LocaleResource } from '@nocobase/i18n';

/** The texts of the LDAP authenticator the server answers with; the browser shows the diagnostics as well. */
const enUS = {
  type: 'LDAP / Active Directory',
  fields: {
    label: 'Name on the sign-in page',
    labelHint: 'The authenticator’s name is shown when empty.',
    directoryType: 'Directory type',
    url: 'Servers',
    userSearch_base: 'User search base',
    bindDn: 'Service account DN',
    bindPassword: 'Service account password',
    tls_ca: 'CA certificate',
    attributes_id: 'External ID attribute',
    userSearch_filter: 'User search filter',
    attributes_username: 'Username attribute',
    attributes_email: 'Email attribute',
    attributes_name: 'Name attribute',
    users_autoCreate: 'Create users on first sign-in',
    users_linkExistingBy: 'Link existing users by',
    users_syncName: 'Update the name at sign-in',
    users_syncEmail: 'Update the email at sign-in',
    users_defaultPermissionSets: 'Permission sets for new users',
    baseDn: 'Base DN',
    baseDnHint: 'Only what is below it is synced.',
    userFilter: 'User filter',
    userFilterHint:
      'An LDAP filter for the people to sync. A filter of your own for Active Directory has to leave out computer accounts.',
  },
  problems: {
    hiddenSet:
      'A saved permission set cannot be shown here. Remove it, then choose the permission sets again.',
    url: '{{label}} must be ldap:// or ldaps:// addresses made of a host and an optional port, at most 10.',
    ca: '{{label}} must be the text of a PEM certificate.',
    filter:
      '{{label}} must be one filter in parentheses that contains the username placeholder.',
    attribute: '{{label}} must be the name of a directory attribute.',
    baseDn:
      '{{label}} must be a distinguished name, such as DC=example,DC=com.',
    userFilter:
      '{{label}} must be one valid LDAP filter in parentheses, without a username placeholder.',
  },
  /** Why a user synchronization could not read the directory. */
  syncErrors: {
    authenticatorInvalid:
      'The settings of the authenticator cannot be used. Check them on the Authentication page.',
    connectionInvalid:
      'The connection settings cannot be used. Check them in the settings of the source.',
    baseDnMissing: 'Enter a base DN in the settings of the source.',
    userFilterMissing: 'Enter a user filter in the settings of the source.',
    baseDnNotFound:
      'The base DN does not exist, another server holds it, or the service account cannot see it.',
    userFilterRefused: 'The directory does not accept the user filter.',
    accessDenied:
      'The directory does not let the service account read the base DN. Check the account and its permissions.',
    tooManyUsers:
      'More than 10,000 users match. Split them into several sources, each with its own base DN or user filter.',
    tooManyUnits:
      'There are more than 2,500 organizational units below the base DN. Split them into several sources, each with its own base DN.',
    serverLimit:
      'The server limits how much it returns, so not everything could be read. Raise its limits for the service account.',
    interrupted:
      'Reading the directory was interrupted before it was complete. Try again later.',
    unitWithoutId:
      'An organizational unit has no usable external ID. Check the external ID attribute and the permissions of the service account.',
  },
  /** What a connection test found, where the text of `diagnostics` needs a value or names a configuration path. */
  testFailures: {
    SERVICE_BIND_REFUSED:
      'The directory refused the service account. Check its DN and password.',
    BIND_FAILED: 'The directory could not check the service account.',
    SEARCH_FAILED: 'The directory could not search the user search base.',
    LDAP_RESULT: 'The directory answered with an error.',
    PERMISSION_SET_MISSING:
      'A permission set for new users no longer exists, so people without an account cannot sign in. Choose another one.',
    RATE_LIMITED: 'Too many connection tests. Try again in a minute.',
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

/** English is the source of truth for the shape of the server locales. */
export type AuthLdapServerResource = LocaleResource<typeof enUS>;

export default enUS;
