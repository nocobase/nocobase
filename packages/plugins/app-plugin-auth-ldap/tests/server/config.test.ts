import { describe, expect, it, vi } from 'vitest';

import {
  groupPermissionSets,
  ldapConfigIssues,
  resolveLdapSettings,
  validateLdapConfig,
  type LdapConfig,
} from '../../server/index.js';

const ENABLED: LdapConfig = {
  enabled: true,
  url: 'ldaps://dc.example.com',
  userSearch: { base: 'DC=example,DC=com' },
};

describe('settings with defaults', () => {
  it('is off by default and assumes Active Directory', () => {
    expect(resolveLdapSettings()).toMatchObject({
      enabled: false,
      directoryType: 'activeDirectory',
      providerId: 'ldap',
      urls: [],
      startTls: false,
      tls: { rejectUnauthorized: true },
      connectTimeout: 5000,
      timeout: 10000,
      userSearch: {
        filter:
          '(&(objectCategory=person)(objectClass=user)(|(sAMAccountName={{username}})(userPrincipalName={{username}})))',
        scope: 'sub',
      },
      attributes: {
        id: 'objectGUID',
        username: 'sAMAccountName',
        email: 'mail',
        name: 'displayName',
        phone: 'telephoneNumber',
      },
      users: {
        autoCreate: true,
        linkExistingBy: [],
        updateOnSignIn: true,
        defaultPermissionSets: [],
      },
      groups: { mode: 'memberOf', attribute: 'memberOf', nested: false },
    });
  });

  it('switches every default to OpenLDAP and keeps what is configured', () => {
    expect(
      resolveLdapSettings({
        directoryType: 'openldap',
        url: 'ldap://a.example.org, ldap://b.example.org',
        attributes: { name: 'displayName', phone: '' },
      }),
    ).toMatchObject({
      urls: ['ldap://a.example.org', 'ldap://b.example.org'],
      userSearch: {
        filter: '(&(objectClass=inetOrgPerson)(uid={{username}}))',
      },
      attributes: {
        id: 'entryUUID',
        username: 'uid',
        name: 'displayName',
      },
      groups: {
        mode: 'search',
        searchFilter: '(&(objectClass=groupOfNames)(member={{dn}}))',
      },
    });
    expect(
      resolveLdapSettings({ attributes: { phone: '' } }).attributes,
    ).not.toHaveProperty('phone');
  });
});

describe('configuration problems', () => {
  it('accepts a minimal enabled directory and anything while disabled', () => {
    expect(ldapConfigIssues(ENABLED)).toEqual([]);
    expect(ldapConfigIssues({ enabled: false })).toEqual([]);
  });

  it.each<[string, LdapConfig, string]>([
    ['a missing server', { ...ENABLED, url: undefined }, 'url'],
    ['an http URL', { ...ENABLED, url: 'https://dc.example.com' }, 'url'],
    ['a URL with a path', { ...ENABLED, url: 'ldap://dc/dc=x' }, 'url'],
    [
      'a missing search base',
      { ...ENABLED, userSearch: {} },
      'userSearch.base',
    ],
    [
      'a bind DN without a password',
      { ...ENABLED, bindDn: 'CN=svc,DC=example,DC=com' },
      'bindPassword',
    ],
    [
      'a filter without {{username}}',
      {
        ...ENABLED,
        userSearch: { base: 'DC=x', filter: '(objectClass=user)' },
      },
      'userSearch.filter',
    ],
    [
      'a filter with an unknown placeholder',
      {
        ...ENABLED,
        userSearch: {
          base: 'DC=x',
          filter: '(&(uid={{username}})(o={{org}}))',
        },
      },
      'userSearch.filter',
    ],
    [
      'an unbalanced filter',
      { ...ENABLED, userSearch: { base: 'DC=x', filter: '(uid={{username}}' } },
      'userSearch.filter',
    ],
    ['StartTLS on an ldaps URL', { ...ENABLED, startTls: true }, 'startTls'],
    [
      'nested groups on OpenLDAP',
      { ...ENABLED, directoryType: 'openldap', groups: { nested: true } },
      'groups.nested',
    ],
    ['a timeout out of range', { ...ENABLED, timeout: 10 }, 'timeout'],
    [
      'an invalid provider id',
      { ...ENABLED, providerId: 'LDAP Main' },
      'providerId',
    ],
    [
      'an unknown way to link users',
      { ...ENABLED, users: { linkExistingBy: ['phone' as 'email'] } },
      'users.linkExistingBy',
    ],
    [
      'a mapping without permission sets',
      { ...ENABLED, groups: { mappings: [{ group: 'Sales' } as never] } },
      'groups.mappings',
    ],
    [
      'an unreadable CA file',
      { ...ENABLED, tls: { ca: '/no/such/ca.pem' } },
      'tls.ca',
    ],
    [
      'an attribute name with spaces',
      { ...ENABLED, attributes: { email: 'e mail' } },
      'attributes.email',
    ],
    [
      'a DN template without {{username}}',
      { ...ENABLED, userDnTemplate: 'uid=x,dc=example' },
      'userDnTemplate',
    ],
  ])('reports %s', (_case, config, path) => {
    expect(ldapConfigIssues(config).map(([field]) => field)).toContain(path);
  });

  it('warns about clear-text passwords and unchecked certificates', () => {
    const warning = vi.fn();
    validateLdapConfig(
      {
        ...ENABLED,
        url: 'ldap://dc.example.com',
        tls: { rejectUnauthorized: false },
      },
      {
        error: vi.fn(),
        warning,
        isUserProvided: () => true,
      },
    );
    expect(warning.mock.calls.map(([path]) => path as string).sort()).toEqual([
      'tls.rejectUnauthorized',
      'url',
    ]);
  });
});

describe('group mappings', () => {
  const mappings = [
    {
      group: 'CN=Admins,OU=Groups,DC=example,DC=com',
      permissionSets: ['admin'],
    },
    { group: 'Sales', permissionSets: ['sales', 'crm'] },
    { group: 'Plant A', permissionSets: ['crm'] },
  ];

  it.each([
    [['cn=admins, ou=groups, dc=example, dc=com'], ['admin']],
    [['CN=Sales,OU=Elsewhere,DC=example,DC=com'], ['sales', 'crm']],
    [
      ['CN=Plant\\20A,DC=example,DC=com', 'CN=Sales,DC=x'],
      ['sales', 'crm'],
    ],
    [['CN=Admins,OU=Other,DC=example,DC=com'], []],
    [[], []],
  ])('gives the groups %j the sets %j', (groups, sets) => {
    expect(groupPermissionSets(mappings, groups).sort()).toEqual(
      [...sets].sort(),
    );
  });
});
