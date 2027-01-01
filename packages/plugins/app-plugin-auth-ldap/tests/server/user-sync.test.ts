// LDAP as a source of user sync: what a directory becomes, how its failures are told, and the application around it.
import { UserSyncSourceError } from '@nocobase/app-plugin-user-sync/server';
import { createTestAppConfig } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { DirectoryReadError } from '../../server/directory/client.js';
import {
  AuthLdapService,
  DirectoryUnavailableError,
  ldapDirectoryFactoryToken,
  type DirectoryContents,
  type LdapDirectoryAccess,
} from '../../server/index.js';
import {
  everyoneFilter,
  isSearchFilter,
} from '../../server/user-sync/filter.js';
import { directorySnapshot } from '../../server/user-sync/snapshot.js';
import { ldapSyncSource } from '../../server/user-sync/source.js';
import {
  createLdapTestServer,
  ORIGIN,
  type LdapTestAppOptions,
} from '../helpers/app.js';
import { FakeDirectory } from '../helpers/fake-directory.js';
import { memoryStoreProvider, noSettings } from '../helpers/memory-store.js';
import { NOTHING_TO_DO, SyncClient } from '../helpers/user-sync.js';

describe('the filter for everybody', () => {
  it.each([
    [
      '(&(objectCategory=person)(objectClass=user)(|(sAMAccountName={{username}})(userPrincipalName={{username}})))',
      '(&(objectCategory=person)(objectClass=user)(|(sAMAccountName=*)(userPrincipalName=*)))',
    ],
    ['(uid={{ username }})', '(uid=*)'],
    ['(mail={{username}}@example.com)', '(mail=*@example.com)'],
    ['(cn=*{{username}}*)', '(cn=*)'],
    [
      '(&(cn=a\\28b)(!(userAccountControl:1.2.840.113556.1.4.803:=2))(uid={{username}}))',
      '(&(cn=a\\28b)(!(userAccountControl:1.2.840.113556.1.4.803:=2))(uid=*))',
    ],
  ])('is made from %s', (signIn, everybody) => {
    expect(everyoneFilter(signIn)).toBe(everybody);
    expect(isSearchFilter(everybody)).toBe(true);
  });

  it.each([
    '(uid>={{username}})',
    '(uid<={{username}})',
    '(uid~={{username}})',
    '(uid:caseExactMatch:={{username}})',
    '({{username}}=a)',
    '(&(uid={{username}})',
  ])('is not made from %s', (signIn) => {
    expect(everyoneFilter(signIn)).toBeUndefined();
  });

  it.each(['uid=*', '(uid={{username}})', '(uid=a)(uid=b)', '(&(uid=a)', ''])(
    'is not %j',
    (filter) => {
      expect(isSearchFilter(filter)).toBe(false);
    },
  );
});

