/** What each directory type assumes when an attribute or the user filter is left out, for the server and the settings form. */
export const ATTRIBUTE_DEFAULTS = {
  activeDirectory: {
    // Person accounts only (not computers), by pre-Windows 2000 name or by user principal name (user@domain).
    userFilter:
      '(&(objectCategory=person)(objectClass=user)(|(sAMAccountName={{username}})(userPrincipalName={{username}})))',
    id: 'objectGUID',
    username: 'sAMAccountName',
    email: 'mail',
    name: 'displayName',
  },
  openldap: {
    userFilter: '(&(objectClass=inetOrgPerson)(uid={{username}}))',
    id: 'entryUUID',
    username: 'uid',
    email: 'mail',
    name: 'cn',
  },
} as const;

/** What the settings API answers in place of a value that repeats a secret. */
export const MASKED_VALUE = '[redacted]';
