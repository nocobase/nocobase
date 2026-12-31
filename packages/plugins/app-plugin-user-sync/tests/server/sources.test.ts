import { randomUUID } from 'node:crypto';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import type { SourceDetail, SourceInput } from '../../shared/contracts.js';
import {
  userSyncSourceTypesToken,
  type UserSyncSourceTypeRegistry,
} from '../../server/index.js';
import { SourceCatalog } from '../../server/sources/catalog.js';
import { migrateSourceSettings } from '../../server/sources/service.js';
import { directory, hr, memoryStore, received, userSyncServer } from './app.js';

type Admin = Awaited<ReturnType<typeof signIn>>;
interface Answer {
  readonly status: number;
  readonly body: any;
}

const store = memoryStore();
let testApp: TestApp;
let admin: Admin;
let types: UserSyncSourceTypeRegistry;
/** Removes the HR type, as restarting the application without its plugin does. */
let disableHr: () => void;

const send = async (
  method: string,
  path: string,
  json?: unknown,
  headers: Record<string, string> = {},
): Promise<Answer> => {
  const response = await admin.fetch(`/userSync${path}`, {
    method,
    headers: {
      origin: 'http://localhost',
      ...(json === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    ...(json === undefined ? {} : { body: JSON.stringify(json) }),
  });
  const body = await response.text();
  return { status: response.status, body: body ? JSON.parse(body) : undefined };
};

const people = {
  enabled: true,
  linkByUsername: true,
  linkByEmail: true,
  createAccounts: true,
};
const noDepartments = {
  enabled: false,
  parentId: null,
  createDepartment: false,
  departmentName: null,
};
const hrSource = (change: Partial<SourceInput> = {}): SourceInput => ({
  name: `HR ${randomUUID().slice(0, 8)}`,
  sourceType: 'hr',
  connectionMode: 'standalone',
  connection: { baseUrl: 'https://hr.example.com', apiKey: 'right-key' },
  users: people,
  departments: noDepartments,
  ...change,
});
const adSource = (change: Partial<SourceInput> = {}): SourceInput => ({
  name: `AD ${randomUUID().slice(0, 8)}`,
  sourceType: 'directory',
  connectionMode: 'authenticator',
  authenticator: 'corp',
  options: { baseDn: 'dc=example' },
  users: people,
  departments: noDepartments,
  ...change,
});
const ownDirectory = (change: Partial<SourceInput> = {}): SourceInput => ({
  ...adSource(),
  connectionMode: 'standalone',
  authenticator: null,
  connection: {
    urls: ['ldaps://one.example.com', 'ldaps://two.example.com'],
    bind: { password: 'secret' },
    idAttribute: 'objectGUID',
  },
  ...change,
});
const add = async (input: SourceInput): Promise<SourceDetail> => {
  const { status, body } = await send('POST', '/sources', input);
  expect({ status, body }).toMatchObject({ status: 201 });
  return body.data;
};
const change = (source: SourceDetail, json: object) =>
  send('PATCH', `/sources/${source.id}`, { version: source.version, ...json });
const read = async (id: string): Promise<SourceDetail> =>
  (await send('GET', `/sources/${id}`)).body.data;
const listed = async (id: string) =>
  (await send('GET', '/sources?pageSize=100')).body.data.find(
    (item: { id: string }) => item.id === id,
  );
const configure = async (
  changes: Parameters<NonNullable<typeof testApp.application.config.update>>[0],
) => {
  const { config } = testApp.application;
  await config.update!(changes, {
    expectedRevision: config.revisions!().store,
  });
};

/** A sync as a later step will leave it behind. */
const addRun = async (
  sourceId: string,
  values: Record<string, unknown> = {},
): Promise<string> => {
  const id = randomUUID();
  const at = new Date('2026-12-01T08:00:00.000Z');
  await testApp.connection.query
    .insertInto('userSyncRuns')
    .values({
      id,
      sourceId,
      sourceName: 'Company AD',
      status: 'finished',
      result: 'success',
      actorId: 'admin',
      actorName: 'Admin',
      settings: JSON.stringify({}),
      createdCount: 1,
      startedAt: at,
      updatedAt: at,
      ...values,
    })
    .execute();
  return id;
};
const addLinks = async (sourceId: string, departmentId: string) => {
  const at = new Date();
  await testApp.connection.query
    .insertInto('userSyncDepartments')
    .values({
      id: randomUUID(),
      sourceId,
      kind: 'source',
      externalId: departmentId,
      departmentId,
      lastSeenAt: at,
    })
    .execute();
  await testApp.connection.query
    .insertInto('userSyncUsers')
    .values({
      id: randomUUID(),
      sourceId,
      externalId: 'ada',
      userId: `user-${sourceId}`,
      createdBySync: true,
      linkedAt: at,
      assignmentIds: JSON.stringify([]),
      identityKey: 'key',
      sourceState: 'active',
      lastSeenAt: at,
    })
    .execute();
};
const linksOf = async (sourceId: string): Promise<number> => {
  let count = 0;
  for (const table of ['userSyncDepartments', 'userSyncUsers'])
    count += (
      await testApp.connection.query
        .selectFrom(table)
        .select('id')
        .where('sourceId', '=', sourceId)
        .execute()
    ).length;
  return count;
};
const addDepartment = async (name: string, parentId: string | null = null) => {
  const response = await admin.fetch('/departments', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify({ name, parentId }),
  });
  return ((await response.json()) as { data: { id: string } }).data.id;
};

beforeAll(async () => {
  testApp = await createTestApp({
    createServer: userSyncServer(store),
    config: {
      app: { publicOrigin: 'http://localhost' },
      auth: { secret: randomUUID() },
    },
  });
  admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  types = testApp.application.container.resolve(userSyncSourceTypesToken);
  types.register(directory);
  disableHr = types.register(hr);
}, 120_000);
afterAll(() => testApp?.close());
beforeEach(async () => {
  for (const { id } of (await send('GET', '/sources?pageSize=100')).body.data)
    await send('DELETE', `/sources/${id}`);
  await testApp.connection.query
    .deleteFrom('userSyncRuns')
    .allowAllRows()
    .execute();
  await configure([
    {
      op: 'set',
      path: 'auth.authenticators.corp',
      value: { type: 'corp', label: 'Company AD', baseDn: 'dc=corp' },
    },
  ]);
});

describe('access', () => {
  it('needs a signed-in person who may manage user sync, before anything is validated', async () => {
    for (const [method, path] of [
      ['GET', '/sources?page=0'],
      ['POST', '/sources'],
      ['GET', '/sourceTypes'],
      ['POST', '/sources/testConnection'],
      ['GET', '/parentDepartments'],
      ['GET', '/sources/one/ignoredItems'],
      ['POST', '/sources/one/restoreIgnored'],
      ['POST', '/sources/one/startSync'],
      ['GET', '/runs?page=0'],
      ['GET', '/runSources'],
      ['GET', '/runs/one'],
      ['GET', '/runs/one/review'],
      ['GET', '/runs/one/items?page=0'],
      ['POST', '/runs/one/preview'],
      ['POST', '/runs/one/confirm'],
      ['POST', '/runs/one/cancel'],
      ['POST', '/runs/one/settleInterrupted'],
    ])
      expect(
        (await testApp.request(`/userSync${path}`, { method })).status,
      ).toBe(401);
    await testApp.fetch(
      new Request('http://localhost/main/api/auth/sign-up/email', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Bob',
          email: 'bob@example.com',
          password: 'bob-password-1',
        }),
      }),
    );
    const bob = await signIn(testApp, {
      email: 'bob@example.com',
      password: 'bob-password-1',
    });
    for (const path of ['/sources?page=0', '/runs?page=0', '/runs/one']) {
      expect((await bob.fetch(`/userSync${path}`)).status).toBe(403);
    }
    for (const path of ['/sources?page=0', '/runs?page=0'])
      expect((await send('GET', path)).status).toBe(400);
  });
});