describe('what a directory becomes', () => {
  const BASE = 'DC=example,DC=test';
  const snapshot = (
    contents: Partial<DirectoryContents>,
    scope: { users?: boolean; departments?: boolean; baseDn?: string } = {},
  ) =>
    directorySnapshot(
      { units: [], users: [], references: [], ...contents },
      { baseDn: BASE, users: true, departments: true, ...scope },
    );
  const unit = (dn: string, id: string | null = dn) => ({
    dn: `${dn},${BASE}`,
    ...(id ? { id } : {}),
  });
  const person = (dn: string, id: string | null = dn) => ({
    ...unit(dn, id),
    disabled: false,
  });
  const placesOf = ({ users = [] }: ReturnType<typeof snapshot>) =>
    Object.fromEntries(
      users.map(({ id, departments, primaryDepartmentId }) => [
        id,
        departments && [
          departments.map((item) => item.id),
          primaryDepartmentId,
        ],
      ]),
    );

  it('makes departments of the units below the start, passing over other containers', () => {
    const read = snapshot({
      units: [
        unit('OU=Web\\, Mobile,CN=Teams,OU=R&D', 'web'),
        unit('ou=r&d', 'rd'),
        { dn: 'dc=EXAMPLE, dc=test', id: 'start' },
      ],
      users: [
        person('CN=ada,OU=Web\\2C Mobile,CN=Teams,OU=R&D'),
        person('CN=grace,CN=Users'),
        person('CN=tim,CN=Teams,OU=R&D'),
      ],
    });
    expect(read.departments).toEqual([
      {
        id: 'web',
        name: 'Web, Mobile',
        parentId: 'rd',
        path: `OU=Web\\, Mobile,CN=Teams,OU=R&D,${BASE}`,
      },
      { id: 'rd', name: 'r&d', parentId: null, path: `ou=r&d,${BASE}` },
    ]);
    expect(placesOf(read)).toEqual({
      'CN=ada,OU=Web\\2C Mobile,CN=Teams,OU=R&D': [['web'], 'web'],
      'CN=grace,CN=Users': [[], undefined],
      'CN=tim,CN=Teams,OU=R&D': [['rd'], 'rd'],
    });
    expect(read.issues).toEqual([]);
  });

  it('does not take the start for a department, even when it is a unit', () => {
    const read = snapshot(
      {
        units: [unit('OU=Asia'), unit('OU=Sales,OU=Asia', 'sales')],
        users: [person('CN=ada,OU=Asia')],
      },
      { baseDn: `ou=asia,${BASE}` },
    );
    expect(read.departments).toMatchObject([{ id: 'sales', parentId: null }]);
    expect(placesOf(read)).toEqual({ 'CN=ada,OU=Asia': [[], undefined] });
  });

  it('leaves open where people are below a unit that was not read', () => {
    const read = snapshot({
      units: [unit('OU=Team,OU=Hidden', 'team'), unit('OU=Open', 'open')],
      users: [
        person('CN=ada,OU=Team,OU=Hidden', 'ada'),
        person('CN=grace,OU=Hidden', 'grace'),
        person('CN=tim,OU=Open', 'tim'),
      ],
    });
    expect(read.departments).toMatchObject([{ id: 'open' }]);
    expect(placesOf(read)).toEqual({
      ada: undefined,
      grace: undefined,
      tim: [['open'], 'open'],
    });
    expect(read.issues).toEqual([
      { item: 'ou=Hidden,dc=example,dc=test', code: 'UNREADABLE' },
    ]);
  });

  it('names people without an external ID, and refuses a unit without one', () => {
    expect(snapshot({ users: [person('CN=ada', null)] })).toEqual({
      users: [],
      departments: [],
      issues: [{ item: `CN=ada,${BASE}`, code: 'MISSING_ID' }],
    });
    expect(() => snapshot({ units: [unit('OU=New', null)] })).toThrow();
  });

  it('returns only what is synced', () => {
    const contents = {
      units: [unit('OU=Open')],
      users: [person('CN=ada,OU=Open')],
    };
    expect(snapshot(contents, { departments: false })).toEqual({
      users: [
        {
          id: 'CN=ada,OU=Open',
          path: `CN=ada,OU=Open,${BASE}`,
          disabled: false,
        },
      ],
      issues: [],
    });
    expect(snapshot(contents, { users: false })).not.toHaveProperty('users');
  });

  it('names the parts other servers hold, except those every Active Directory has', () => {
    const { issues } = snapshot({
      references: [
        'ldap://child.example.test/DC=child,DC=example,DC=test',
        'ldap://other.example.test/DC=child,DC=example,DC=test??sub',
        'ldap://DomainDnsZones.example.test/DC=DomainDnsZones,DC=example,DC=test',
        'ldap://ForestDnsZones.example.test/DC=ForestDnsZones,DC=example,DC=test',
        'ldap://example.test/CN=Configuration,DC=example,DC=test',
        'ldap://b.example.test/OU=R%26D%20B,DC=example,DC=test',
        'ldap://c.example.test',
      ],
    });
    expect(issues.map(({ item }) => item)).toEqual([
      'DC=child,DC=example,DC=test',
      'OU=R&D B,DC=example,DC=test',
      'ldap://c.example.test',
    ]);
  });
});

