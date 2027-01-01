import { mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { genericOAuth } from 'better-auth/plugins';
import { describe, expect, it, vi } from 'vitest';

import {
  AmbiguousGroupMappingError,
  AuthLdapService,
  defineLdapConfig,
  ldapLabelFor,
  groupPermissionSets,
  ldap,
  LDAP_LABEL_LOCALES,
  ldapConfigIssues,
  otherProviderIds,
  parseLdapUrl,
  resolveLdapSettings,
  validateLdapConfig,
  type LdapConfig,
  type LdapConfigContext,
} from '../../server/index.js';
import { ConnectionTestLimitError } from '../../server/service.js';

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
      allowInsecureTransport: false,
      deadline: 20000,
      users: {
        autoCreate: true,
        linkExistingBy: [],
        syncName: true,
        syncEmail: false,
        defaultPermissionSets: [],
      },
      groups: {
        mode: 'memberOf',
        attribute: 'memberOf',
        nested: false,
        matchByName: false,
      },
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

  it.each<[string, LdapConfig, string, string]>([
    ['a missing server', { ...ENABLED, url: undefined }, 'url', 'REQUIRED'],
    [
      'an http URL',
      { ...ENABLED, url: 'https://dc.example.com' },
      'url',
      'URL_INVALID',
    ],
    [
      'a URL with a path',
      { ...ENABLED, url: 'ldap://dc/dc=x' },
      'url',
      'URL_INVALID',
    ],
    [
      'a URL with a query',
      { ...ENABLED, url: 'ldaps://dc?x' },
      'url',
      'URL_INVALID',
    ],
    [
      'a URL with a fragment',
      { ...ENABLED, url: 'ldaps://dc#x' },
      'url',
      'URL_INVALID',
    ],
    [
      'a URL with a bad port',
      { ...ENABLED, url: 'ldaps://dc:70000' },
      'url',
      'URL_INVALID',
    ],
    [
      'too many servers',
      {
        ...ENABLED,
        url: Array.from({ length: 11 }, (_, index) => `ldaps://dc${index}`),
      },
      'url',
      'URL_TOO_MANY',
    ],
    [
      'an unencrypted server',
      { ...ENABLED, url: ['ldaps://dc1', 'ldap://dc2'] },
      'url',
      'URL_INSECURE',
    ],
    [
      'an unchecked certificate',
      { ...ENABLED, tls: { rejectUnauthorized: false } },
      'tls.rejectUnauthorized',
      'CERTIFICATE_UNCHECKED',
    ],
    [
      'a missing search base',
      { ...ENABLED, userSearch: {} },
      'userSearch.base',
      'SEARCH_BASE_REQUIRED',
    ],
    [
      'a bind DN without a password',
      { ...ENABLED, bindDn: 'CN=svc,DC=example,DC=com' },
      'bindPassword',
      'BIND_PASSWORD_REQUIRED',
    ],
    [
      'a filter without {{username}}',
      {
        ...ENABLED,
        userSearch: { base: 'DC=x', filter: '(objectClass=user)' },
      },
      'userSearch.filter',
      'PLACEHOLDER_MISSING',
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
      'PLACEHOLDER_UNKNOWN',
    ],
    [
      'an unbalanced filter',
      { ...ENABLED, userSearch: { base: 'DC=x', filter: '(uid={{username}}' } },
      'userSearch.filter',
      'FILTER_SHAPE',
    ],
    [
      'a group filter that does not depend on the user',
      {
        ...ENABLED,
        groups: { mode: 'search', searchFilter: '(objectClass=group)' },
      },
      'groups.searchFilter',
      'PLACEHOLDER_MISSING',
    ],
    [
      'StartTLS on an ldaps URL',
      { ...ENABLED, startTls: true },
      'startTls',
      'STARTTLS_WITH_LDAPS',
    ],
    [
      'nested groups on OpenLDAP',
      { ...ENABLED, directoryType: 'openldap', groups: { nested: true } },
      'groups.nested',
      'NESTED_NEEDS_AD',
    ],
    [
      'a timeout out of range',
      { ...ENABLED, timeout: 10 },
      'timeout',
      'NUMBER_RANGE',
    ],
    [
      'a deadline out of range',
      { ...ENABLED, deadline: 500 },
      'deadline',
      'NUMBER_RANGE',
    ],
    [
      'an invalid provider id',
      { ...ENABLED, providerId: 'LDAP Main' },
      'providerId',
      'PROVIDER_ID',
    ],
    [
      'an unknown way to link users',
      { ...ENABLED, users: { linkExistingBy: ['phone' as 'email'] } },
      'users.linkExistingBy',
      'LINK_ATTRIBUTES',
    ],
    [
      'a mapping without permission sets',
      {
        ...ENABLED,
        groups: { mappings: [{ group: 'CN=Sales,DC=x' } as never] },
      },
      'groups.mappings',
      'MAPPINGS',
    ],
    [
      'a mapping by name without groups.matchByName',
      {
        ...ENABLED,
        groups: { mappings: [{ group: 'Sales', permissionSets: ['s'] }] },
      },
      'groups.mappings',
      'MAPPING_NOT_DN',
    ],
    [
      'a mapping that is not a DN',
      {
        ...ENABLED,
        groups: { mappings: [{ group: 'CN=Sales,', permissionSets: ['s'] }] },
      },
      'groups.mappings',
      'MAPPING_INVALID_DN',
    ],
    [
      'an unreadable CA file',
      { ...ENABLED, tls: { ca: '/no/such/ca.pem' } },
      'tls.ca',
      'CA_UNREADABLE',
    ],
    [
      'an attribute name with spaces',
      { ...ENABLED, attributes: { email: 'e mail' } },
      'attributes.email',
      'ATTRIBUTE_NAME',
    ],
    [
      'a binary identifier',
      { ...ENABLED, attributes: { id: 'objectSid' } },
      'attributes.id',
      'IDENTIFIER_UNSUPPORTED',
    ],
    [
      'a DN template without {{username}}',
      { ...ENABLED, userDnTemplate: 'uid=x,dc=example' },
      'userDnTemplate',
      'PLACEHOLDER_MISSING',
    ],
  ])('reports %s', (_case, config, path, code) => {
    expect(
      ldapConfigIssues(config)
        .filter((issue) => issue.level === 'error')
        .map((issue) => [issue.path, issue.code]),
    ).toContainEqual([path, code]);
  });

  it('never repeats a credential written into a URL', () => {
    const issues = ldapConfigIssues({
      ...ENABLED,
      url: 'ldaps://admin:Secret-In-Url@dc.example.com',
    });
    expect(issues.map((issue) => issue.code)).toEqual(['URL_INVALID']);
    expect(JSON.stringify(issues)).not.toContain('Secret-In-Url');
  });

  it('treats an authentication section without plugins as one without ldap()', () => {
    const error = vi.fn();
    validateLdapConfig(ENABLED, {
      error,
      warning: vi.fn(),
      isUserProvided: () => true,
      get: (key) => (key === 'auth' ? { secret: 'x' } : undefined),
    });
    expect(error.mock.calls.map(([path]) => path as string)).toEqual([
      'enabled',
    ]);
  });

  it('needs the authorization plugin for permission sets, and exactly one ldap() in auth.plugins', () => {
    const codes = (config: LdapConfig, context: LdapConfigContext) =>
      ldapConfigIssues(config, context).map((issue) => issue.code);
    expect(
      codes(
        { ...ENABLED, users: { defaultPermissionSets: ['staff'] } },
        { authorizationAvailable: false },
      ),
    ).toEqual(['AUTHORIZATION_MISSING']);
    const installed = ldap({});
    expect(codes(ENABLED, { authPlugins: [] })).toEqual(['ENDPOINT_MISSING']);
    // A plugin that only borrows the id serves no LDAP sign-in.
    expect(
      codes(ENABLED, {
        authPlugins: [{ id: 'ldap', endpoints: { signInLdap: () => null } }],
      }),
    ).toEqual(['ENDPOINT_MISSING']);
    expect(
      codes(ENABLED, { authPlugins: [installed, { id: 'ldap' }] }),
    ).toEqual(['ENDPOINT_DUPLICATE']);
    expect(codes(ENABLED, { authPlugins: [installed] })).toEqual([]);
  });

  it('refuses a provider id another sign-in method of the authentication section uses', () => {
    const syncFactory = vi.fn(() => ({ clientId: 'id', clientSecret: 'x' }));
    const asyncFactory = vi.fn(async () => ({
      clientId: 'id',
      clientSecret: 'x',
    }));
    const auth = {
      emailAndPassword: { enabled: true },
      authenticators: {
        username: { type: 'username' },
        entra: { type: 'oidc', enabled: false },
        code: { type: 'social', provider: 'github' },
      },
      socialProviders: {
        google: { clientId: 'id', clientSecret: 'secret' },
        // A disabled provider keeps its accounts' links; an entry without a configuration configures nothing.
        microsoft: { enabled: false, clientId: 'id', clientSecret: 'secret' },
        // Configuration factories reserve their ids without being called.
        gitlab: syncFactory,
        discord: asyncFactory,
        github: undefined,
        apple: null,
      },
      plugins: [
        genericOAuth({
          config: [
            {
              providerId: 'corp-sso',
              clientId: 'id',
              clientSecret: 'secret',
              discoveryUrl:
                'https://sso.example.com/.well-known/openid-configuration',
            },
          ],
        }),
        { id: 'sso', options: { defaultSSO: [{ providerId: 'okta' }] } },
        ldap({}),
      ],
    };
    const inUse = otherProviderIds(auth);
    expect(Object.fromEntries(inUse)).toEqual({
      credential: 'emailAndPassword',
      entra: 'authenticators.entra',
      github: 'authenticators.code',
      google: 'socialProviders.google',
      microsoft: 'socialProviders.microsoft',
      gitlab: 'socialProviders.gitlab',
      discord: 'socialProviders.discord',
      'corp-sso': 'genericOAuth()',
      okta: 'sso()',
    });
    expect(syncFactory).not.toHaveBeenCalled();
    expect(asyncFactory).not.toHaveBeenCalled();
    for (const providerId of [
      'credential',
      'google',
      'gitlab',
      'discord',
      'corp-sso',
      'okta',
      'entra',
      'github',
    ]) {
      const error = vi.fn();
      validateLdapConfig(
        { enabled: false, providerId },
        {
          error,
          warning: vi.fn(),
          isUserProvided: () => true,
          get: (key) => (key === 'auth' ? auth : undefined),
        },
      );
      expect(error).toHaveBeenCalledWith(
        'providerId',
        expect.stringContaining(`(${inUse.get(providerId)})`),
      );
    }
    expect(
      ldapConfigIssues(ENABLED, { providerIdsInUse: inUse }).map(
        (issue) => issue.code,
      ),
    ).toEqual([]);
  });

  it('accepts clear text and unchecked certificates only with allowInsecureTransport, and warns about them and name mappings', () => {
    const error = vi.fn();
    const warning = vi.fn();
    validateLdapConfig(
      {
        ...ENABLED,
        url: 'ldap://dc.example.com',
        allowInsecureTransport: true,
        tls: { rejectUnauthorized: false },
        groups: {
          matchByName: true,
          mappings: [{ group: 'Sales', permissionSets: ['s'] }],
        },
      },
      { error, warning, isUserProvided: () => true },
    );
    expect(error).not.toHaveBeenCalled();
    expect(warning.mock.calls.map(([path]) => path as string).sort()).toEqual([
      'allowInsecureTransport',
      'groups.matchByName',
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
    [['CN=Admins,OU=Other,DC=example,DC=com'], []],
    [['CN=Sales,OU=Elsewhere,DC=example,DC=com'], []],
    [[], []],
  ])('matches only full DNs by default: %j gives %j', (groups, sets) => {
    expect(groupPermissionSets(mappings, groups).sort()).toEqual(
      [...sets].sort(),
    );
  });

  it.each([
    [['CN=Sales,OU=Elsewhere,DC=example,DC=com'], ['sales', 'crm']],
    [
      ['CN=Plant\\20A,DC=example,DC=com', 'CN=Sales,DC=x'],
      ['sales', 'crm'],
    ],
  ])('matches names with matchByName: %j gives %j', (groups, sets) => {
    expect(groupPermissionSets(mappings, groups, true).sort()).toEqual(
      [...sets].sort(),
    );
  });

  it('keeps an escaped space at the end of a configured DN and of a group the directory returns', () => {
    const config: LdapConfig = {
      ...ENABLED,
      bindDn: '  CN=svc\\ ',
      bindPassword: 'secret',
      groups: {
        mappings: [{ group: 'CN=Plant\\ ', permissionSets: ['plant'] }],
      },
    };
    expect(ldapConfigIssues(config)).toEqual([]);
    const settings = resolveLdapSettings(config);
    expect(settings.bindDn).toBe('CN=svc\\ ');
    expect(
      groupPermissionSets(settings.groups.mappings, ['CN=Plant\\20']),
    ).toEqual(['plant']);
    expect(groupPermissionSets(settings.groups.mappings, ['CN=Plant'])).toEqual(
      [],
    );
  });

  it('refuses a name that matches two of the user’s groups', () => {
    expect(() =>
      groupPermissionSets(
        mappings,
        ['CN=Sales,OU=A,DC=example,DC=com', 'CN=Sales,OU=B,DC=example,DC=com'],
        true,
      ),
    ).toThrow(AmbiguousGroupMappingError);
  });
});

describe('server URLs', () => {
  it.each([
    ['ldaps://DC1.Example.com', 'ldaps://dc1.example.com'],
    ['ldap://dc1:389/', 'ldap://dc1:389'],
    ['LDAPS://[::1]:636', 'ldaps://[::1]:636'],
  ])('rebuilds %j as %j', (url, sanitized) => {
    expect(parseLdapUrl(url)).toMatchObject({ endpoint: { url: sanitized } });
  });

  it.each([
    ['ldap://dc,other', 'host'],
    ['ldaps://dc;other', 'host'],
    ['ldaps://user:pw@dc', 'userinfo'],
    ['ldaps://dc/ou=x', 'path'],
    ['ldaps://dc?x', 'query'],
    ['ldaps://dc#x', 'fragment'],
    ['ldaps://dc:0', 'port'],
    ['https://dc', 'scheme'],
  ])('refuses %j (%s)', (url, problem) => {
    expect(parseLdapUrl(url)).toEqual({ problem });
  });
});

describe('the client certificate', () => {
  // A self-signed test certificate and keys, made once with openssl for these tests only.
  const fixture = (name: string): string =>
    path.resolve(import.meta.dirname, '../fixtures/client-certificate', name);
  const emptyFile = (): string => {
    const file = path.join(
      mkdtempSync(path.join(tmpdir(), 'ldap-empty-')),
      'empty.pem',
    );
    writeFileSync(file, '');
    return file;
  };
  const codes = (tls: LdapConfig['tls']) =>
    ldapConfigIssues({ ...ENABLED, tls }).map(
      (issue) => `${issue.path} ${issue.code}`,
    );

  it.each<[string, LdapConfig['tls'], string[]]>([
    [
      'a file pair',
      { cert: fixture('client.pem'), key: fixture('client.key') },
      [],
    ],
    [
      'PEM text',
      {
        cert: readFileSync(fixture('client.pem'), 'utf8'),
        key: readFileSync(fixture('client.key'), 'utf8'),
      },
      [],
    ],
    [
      'an encrypted key with its passphrase',
      {
        cert: fixture('client.pem'),
        key: fixture('client-encrypted.key'),
        passphrase: 'Client-Key-Passphrase-Never-Returned',
      },
      [],
    ],
    [
      'a certificate without its key',
      { cert: fixture('client.pem') },
      ['tls.key CLIENT_CERT_PAIR'],
    ],
    [
      'a key without its certificate',
      { key: fixture('client.key') },
      ['tls.cert CLIENT_CERT_PAIR'],
    ],
    [
      'a passphrase without a key',
      { passphrase: 'Client-Key-Passphrase-Never-Returned' },
      ['tls.passphrase CLIENT_PASSPHRASE_WITHOUT_KEY'],
    ],
    [
      'a missing certificate file',
      { cert: fixture('missing.pem'), key: fixture('client.key') },
      ['tls.cert CLIENT_CERT_UNREADABLE'],
    ],
    [
      'an encrypted key without its passphrase',
      { cert: fixture('client.pem'), key: fixture('client-encrypted.key') },
      ['tls.key CLIENT_KEY_UNREADABLE'],
    ],
    [
      'an encrypted key with a wrong passphrase',
      {
        cert: fixture('client.pem'),
        key: fixture('client-encrypted.key'),
        passphrase: 'wrong',
      },
      ['tls.key CLIENT_KEY_UNREADABLE'],
    ],
    [
      'a certificate followed by a block that is not one',
      {
        cert: `${readFileSync(fixture('client.pem'), 'utf8')}-----BEGIN CERTIFICATE-----\nbroken\n-----END CERTIFICATE-----\n`,
        key: fixture('client.key'),
      },
      ['tls.cert CLIENT_CERT_UNREADABLE'],
    ],
    [
      'an empty certificate file',
      { cert: emptyFile(), key: fixture('client.key') },
      ['tls.cert CLIENT_CERT_UNREADABLE'],
    ],
    [
      'an empty key file',
      { cert: fixture('client.pem'), key: emptyFile() },
      ['tls.key CLIENT_KEY_UNREADABLE'],
    ],
    [
      'the key of another certificate',
      { cert: fixture('client.pem'), key: fixture('other.key') },
      ['tls.key CLIENT_KEY_MISMATCH'],
    ],
  ])('checks %s', (_case, tls, expected) => {
    expect(codes(tls)).toEqual(expected);
  });

  it('keeps the key and its passphrase secret: never in an issue, the settings view or the public fields', async () => {
    const key = readFileSync(fixture('client-encrypted.key'), 'utf8');
    const config: LdapConfig = {
      ...ENABLED,
      tls: { cert: fixture('client.pem'), key, passphrase: 'wrong-secret' },
    };
    const issues = ldapConfigIssues(config);
    expect(issues.map((issue) => issue.code)).toEqual([
      'CLIENT_KEY_UNREADABLE',
    ]);
    const view = await new AuthLdapService({ config: () => config }).view();
    expect(view.tls).toMatchObject({ clientCertificateConfigured: true });
    const shown = JSON.stringify([issues, view]);
    expect(shown).not.toContain('PRIVATE KEY');
    expect(shown).not.toContain('wrong-secret');
    const rules = defineLdapConfig().rules;
    expect(rules?.liveMode).toBe('subscribe');
    expect(rules?.secret).toEqual(
      expect.arrayContaining(['bindPassword', 'tls.key', 'tls.passphrase']),
    );
    expect(rules?.public).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^tls\./u)]),
    );
  });

  it('checks every replaced certificate and key before using them, and recovers once they are fixed', async () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'ldap-client-'));
    const cert = path.join(directory, 'client.pem');
    const key = path.join(directory, 'client.key');
    const good = {
      cert: readFileSync(fixture('client.pem'), 'utf8'),
      key: readFileSync(fixture('client.key'), 'utf8'),
    };
    const install = (
      files: { cert: string; key: string },
      revision: number,
    ) => {
      writeFileSync(cert, files.cert);
      writeFileSync(key, files.key);
      // A distinct modification time for every revision, so a change is seen even within one clock tick.
      utimesSync(cert, revision, revision);
      utimesSync(key, revision, revision);
    };
    install(good, 1);
    const seen: string[] = [];
    const service = new AuthLdapService({
      config: () => ({ ...ENABLED, tls: { cert, key } }),
      directory: (_settings, _ca, clientCertificate) => ({
        authenticate: async () => {
          try {
            seen.push(clientCertificate?.() ? 'used' : 'none');
          } catch (error) {
            seen.push((error as { code?: string }).code ?? 'error');
          }
          throw new Error('not signing in');
        },
        probe: async () => ({ ok: true, stages: [] }),
      }),
    });
    const attempt = () =>
      service
        .authenticate(service.settings(), 'alice', 'x')
        .catch(() => undefined);
    await attempt();
    for (const [files, revision] of [
      [{ ...good, cert: '' }, 2],
      [{ ...good, key: '' }, 3],
      [
        {
          ...good,
          cert: `${good.cert}-----BEGIN CERTIFICATE-----\nbroken\n-----END CERTIFICATE-----\n`,
        },
        4,
      ],
      [{ ...good, key: readFileSync(fixture('other.key'), 'utf8') }, 5],
      [good, 6],
    ] as const) {
      install(files, revision);
      await attempt();
    }
    expect(seen).toEqual([
      'used',
      'CLIENT_CERT_UNREADABLE',
      'CLIENT_KEY_UNREADABLE',
      'CLIENT_CERT_UNREADABLE',
      'CLIENT_KEY_MISMATCH',
      'used',
    ]);
  });
});