describe('adding and changing a source', () => {
  it('keeps a page override of a file connection together through migration', async () => {
    const deployed = await createTestApp({
      createServer: userSyncServer(memoryStore()),
      config: {
        app: { publicOrigin: 'http://localhost' },
        auth: { secret: randomUUID() },
        userSync: {
          sources: {
            filehr: hrSource({
              connection: {
                baseUrl: 'https://old.example.com',
                apiKey: 'old-key',
              },
            }),
          },
        },
      },
    });
    const outer = [testApp, admin] as const;
    try {
      [testApp, admin] = [
        deployed,
        await signIn(deployed, DEFAULT_ADMIN_CREDENTIALS),
      ];
      const registry = deployed.application.container.resolve(
        userSyncSourceTypesToken,
      );
      registry.register(hr);
      const connection = {
        baseUrl: 'https://new.example.com',
        apiKey: 'right-key',
      };
      const result = await change(await read('filehr'), { connection });
      expect(result.status).toBe(200);
      const catalog = new SourceCatalog(
        deployed.application.config,
        registry,
        () => undefined,
      );
      const actual = () =>
        catalog.open('filehr', catalog.configured().get('filehr')!).connection;
      expect(actual()).toEqual(connection);
      await migrateSourceSettings(deployed.application.config, registry);
      expect(actual()).toEqual(connection);
      // A previous split write may already have put the override on the wrong path.
      await configure([
        { op: 'unset', path: 'userSync.sources.filehr.connection.baseUrl' },
        {
          op: 'set',
          path: 'userSync.sources.filehr.ordinaryConnection.baseUrl',
          value: connection.baseUrl,
        },
      ]);
      await migrateSourceSettings(deployed.application.config, registry);
      expect(actual()).toEqual(connection);
      expect((await read('filehr')).connection).toEqual({
        baseUrl: connection.baseUrl,
        apiKey: { set: true },
      });
      expect(
        deployed.application.config.get(
          'userSync.sources.filehr.ordinaryConnection',
        ),
      ).toBeUndefined();
    } finally {
      [testApp, admin] = outer;
      await deployed.close();
    }
  });

  it('leaves an unreadable credential in place when moving its neighboring address', async () => {
    const source = await add(hrSource());
    const path = 'userSync.sources.' + source.id;
    const key = path + '.connection.apiKey';
    await configure([
      { op: 'unset', path: path + '.ordinaryConnection.baseUrl' },
      {
        op: 'set',
        path: path + '.connection.baseUrl',
        value: 'https://hr.example.com',
      },
    ]);
    const { config } = testApp.application;
    const original = store.read.bind(store);
    const mock = vi.spyOn(store, 'read').mockImplementation(async () => {
      const snapshot = await original();
      const entries = { ...snapshot.entries };
      delete entries[key];
      return {
        ...snapshot,
        entries,
        unsealable: [{ path: key, reason: 'keyMismatch' as const }],
      };
    });
    try {
      await config.reload();
      expect(config.get(key)).toBeUndefined();
      await migrateSourceSettings(config, types);
      expect(config.get(path + '.ordinaryConnection.baseUrl')).toBe(
        'https://hr.example.com',
      );
    } finally {
      mock.mockRestore();
      await config.reload();
    }
    expect((await store.read()).entries[key]).toBe('right-key');
  });

  it('moves writable settings even if another source is locked', async () => {
    const shared = memoryStore();
    await shared.write(
      ['locked', 'free'].flatMap((id) =>
        Object.entries({
          sourceType: 'hr',
          name: id,
          connectionMode: 'standalone',
          'connection.baseUrl': 'https://' + id + '.example.com',
        }).map(([field, value]) => ({
          op: 'set' as const,
          path: 'userSync.sources.' + id + '.' + field,
          value,
        })),
      ),
      { expectedRevision: '1' },
    );
    const isolated = await createTestApp({
      createServer: userSyncServer(shared),
      config: {
        app: { publicOrigin: 'http://localhost' },
        auth: { secret: randomUUID() },
        config: { locked: ['userSync.sources.locked'] },
      },
    });
    try {
      const { config } = isolated.application;
      const warn = vi.fn();
      await migrateSourceSettings(config, types, warn);
      expect(warn).toHaveBeenCalledWith('CONFIG_PATH_NOT_WRITABLE');
      expect(config.get('userSync.sources.locked.connection.baseUrl')).toBe(
        'https://locked.example.com',
      );
      expect(
        config.get('userSync.sources.free.ordinaryConnection.baseUrl'),
      ).toBe('https://free.example.com');
    } finally {
      await isolated.close();
    }
  });

  it('keeps a shared search base visible after loading and resaving legacy settings', async () => {
    const { config } = testApp.application;
    const source = await add(adSource({ options: { baseDn: 'dc=corp' } }));
    const path = 'userSync.sources.' + source.id;
    const visible = () => config.layers!().store;
    expect(JSON.stringify(visible())).toContain('dc=corp');
    await configure([
      { op: 'unset', path: path + '.ordinaryOptions.baseDn' },
      { op: 'set', path: path + '.options.baseDn', value: 'dc=corp' },
      { op: 'set', path: path + '.options.retired', value: 'hidden-value' },
    ]);
    expect(JSON.stringify(visible())).not.toContain('dc=corp');
    await migrateSourceSettings(config, types);
    expect(config.get(path + '.ordinaryOptions')).toEqual({
      baseDn: 'dc=corp',
    });
    expect(config.get(path + '.options')).toEqual({ retired: 'hidden-value' });
    expect(JSON.stringify(visible())).not.toContain('hidden-value');
    expect(JSON.stringify(visible())).toContain('dc=corp');
    const revision = config.revisions!().store;
    await migrateSourceSettings(config, types);
    expect(config.revisions!().store).toBe(revision);
    expect((await read(source.id)).options).toEqual({ baseDn: 'dc=corp' });
    expect((await change(source, { name: 'New' })).status).toBe(200);
    expect((await read(source.id)).options).toEqual({ baseDn: 'dc=corp' });
  });

  it('seals unknown fields while disabled and restores the declared fields when re-enabled', async () => {
    const source = await add(hrSource());
    const { config } = testApp.application;
    const path = 'userSync.sources.' + source.id;
    disableHr();
    try {
      await migrateSourceSettings(config, types);
      expect(config.get(path + '.ordinaryConnection')).toBeUndefined();
      expect(JSON.stringify(config.layers!().store)).not.toContain(
        'hr.example.com',
      );
      expect((await read(source.id)).connection).toEqual({});
    } finally {
      disableHr = types.register(hr);
    }
    await migrateSourceSettings(config, types);
    expect(config.get(path + '.ordinaryConnection')).toEqual({
      baseUrl: 'https://hr.example.com',
    });
    expect(config.get(path + '.connection')).toEqual({ apiKey: 'right-key' });
    expect((await read(source.id)).connection).toEqual(source.connection);
  });

  it('keeps a secret and only tells that it is set', async () => {
    const source = await add(hrSource());
    expect(source).toMatchObject({
      sourceTypeLabel: 'HR system',
      connection: {
        baseUrl: 'https://hr.example.com',
        apiKey: { set: true },
      },
      options: {},
      identityLocked: false,
      problems: [],
    });
    expect(source).not.toHaveProperty('confirmedRunId');
    const saved = await change(source, {
      name: 'Renamed',
      connection: { baseUrl: 'https://hr.example.com', apiKey: '' },
    });
    expect(saved).toMatchObject({
      status: 200,
      body: { data: { name: 'Renamed' } },
    });
    expect(saved.body.data.version).not.toBe(source.version);
    expect(
      await send('POST', '/sources/testConnection', {
        sourceType: 'hr',
        sourceId: source.id,
        connection: { baseUrl: 'https://hr.example.com' },
      }),
    ).toMatchObject({ status: 204 });
    expect(received.at(-1)).toEqual({
      baseUrl: 'https://hr.example.com',
      apiKey: 'right-key',
    });
    expect(JSON.stringify(await send('GET', '/sources'))).not.toContain(
      'right-key',
    );
  });

  it.each<[string, () => object, number, string, string?]>([
    ['a field of its own', () => ({ version: 'x' }), 400, 'INVALID_INPUT'],
    ['no name', () => ({ name: '  ' }), 400, 'INVALID_INPUT'],
    [
      'an unknown type',
      () => ({ sourceType: 'gone' }),
      400,
      'USER_SYNC_SOURCE_INVALID',
      'sourceType',
    ],
    [
      'a required setting left empty',
      () => ({ connection: { baseUrl: 'https://hr.example.com' } }),
      400,
      'USER_SYNC_SOURCE_INVALID',
      'connection.apiKey',
    ],
    [
      'a setting the type does not have',
      () => ({
        connection: { baseUrl: 'https://a.example', apiKey: 'k', extra: 1 },
      }),
      400,
      'USER_SYNC_SOURCE_INVALID',
      'connection.extra',
    ],
    [
      'an authenticator for a type without one',
      () => ({ connectionMode: 'authenticator', authenticator: 'corp' }),
      400,
      'USER_SYNC_SOURCE_INVALID',
      'connectionMode',
    ],
    [
      'nothing to sync',
      () => ({ users: { ...people, enabled: false } }),
      400,
      'USER_SYNC_SOURCE_INVALID',
      'users.enabled',
    ],
    [
      'neither linking nor creating accounts',
      () => ({
        users: {
          enabled: true,
          linkByUsername: false,
          linkByEmail: false,
          createAccounts: false,
        },
      }),
      400,
      'USER_SYNC_SOURCE_INVALID',
      'users.createAccounts',
    ],
    [
      'a department to create without a parent',
      () => ({
        departments: {
          enabled: true,
          parentId: null,
          createDepartment: true,
          departmentName: 'Synced',
        },
      }),
      400,
      'USER_SYNC_SOURCE_INVALID',
      'departments.parentId',
    ],
    [
      'a parent that does not exist',
      () => ({
        departments: { ...noDepartments, enabled: true, parentId: 'gone' },
      }),
      400,
      'USER_SYNC_SOURCE_INVALID',
      'departments.parentId',
    ],
  ])('refuses %s', async (_, input, status, reason, path) => {
    const answer = await send('POST', '/sources', {
      ...hrSource(),
      ...input(),
    });
    expect(answer).toMatchObject({ status, body: { error: { reason } } });
    if (path) expect(answer.body.error.metadata).toMatchObject({ path });
  });

  it('checks nothing about departments that are not synced', async () => {
    const source = await add(hrSource());
    for (const departments of [
      { parentId: 'gone', departmentName: '' },
      { parentId: null, departmentName: 'Staff/Berlin' },
    ])
      expect(
        await send(
          'POST',
          '/sources',
          hrSource({
            departments: {
              enabled: false,
              createDepartment: true,
              ...departments,
            },
          }),
        ),
      ).toMatchObject({ status: 201 });
    const off = {
      ...noDepartments,
      createDepartment: true,
      departmentName: 'Staff/Berlin',
    };
    expect(await change(source, { departments: off })).toMatchObject({
      status: 200,
      body: { data: { departments: off } },
    });
  });

  it('checks nothing about users that are not synced', async () => {
    const off = {
      enabled: false,
      linkByUsername: false,
      linkByEmail: false,
      createAccounts: false,
    };
    const departments = { ...noDepartments, enabled: true };
    for (const input of [hrSource, ownDirectory]) {
      const source = await add(input({ users: off, departments }));
      expect(source.users).toEqual(off);
      expect(
        await change(source, { users: { ...off, enabled: true } }),
      ).toMatchObject({
        status: 400,
        body: { error: { metadata: { path: 'users.createAccounts' } } },
      });
      expect(
        await change(source, { departments: noDepartments }),
      ).toMatchObject({
        status: 400,
        body: { error: { metadata: { path: 'users.enabled' } } },
      });
      expect(
        await change(source, { users: people, departments: noDepartments }),
      ).toMatchObject({ status: 200 });
    }
  });

  it('checks an option for users only while they are synced, and keeps what was entered', async () => {
    const options = { baseDn: 'dc=example', userFilter: 'broken' };
    const departments = { ...noDepartments, enabled: true };
    const refused = {
      status: 400,
      body: { error: { metadata: { path: 'options.userFilter' } } },
    };
    expect(
      await send('POST', '/sources', adSource({ options, departments })),
    ).toMatchObject(refused);
    const source = await add(
      adSource({ options, departments, users: { ...people, enabled: false } }),
    );
    expect(source.options).toEqual(options);
    expect(await change(source, { users: people })).toMatchObject(refused);
  });

  it('answers with the text of the source plugin for its own check, in the language of the request', async () => {
    const answer = await send(
      'POST',
      '/sources',
      adSource({ options: { baseDn: 'nowhere' } }),
    );
    expect(answer.body.error).toMatchObject({
      message: 'Base DN must be a DN.',
      metadata: { path: 'options.baseDn' },
    });
    const chinese = await send(
      'POST',
      '/sources',
      hrSource({ users: { ...people, enabled: false } }),
      { 'accept-language': 'zh-CN' },
    );
    expect(chinese.body.error.localizedMessage).toEqual({
      locale: 'zh-CN',
      message: '请至少打开“同步用户”或“同步部门”。',
    });
  });

  it('gives a name and an authenticator to one source only', async () => {
    await add(adSource({ name: 'Company AD' }));
    expect(
      await send('POST', '/sources', hrSource({ name: ' company ad ' })),
    ).toMatchObject({
      status: 409,
      body: { error: { reason: 'USER_SYNC_SOURCE_NAME_TAKEN' } },
    });
    expect(await send('POST', '/sources', adSource())).toMatchObject({
      status: 409,
      body: { error: { reason: 'USER_SYNC_AUTHENTICATOR_TAKEN' } },
    });
  });

  it('refuses the second of two people, and lets other settings change meanwhile', async () => {
    const source = await add(hrSource());
    store.beforeWrite = () =>
      store
        .write(
          [{ op: 'set', path: 'auth.authenticators.corp.label', value: 'New' }],
          {
            expectedRevision: testApp.application.config.revisions!().store,
          },
        )
        .then(() => undefined);
    expect((await change(source, { name: 'First' })).status).toBe(200);
    expect(await change(source, { name: 'Second' })).toMatchObject({
      status: 409,
      body: { error: { reason: 'USER_SYNC_SOURCE_CHANGED' } },
    });
    expect((await read(source.id)).name).toBe('First');
  });

  it('removes a setting that was emptied', async () => {
    const parentId = await addDepartment(`Parent ${randomUUID().slice(0, 6)}`);
    const source = await add(
      hrSource({ departments: { ...noDepartments, enabled: true, parentId } }),
    );
    const { body } = await change(source, {
      departments: { ...noDepartments, enabled: true },
    });
    expect(body.data.departments.parentId).toBeNull();
  });
});