describe('the source type', () => {
  const CONNECTION = {
    directoryType: 'activeDirectory',
    url: ['ldap://dc1.test'],
    bindDn: 'CN=svc,DC=example,DC=test',
    bindPassword: 'secret',
    attributes: { id: 'objectGUID' },
  };
  const sourceOf = (access: Partial<LdapDirectoryAccess> = {}) =>
    ldapSyncSource(
      new AuthLdapService({
        config: () => undefined,
        directory: () => access as LdapDirectoryAccess,
      }),
      UserSyncSourceError,
    );
  const context = {
    options: { baseDn: 'DC=example,DC=test', userFilter: '(uid=*)' },
    includeUsers: true,
    includeDepartments: true,
    signal: new AbortController().signal,
  };
  const failing = (error: unknown) =>
    sourceOf({ readAll: () => Promise.reject(error as Error) }).read(
      CONNECTION,
      context,
    );

  it.each([',', ';'])(
    'refuses %s in a hostname for every connection mode',
    async (separator) => {
      const source = sourceOf();
      const connection = { ...CONNECTION, url: [`ldap://dc${separator}other`] };
      expect(
        source.connectionFields!.find((field) => field.path === 'url')!
          .validate!(connection.url),
      ).toBeTruthy();
      expect(() => source.authenticator!.toConnection(connection)).toThrow();
      await expect(
        source.test!(connection, context.signal),
      ).rejects.toMatchObject({ code: 'CONFIG_INVALID' });
      await expect(source.read(connection, context)).rejects.toMatchObject({
        code: 'CONFIG_INVALID',
      });
    },
  );

  it('takes the connection and the account policy of an authenticator, also of one that is off', () => {
    const { authenticator, defaultOptions } = sourceOf();
    const entry = {
      ...CONNECTION,
      enabled: false,
      label: 'Head office',
      tls: { ca: '-----BEGIN CERTIFICATE-----' },
      timeout: 4_000,
      userSearch: { base: 'OU=Staff,DC=example,DC=test' },
      users: {
        syncName: false,
        syncEmail: true,
        defaultPermissionSets: ['member'],
      },
      groups: { mode: 'none' },
    };
    const connection = authenticator!.toConnection(entry);
    expect(connection).toEqual({
      ...CONNECTION,
      tls: entry.tls,
      timeout: 4_000,
      userSearch: entry.userSearch,
    });
    expect(authenticator!.accountPolicy!(entry)).toEqual({
      updateName: false,
      updateEmail: true,
      permissionSets: ['member'],
    });
    expect(defaultOptions!(connection)).toEqual({
      baseDn: 'OU=Staff,DC=example,DC=test',
      userFilter: expect.stringContaining('(sAMAccountName=*)'),
    });
  });

  it('refuses an authenticator that cannot reach a directory, but not one without a search base', () => {
    const { toConnection } = sourceOf().authenticator!;
    expect(() => toConnection(CONNECTION)).not.toThrow();
    expect(() => toConnection({ ...CONNECTION, url: [] })).toThrow(
      expect.objectContaining({
        code: 'CONFIG_INVALID',
        text: expect.objectContaining({
          key: 'syncErrors.authenticatorInvalid',
        }),
      }),
    );
  });

  it('has the filter of the directory type while the connection is still being filled in', () => {
    const { defaultOptions } = sourceOf();
    expect(defaultOptions!({ directoryType: 'openldap' })).toEqual({
      userFilter: '(&(objectClass=inetOrgPerson)(uid=*))',
    });
    expect(
      defaultOptions!({ userSearch: { filter: '(uid>={{username}})' } }),
    ).toEqual({});
  });

  it('reads with the limits of a sync, over StartTLS', async () => {
    const directory = new FakeDirectory();
    const source = ldapSyncSource(
      new AuthLdapService({
        config: () => undefined,
        directory: directory.factory,
      }),
      UserSyncSourceError,
    );
    await source.read(CONNECTION, { ...context, includeUsers: false });
    expect(directory.calls).toMatchObject([
      { startTls: true, bindPassword: 'secret' },
    ]);
    expect(directory.reads).toMatchObject([
      {
        baseDn: 'DC=example,DC=test',
        units: true,
        limits: { users: 10_000, units: 2_501 },
      },
    ]);
    expect(directory.reads[0]).not.toHaveProperty('userFilter');
  });

  it.each([
    [
      new DirectoryReadError('base-missing'),
      'CONFIG_INVALID',
      'baseDnNotFound',
    ],
    [new DirectoryReadError('access-denied'), 'ACCESS_DENIED', 'accessDenied'],
    [new DirectoryReadError('server-limit'), 'INCOMPLETE', 'serverLimit'],
    [new DirectoryReadError('interrupted'), 'INCOMPLETE', 'interrupted'],
    [new DirectoryReadError('too-many-users'), 'INCOMPLETE', 'tooManyUsers'],
  ])('tells %s', async (error, code, text) => {
    await expect(failing(error)).rejects.toMatchObject({
      name: 'UserSyncSourceError',
      code,
      text: { key: `syncErrors.${text}` },
    });
  });

  it.each([
    ['connect', 'CONNECTION_REFUSED', 'UNREACHABLE', 'diagnostics'],
    ['tls', 'TLS_FAILED', 'UNREACHABLE', 'diagnostics'],
    ['bind', 'SERVICE_BIND_REFUSED', 'ACCESS_DENIED', 'testFailures'],
    ['config', 'CA_UNREADABLE', 'CONFIG_INVALID', 'diagnostics'],
  ] as const)(
    'tells a %s failure the same way when reading and testing',
    async (stage, failure, code, group) => {
      const expected = { code, text: { key: `${group}.${failure}` } };
      await expect(
        failing(new DirectoryUnavailableError(stage, failure)),
      ).rejects.toMatchObject(expected);
      await expect(
        sourceOf({
          probe: () =>
            Promise.resolve({
              ok: false,
              stages: [
                {
                  stage,
                  status: 'failed',
                  code: failure,
                  params: {},
                  message: 'the text for the log',
                },
              ],
            }),
        }).test!(CONNECTION, context.signal),
      ).rejects.toMatchObject(expected);
    },
  );

  it('needs a start and, for users, a filter', async () => {
    const read = (change: object) =>
      sourceOf().read(CONNECTION, { ...context, ...change });
    await expect(read({ options: {} })).rejects.toMatchObject({
      text: { key: 'syncErrors.baseDnMissing' },
    });
    await expect(
      read({ options: { baseDn: 'DC=example,DC=test' } }),
    ).rejects.toMatchObject({ text: { key: 'syncErrors.userFilterMissing' } });
  });
});