describe('the CA certificates', () => {
  it('reads a replaced CA file again without a configuration change', async () => {
    const file = path.join(
      mkdtempSync(path.join(tmpdir(), 'ldap-ca-')),
      'ca.pem',
    );
    writeFileSync(file, '-----BEGIN CERTIFICATE-----\nfirst\n');
    const seen: (string | undefined)[] = [];
    const service = new AuthLdapService({
      config: () => ({ ...ENABLED, tls: { ca: file } }),
      directory: (_settings, certificateAuthority) => ({
        authenticate: async () => {
          seen.push(certificateAuthority(), certificateAuthority());
          throw new Error('not signing in');
        },
        probe: async () => ({ ok: true, stages: [] }),
      }),
    });
    const settings = service.settings();
    await service.authenticate(settings, 'alice', 'x').catch(() => undefined);
    writeFileSync(file, '-----BEGIN CERTIFICATE-----\nthe replacement\n');
    await service.authenticate(settings, 'alice', 'x').catch(() => undefined);
    expect(seen.map((pem) => pem?.split('\n')[1])).toEqual([
      'first',
      'first',
      'the replacement',
      'the replacement',
    ]);
  });
});

describe('the connection test', () => {
  it('lists the user’s groups with the permission sets each would give', async () => {
    const service = new AuthLdapService({
      config: () => ({
        ...ENABLED,
        groups: {
          mappings: [
            {
              group: 'CN=Admins,OU=Groups,DC=example,DC=com',
              permissionSets: ['admin'],
            },
          ],
        },
      }),
      authorization: () =>
        ({
          permissionSets: { get: async (key: string) => ({ key, grants: [] }) },
        }) as never,
      directory: () => ({
        authenticate: () => Promise.reject(new Error('not signing in')),
        probe: async () => ({
          ok: true,
          url: 'ldaps://dc.example.com',
          stages: [],
          groups: [
            'cn=admins,ou=groups,dc=example,dc=com',
            'CN=Staff,OU=Groups,DC=example,DC=com',
          ],
        }),
      }),
    });
    expect((await service.testConnection('alice')).groups).toEqual([
      {
        dn: 'cn=admins,ou=groups,dc=example,dc=com',
        permissionSets: ['admin'],
      },
      { dn: 'CN=Staff,OU=Groups,DC=example,DC=com', permissionSets: [] },
    ]);
  });
  it('limits connection tests per person across every instance that shares the counter', async () => {
    const counts = new Map<string, number>();
    const shared = async (key: string) => {
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return counts.get(key)!;
    };
    const instance = () =>
      new AuthLdapService({
        config: () => ENABLED,
        connectionTestsPerMinute: 2,
        countConnectionTest: shared,
      });
    const [first, second] = [instance(), instance()];
    await first.admitConnectionTest('alice');
    await second.admitConnectionTest('alice');
    await expect(first.admitConnectionTest('alice')).rejects.toBeInstanceOf(
      ConnectionTestLimitError,
    );
    await second.admitConnectionTest('bob');
    // Without a shared counter, each instance counts on its own.
    const alone = new AuthLdapService({
      config: () => ENABLED,
      connectionTestsPerMinute: 1,
    });
    await alone.admitConnectionTest('alice');
    await expect(alone.admitConnectionTest('alice')).rejects.toMatchObject({
      retryAfter: 60,
    });
  });

  it('counts connection tests in a fixed minute that starts with the first one', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-11-25T17:00:00.000Z'));
      const service = new AuthLdapService({
        config: () => ENABLED,
        connectionTestsPerMinute: 2,
      });
      await service.admitConnectionTest('alice');
      vi.setSystemTime(new Date('2026-11-25T17:00:59.999Z'));
      await service.admitConnectionTest('alice');
      await expect(service.admitConnectionTest('alice')).rejects.toMatchObject({
        retryAfter: 60,
      });
      vi.setSystemTime(new Date('2026-11-25T17:01:00.000Z'));
      await service.admitConnectionTest('alice');
    } finally {
      vi.useRealTimers();
    }
  });

  it('fails when a mapping by name matches two of the user’s groups, as sign-in would', async () => {
    const service = new AuthLdapService({
      config: () => ({
        ...ENABLED,
        groups: {
          matchByName: true,
          mappings: [{ group: 'Sales', permissionSets: ['sales'] }],
        },
      }),
      authorization: () =>
        ({
          permissionSets: { get: async (key: string) => ({ key, grants: [] }) },
        }) as never,
      directory: () => ({
        authenticate: () => Promise.reject(new Error('not signing in')),
        probe: async () => ({
          ok: true,
          url: 'ldaps://dc.example.com',
          stages: [],
          groups: [
            'CN=Sales,OU=Groups,DC=example,DC=com',
            'CN=Sales,OU=Partners,DC=example,DC=com',
          ],
        }),
      }),
    });
    const result = await service.testConnection('alice');
    expect(result.ok).toBe(false);
    expect(result.stages).toEqual([
      expect.objectContaining({
        stage: 'groups',
        status: 'failed',
        code: 'GROUPS_MAPPING_AMBIGUOUS',
        params: { group: 'Sales' },
      }),
    ]);
    expect(result.groups?.map((group) => group.permissionSets)).toEqual([
      ['sales'],
      ['sales'],
    ]);
  });
});