describe('a server address that changes', () => {
  const elsewhere = {
    urls: ['ldaps://evil.example.com'],
    bind: { password: '' },
    idAttribute: 'objectGUID',
  };
  const required = {
    status: 400,
    body: {
      error: {
        reason: 'USER_SYNC_SECRET_REQUIRED',
        metadata: { fields: ['connection.bind.password'] },
      },
    },
  };

  it('needs its secret again, for a save and a test, and is not contacted before', async () => {
    const source = await add(ownDirectory());
    const contacted = received.length;
    expect(await change(source, { connection: elsewhere })).toMatchObject(
      required,
    );
    expect(
      await send('POST', '/sources/testConnection', {
        sourceType: 'directory',
        sourceId: source.id,
        connection: elsewhere,
      }),
    ).toMatchObject(required);
    expect(received).toHaveLength(contacted);
    expect((await read(source.id)).connection).toEqual(source.connection);
    expect(
      (
        await change(source, {
          connection: { ...elsewhere, bind: { password: 'again' } },
        })
      ).status,
    ).toBe(200);
  });

  it('asks for nothing when a server is only removed or moved', async () => {
    const source = await add(ownDirectory());
    const reordered = await change(source, {
      connection: {
        ...elsewhere,
        urls: ['ldaps://two.example.com', 'ldaps://one.example.com'],
      },
    });
    expect(reordered.status).toBe(200);
    expect(
      (
        await change(reordered.body.data, {
          connection: { ...elsewhere, urls: ['ldaps://two.example.com'] },
        })
      ).status,
    ).toBe(200);
  });
});