describe('an application with LDAP sources', () => {
  const id = (last: number) =>
    `00000000-0000-4000-8000-${String(last).padStart(12, '0')}`;
  const AUTHENTICATOR = {
    type: 'ldap',
    label: 'Head office',
    directoryType: 'activeDirectory',
    url: ['ldaps://dc1.test'],
    bindDn: 'CN=svc,DC=example,DC=test',
    bindPassword: 'service-secret',
    userSearch: { base: 'DC=example,DC=test' },
    attributes: { id: 'objectGUID' },
  };

  it('keeps its sources and people while plugins come and go', async () => {
    const directory = new FakeDirectory();
    directory.contents = {
      units: [{ dn: 'OU=Sales,DC=example,DC=test', id: id(1) }],
      users: [
        {
          dn: 'CN=ada,OU=Sales,DC=example,DC=test',
          id: id(2),
          username: 'ada',
          name: 'Ada',
          email: 'ada@example.test',
          disabled: false,
        },
      ],
      references: [],
    };
    directory.add({
      dn: 'CN=ada,OU=Sales,DC=example,DC=test',
      id: id(2),
      username: 'ada',
      name: 'Ada',
      email: 'ada@example.test',
      groups: [],
      password: 'ada-password',
    });
    const saved = noSettings();
    const config = await createTestAppConfig({});
    let restarts = 0;
    /** The application as it is after a restart with other plugins. */
    const running = async (
      options: LdapTestAppOptions,
      work: (
        sync: SyncClient,
        app: { signInAda: () => Promise<Response> },
      ) => Promise<void>,
      authenticator: object = {},
    ) => {
      const server = await createLdapTestServer(
        (application) => {
          application.container.instance(
            ldapDirectoryFactoryToken,
            directory.factory,
          );
          application.addServiceProvider(memoryStoreProvider(saved));
          application.config.mergeDefaults({
            auth: {
              authenticators: {
                corp: { ...AUTHENTICATOR, ...authenticator },
              },
            },
          });
        },
        { authPlugins: () => [], workerId: (restarts += 1), ...options },
      )({
        viteDevUrl: false,
        configPath: config.path,
        env: { APP_STORAGE_DIR: `${config.directory}/storage` },
      });
      try {
        const app = {
          application: server.application,
          publicBasePath: server.application.publicBasePath,
          fetch: (request: Request) => server.fetch(request),
        };
        await work(await SyncClient.signIn(app), {
          signInAda: async () =>
            server.fetch(
              new Request(
                `${ORIGIN}${app.publicBasePath}/api/auth/sign-in/ldap/corp`,
                {
                  method: 'POST',
                  headers: {
                    origin: ORIGIN,
                    'content-type': 'application/json',
                  },
                  body: JSON.stringify({
                    username: 'ada',
                    password: 'ada-password',
                  }),
                },
              ),
            ),
        });
      } finally {
        await server.close();
      }
    };
    const typesOf = async (sync: SyncClient) =>
      (await sync.send('GET', '/userSync/sourceTypes')).body.data.map(
        ({ type }: { type: string }) => type,
      );
    const problemsOf = async (sync: SyncClient) =>
      Object.fromEntries(
        (await sync.send('GET', '/userSync/sources')).body.data.map(
          (item: { name: string; problems: string[] }) => [
            item.name,
            item.problems,
          ],
        ),
      );

    try {
      // LDAP alone signs people in.
      let adaId = '';
      await running({}, async (sync, { signInAda }) => {
        const response = await signInAda();
        expect(response.status).toBe(200);
        adaId = ((await response.json()) as { user: { id: string } }).user.id;
        expect((await sync.send('GET', '/userSync/sources')).status).toBe(404);
      });

      let ldapSource = { id: '' };
      await running({ userSync: 'withHr' }, async (sync) => {
        expect(await typesOf(sync)).toEqual(['ldap', 'hr']);
        ldapSource = await sync.addSource('Head office', {
          authenticator: 'corp',
          options: await sync.defaults('corp'),
        });
        const settings = await sync.send(
          'GET',
          '/authentication/settings/authenticators',
        );
        expect(
          settings.body.data.find(
            (item: { name: string }) => item.name === 'corp',
          ),
        ).toMatchObject({
          values: { userSearch: { base: AUTHENTICATOR.userSearch.base } },
          secrets: { bindPassword: true },
          usedBy: [],
        });
        expect(settings.text).not.toContain(AUTHENTICATOR.bindPassword);
        await sync.addSource('HR', {
          sourceType: 'hr',
          connectionMode: 'standalone',
          connection: { baseUrl: 'http://127.0.0.1:9', apiKey: 'key' },
        });
        // Whoever signed in before is the same person, without being asked about.
        expect(await sync.sync(ldapSource)).toMatchObject({
          result: 'success',
          departments: { Sales: { result: 'create' } },
        });
        expect(await sync.departmentsOf(adaId)).toEqual(['*Sales']);
        expect(await sync.select('user', { username: 'ada' })).toHaveLength(1);
      });

      // Without the HR plugin only its source has a problem.
      await running({ userSync: true }, async (sync) => {
        expect(await typesOf(sync)).toEqual(['ldap']);
        expect(await problemsOf(sync)).toEqual({
          'Head office': [],
          HR: ['pluginDisabled'],
        });
        expect(await sync.sync(ldapSource)).toMatchObject(NOTHING_TO_DO);
      });

      // Without the LDAP plugin everything stays to be seen, and nothing can be started.
      await running(
        { userSync: true, withoutLdapServerPlugin: true },
        async (sync) => {
          expect(await problemsOf(sync)).toMatchObject({
            'Head office': ['pluginDisabled'],
          });
          expect(await sync.start(ldapSource.id)).toMatchObject({
            status: 400,
          });
        },
      );

      // An authenticator that is off only stops signing in.
      await running(
        { userSync: true },
        async (sync, { signInAda }) => {
          expect((await signInAda()).status).not.toBe(200);
          expect(await problemsOf(sync)).toMatchObject({ 'Head office': [] });
          expect(await sync.sync(ldapSource)).toMatchObject(NOTHING_TO_DO);
          expect(await sync.select('user', { username: 'ada' })).toHaveLength(
            1,
          );
        },
        { enabled: false },
      );
    } finally {
      await config.dispose();
    }
  }, 120_000);
});