describe('the method name', () => {
  it.each<[string, LdapConfig, boolean]>([
    ['text', { label: 'Contoso AD' }, true],
    [
      'a locale map',
      { labels: { 'zh-CN': 'Contoso AD 登录', 'en-US': 'Contoso AD' } },
      true,
    ],
    ['an unknown locale', { labels: { 'xx-YY': 'Contoso' } }, false],
    ['an empty map', { labels: {} }, false],
    ['an empty name', { labels: { 'en-US': ' ' } }, false],
    ['a map in label', { label: { 'en-US': 'Contoso' } as never }, false],
  ])('accepts %s only when valid', (_case, change, valid) => {
    expect(
      ldapConfigIssues({ ...ENABLED, ...change }).some(
        (issue) => issue.path === 'label' || issue.path === 'labels',
      ),
    ).toBe(!valid);
  });

  it('publishes each locale of labels to the browser, and resolves it with fallbacks', () => {
    expect(defineLdapConfig().rules?.public).toEqual([
      'enabled',
      'label',
      'directoryType',
      ...LDAP_LABEL_LOCALES.map((locale) => `labels.${locale}`),
    ]);
    const labels = { 'zh-CN': 'Contoso AD 登录', 'en-US': 'Contoso AD' };
    expect(ldapLabelFor(undefined, labels, 'zh-CN')).toBe('Contoso AD 登录');
    expect(ldapLabelFor(undefined, labels, 'fr-FR')).toBe('Contoso AD');
    expect(ldapLabelFor('OpenLDAP', labels, 'fr-FR')).toBe('OpenLDAP');
    // No "first configured" name: another language is never shown.
    expect(
      ldapLabelFor(
        undefined,
        { 'fr-FR': 'Annuaire Contoso', 'zh-CN': 'Contoso 目录' },
        'en-US',
      ),
    ).toBeUndefined();
    expect(ldapLabelFor(undefined, { 'pt-BR': 'Contoso' }, 'pt-PT')).toBe(
      'Contoso',
    );
    expect(
      ldapLabelFor(undefined, { 'zh-CN': 'Contoso 目录' }, 'zh-TW'),
    ).toBeUndefined();
    expect(ldapLabelFor('  ', { 'en-US': 'Contoso AD' }, 'ja-JP')).toBe(
      'Contoso AD',
    );
    expect(ldapLabelFor(undefined, undefined, 'zh-CN')).toBeUndefined();
  });
});