describe('testing a connection', () => {
  const test = (apiKey: string) =>
    send('POST', '/sources/testConnection', {
      sourceType: 'hr',
      connection: { baseUrl: 'https://hr.example.com', apiKey },
    });

  it('shows the reason of the source, hides an unexpected error, and stops at ten a minute', async () => {
    const answers = [await test('wrong-key'), await test('crash')];
    expect(answers[0]).toMatchObject({
      status: 400,
      body: {
        error: {
          reason: 'USER_SYNC_CONNECTION_FAILED',
          message: 'The HR system refused the key.',
          metadata: { code: 'ACCESS_DENIED' },
        },
      },
    });
    expect(answers[1]).toMatchObject({
      status: 400,
      body: { error: { metadata: { code: 'UNKNOWN' } } },
    });
    expect(JSON.stringify(answers[1])).not.toContain('boom');
    let last: Answer | undefined;
    for (let count = 0; count < 10; count += 1) last = await test('right-key');
    expect(last).toMatchObject({
      status: 429,
      body: { error: { reason: 'USER_SYNC_TEST_LIMIT' } },
    });
  });
});

describe('a source that has written data', () => {
  it('keeps its connection mode, authenticator and identity fields', async () => {
    const source = await add(ownDirectory());
    const identity = {
      connection: {
        urls: ['ldaps://one.example.com'],
        bind: { password: '' },
        idAttribute: 'entryUUID',
      },
    };
    // A sync that wrote nothing locks nothing.
    await addRun(source.id, { createdCount: 0, reminderCount: 3 });
    expect((await read(source.id)).identityLocked).toBe(false);
    await addRun(source.id, { createdCount: 0, updatedCount: 1 });
    expect((await read(source.id)).identityLocked).toBe(true);
    const locked = {
      status: 400,
      body: { error: { reason: 'USER_SYNC_SOURCE_IDENTITY_LOCKED' } },
    };
    expect(await change(source, identity)).toMatchObject(locked);
    expect(
      await change(source, {
        connectionMode: 'authenticator',
        authenticator: 'corp',
      }),
    ).toMatchObject(locked);
    expect((await change(source, { name: 'Still mine' })).status).toBe(200);
  });

  it('cannot be deleted or pointed elsewhere while it is being written, though other settings can change', async () => {
    const source = await add(ownDirectory());
    await addRun(source.id, {
      status: 'writing',
      result: null,
      activeSlot: 1,
      createdCount: 0,
      deadlineAt: new Date('2026-12-01T08:10:00.000Z'),
    });
    expect((await send('GET', '/sources')).body.meta.writing).toMatchObject({
      sourceId: source.id,
      overdue: true,
    });
    const writing = {
      status: 409,
      body: { error: { reason: 'USER_SYNC_WRITING' } },
    };
    expect(await send('DELETE', `/sources/${source.id}`)).toMatchObject(
      writing,
    );
    expect(
      await change(source, {
        connectionMode: 'authenticator',
        authenticator: 'corp',
      }),
    ).toMatchObject(writing);
    expect((await change(source, { name: 'Renamed' })).status).toBe(200);
  });

  it('leaves departments and history behind when deleted, and starts over when added again', async () => {
    const departmentId = await addDepartment(
      `Synced ${randomUUID().slice(0, 6)}`,
    );
    const source = await add(adSource());
    const other = await add(hrSource());
    const run = await addRun(source.id);
    await addLinks(source.id, departmentId);
    await addLinks(other.id, `${departmentId}-other`);
    // Left behind by a deletion that stopped half way.
    await addLinks('0123abcd', `${departmentId}-orphan`);
    expect((await send('DELETE', `/sources/${source.id}`)).status).toBe(204);
    expect(await linksOf(source.id)).toBe(0);
    expect(await linksOf('0123abcd')).toBe(0);
    expect(await linksOf(other.id)).toBe(2);
    expect(
      await testApp.connection.query
        .selectFrom('userSyncRuns')
        .select('id')
        .where('id', '=', run)
        .execute(),
    ).toHaveLength(1);
    expect((await admin.fetch(`/departments/${departmentId}`)).status).toBe(
      200,
    );
    expect(await send('GET', `/sources/${source.id}`)).toMatchObject({
      status: 404,
      body: { error: { reason: 'USER_SYNC_SOURCE_NOT_FOUND' } },
    });
    const again = await add(adSource());
    expect(again).toMatchObject({ identityLocked: false });
    expect(await listed(again.id)).toMatchObject({ lastRun: null });
  });
});

describe('problems', () => {
  it('does not mind an authenticator that is turned off', async () => {
    const source = await add(adSource());
    await configure([
      { op: 'set', path: 'auth.authenticators.corp.enabled', value: false },
    ]);
    expect(await listed(source.id)).toMatchObject({
      problems: [],
      authenticatorLabel: 'Company AD',
    });
  });

  it('reports a removed authenticator until it returns, and lets only a source without data choose another', async () => {
    const source = await add(adSource());
    await addRun(source.id);
    await configure([
      { op: 'unset', path: 'auth.authenticators.corp' },
      {
        op: 'set',
        path: 'auth.authenticators.spare',
        value: { type: 'corp', label: 'Spare AD' },
      },
    ]);
    expect(await listed(source.id)).toMatchObject({
      problems: ['authenticatorMissing'],
      authenticatorLabel: 'Company AD',
    });
    expect(await change(source, { authenticator: 'spare' })).toMatchObject({
      status: 400,
      body: { error: { reason: 'USER_SYNC_SOURCE_IDENTITY_LOCKED' } },
    });
    expect((await change(source, { name: 'Other settings' })).status).toBe(200);
    await testApp.connection.query
      .deleteFrom('userSyncRuns')
      .allowAllRows()
      .execute();
    expect(
      await change(await read(source.id), { authenticator: 'spare' }),
    ).toMatchObject({ status: 200, body: { data: { problems: [] } } });
    await configure([
      {
        op: 'set',
        path: 'auth.authenticators.corp',
        value: { type: 'corp', label: 'Company AD' },
      },
    ]);
    await change(await read(source.id), { authenticator: 'corp' });
    expect(await listed(source.id)).toMatchObject({ problems: [] });
  });

  it('marks only the sources of a plugin that is not enabled, which can still be deleted', async () => {
    const people = await add(hrSource());
    const company = await add(adSource());
    disableHr();
    try {
      expect(await listed(people.id)).toMatchObject({
        problems: ['pluginDisabled'],
        sourceTypeLabel: 'HR system',
      });
      expect(await listed(company.id)).toMatchObject({ problems: [] });
      const shown = await read(people.id);
      expect(shown.connection).toEqual({});
      expect(await change(shown, { name: 'No' })).toMatchObject({
        status: 400,
        body: { error: { metadata: { path: 'sourceType' } } },
      });
      expect((await send('DELETE', `/sources/${people.id}`)).status).toBe(204);
    } finally {
      disableHr = types.register(hr);
    }
  });

  it('reports a parent department that is gone or became the source’s own', async () => {
    const parentId = await addDepartment(`Parent ${randomUUID().slice(0, 6)}`);
    const source = await add(
      adSource({ departments: { ...noDepartments, enabled: true, parentId } }),
    );
    expect(source.problems).toEqual([]);
    await addLinks(source.id, parentId);
    expect((await read(source.id)).problems).toEqual(['parentMissing']);
    const below = await addDepartment('Below', parentId);
    expect(
      await change(source, {
        departments: { ...noDepartments, enabled: true, parentId: below },
      }),
    ).toMatchObject({
      status: 400,
      body: { error: { metadata: { path: 'departments.parentId' } } },
    });
    const { body } = await send(
      'GET',
      `/parentDepartments?sourceId=${source.id}`,
    );
    expect(body.meta.total).toBe(body.data.length);
    expect(
      body.data.filter(
        ({ disabledReason }: { disabledReason: unknown }) => disabledReason,
      ),
    ).toEqual([
      expect.objectContaining({ id: below, parentId }),
      expect.objectContaining({ id: parentId, parentId: null }),
    ]);
  });
});

describe('the list', () => {
  const names = async (query: string) =>
    (await send('GET', `/sources?${query}`)).body.data.map(
      ({ name }: { name: string }) => name,
    );

  it('pages and sorts, with sources that were never synced last', async () => {
    const [b, a, c] = [
      await add(hrSource({ name: 'Bravo' })),
      await add(hrSource({ name: 'Alpha' })),
      await add(hrSource({ name: 'Charlie' })),
    ];
    await addRun(a.id, { startedAt: new Date('2026-12-02T00:00:00.000Z') });
    await addRun(b.id, {
      startedAt: new Date('2026-12-03T00:00:00.000Z'),
      result: 'partial',
    });
    expect(c.problems).toEqual([]);
    expect(await names('')).toEqual(['Charlie', 'Alpha', 'Bravo']);
    expect(await names('orderBy=name')).toEqual(['Alpha', 'Bravo', 'Charlie']);
    expect(await names('orderBy=name%20desc&pageSize=2')).toEqual([
      'Charlie',
      'Bravo',
    ]);
    expect(await names('orderBy=name%20desc&pageSize=2&page=2')).toEqual([
      'Alpha',
    ]);
    expect(await names('orderBy=lastRunAt')).toEqual([
      'Alpha',
      'Bravo',
      'Charlie',
    ]);
    expect(await names('orderBy=lastRunAt%20desc')).toEqual([
      'Bravo',
      'Alpha',
      'Charlie',
    ]);
    expect((await send('GET', '/sources?pageSize=1')).body.meta).toMatchObject({
      total: 3,
      writing: null,
      storeWritable: true,
      hasSourceTypes: true,
    });
    expect((await listed(b.id)).lastRun).toMatchObject({ result: 'partial' });
  });
});

describe('source types', () => {
  it('offers the fields and the authenticators, and works out the defaults', async () => {
    const source = await add(adSource());
    const { body } = await send('GET', '/sourceTypes');
    expect(body.meta).toEqual({ total: 2, departmentsAvailable: true });
    const [corporate, small] = ['directory', 'hr'].map((type) =>
      body.data.find((item: { type: string }) => item.type === type),
    );
    expect(small).toMatchObject({
      type: 'hr',
      supportsAuthenticator: false,
      supportsStandalone: true,
      canTest: true,
      optionFields: [],
    });
    expect(corporate.authenticators).toContainEqual({
      name: 'corp',
      label: 'Company AD',
      enabled: true,
      usedBySourceId: source.id,
    });
    expect(
      await send('POST', '/sourceTypes/directory/previewDefaults', {
        authenticator: 'corp',
      }),
    ).toMatchObject({
      status: 200,
      body: { data: { options: { baseDn: 'dc=corp' }, secretFields: [] } },
    });
    expect(
      await send('POST', '/sourceTypes/gone/previewDefaults', {}),
    ).toMatchObject({ status: 400 });
  });

  it('works out the defaults with the saved secrets of a source of that type only', async () => {
    const keys: unknown[] = [];
    // Its secret has the path of the one the HR system saves.
    const remove = types.register({
      ...hr,
      type: 'nosy',
      defaultOptions: ({ apiKey }) => {
        keys.push(apiKey);
        return {};
      },
    });
    try {
      for (const source of [
        await add(hrSource()),
        await add(hrSource({ sourceType: 'nosy' })),
      ])
        expect(
          await send('POST', '/sourceTypes/nosy/previewDefaults', {
            connection: {},
            sourceId: source.id,
          }),
        ).toMatchObject({ status: 200 });
      expect(keys).toEqual([undefined, 'right-key']);
    } finally {
      remove();
    }
  });
});

describe('without the department plugin', () => {
  it('reports sources that sync departments, and lets them keep or give it up', async () => {
    const shared = memoryStore();
    const alone = await createTestApp({
      createServer: userSyncServer(shared, { departments: false }),
      config: {
        app: { publicOrigin: 'http://localhost' },
        auth: { secret: randomUUID() },
      },
    });
    const outer = [testApp, admin] as const;
    try {
      [testApp, admin] = [
        alone,
        await signIn(alone, DEFAULT_ADMIN_CREDENTIALS),
      ];
      alone.application.container.resolve(userSyncSourceTypesToken).register({
        ...hr,
        read: () =>
          Promise.resolve({
            users: [{ id: '1', name: 'Ada', username: 'ada' }],
            issues: [],
          }),
      });
      expect((await send('GET', '/sourceTypes')).body.meta).toMatchObject({
        departmentsAvailable: false,
      });
      expect(
        await send(
          'POST',
          '/sources',
          hrSource({ departments: { ...noDepartments, enabled: true } }),
        ),
      ).toMatchObject({
        status: 400,
        body: { error: { metadata: { path: 'departments.enabled' } } },
      });
      const source = await add(hrSource());
      // Users are synced as ever.
      const { body } = await send('POST', `/sources/${source.id}/startSync`);
      await vi.waitFor(async () =>
        expect(
          (await send('GET', `/runs/${body.data.runId}`)).body.data,
        ).toMatchObject({ phase: 'ready', syncDepartments: false }),
      );
      const path = `userSync.sources.${source.id}`;
      await configure([
        { op: 'set', path: `${path}.departments.enabled`, value: true },
      ]);
      expect((await read(source.id)).problems).toEqual(['departmentPluginOff']);
      expect(
        await send('POST', `/sources/${source.id}/startSync`),
      ).toMatchObject({
        status: 400,
        body: { error: { metadata: { problems: ['departmentPluginOff'] } } },
      });
      const kept = await change(source, { name: 'Kept' });
      expect(kept.status).toBe(200);
      await configure([
        { op: 'set', path: `${path}.users.enabled`, value: false },
      ]);
      expect((await read(source.id)).problems).toEqual([
        'departmentPluginOffOnly',
      ]);
      expect(
        await change(kept.body.data, {
          users: people,
          departments: noDepartments,
        }),
      ).toMatchObject({ status: 200, body: { data: { problems: [] } } });
    } finally {
      [testApp, admin] = outer;
      await alone.close();
    }
  }, 120_000);
});
