import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  UserSyncSourceError,
  userSyncSourceTypesToken,
  type UserSyncUser,
} from '../../server/index.js';
import { onCheckpoint, type Checkpoint } from '../../server/sync/checkpoint.js';
import type { SourceDetail } from '../../shared/contracts.js';
import type { RunItem, RunView, UserChoice } from '../../shared/runs.js';
import {
  directory,
  directoryAnswer,
  gateway,
  memoryStore,
  refuses,
  userSyncServer,
} from './app.js';

type Admin = Awaited<ReturnType<typeof signIn>>;
interface Answer {
  readonly status: number;
  readonly body: any;
}

const store = memoryStore();
let testApp: TestApp;
let admin: Admin;
/** Another administrator, in another browser. */
let eve: Admin;

const send = async (
  method: string,
  path: string,
  json?: unknown,
  who: Admin = admin,
): Promise<Answer> => {
  const response = await who.fetch(`/userSync${path}`, {
    method,
    headers: {
      origin: 'http://localhost',
      ...(json === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(json === undefined ? {} : { body: JSON.stringify(json) }),
  });
  const body = await response.text();
  return { status: response.status, body: body ? JSON.parse(body) : undefined };
};
const refusal = (status: number, reason: string, metadata?: object) => ({
  status,
  body: { error: { reason, ...(metadata ? { metadata } : {}) } },
});
const SUPERSEDED = refusal(409, 'USER_SYNC_RUN_SUPERSEDED');
const OUTDATED = refusal(409, 'USER_SYNC_PLAN_OUTDATED');
const WRITING = refusal(409, 'USER_SYNC_WRITING');

/** What the directory holds. */
const has = (
  users: readonly UserSyncUser[],
  issues: readonly { item: string; code: 'UNREADABLE' }[] = [],
): void => {
  directoryAnswer.read = () => Promise.resolve({ users, issues });
};
const person = (
  id: string,
  change: Partial<UserSyncUser> = {},
): UserSyncUser => ({
  id,
  name: `${id[0].toUpperCase()}${id.slice(1)}`,
  username: id,
  email: `${id}@example.com`,
  ...change,
});

const addSource = async (change: object = {}): Promise<SourceDetail> => {
  const { status, body } = await send('POST', '/sources', {
    name: `Source ${randomUUID().slice(0, 8)}`,
    sourceType: 'directory',
    connectionMode: 'authenticator',
    authenticator: 'corp',
    options: { baseDn: 'dc=example' },
    users: {
      enabled: true,
      linkByUsername: true,
      linkByEmail: true,
      createAccounts: true,
    },
    departments: {
      enabled: false,
      parentId: null,
      createDepartment: false,
      departmentName: null,
    },
    ...change,
  });
  expect({ status, body }).toMatchObject({ status: 201 });
  return body.data;
};
const update = async (id: string, change: object, who?: Admin) => {
  const { version } = (await send('GET', `/sources/${id}`)).body.data;
  return send('PATCH', `/sources/${id}`, { version, ...change }, who);
};
/** Saved by another process: this one only sees it once it reloads. */
const configure = async (
  entries: Readonly<Record<string, Readonly<Record<string, unknown>> | null>>,
) => {
  const { revision, entries: saved } = await store.read();
  const paths = Object.keys(entries);
  await store.write(
    [
      ...Object.keys(saved)
        .filter((path) => paths.some((parent) => path.startsWith(`${parent}.`)))
        .map((path) => ({ op: 'unset' as const, path })),
      ...Object.entries(entries).flatMap(([parent, values]) =>
        Object.entries(values ?? {}).map(([field, value]) => ({
          op: 'set' as const,
          path: `${parent}.${field}`,
          value: value as string,
        })),
      ),
    ],
    { expectedRevision: revision },
  );
};
/** The settings of the authenticator `name`. */
const authenticator = (name: string, change: object = {}) => ({
  [`auth.authenticators.${name}`]: {
    type: 'corp',
    label: `Directory ${name}`,
    baseDn: 'dc=corp',
    idAttribute: 'objectGUID',
    ...change,
  },
});

const get = async (id: string): Promise<RunView> =>
  (await send('GET', `/runs/${id}`)).body.data;
const start = async (source: { id: string }, who?: Admin): Promise<string> => {
  const { status, body } = await send(
    'POST',
    `/sources/${source.id}/startSync`,
    undefined,
    who,
  );
  expect({ status, body }).toMatchObject({ status: 202 });
  return body.data.runId;
};
/** Waits for the source to be read, and for a sync without anything to write to end. */
const read = (id: string): Promise<RunView> =>
  vi.waitFor(
    async () => {
      const run = await get(id);
      expect(run.phase).not.toBe('reading');
      if (
        run.phase === 'ready' &&
        !run.invalidReason &&
        !run.hasWrites &&
        run.reviewCount === 0
      )
        throw new Error('The sync has not ended yet.');
      return run;
    },
    { timeout: 20_000, interval: 10 },
  );
const review = async (id: string) =>
  (await send('GET', `/runs/${id}/review`)).body.data.users;
const preview = async (
  id: string,
  users: readonly UserChoice[] = [],
  who?: Admin,
) => {
  const { status, body } = await send(
    'POST',
    `/runs/${id}/preview`,
    { users },
    who,
  );
  expect({ status, body }).toMatchObject({ status: 200 });
  return body.data as { planVersion: string; hasWrites: boolean };
};
const confirm = (
  id: string,
  { planVersion }: { planVersion: string },
  who?: Admin,
) => send('POST', `/runs/${id}/confirm`, { planVersion }, who);
const finished = (id: string): Promise<RunView> =>
  vi.waitFor(
    async () => {
      const run = await get(id);
      expect(run.status).toBe('finished');
      return run;
    },
    { timeout: 20_000, interval: 10 },
  );
const itemsOf = async (
  id: string,
  query = '',
): Promise<Record<string, RunItem>> => {
  const { body } = await send('GET', `/runs/${id}/items?pageSize=100${query}`);
  return Object.fromEntries(
    body.data.map((item: RunItem) => [item.externalId, item]),
  );
};
type Choices = (
  users: readonly { position: number; externalId: string; candidates: any[] }[],
) => readonly UserChoice[];
/** A whole sync, choosing what `choose` answers for the users to review. */
const sync = async (
  source: { id: string },
  choose: Choices = () => [],
): Promise<RunView & { readonly items: Record<string, RunItem> }> => {
  const id = await start(source);
  let run = await read(id);
  if (run.status === 'draft') {
    const { status } = await confirm(
      id,
      await preview(id, choose(await review(id))),
    );
    expect([200, 202]).toContain(status);
    run = await finished(id);
  }
  return { ...run, items: await itemsOf(id) };
};
const always =
  (action: UserChoice['action']): Choices =>
  (users) =>
    users.map(({ position }) => ({ item: position, action }));

const select = <T>(table: string, where: Record<string, unknown> = {}) => {
  let query = testApp.connection.query.selectFrom(table).selectAll();
  for (const [field, value] of Object.entries(where))
    query = query.where(field, '=', value as string);
  return query.execute<T>();
};
interface UserRow {
  readonly id: string;
  readonly name: string;
  readonly username: string | null;
  readonly email: string;
}
const userOf = async (where: Record<string, unknown>) =>
  (await select<UserRow>('user', where))[0];
const linksOf = (sourceId: string) =>
  select<{
    externalId: string;
    userId: string;
    ownedUserId: string | null;
    sourceState: string;
  }>('userSyncUsers', { sourceId });
const setUser = (id: string, values: Record<string, unknown>) =>
  testApp.connection.query
    .updateTable('user')
    .set(values)
    .where('id', '=', id)
    .execute();
const addUser = (
  name: string,
  change: Record<string, unknown> = {},
): Promise<{ id: string }> => {
  const values = {
    name,
    email: `${name.toLowerCase()}@example.com`,
    username: name.toLowerCase(),
    ...change,
  };
  return testApp.connection.transaction((transaction) =>
    testApp.application.container
      .resolve(authenticationToken)
      .withTransaction(transaction, (auth) =>
        auth.betterAuth(({ internalAdapter }) =>
          internalAdapter.createUser(values as never, { method: 'admin' }),
        ),
      ),
  ) as Promise<{ id: string }>;
};

/**
 * Signs somebody in with `providerId` the way a directory sign-in does: into the account that is bound to them, or into
 * a new one with the permission sets of the authenticator, all in one transaction.
 */
const signInWith = (
  providerId: string,
  { id, name, email, username }: UserSyncUser,
  permissionSets: readonly string[] = [],
): Promise<{ userId: string; created: boolean }> =>
  testApp.connection.transaction((transaction) =>
    testApp.application.container
      .resolve(authenticationToken)
      .withTransaction(transaction, async (auth) => {
        const bound = await auth.findAccount({ providerId, accountId: id });
        if (bound) return { userId: bound.userId, created: false };
        const made = await auth.createUserWithAccount(
          { name: name!, email: email!, username: username! },
          { providerId, accountId: id },
        );
        const sets = testApp.application.container
          .resolve(authorizationToken)
          .permissionSets.withTransaction(transaction);
        for (const permissionSet of permissionSets)
          await sets.assign({
            subject: { type: 'user', id: made!.user.id },
            permissionSet,
          });
        return { userId: made!.user.id, created: true };
      }),
  );
const requireSet = async (key: string) => {
  const sets =
    testApp.application.container.resolve(authorizationToken).permissionSets;
  if (!(await sets.get(key)))
    await sets.create({ key, title: key, grants: [] });
};

/** Fails whatever comes by at `name`, as if the process ended there. */
const stopAt = (name: Checkpoint) => {
  const remove = onCheckpoint((checkpoint) => {
    if (checkpoint === name) throw new Error('stopped');
  });
  release.push(remove);
  return remove;
};
/** Stops the first one to come by at `name` until it is released. */
const holdAt = (name: Checkpoint, skip = 0) => {
  const reached = Promise.withResolvers<void>();
  const released = Promise.withResolvers<void>();
  let left = skip;
  const remove = onCheckpoint(async (checkpoint) => {
    if (checkpoint !== name || left < 0) return;
    left -= 1;
    if (left >= 0) return;
    reached.resolve();
    await released.promise;
  });
  release.push(() => {
    released.resolve();
    remove();
  });
  return { reached: reached.promise, release: () => released.resolve() };
};
const release: (() => void)[] = [];
const past = (runId: string) =>
  testApp.connection.query
    .updateTable('userSyncRuns')
    .set({ deadlineAt: new Date('2026-01-01T00:00:00.000Z') })
    .where('id', '=', runId)
    .execute();
const settle = async (runId: string): Promise<RunView> =>
  (await send('POST', `/runs/${runId}/settleInterrupted`)).body.data;

beforeAll(async () => {
  testApp = await createTestApp({
    createServer: userSyncServer(store),
    config: {
      app: { publicOrigin: 'http://localhost' },
      auth: { secret: randomUUID() },
    },
  });
  for (const type of [directory, gateway])
    testApp.application.container
      .resolve(userSyncSourceTypesToken)
      .register(type);
  admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  await testApp.fetch(
    new Request('http://localhost/main/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Eve',
        email: 'eve@admins.example.com',
        password: 'eve-password-1',
      }),
    }),
  );
  const sets =
    testApp.application.container.resolve(authorizationToken).permissionSets;
  await sets.assign({
    subject: {
      type: 'user',
      id: (await userOf({ email: 'eve@admins.example.com' })).id,
    },
    permissionSet: 'root',
  });
  eve = await signIn(testApp, {
    email: 'eve@admins.example.com',
    password: 'eve-password-1',
  });
}, 180_000);
afterAll(() => testApp?.close());

beforeEach(async () => {
  await configure({
    ...authenticator('corp'),
    ...authenticator('spare'),
    'userSync.sources': null,
  });
  await testApp.application.config.reload();
  for (const table of [
    'userSyncRunItems',
    'userSyncDecisions',
    'userSyncRuns',
    'userSyncUsers',
  ])
    await testApp.connection.query.deleteFrom(table).allowAllRows().execute();
  // Accounts of earlier tests must not match the people of the next one.
  const administrators = (await select<UserRow>('user'))
    .filter(({ email }) =>
      ['eve@admins.example.com', DEFAULT_ADMIN_CREDENTIALS.email].includes(
        email,
      ),
    )
    .map(({ id }) => id);
  for (const [table, field] of [
    ['account', 'userId'],
    ['user', 'id'],
  ])
    await testApp.connection.query
      .deleteFrom(table)
      .where(field, 'not in', administrators)
      .execute();
  has([]);
});
afterEach(() => {
  for (const done of release.splice(0)) done();
  delete refuses.createUser;
  delete refuses.linkAccount;
  delete refuses.updateUser;
  store.beforeWrite = undefined;
});

describe('a sync from start to end', () => {
  it('writes what the preview showed, and has nothing to do the second time', async () => {
    const sets =
      testApp.application.container.resolve(authorizationToken).permissionSets;
    await configure(authenticator('corp', { permissionSets: ['member'] }));
    if (!(await sets.get('member')))
      await sets.create({ key: 'member', title: 'Member', grants: [] });
    const source = await addSource();
    has([
      person('ada'),
      person('grace', { email: undefined, name: undefined }),
    ]);

    const id = await start(source);
    expect(await read(id)).toMatchObject({
      status: 'draft',
      phase: 'ready',
      usersRead: 2,
      reviewCount: 0,
      hasWrites: true,
      planVersion: null,
      actorName: expect.any(String),
    });
    const shown = await preview(id);
    const expected = await itemsOf(id, `&planVersion=${shown.planVersion}`);
    expect(expected).toMatchObject({
      ada: { result: 'create', notes: [] },
      grace: { result: 'create', notes: [{ code: 'EMAIL_MISSING' }] },
    });
    // Nothing is in the history, and nobody was created, before it is confirmed.
    expect((await send('GET', '/runs')).body.meta.total).toBe(0);
    expect(await userOf({ username: 'ada' })).toBeUndefined();

    expect(await confirm(id, shown)).toMatchObject({
      status: 202,
      body: { data: { status: 'writing' } },
    });
    expect(await finished(id)).toMatchObject({
      result: 'success',
      counts: { created: 2, errors: 0 },
    });
    expect(await itemsOf(id)).toEqual(expected);

    const ada = await userOf({ username: 'ada' });
    expect(ada).toMatchObject({ name: 'Ada', email: 'ada@example.com' });
    expect(await userOf({ username: 'grace' })).toMatchObject({
      name: 'grace',
      email: expect.stringMatching(/\.invalid$/u),
    });
    expect(await select('account', { userId: ada.id })).toEqual([
      expect.objectContaining({ providerId: 'corp', accountId: 'ada' }),
    ]);
    expect(
      (
        await sets.getEffective({ principal: { type: 'user', id: ada.id } })
      ).map(({ key }) => key),
    ).toContain('member');
    const links = await linksOf(source.id);
    expect(links).toHaveLength(2);

    // The second one ends without a preview or a question.
    const again = await sync(source);
    expect(again).toMatchObject({
      status: 'finished',
      result: 'success',
      counts: { created: 0, linked: 0, updated: 0, errors: 0 },
      items: {},
    });
    expect(await userOf({ username: 'ada' })).toMatchObject({ ...ada });
    expect(
      (await linksOf(source.id)).map(({ externalId, userId }) => [
        externalId,
        userId,
      ]),
    ).toEqual(links.map(({ externalId, userId }) => [externalId, userId]));
    expect(
      (await select<{ activeSlot: number | null }>('userSyncRuns')).map(
        ({ activeSlot }) => activeSlot,
      ),
    ).toEqual([null, null]);
    expect(
      (await send('GET', `/sources/${source.id}`)).body.data,
    ).toMatchObject({ identityLocked: true, problems: [] });
  });

  it('only marks people who were not read completely as missing after a complete read', async () => {
    const source = await addSource();
    has([person('ada'), person('grace')]);
    await sync(source);
    has([person('ada')], [{ item: 'cn=broken', code: 'UNREADABLE' }]);
    expect(await sync(source)).toMatchObject({
      complete: false,
      issues: [{ item: 'cn=broken', code: 'UNREADABLE' }],
      items: {},
    });
    has([person('ada')]);
    expect(await sync(source)).toMatchObject({
      result: 'success',
      counts: { reminders: 1 },
      items: {
        grace: { result: 'reminder', notes: [{ code: 'SOURCE_MISSING' }] },
      },
    });
  });

  it.each<[string, () => Promise<never>, string, RegExp]>([
    [
      'the text of the source',
      () =>
        Promise.reject(
          new UserSyncSourceError('UNREACHABLE', {
            ns: 'test-sources',
            key: 'down',
            defaultValue: 'The directory is down.',
          }),
        ),
      'UNREACHABLE',
      /directory is down/u,
    ],
    [
      'nothing of an unexpected error',
      () => Promise.reject(new Error('password hunter2')),
      'UNKNOWN',
      /^(?!.*hunter2)/u,
    ],
  ])(
    'shows %s when it cannot be read, and leaves no history',
    async (_, fail, code, message) => {
      const source = await addSource();
      directoryAnswer.read = fail;
      const id = await start(source);
      expect(await read(id)).toMatchObject({
        phase: 'readFailed',
        error: { code, message: expect.stringMatching(message) },
      });
      expect((await send('POST', `/runs/${id}/cancel`)).status).toBe(204);
      expect(await send('GET', `/runs/${id}`)).toMatchObject(
        refusal(404, 'USER_SYNC_RUN_NOT_FOUND'),
      );
      expect((await send('GET', '/runs')).body.data).toEqual([]);
      expect(await select('userSyncUsers')).toEqual([]);
    },
  );

  it('stops reading when it is cancelled', async () => {
    const source = await addSource();
    const aborted = Promise.withResolvers<void>();
    directoryAnswer.read = (_, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          aborted.resolve();
          reject(new Error('aborted'));
        });
      });
    const id = await start(source);
    expect((await get(id)).phase).toBe('reading');
    expect((await send('POST', `/runs/${id}/cancel`)).status).toBe(204);
    await aborted.promise;
    // Leaving the page cancels as well, and may do it again.
    expect((await send('POST', `/runs/${id}/cancel`)).status).toBe(204);
    expect(await select('userSyncRuns')).toEqual([]);
  });
});

describe('users that match an account', () => {
  it('are asked about again until something is chosen, and each choice is kept', async () => {
    const source = await addSource();
    const [ada, bob, cid] = await Promise.all(
      ['Ada', 'Bob', 'Cid'].map((name) => addUser(name)),
    );
    const people = ['ada', 'bob', 'cid'].map((id) =>
      person(id, { name: `${id} from the directory` }),
    );
    has(people);
    const first = await sync(source);
    expect(first).toMatchObject({
      result: 'success',
      counts: { ignored: 3 },
      items: {
        ada: { result: 'ignore', notes: [{ code: 'IGNORED_ONCE' }] },
      },
    });

    const second = await sync(source, (users) => {
      expect(users.map(({ externalId }) => externalId)).toEqual([
        'ada',
        'bob',
        'cid',
      ]);
      return (['link', 'create', 'ignoreAlways'] as const).map(
        (action, index) => ({ item: users[index].position, action }),
      );
    });
    expect(second.items).toMatchObject({
      ada: { result: 'link', changes: [{ field: 'account' }, {}] },
      bob: {
        result: 'create',
        notes: [{ code: 'USERNAME_EMPTY' }, { code: 'EMAIL_TAKEN' }],
      },
      cid: { result: 'ignore', notes: [{ code: 'IGNORED_ALWAYS' }] },
    });
    const byId = new Map(
      (await linksOf(source.id)).map((link) => [link.externalId, link.userId]),
    );
    expect(byId.get('ada')).toBe(ada.id);
    expect(byId.get('bob')).not.toBe(bob.id);
    expect(byId.has('cid')).toBe(false);
    expect((await userOf({ id: ada.id })).name).toBe('ada from the directory');
    expect(
      (
        await select<{
          runId: string;
          externalId: string;
          action: string;
          targetId: string | null;
        }>('userSyncDecisions', { runId: second.id })
      ).map(({ externalId, action, targetId }) => [
        externalId,
        action,
        targetId,
      ]),
    ).toEqual(
      expect.arrayContaining([
        ['ada', 'link', ada.id],
        ['bob', 'create', null],
        ['cid', 'ignoreAlways', null],
      ]),
    );

    // Renaming somebody does not ask about them again; restoring them does.
    has([...people.slice(0, 2), person('cid', { name: 'Renamed' })]);
    expect((await sync(source)).items).toMatchObject({
      cid: { result: 'ignore', notes: [{ code: 'IGNORED_ALWAYS' }] },
    });
    const ignored = `/sources/${source.id}/ignoredItems`;
    expect((await send('GET', ignored)).body).toMatchObject({
      data: [{ kind: 'user', externalId: 'cid' }],
      meta: { total: 1 },
    });
    expect(
      (await send('GET', `/sources/${source.id}`)).body.data,
    ).toMatchObject({ ignoredCount: 1 });
    expect(
      (
        await send('POST', `/sources/${source.id}/restoreIgnored`, {
          kind: 'user',
          externalIds: ['cid'],
        })
      ).status,
    ).toBe(204);
    expect((await send('GET', ignored)).body.data).toEqual([]);
    expect((await read(await start(source))).reviewCount).toBe(1);
    expect(
      await select('userSyncDecisions', {
        externalId: 'cid',
        action: 'ignoreAlways',
      }),
    ).toHaveLength(1);
    expect(cid.id).toBeTruthy();
  });

  it('refuses choices that are not offered, whatever the page sends', async () => {
    const source = await addSource();
    const ada = await addUser('Ada');
    const root = await userOf({ email: DEFAULT_ADMIN_CREDENTIALS.email });
    has([
      person('one', { email: 'ada@example.com' }),
      person('two', { email: 'ada@example.com' }),
      person('boss', { email: DEFAULT_ADMIN_CREDENTIALS.email }),
      person('new'),
    ]);
    const id = await start(source);
    await read(id);
    const users = await review(id);
    const at = (externalId: string) =>
      users.find(
        (user: { externalId: string }) => user.externalId === externalId,
      ).position as number;
    expect(users).toHaveLength(3);
    expect(users[at('boss')]).toMatchObject({
      candidates: [{ id: root.id, blocked: 'unrestricted' }],
      actions: ['create', 'ignoreOnce', 'ignoreAlways'],
    });
    const invalid = (choices: UserChoice[]) =>
      send('POST', `/runs/${id}/preview`, { users: choices });
    const link = (externalId: string, targetId?: string): UserChoice => ({
      item: at(externalId),
      action: 'link',
      ...(targetId ? { targetId } : {}),
    });
    for (const [choices, items] of [
      [
        [link('one'), link('two')],
        [at('one'), at('two')],
      ],
      [[link('boss')], [at('boss')]],
      [[link('one', root.id)], [at('one')]],
      [[link('one'), link('one')], [at('one')]],
      [[{ item: 3, action: 'ignoreAlways' }], [3]],
      [[{ item: 99, action: 'create' }], [99]],
    ] as [UserChoice[], number[]][])
      expect(await invalid(choices)).toMatchObject(
        refusal(400, 'USER_SYNC_CHOICE_INVALID', { items }),
      );
    // A refused choice changed nothing, and the right one still works.
    await confirm(
      id,
      await preview(id, [
        link('one', ada.id),
        { item: at('boss'), action: 'create' },
      ]),
    );
    await finished(id);
    expect(await itemsOf(id)).toMatchObject({
      one: { result: 'link' },
      two: { result: 'ignore' },
      boss: { result: 'create', notes: [{ code: 'EMAIL_TAKEN' }] },
    });
  });

  it('are all reviewed while no way of linking is on', async () => {
    await addUser('Ada');
    const source = await addSource({
      users: {
        enabled: true,
        linkByUsername: false,
        linkByEmail: false,
        createAccounts: true,
      },
    });
    has([person('ada')]);
    expect((await read(await start(source))).reviewCount).toBe(1);
  });
});

describe('a preview', () => {
  it('is only valid until the next one, also while it is being listed', async () => {
    const source = await addSource();
    await addUser('Ada');
    has([person('ada', { name: 'Other' }), person('grace')]);
    const id = await start(source);
    await read(id);
    const list = (version: string) =>
      send('GET', `/runs/${id}/items?planVersion=${version}`);
    expect(await send('GET', `/runs/${id}/items`)).toMatchObject(OUTDATED);
    const first = await preview(id);
    const [{ position }] = await review(id);
    const held = holdAt('items:beforeVersion');
    const listing = list(first.planVersion);
    await held.reached;
    const second = await preview(id, [{ item: position, action: 'create' }]);
    held.release();
    expect(await listing).toMatchObject(OUTDATED);
    expect(await list(first.planVersion)).toMatchObject(OUTDATED);
    expect((await list(second.planVersion)).body).toMatchObject({
      meta: { planVersion: second.planVersion, results: { create: 2 } },
    });
    expect(await confirm(id, first)).toMatchObject(OUTDATED);
    expect((await confirm(id, second)).status).toBe(202);
    expect((await finished(id)).counts.created).toBe(2);
  });

  it('can be searched and filtered', async () => {
    const source = await addSource();
    has([
      person('ada', { name: 'Ada 100%' }),
      person('grace', { email: undefined }),
      person('linus'),
    ]);
    const id = await start(source);
    await read(id);
    const { planVersion } = await preview(id);
    const found = async (query: string) =>
      Object.keys(await itemsOf(id, `&planVersion=${planVersion}&${query}`));
    expect(await found('q=GRACE')).toEqual(['grace']);
    expect(await found('q=0%25')).toEqual(['ada']);
    expect(await found('q=a_a')).toEqual([]);
    expect(await found('note=EMAIL_MISSING')).toEqual(['grace']);
    expect(await found('result=update,link')).toEqual([]);
  });
});

describe('accounts that change', () => {
  it('get the name of the source back, and keep everything else', async () => {
    const source = await addSource();
    has([person('ada')]);
    await sync(source);
    const { id } = await userOf({ username: 'ada' });
    const sets =
      testApp.application.container.resolve(authorizationToken).permissionSets;
    if (!(await sets.get('local')))
      await sets.create({ key: 'local', title: 'Local', grants: [] });
    await sets.assign({
      subject: { type: 'user', id },
      permissionSet: 'local',
    });
    await setUser(id, { name: 'Changed here', email: 'here@example.com' });
    expect((await sync(source)).items).toMatchObject({
      ada: {
        result: 'update',
        changes: [{ field: 'name', from: 'Changed here', to: 'Ada' }],
      },
    });
    expect(await userOf({ id })).toMatchObject({
      name: 'Ada',
      email: 'here@example.com',
    });
    expect(
      (await sets.getEffective({ principal: { type: 'user', id } })).map(
        ({ key }) => key,
      ),
    ).toContain('local');
  });

  it('are not created again once deleted', async () => {
    const source = await addSource();
    has([person('ada')]);
    await sync(source);
    const { id } = await userOf({ username: 'ada' });
    await setUser(id, { deletedAt: new Date() });
    const count = (await select('user')).length;
    for (let round = 0; round < 2; round += 1)
      expect((await sync(source)).items).toMatchObject({
        ada: { result: 'reminder', notes: [{ code: 'LOCAL_DELETED' }] },
      });
    expect(await select('user')).toHaveLength(count);
  });

  it('are only bound while disabled, and updated once enabled', async () => {
    const source = await addSource();
    const { id } = await addUser('Ada', { name: 'Old name' });
    await setUser(id, { disabledAt: new Date() });
    has([person('ada')]);
    expect((await sync(source, always('link'))).items).toMatchObject({
      ada: { result: 'link', notes: [{ code: 'LINKED_DISABLED' }] },
    });
    expect((await userOf({ id })).name).toBe('Old name');
    expect(await select('account', { userId: id })).toHaveLength(1);
    await setUser(id, { disabledAt: null });
    expect((await sync(source)).items).toMatchObject({
      ada: { result: 'update' },
    });
    expect((await userOf({ id })).name).toBe('Ada');
  });

  it('are left alone when they no longer are what was reviewed', async () => {
    const source = await addSource();
    const names = ['Ada', 'Bob', 'Cid', 'Dan'];
    const [ada, bob, cid, dan] = await Promise.all(
      names.map((name) => addUser(name)),
    );
    has(names.map((name) => person(name.toLowerCase())));
    const id = await start(source);
    await read(id);
    const shown = await preview(id);
    // Someone else gets the username and email, the name changes, and somebody is bound to another person.
    await setUser(ada.id, { username: 'former', email: 'former@example.com' });
    const next = await addUser('Ada');
    await setUser(bob.id, { name: 'Robert' });
    await testApp.connection.transaction((transaction) =>
      testApp.application.container
        .resolve(authenticationToken)
        .withTransaction(transaction, (auth) =>
          auth.linkAccount({
            providerId: 'corp',
            accountId: 'someone',
            userId: cid.id,
          }),
        ),
    );
    await confirm(id, shown);
    expect(await finished(id)).toMatchObject({
      result: 'partial',
      counts: { linked: 1, errors: 3 },
    });
    const changed = {
      result: 'error',
      notes: [{ code: 'CHANGED_SINCE_REVIEW' }],
      changes: [],
    };
    expect(await itemsOf(id)).toMatchObject({
      ada: changed,
      bob: changed,
      cid: changed,
      dan: { result: 'link' },
    });
    expect((await linksOf(source.id)).map(({ userId }) => userId)).toEqual([
      dan.id,
    ]);
    expect(await select('account', { userId: next.id })).toEqual([]);
  });

  it('leave nothing half done when the application refuses a step', async () => {
    const source = await addSource();
    has([person('grace')]);
    await sync(source);
    const ada = await addUser('Ada');
    const grace = await userOf({ username: 'grace' });
    has([person('ada'), person('grace', { name: 'Grace H' }), person('new')]);
    const users = (await select('user')).length;
    Object.assign(refuses, {
      createUser: true,
      linkAccount: true,
      updateUser: true,
    });
    const run = await sync(source);
    const failed = { result: 'error', notes: [{ code: 'WRITE_FAILED' }] };
    expect(run).toMatchObject({
      result: 'failed',
      counts: { created: 0, linked: 0, updated: 0, errors: 3 },
      items: { ada: failed, grace: failed, new: failed },
    });
    expect(await select('user')).toHaveLength(users);
    expect(await select('account', { userId: ada.id })).toEqual([]);
    expect((await userOf({ id: grace.id })).name).toBe('Grace');
    expect(await linksOf(source.id)).toHaveLength(1);
  });

  it.each(['signing in', 'the sync'])(
    'are created once, with one assignment, when %s is first',
    async (first) => {
      await requireSet('staff');
      await configure(authenticator('corp', { permissionSets: ['staff'] }));
      const source = await addSource();
      const ada = person('ada');
      has([ada]);
      const id = await start(source);
      await read(id);
      const shown = await preview(id);
      let signedIn: { userId: string; created: boolean };
      if (first === 'the sync') {
        await confirm(id, shown);
        expect(await finished(id)).toMatchObject({
          result: 'success',
          counts: { created: 1 },
        });
        signedIn = await signInWith('corp', ada, ['staff']);
        expect(signedIn.created).toBe(false);
      } else {
        const held = holdAt('write:beforeUser');
        await confirm(id, shown);
        await held.reached;
        signedIn = await signInWith('corp', ada, ['staff']);
        held.release();
        expect(await finished(id)).toMatchObject({ result: 'failed' });
        expect(await itemsOf(id)).toMatchObject({
          ada: { notes: [{ code: 'CHANGED_SINCE_REVIEW' }] },
        });
      }
      const { userId } = signedIn;
      expect(await select('user', { username: 'ada' })).toMatchObject([
        { id: userId },
      ]);
      expect(await select('account', { accountId: 'ada' })).toMatchObject([
        { userId, providerId: 'corp' },
      ]);
      expect(
        await select('authorizationPermissionSetAssignments', {
          subjectId: userId,
          permissionSetKey: 'staff',
        }),
      ).toHaveLength(1);
      // The next sync recognizes them by what is bound.
      expect(await sync(source)).toMatchObject({
        result: 'success',
        items: {},
      });
      expect(await linksOf(source.id)).toMatchObject([{ userId }]);
    },
  );

  it('need the permission sets of new accounts', async () => {
    const source = await addSource();
    await configure(authenticator('corp', { permissionSets: ['gone'] }));
    has([person('ada')]);
    expect((await sync(source)).items).toMatchObject({
      ada: { result: 'error', notes: [{ code: 'PERMISSION_SET_MISSING' }] },
    });
    expect(await userOf({ username: 'ada' })).toBeUndefined();
  });
});

describe('a sync that is interrupted', () => {
  // A transaction that is held keeps SQLite from writing anything else, so there it is held right before.
  const place: Checkpoint =
    (process.env.NOCOBASE_TEST_DB_DIALECT ?? 'sqlite') === 'sqlite'
      ? 'write:beforeUser'
      : 'write:beforeCommit';

  it.each<[string, Checkpoint, number, number]>([
    ['after the first user', place, 1, 1],
    ['before the first user', 'write:beforeUser', 0, 0],
  ])(
    'keeps what was written %s, and cannot write any more',
    async (_, checkpoint, skip, written) => {
      const source = await addSource();
      has([person('ada'), person('bob'), person('cid')]);
      const id = await start(source);
      await read(id);
      const shown = await preview(id);
      const held = holdAt(checkpoint, skip);
      await confirm(id, shown);
      await held.reached;
      // Still in time: nobody may end it.
      expect((await settle(id)).status).toBe('writing');
      await past(id);
      expect((await get(id)).overdue).toBe(true);
      expect(await settle(id)).toMatchObject({
        status: 'finished',
        result: 'failed',
        counts: { created: written, errors: 0 },
      });
      expect(Object.keys(await itemsOf(id))).toHaveLength(written);

      const next = await start(source);
      held.release();
      await read(next);
      await confirm(next, await preview(next));
      expect(await finished(next)).toMatchObject({
        result: 'success',
        counts: { created: 3 - written },
      });
      expect(await get(id)).toMatchObject({
        result: 'failed',
        counts: { created: written },
      });
      expect(await linksOf(source.id)).toHaveLength(3);
      for (const username of ['ada', 'bob', 'cid'])
        expect(await select('user', { username })).toHaveLength(1);
    },
  );

  it('is ended by the next one that starts', async () => {
    const source = await addSource();
    has([person('ada')]);
    const id = await start(source);
    await read(id);
    const shown = await preview(id);
    const held = holdAt('write:beforeUser');
    await confirm(id, shown);
    await held.reached;
    await past(id);
    const next = await start(source);
    expect(await get(id)).toMatchObject({ status: 'finished' });
    expect((await read(next)).hasWrites).toBe(true);
  });
});

describe('several people', () => {
  it('cannot start while anything is being written', async () => {
    const [one, two] = [
      await addSource(),
      await addSource({ authenticator: 'spare' }),
    ];
    has([person('ada')]);
    const id = await start(one);
    await read(id);
    const shown = await preview(id);
    const held = holdAt('write:beforeUser');
    await confirm(id, shown);
    await held.reached;
    for (const source of [one, two])
      expect(
        await send('POST', `/sources/${source.id}/startSync`, undefined, eve),
      ).toMatchObject(
        refusal(409, 'USER_SYNC_WRITING', { sourceName: one.name }),
      );
    expect(await send('POST', `/runs/${id}/cancel`)).toMatchObject(WRITING);
    expect((await send('GET', '/sources')).body.meta.writing).toMatchObject({
      runId: id,
      overdue: false,
    });
    held.release();
    expect((await finished(id)).result).toBe('success');
  });

  it.each([true, false])(
    'learn that somebody else started one (same source: %s)',
    async (same) => {
      const mine = await addSource();
      const theirs = same ? mine : await addSource({ authenticator: 'spare' });
      await addUser('Ada');
      has([person('ada', { name: 'Other' }), person('grace')]);
      const id = await start(mine);
      await read(id);
      const shown = await preview(id);
      const other = await start(theirs, eve);
      await read(other);
      const gone = refusal(409, 'USER_SYNC_RUN_SUPERSEDED', {
        actorName: 'Eve',
      });
      expect(
        await send('POST', `/runs/${id}/preview`, { users: [] }),
      ).toMatchObject(gone);
      expect(await confirm(id, shown)).toMatchObject(gone);
      expect(await send('GET', `/runs/${id}`)).toMatchObject(
        refusal(404, 'USER_SYNC_RUN_NOT_FOUND', { actorName: 'Eve' }),
      );
      // It is not theirs to go on with, either.
      expect(
        await send('POST', `/runs/${other}/preview`, { users: [] }),
      ).toMatchObject(SUPERSEDED);
      expect(await userOf({ username: 'grace' })).toBeUndefined();
      await confirm(other, await preview(other, [], eve), eve);
      expect(await finished(other)).toMatchObject({ counts: { created: 1 } });
    },
  );

  it('start at the same moment with one of them going on', async () => {
    const source = await addSource();
    has([person('ada')]);
    const answers = await Promise.all(
      [admin, eve, admin, eve].map((who) =>
        send('POST', `/sources/${source.id}/startSync`, undefined, who),
      ),
    );
    for (const answer of answers)
      if (answer.status !== 202) expect(answer).toMatchObject(SUPERSEDED);
    const rows = await select<{ id: string }>('userSyncRuns');
    expect(rows).toHaveLength(1);
    expect(
      answers.map(({ body }) => body.data?.runId as string | undefined),
    ).toContain(rows[0].id);
    expect((await read(rows[0].id)).phase).toBe('ready');
  });
});

describe('a source that changes during a sync', () => {
  /** The source of the running test, for the tables of changes. */
  let moving = '';
  const ready = async (source: { id: string }) => {
    const id = await start(source);
    await read(id);
    return { id, shown: await preview(id) };
  };

  it.each<[string, (id: string) => Promise<unknown>, boolean]>([
    [
      'another authenticator',
      (id) => update(id, { authenticator: 'spare' }, eve),
      false,
    ],
    [
      'another external ID attribute in the authenticator',
      () => configure(authenticator('corp', { idAttribute: 'entryUUID' })),
      false,
    ],
    ['a deleted source', (id) => send('DELETE', `/sources/${id}`), true],
  ])('writes nothing with %s', async (_, change, sourceDeleted) => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    await change(source.id);
    expect(await confirm(id, shown)).toMatchObject({
      status: 409,
      body: {
        error: {
          reason: 'USER_SYNC_RUN_SOURCE_CHANGED',
          metadata: { sourceDeleted },
        },
      },
    });
    expect(await userOf({ username: 'ada' })).toBeUndefined();
    expect(await linksOf(source.id)).toEqual([]);
    expect((await send('GET', '/runs')).body.data).toEqual([]);
  });

  /** Nothing about anybody is left of a sync that cannot go on, and nobody can go on with it. */
  const expectCleared = async (id: string, invalidReason: string) => {
    const [row] = await select<Record<string, unknown>>('userSyncRuns', { id });
    expect(row).toMatchObject({
      status: 'draft',
      invalidReason: 'sourceChanged',
      reviewBase: null,
      planVersion: null,
      issues: null,
      createdCount: 0,
      linkedCount: 0,
      ignoredCount: 0,
      reminderCount: 0,
    });
    // Whole words: a random ID may contain these letters.
    expect(JSON.stringify(row)).not.toMatch(/\b(?:ada|broken)\b/iu);
    expect(await select('userSyncRunItems', { runId: id })).toEqual([]);
    expect(await select('userSyncDecisions', { runId: id })).toEqual([]);
    // The page can still say why, also when it asks again.
    for (let times = 0; times < 2; times += 1)
      expect(await get(id)).toMatchObject({ invalidReason, reviewCount: 0 });
    const gone = refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED', {
      sourceDeleted: invalidReason === 'sourceDeleted',
    });
    expect(await send('GET', `/runs/${id}/review`)).toMatchObject(gone);
    expect(
      await send('POST', `/runs/${id}/preview`, { users: [] }),
    ).toMatchObject(gone);
    expect(await confirm(id, { planVersion: randomUUID() })).toMatchObject(
      gone,
    );
  };
  const branches: [string, () => Promise<unknown>][] = [
    ['something to write', () => Promise.resolve(has([person('ada')], broken))],
    [
      'somebody to review',
      async () => {
        await addUser('Ada');
        has([person('ada', { name: 'Ada of the directory' })], broken);
      },
    ],
    [
      'nothing to do',
      () => Promise.resolve(has([person('ada', { disabled: true })], broken)),
    ],
  ];
  const broken = [{ item: 'cn=broken', code: 'UNREADABLE' as const }];
  const changes: [string, (id: string) => Promise<unknown>][] = [
    [
      'another authenticator',
      (id) => update(id, { authenticator: 'spare' }, eve),
    ],
    [
      'another external ID attribute',
      () => configure(authenticator('corp', { idAttribute: 'entryUUID' })),
    ],
    ['a deleted source', (id) => send('DELETE', `/sources/${id}`)],
  ];

  it.each(
    branches.flatMap(([branch, prepare]) =>
      changes.flatMap(([change, apply]) =>
        (['read:beforeSave', 'read:saved'] as const).map(
          (at) => [branch, change, at, prepare, apply] as const,
        ),
      ),
    ),
  )(
    'keeps nothing of what was read with %s and %s at %s',
    async (_, change, at, prepare, apply) => {
      const source = await addSource();
      await prepare();
      const users = (await select('user')).length;
      const held = holdAt(at);
      const id = await start(source);
      await held.reached;
      await apply(source.id);
      held.release();
      await vi.waitFor(async () =>
        expect((await get(id)).invalidReason).not.toBeNull(),
      );
      await expectCleared(
        id,
        change === 'a deleted source' ? 'sourceDeleted' : 'sourceChanged',
      );
      expect(await linksOf(source.id)).toEqual([]);
      expect(await select('user')).toHaveLength(users);
      expect((await send('GET', '/runs')).body.data).toEqual([]);
      // The page removes even that once it has shown the reason, and the source can be synced again.
      expect((await send('POST', `/runs/${id}/cancel`)).status).toBe(204);
      expect(await select('userSyncRuns')).toEqual([]);
      const next =
        change === 'a deleted source'
          ? await addSource({ authenticator: 'spare' })
          : source;
      has([person('grace')]);
      expect(await sync(next)).toMatchObject({ counts: { created: 1 } });
    },
  );

  it('keeps nothing once a preview was refused for it, and another sync replaces what is left', async () => {
    const source = await addSource();
    has([person('ada')]);
    const id = await start(source);
    await read(id);
    await update(source.id, { authenticator: 'spare' }, eve);
    expect(
      await send('POST', `/runs/${id}/preview`, { users: [] }),
    ).toMatchObject(refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED'));
    await expectCleared(id, 'sourceChanged');
    // Nobody has to remove it first, and it does not come back with the old directory.
    await update(source.id, { authenticator: 'corp' }, eve);
    await expectCleared(id, 'sourceChanged');
    expect(await sync(source)).toMatchObject({ counts: { created: 1 } });
    expect(await select('userSyncRuns')).toHaveLength(1);
  });

  it('keeps nothing of a sync that is waiting for the administrator when the source is deleted', async () => {
    const source = await addSource();
    has([person('ada')]);
    const { id } = await ready(source);
    await send('DELETE', `/sources/${source.id}`);
    await expectCleared(id, 'sourceDeleted');
  });

  it('keeps nothing of a registered confirmation that a change was faster than', async () => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    const held = holdAt('confirm:registered');
    const confirming = confirm(id, shown);
    await held.reached;
    await update(source.id, { authenticator: 'spare' }, eve);
    await expectCleared(id, 'sourceChanged');
    held.release();
    expect((await confirming).status).toBe(409);
  });

  /** With a connection of its own, of which a test changes one part. */
  const ownConnection = (change: object = {}) => ({
    connectionMode: 'standalone',
    authenticator: null,
    connection: {
      urls: ['ldaps://one.example.com'],
      bind: { password: 'first-secret' },
      idAttribute: 'objectGUID',
      ...change,
    },
  });
  const save = async (answer: Promise<Answer>) => {
    const { status, body } = await answer;
    expect({ status, body }).toMatchObject({ status: 200 });
  };
  /** Changes the authenticator on the page of Authentication, which knows nothing about syncs. */
  const inAuthentication = async (values: object) => {
    const settings = '/authentication/settings/authenticators';
    const { meta } = await (await admin.fetch(settings)).json();
    const response = await admin.fetch(`${settings}/corp`, {
      method: 'PATCH',
      headers: {
        origin: 'http://localhost',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        revision: meta.configuration.revision,
        values,
        confirmIdentityChange: true,
      }),
    });
    expect([response.status, await response.json()]).toMatchObject([200, {}]);
  };
  /** What an administrator changes, and how the same thing is changed back. */
  const roundTrips: [
    string,
    object,
    (id: string) => Promise<unknown>,
    (id: string) => Promise<unknown>,
  ][] = [
    [
      'the authenticator',
      {},
      (id) => save(update(id, { authenticator: 'spare' }, eve)),
      (id) => save(update(id, { authenticator: 'corp' }, eve)),
    ],
    [
      'the external ID attribute of its connection',
      ownConnection(),
      (id) =>
        save(update(id, ownConnection({ idAttribute: 'entryUUID' }), eve)),
      (id) => save(update(id, ownConnection(), eve)),
    ],
    [
      'the server of its connection',
      ownConnection(),
      (id) =>
        save(
          update(id, ownConnection({ urls: ['ldaps://two.example.com'] }), eve),
        ),
      (id) => save(update(id, ownConnection(), eve)),
    ],
    [
      'the password of its connection',
      ownConnection(),
      (id) =>
        save(update(id, ownConnection({ bind: { password: 'other' } }), eve)),
      (id) => save(update(id, ownConnection(), eve)),
    ],
    [
      'the way it connects',
      {},
      (id) => save(update(id, ownConnection(), eve)),
      (id) =>
        save(
          update(
            id,
            { connectionMode: 'authenticator', authenticator: 'corp' },
            eve,
          ),
        ),
    ],
    [
      'the external ID attribute in Authentication',
      {},
      () => inAuthentication({ idAttribute: 'entryUUID' }),
      () => inAuthentication({ idAttribute: 'objectGUID' }),
    ],
    [
      'the external ID attribute by another instance',
      {},
      async () => {
        await configure(authenticator('corp', { idAttribute: 'entryUUID' }));
        // What the notice of the other instance makes this one do.
        await testApp.application.config.reload();
      },
      async () => {
        await configure(authenticator('corp'));
        await testApp.application.config.reload();
      },
    ],
  ];

  describe.each(roundTrips)(
    'and is changed back (%s)',
    (_, settings, change, undo) => {
      it('never goes on with a sync that was waiting', async () => {
        const source = await addSource(settings);
        await addUser('Ada');
        has([person('ada', { name: 'Ada of the directory' }), person('bob')]);
        const { id, shown } = await ready(source);
        await change(source.id);
        // At once, before anybody opens or refreshes the sync.
        expect(await select('userSyncRunItems')).toEqual([]);
        await expectCleared(id, 'sourceChanged');
        await undo(source.id);
        await expectCleared(id, 'sourceChanged');
        expect(await confirm(id, shown)).toMatchObject(
          refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED'),
        );
        expect(await userOf({ username: 'bob' })).toBeUndefined();
        expect((await send('GET', '/runs')).body.data).toEqual([]);
        // Nobody has to clean up before the next one.
        expect(await sync(source)).toMatchObject({ counts: { created: 1 } });
      });

      it('never goes on with a sync that was being read', async () => {
        const source = await addSource(settings);
        const answer = Promise.withResolvers<{
          users: UserSyncUser[];
          issues: [];
        }>();
        const asked = Promise.withResolvers<void>();
        directoryAnswer.read = () => {
          asked.resolve();
          return answer.promise;
        };
        const id = await start(source);
        await asked.promise;
        await change(source.id);
        await undo(source.id);
        await expectCleared(id, 'sourceChanged');
        // The answer that comes late is not stored either.
        answer.resolve({ users: [person('ada')], issues: [] });
        await new Promise((resolve) => setTimeout(resolve, 100));
        await expectCleared(id, 'sourceChanged');
        has([person('grace')]);
        expect(await sync(source)).toMatchObject({ counts: { created: 1 } });
        expect(await userOf({ username: 'ada' })).toBeUndefined();
      });

      it('never goes on with a sync that was read and not stored yet', async () => {
        const source = await addSource(settings);
        has([person('ada')]);
        const held = holdAt('read:beforeSave');
        const id = await start(source);
        await held.reached;
        await change(source.id);
        await undo(source.id);
        held.release();
        await new Promise((resolve) => setTimeout(resolve, 100));
        await expectCleared(id, 'sourceChanged');
      });

      it.each<Checkpoint>(['confirm:configRead', 'confirm:draftRead'])(
        'never writes what is being confirmed (%s)',
        async (checkpoint) => {
          const source = await addSource(settings);
          has([person('ada')]);
          const { id, shown } = await ready(source);
          const held = holdAt(checkpoint);
          const confirming = confirm(id, shown);
          await held.reached;
          await change(source.id);
          await undo(source.id);
          held.release();
          expect(await confirming).toMatchObject(
            refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED'),
          );
          await expectCleared(id, 'sourceChanged');
          expect(await userOf({ username: 'ada' })).toBeUndefined();
          expect(await linksOf(source.id)).toEqual([]);
        },
      );
    },
  );

  /**
   * Saves the way `config set`, `config unset`, `config store import` and `config store clear` do: with an application
   * of its own that never boots, so that no plugin has registered its types. The running one is not told.
   */
  const byCommand = async (
    values: Readonly<Record<string, unknown>>,
    before?: (application: TestApp['application']) => void,
  ): Promise<void> => {
    const server = await userSyncServer(store, { command: true })({
      rootDir: import.meta.dirname,
      configPath: testApp.config.path,
      env: {
        APP_STORAGE_DIR: `${testApp.config.directory}/command-${randomUUID()}`,
      },
    });
    try {
      const { config } = server.application;
      before?.(server.application);
      await config.update!(
        Object.entries(values).map(([path, value]) =>
          value === undefined
            ? { op: 'unset' as const, path }
            : { op: 'set' as const, path, value: value as string },
        ),
        { expectedRevision: config.status!().revision, actor: 'cli' },
      );
    } finally {
      await server.close();
    }
  };
  const corp = 'auth.authenticators.corp';
  const sourcePath = (id: string) => `userSync.sources.${id}`;

  it.each<
    [string, object, (id: string) => object, ((id: string) => object) | null]
  >([
    [
      'the external ID attribute of the authenticator',
      {},
      () => ({ [`${corp}.idAttribute`]: 'entryUUID' }),
      () => ({ [`${corp}.idAttribute`]: 'objectGUID' }),
    ],
    [
      'several settings at once, one of them the external ID attribute',
      {},
      () => ({
        [`${corp}.label`]: 'Renamed',
        [`${corp}.idAttribute`]: 'entryUUID',
      }),
      () => ({
        [`${corp}.label`]: 'Directory corp',
        [`${corp}.idAttribute`]: 'objectGUID',
      }),
    ],
    [
      'a removed setting of the authenticator',
      {},
      () => ({ [`${corp}.idAttribute`]: undefined }),
      () => ({ [`${corp}.idAttribute`]: 'objectGUID' }),
    ],
    [
      'the authenticator',
      {},
      (id) => ({ [`${sourcePath(id)}.authenticator`]: 'spare' }),
      (id) => ({ [`${sourcePath(id)}.authenticator`]: 'corp' }),
    ],
    [
      'the server of its connection',
      ownConnection(),
      (id) => ({
        [`${sourcePath(id)}.connection.urls`]: ['ldaps://two.example.com'],
      }),
      (id) => ({
        [`${sourcePath(id)}.connection.urls`]: ['ldaps://one.example.com'],
      }),
    ],
    [
      'the password of its connection',
      ownConnection(),
      (id) => ({ [`${sourcePath(id)}.connection.bind.password`]: 'other' }),
      (id) => ({
        [`${sourcePath(id)}.connection.bind.password`]: 'first-secret',
      }),
    ],
    [
      'the source, which is removed',
      {},
      (id) => ({ [sourcePath(id)]: undefined }),
      null,
    ],
  ])(
    'never goes on once a command changed %s, also when it is changed back',
    async (_, settings, change, undo) => {
      const source = await addSource(settings);
      has([person('ada')]);
      const { id, shown } = await ready(source);
      await byCommand(change(source.id) as Record<string, unknown>);
      // Before the running application has read the change.
      expect(await select('userSyncRunItems')).toEqual([]);
      if (undo) await byCommand(undo(source.id) as Record<string, unknown>);
      else await testApp.application.config.reload();
      await expectCleared(id, undo ? 'sourceChanged' : 'sourceDeleted');
      expect(await confirm(id, shown)).toMatchObject(
        refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED'),
      );
      expect(await userOf({ username: 'ada' })).toBeUndefined();
      if (undo)
        expect(await sync(source)).toMatchObject({ counts: { created: 1 } });
    },
  );

  it('never stores what is being read once a command changed the source and changed it back', async () => {
    const source = await addSource();
    has([person('ada')]);
    const held = holdAt('read:beforeSave');
    const id = await start(source);
    await held.reached;
    await byCommand({ [`${corp}.idAttribute`]: 'entryUUID' });
    await byCommand({ [`${corp}.idAttribute`]: 'objectGUID' });
    held.release();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expectCleared(id, 'sourceChanged');
  });

  it('leaves a sync alone that started with what a command saved, before the command goes on', async () => {
    const source = await addSource();
    has([person('ada')]);
    const old = await start(source);
    await read(old);
    let next: Awaited<ReturnType<typeof ready>> | undefined;
    const write = store.write.bind(store);
    const saving = vi
      .spyOn(store, 'write')
      .mockImplementationOnce(async (...change) => {
        const saved = await write(...change);
        next = await ready(source);
        return saved;
      });
    await byCommand({ [`${corp}.idAttribute`]: 'entryUUID' });
    saving.mockRestore();
    expect((await confirm(next!.id, next!.shown)).status).toBe(202);
    expect(await finished(next!.id)).toMatchObject({ counts: { created: 1 } });
  });

  it('goes on when a command changes only something else', async () => {
    const other = await addSource({ authenticator: 'spare' });
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    await byCommand({
      [`${corp}.label`]: 'Renamed directory',
      [`${corp}.enabled`]: false,
      'auth.authenticators.spare.idAttribute': 'entryUUID',
      [`${sourcePath(source.id)}.name`]: 'Renamed',
      [`${sourcePath(source.id)}.users.linkByEmail`]: false,
      [`${sourcePath(other.id)}.name`]: 'Other',
    });
    expect((await confirm(id, shown)).status).toBe(202);
    expect(await finished(id)).toMatchObject({ counts: { created: 1 } });
  });

  it.each<[string, Record<string, unknown>, Record<string, unknown>]>([
    [
      'how accounts are updated',
      { [`${corp}.updateEmail`]: true },
      { [`${corp}.updateEmail`]: undefined },
    ],
    [
      'who gets which permissions',
      { [`${corp}.permissionSets`]: ['member'] },
      { [`${corp}.permissionSets`]: [] },
    ],
    [
      'nothing, as the same value is saved',
      { [`${corp}.idAttribute`]: 'objectGUID' },
      { [`${corp}.idAttribute`]: 'objectGUID' },
    ],
  ])(
    'goes on when a command changes %s in its authenticator',
    async (_, change, undo) => {
      const source = await addSource();
      has([person('ada')]);
      const { id, shown } = await ready(source);
      await byCommand(change);
      expect((await get(id)).invalidReason).toBeNull();
      await byCommand(undo);
      expect(await get(id)).toMatchObject({
        phase: 'ready',
        invalidReason: null,
        planVersion: shown.planVersion,
      });
      expect((await confirm(id, shown)).status).toBe(202);
      expect(await finished(id)).toMatchObject({ counts: { created: 1 } });
    },
  );

  /** The change is saved, and the process ends before it could remove the draft. */
  const failing = (application: TestApp['application']) => {
    vi.spyOn(
      application.container.resolve(databaseManagerToken).connection(),
      'transaction',
    ).mockImplementation(() => Promise.reject(new Error('stopped')));
  };
  /** Another start of the application, which knows nothing of what this one was told. */
  const restart = async (
    during?: (application: TestApp['application']) => Promise<void>,
  ) => {
    const restarted = await userSyncServer(store, {
      sources: [directory, gateway],
    })({
      rootDir: import.meta.dirname,
      viteDevUrl: false,
      configPath: testApp.config.path,
      env: {
        APP_STORAGE_DIR: `${testApp.config.directory}/restart-${randomUUID()}`,
      },
    });
    try {
      await during?.(restarted.application);
    } finally {
      await restarted.close();
    }
  };
  const viaGateway = { sourceType: 'gateway', options: {} };

  it.each<[string, string, object, (id: string) => [string, unknown, unknown]]>(
    [
      [
        'the external ID attribute',
        'is started',
        {},
        () => [`${corp}.idAttribute`, 'entryUUID', 'objectGUID'],
      ],
      [
        'the external ID attribute',
        'is started after the old settings are back',
        {},
        () => [`${corp}.idAttribute`, 'entryUUID', 'objectGUID'],
      ],
      [
        'the password of its connection',
        'is started',
        ownConnection(),
        (id) => [
          `${sourcePath(id)}.connection.bind.password`,
          'other',
          'first-secret',
        ],
      ],
      [
        'the password of its authenticator',
        'is started',
        {},
        () => [`${corp}.bind.password`, 'other', undefined],
      ],
      [
        'the password of its authenticator, without connection fields',
        'is started',
        viaGateway,
        () => [`${corp}.bind.password`, 'other', undefined],
      ],
    ],
  )(
    'never goes on when a command changed %s, could not remove it and the application %s',
    async (_, when, settings, change) => {
      const source = await addSource(settings);
      has([person('ada')]);
      const { id, shown } = await ready(source);
      const [path, changed, old] = change(source.id);
      await byCommand({ [path]: changed }, failing);
      // What the test is about: the change is saved, and the draft is still there.
      expect(await select('userSyncRunItems')).toHaveLength(1);
      if (when !== 'is started') await byCommand({ [path]: old });
      await restart();
      expect(await select('userSyncRunItems')).toEqual([]);
      await byCommand({ [path]: old });
      await expectCleared(id, 'sourceChanged');
      expect(await confirm(id, shown)).toMatchObject(
        refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED'),
      );
      expect(await userOf({ username: 'ada' })).toBeUndefined();
    },
  );

  /** Runs `test` with an authenticator `filed` in the configuration file, which `save` changes there. */
  const withFile = async (
    test: (save: (values: object) => Promise<void>) => Promise<void>,
  ) => {
    const file = testApp.config.path;
    const original = await readFile(file, 'utf8');
    const save = (values: object) => {
      const content = JSON.parse(original);
      content.auth.authenticators = {
        filed: {
          type: 'corp',
          label: 'From the file',
          baseDn: 'dc=corp',
          idAttribute: 'objectGUID',
          bind: { password: 'first-secret' },
          ...values,
        },
      };
      return writeFile(file, JSON.stringify(content));
    };
    release.push(() => testApp.application.config.reload());
    try {
      await save({});
      await testApp.application.config.reload();
      await test(save);
    } finally {
      await writeFile(file, original);
    }
  };
  /** Refused, and nothing is left of it but the reason. */
  const expectOver = async (id: string, shown: { planVersion: string }) => {
    expect(await confirm(id, shown)).toMatchObject(
      refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED'),
    );
    await expectCleared(id, 'sourceChanged');
    expect(await userOf({ username: 'ada' })).toBeUndefined();
  };
  const expectWritten = async (id: string, shown: { planVersion: string }) => {
    expect(await get(id)).toMatchObject({
      phase: 'ready',
      invalidReason: null,
      planVersion: shown.planVersion,
    });
    expect((await confirm(id, shown)).status).toBe(202);
    expect(await finished(id)).toMatchObject({ counts: { created: 1 } });
  };
  /** Whoever held the draft has been gone for long. */
  const holdLongAgo = async (id: string) => {
    const [{ settings }] = await select<{ settings: any }>('userSyncRuns', {
      id,
    });
    await testApp.connection.query
      .updateTable('userSyncRuns')
      .set({
        settings: {
          ...settings,
          holds: settings.holds.map((hold: object) => ({
            ...hold,
            since: '2026-01-01T00:00:00.000Z',
          })),
        },
      })
      .where('id', '=', id)
      .execute();
  };

  const twice: [string, object, (id: string) => [string, unknown, unknown]][] =
    [
      [
        'the external ID attribute',
        {},
        () => [`${corp}.idAttribute`, 'entryUUID', 'objectGUID'],
      ],
      [
        'a password that is set and removed again',
        {},
        () => [`${corp}.bind.password`, 'other', undefined],
      ],
      [
        'the password of its connection',
        ownConnection(),
        (id) => [
          `${sourcePath(id)}.connection.bind.password`,
          'other',
          'first-secret',
        ],
      ],
      [
        'a password, without connection fields',
        viaGateway,
        () => [`${corp}.bind.password`, 'other', undefined],
      ],
    ];
  it.each(
    twice.flatMap((change) =>
      ([false, true] as const).map((reading) => [...change, reading] as const),
    ),
  )(
    'never goes on when commands changed %s and changed it back and neither could remove it',
    async (_, settings, change, reading) => {
      const source = await addSource(settings);
      has([person('ada')]);
      const held = reading ? holdAt('read:beforeSave') : undefined;
      const { id, shown } = held
        ? { id: await start(source), shown: { planVersion: randomUUID() } }
        : await ready(source);
      await held?.reached;
      const [path, changed, old] = change(source.id);
      await byCommand({ [path]: changed }, failing);
      await byCommand({ [path]: old }, failing);
      // What the test is about: the old settings are back, and the draft is still there.
      expect(
        (await select<any>('userSyncRuns', { id }))[0].invalidReason,
      ).not.toBe('sourceChanged');
      if (!held) expect(await select('userSyncRunItems')).toHaveLength(1);
      await restart();
      held?.release();
      await expectOver(id, shown);
      expect(await sync(source)).toMatchObject({ counts: { created: 1 } });
    },
  );

  it('never goes on after two such commands without a start of the application either', async () => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    await byCommand({ [`${corp}.idAttribute`]: 'entryUUID' }, failing);
    await byCommand({ [`${corp}.idAttribute`]: 'objectGUID' }, failing);
    // The commands may still be at it, as far as the application knows.
    expect(await confirm(id, shown)).toMatchObject(
      refusal(409, 'USER_SYNC_SOURCE_CHANGED'),
    );
    await holdLongAgo(id);
    await expectOver(id, shown);
  });

  it.each(['is started again', 'goes on running'])(
    'goes on when a change was not saved and something else is saved later, and the application %s',
    async (then) => {
      const source = await addSource();
      has([person('ada')]);
      const { id, shown } = await ready(source);
      store.beforeWrite = () => Promise.reject(new Error('stopped'));
      await expect(
        byCommand({ [`${corp}.idAttribute`]: 'entryUUID' }),
      ).rejects.toThrow();
      await byCommand({ 'auth.authenticators.spare.idAttribute': 'entryUUID' });
      await byCommand({ [`${corp}.label`]: 'Renamed' });
      if (then === 'is started again') await restart();
      await expectWritten(id, shown);
    },
  );

  it.each([
    ['ends when it may have been saved', true],
    ['goes on when it was not', false],
  ])(
    'waits for a change whose command was killed, and %s',
    async (_, saved) => {
      const source = await addSource();
      has([person('ada')]);
      const { id, shown } = await ready(source);
      const killed = Promise.withResolvers<void>();
      const write = store.write.bind(store);
      const writing = vi
        .spyOn(store, 'write')
        .mockImplementationOnce(async (...change) => {
          if (saved) await write(...change);
          killed.resolve();
          return new Promise(() => {});
        });
      // It never gets an answer, so it says nothing more about the draft.
      const command = await userSyncServer(store, { command: true })({
        rootDir: import.meta.dirname,
        configPath: testApp.config.path,
        env: {
          APP_STORAGE_DIR: `${testApp.config.directory}/command-${randomUUID()}`,
        },
      });
      const { config } = command.application;
      void config.update!(
        [{ op: 'set', path: `${corp}.idAttribute`, value: 'entryUUID' }],
        { expectedRevision: config.status!().revision },
      );
      await killed.promise;
      await command.close();
      writing.mockRestore();
      if (saved) await byCommand({ [`${corp}.idAttribute`]: 'objectGUID' });
      expect((await confirm(id, shown)).status).toBe(409);
      if (!saved) await holdLongAgo(id);
      if (saved) await expectOver(id, shown);
      else await expectWritten(id, shown);
    },
  );

  it.each<[string, object, object]>([
    ['the external ID attribute', {}, { idAttribute: 'entryUUID' }],
    ['the password', viaGateway, { bind: { password: 'other' } }],
  ])(
    'never goes on when %s was changed in the file and back while the application ran, and neither reload could remove it',
    (_, settings, change) =>
      withFile(async (save) => {
        const source = await addSource({ ...settings, authenticator: 'filed' });
        has([person('ada')]);
        const { id, shown } = await ready(source);
        // In a process of its own, so that nothing but the database remembers it.
        await restart(async (application) => {
          failing(application);
          for (const values of [change, {}]) {
            await save(values);
            await application.config.reload();
          }
        });
        expect(await select('userSyncRunItems')).toHaveLength(1);
        await restart();
        await expectOver(id, shown);
      }),
  );

  it('goes on when only names and account rules were changed in the file and reloaded', () =>
    withFile(async (save) => {
      const source = await addSource({ authenticator: 'filed' });
      has([person('ada')]);
      const { id, shown } = await ready(source);
      for (const values of [{ updateEmail: true, label: 'Renamed' }, {}]) {
        await save(values);
        await testApp.application.config.reload();
      }
      await restart();
      await expectWritten(id, shown);
    }));

  /** The database takes no change of a sync, so that a draft cannot even be held. */
  const holdsFail = () => {
    const { query } = testApp.connection;
    const update = query.updateTable.bind(query);
    const spy = vi
      .spyOn(Object.getPrototypeOf(query), 'updateTable')
      .mockImplementation(function (this: typeof query, table: unknown) {
        if (table === 'userSyncRuns') throw new Error('stopped');
        return update(table as string);
      } as never);
    release.push(() => spy.mockRestore());
    return () => spy.mockRestore();
  };

  it('refuses a change whose sync cannot be held, and changes nothing', async () => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    const before = await store.read();
    const { config } = testApp.application;
    const settle = holdsFail();
    await expect(
      config.update!(
        [
          { op: 'set', path: `${corp}.idAttribute`, value: 'entryUUID' },
          { op: 'set', path: `${corp}.label`, value: 'Renamed' },
        ],
        { expectedRevision: before.revision },
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_CHANGE_REFUSED' });
    expect(await store.read()).toEqual(before);
    expect(config.get(corp)).toMatchObject({
      idAttribute: 'objectGUID',
      label: 'Directory corp',
    });
    // What does not matter to the sync is saved all the same.
    await config.update!(
      [{ op: 'set', path: `${corp}.label`, value: 'Renamed' }],
      { expectedRevision: before.revision },
    );
    settle();
    await expectWritten(id, shown);
  });

  it('keeps the old settings when a sync cannot be held for a reload', () =>
    withFile(async (save) => {
      const source = await addSource({ authenticator: 'filed' });
      has([person('ada')]);
      const { id, shown } = await ready(source);
      const { config } = testApp.application;
      const settle = holdsFail();
      await save({ idAttribute: 'entryUUID', label: 'Renamed' });
      await expect(config.reload()).rejects.toMatchObject({
        code: 'CONFIG_CHANGE_REFUSED',
      });
      expect(config.get('auth.authenticators.filed')).toMatchObject({
        idAttribute: 'objectGUID',
        label: 'From the file',
      });
      await save({});
      settle();
      await config.reload();
      await expectWritten(id, shown);
    }));

  it('goes on being read when a change is being saved meanwhile and fails', async () => {
    const source = await addSource();
    has([person('ada')]);
    const held = holdAt('read:beforeSave');
    const id = await start(source);
    await held.reached;
    const saving = Promise.withResolvers<void>();
    const fail = Promise.withResolvers<void>();
    store.beforeWrite = async () => {
      saving.resolve();
      await fail.promise;
      throw new Error('stopped');
    };
    const change = byCommand({ [`${corp}.idAttribute`]: 'entryUUID' }).catch(
      () => 'refused',
    );
    await saving.promise;
    held.release();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(await get(id)).toMatchObject({ phase: 'reading' });
    fail.resolve();
    expect(await change).toBe('refused');
    await read(id);
    await expectWritten(id, await preview(id));
  });

  it.each<[string, object, object, boolean]>([
    ['the password', {}, { bind: { password: 'other' } }, true],
    [
      'the password of a source without connection fields',
      viaGateway,
      { bind: { password: 'other' } },
      true,
    ],
    [
      'the name and how accounts are updated',
      {},
      { updateEmail: true, label: 'Renamed' },
      false,
    ],
  ])(
    'is checked again when the application starts with another configuration file (%s)',
    (_, settings, change, ends) =>
      withFile(async (save) => {
        const source = await addSource({ ...settings, authenticator: 'filed' });
        has([person('ada')]);
        const { id, shown } = await ready(source);
        await save(change);
        await restart();
        await save({});
        if (ends) await expectOver(id, shown);
        else await expectWritten(id, shown);
      }),
  );

  it.each<[string, (id: string) => object, (id: string) => object]>([
    [
      'a connection setting that no form of a source has',
      () => ({ [`${corp}.startTls`]: true }),
      () => ({ [`${corp}.startTls`]: false }),
    ],
    [
      'the authenticator of the source together with its settings',
      (id) => ({
        [`${corp}.idAttribute`]: 'entryUUID',
        [`${sourcePath(id)}.authenticator`]: 'spare',
      }),
      (id) => ({
        [`${corp}.idAttribute`]: 'objectGUID',
        [`${sourcePath(id)}.authenticator`]: 'corp',
      }),
    ],
  ])(
    'never goes on once another instance changed %s at once, also when it is changed back',
    async (_, change, undo) => {
      await configure(authenticator('corp', { startTls: false }));
      const source = await addSource();
      has([person('ada')]);
      const { id, shown } = await ready(source);
      for (const values of [change(source.id), undo(source.id)]) {
        const { revision } = await store.read();
        await store.write(
          Object.entries(values).map(([path, value]) => ({
            op: 'set' as const,
            path,
            value: value as string,
          })),
          { expectedRevision: revision },
        );
        await testApp.application.config.reload();
      }
      await expectCleared(id, 'sourceChanged');
      expect(await confirm(id, shown)).toMatchObject(
        refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED'),
      );
    },
  );

  it('goes on being read when a command changes how accounts are updated', async () => {
    const source = await addSource();
    has([person('ada')]);
    const held = holdAt('read:beforeSave');
    const id = await start(source);
    await held.reached;
    await byCommand({ [`${corp}.updateEmail`]: true });
    held.release();
    expect(await read(id)).toMatchObject({
      phase: 'ready',
      invalidReason: null,
    });
    expect((await confirm(id, await preview(id))).status).toBe(202);
    expect(await finished(id)).toMatchObject({ counts: { created: 1 } });
  });

  it('keeps nothing a password could be guessed from quickly, and nothing at all once it writes', async () => {
    const source = await addSource(ownConnection());
    has([person('ada')]);
    const seen = async (id: string) =>
      (await select<{ settings: any }>('userSyncRuns', { id }))[0].settings;
    const first = await ready(source);
    const { sourceKey } = await seen(first.id);
    const { id, shown } = await ready(source);
    const settings = await seen(id);
    // The same settings, and still another value: it is salted for each sync.
    expect(settings.sourceKey).toMatch(/^[0-9a-f]{32}:[0-9a-f]{64}$/u);
    expect(settings.sourceKey).not.toBe(sourceKey);
    expect(JSON.stringify(settings)).not.toContain('first-secret');
    expect(JSON.stringify(await get(id))).not.toContain(settings.sourceKey);
    expect((await confirm(id, shown)).status).toBe(202);
    await finished(id);
    expect((await seen(id)).sourceKey).toBeNull();
  });

  it.each([
    ['its name', (id: string) => save(update(id, { name: 'Renamed' }))],
    [
      'how accounts are linked',
      (id: string) =>
        save(
          update(id, {
            users: {
              enabled: true,
              linkByUsername: false,
              linkByEmail: false,
              createAccounts: true,
            },
          }),
        ),
    ],
    [
      'the authenticator, chosen away and back before saving',
      async (id: string) => {
        const { body } = await send('GET', `/sources/${id}`);
        for (const name of ['spare', 'corp'])
          expect(
            (
              await send('POST', '/sourceTypes/directory/previewDefaults', {
                sourceId: id,
                authenticator: name,
              })
            ).status,
          ).toBe(200);
        const { connectionMode, authenticator: same } = body.data;
        await save(update(id, { connectionMode, authenticator: same }));
      },
    ],
    [
      'the name of the authenticator',
      () => inAuthentication({ label: 'Renamed directory' }),
    ],
    [
      'another source, back and forth',
      async () => {
        const other = await addSource({ authenticator: 'spare' });
        await save(update(other.id, ownConnection()));
        await save(
          update(other.id, {
            connectionMode: 'authenticator',
            authenticator: 'spare',
          }),
        );
        expect((await send('DELETE', `/sources/${other.id}`)).status).toBe(204);
      },
    ],
  ])('goes on when only something else changes: %s', async (_, change) => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    await change(source.id);
    expect(await get(id)).toMatchObject({
      phase: 'ready',
      invalidReason: null,
      planVersion: shown.planVersion,
    });
    expect((await confirm(id, shown)).status).toBe(202);
    expect(await finished(id)).toMatchObject({ counts: { created: 1 } });
  });

  it('goes on when its connection is saved again without a change', async () => {
    const source = await addSource(ownConnection());
    has([person('ada')]);
    const { id, shown } = await ready(source);
    // An empty secret means the saved one.
    await save(
      update(source.id, ownConnection({ bind: { password: '' } }), eve),
    );
    expect((await confirm(id, shown)).status).toBe(202);
    expect(await finished(id)).toMatchObject({ counts: { created: 1 } });
  });

  it.each(['the save fails', 'other saves win every time'])(
    'goes on when the change was not saved (%s)',
    async (failure) => {
      const source = await addSource();
      has([person('ada')]);
      const { id, shown } = await ready(source);
      // Registered already, so that the change has to keep it from writing.
      const remove = stopAt('confirm:registered');
      expect((await confirm(id, shown)).status).toBe(500);
      remove();
      const other = async () => {
        await configure({ 'app.other': { value: randomUUID() } });
        store.beforeWrite = other;
      };
      store.beforeWrite =
        failure === 'the save fails'
          ? () => Promise.reject(new Error('stopped'))
          : other;
      expect(
        (await update(source.id, { authenticator: 'spare' }, eve)).status,
      ).toBeGreaterThanOrEqual(400);
      store.beforeWrite = undefined;
      expect((await confirm(id, shown)).status).toBe(202);
      expect(await finished(id)).toMatchObject({ counts: { created: 1 } });
    },
  );

  it('ends a sync being read when its source is deleted, whatever is added after', async () => {
    const source = await addSource();
    has([person('ada')]);
    const held = holdAt('read:beforeSave');
    const id = await start(source);
    await held.reached;
    expect((await send('DELETE', `/sources/${source.id}`)).status).toBe(204);
    const again = await addSource();
    held.release();
    await expectCleared(id, 'sourceDeleted');
    expect(await sync(again)).toMatchObject({ counts: { created: 1 } });
  });

  it('ends the sync later when the database refuses it at first', async () => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    const refused = vi
      .spyOn(testApp.connection, 'transaction')
      .mockImplementationOnce(() => Promise.reject(new Error('stopped')));
    await inAuthentication({ idAttribute: 'entryUUID' });
    expect(refused).toHaveBeenCalled();
    refused.mockRestore();
    await inAuthentication({ idAttribute: 'objectGUID' });
    expect(await confirm(id, shown)).toMatchObject(
      refusal(409, 'USER_SYNC_RUN_SOURCE_CHANGED'),
    );
    await expectCleared(id, 'sourceChanged');
  });

  it.each(['changed', 'being changed', 'as it was'])(
    'ends at the next start of the application what was left with the source %s',
    async (state) => {
      const { SourceDrafts } = await import('../../server/sources/drafts.js');
      const { SourceCatalog } = await import('../../server/sources/catalog.js');
      const { config, container } = testApp.application;
      const source = await addSource();
      has([person('ada')]);
      const { id } = await ready(source);
      if (state === 'being changed')
        await testApp.connection.query
          .updateTable('userSyncRuns')
          .set({ invalidReason: 'changing:0123456789abcdef' })
          .where('id', '=', id)
          .execute();
      const { corp, spare } = config.get<any>('auth.authenticators');
      const now: Record<string, unknown> = {
        'auth.authenticators': {
          spare,
          corp:
            state === 'changed' ? { ...corp, idAttribute: 'entryUUID' } : corp,
        },
      };
      const catalog = new SourceCatalog(
        { get: <T>(key: string) => (now[key] ?? config.get(key)) as T },
        container.resolve(userSyncSourceTypesToken),
        () => undefined,
      );
      await new SourceDrafts({
        config,
        catalog,
        connection: () => testApp.connection,
        warn: () => {},
      }).recover();
      if (state === 'as it was')
        expect(await get(id)).toMatchObject({ invalidReason: null });
      else await expectCleared(id, 'sourceChanged');
    },
  );

  it.each(['its clean-up fails', 'it cannot be held'])(
    'does not forget at the start of the application that the source changed (%s)',
    async (failure) => {
      const { SourceDrafts } = await import('../../server/sources/drafts.js');
      const { SourceCatalog } = await import('../../server/sources/catalog.js');
      const { config, container } = testApp.application;
      const source = await addSource();
      has([person('ada')]);
      const { id, shown } = await ready(source);
      const { corp, spare } = config.get<any>('auth.authenticators');
      const changed: Record<string, unknown> = {
        'auth.authenticators': {
          spare,
          corp: { ...corp, idAttribute: 'entryUUID' },
        },
      };
      const starting = new SourceDrafts({
        config,
        catalog: new SourceCatalog(
          { get: <T>(key: string) => (changed[key] ?? config.get(key)) as T },
          container.resolve(userSyncSourceTypesToken),
          () => undefined,
        ),
        connection: () => testApp.connection,
        warn: () => {},
      });
      if (failure === 'it cannot be held') {
        const settle = holdsFail();
        // The application does not start, so the changed settings are never used.
        await expect(starting.recover()).rejects.toThrow('stopped');
        settle();
        await restart();
        await expectWritten(id, shown);
      } else {
        const refused = vi
          .spyOn(testApp.connection, 'transaction')
          .mockImplementation(() => Promise.reject(new Error('stopped')));
        await starting.recover();
        refused.mockRestore();
        expect(await select('userSyncRunItems')).toHaveLength(1);
        // Started once more, with the old settings.
        await restart();
        await expectOver(id, shown);
      }
    },
  );

  it('leaves the sync of the new directory alone when an old one is read to its end late', async () => {
    const source = await addSource();
    has([person('ada')]);
    const held = holdAt('read:beforeSave');
    const old = await start(source);
    await held.reached;
    await update(source.id, { authenticator: 'spare' }, eve);
    has([person('grace')]);
    const id = await start(source, eve);
    await read(id);
    const shown = await preview(id, [], eve);
    const before = await itemsOf(id, `&planVersion=${shown.planVersion}`);
    held.release();
    // The old one is gone, so asking for it or leaving it touches nothing.
    expect(await send('GET', `/runs/${old}`)).toMatchObject(
      refusal(404, 'USER_SYNC_RUN_NOT_FOUND'),
    );
    expect((await send('POST', `/runs/${old}/cancel`)).status).toBe(204);
    expect(await get(id)).toMatchObject({
      phase: 'ready',
      invalidReason: null,
    });
    expect(await itemsOf(id, `&planVersion=${shown.planVersion}`)).toEqual(
      before,
    );
    expect((await confirm(id, shown, eve)).status).toBe(202);
    expect(await finished(id)).toMatchObject({ counts: { created: 1 } });
    expect(await userOf({ username: 'ada' })).toBeUndefined();
  });

  it('writes with the settings it started with when others change', async () => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    expect(
      (
        await update(source.id, {
          name: 'Renamed',
          users: {
            enabled: true,
            linkByUsername: true,
            linkByEmail: true,
            createAccounts: false,
          },
        })
      ).status,
    ).toBe(200);
    await confirm(id, shown);
    expect((await finished(id)).counts.created).toBe(1);
    has([person('ada'), person('bob')]);
    expect((await sync(source)).items).toMatchObject({
      bob: { result: 'ignore', notes: [{ code: 'CREATE_DISABLED' }] },
    });
  });

  it('lets both a confirmation and another setting saved at the same moment succeed', async () => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    // The setting is saved between reading the configuration and registering the confirmation.
    const held = holdAt('confirm:draftRead');
    const confirming = confirm(id, shown);
    await held.reached;
    expect((await update(source.id, { name: 'Renamed' })).status).toBe(200);
    held.release();
    expect((await confirming).status).toBe(202);
    expect((await finished(id)).result).toBe('success');
    expect(
      (await send('GET', `/sources/${source.id}`)).body.data,
    ).toMatchObject({ name: 'Renamed' });
    // The other way round, with a change of the directory that is refused only because data was written.
    expect(await update(source.id, { authenticator: 'spare' })).toMatchObject(
      refusal(400, 'USER_SYNC_SOURCE_IDENTITY_LOCKED'),
    );
  });

  it('saves another setting again when a confirmation was registered first', async () => {
    const source = await addSource();
    has([person('ada')]);
    const { id, shown } = await ready(source);
    // Another process registers the confirmation after this one has read the configuration.
    const registered = `userSync.sources.${source.id}.confirmedRunId`;
    store.beforeWrite = async () => {
      const { revision } = await store.read();
      await store.write([{ op: 'set', path: registered, value: id }], {
        expectedRevision: revision,
      });
    };
    expect((await update(source.id, { name: 'Renamed' })).status).toBe(200);
    expect((await store.read()).entries).toMatchObject({
      [`userSync.sources.${source.id}.name`]: 'Renamed',
      [registered]: id,
    });
    expect((await confirm(id, shown)).status).toBe(202);
    expect((await finished(id)).result).toBe('success');
  });

  it.each<Checkpoint>([
    'confirm:configRead',
    'confirm:draftRead',
    'confirm:registered',
  ])(
    'never writes the old directory when the source is changed at %s',
    async (checkpoint) => {
      const source = await addSource();
      has([person('ada')]);
      const { id, shown } = await ready(source);
      const held = holdAt(checkpoint);
      const confirming = confirm(id, shown);
      await held.reached;
      const changed = await update(source.id, { authenticator: 'spare' }, eve);
      held.release();
      const { status } = await confirming;
      expect(changed.status).toBe(200);
      expect(status).toBe(409);
      expect(await userOf({ username: 'ada' })).toBeUndefined();
      expect(await linksOf(source.id)).toEqual([]);
    },
  );

  it.each<Checkpoint>([
    'change:configRead',
    'change:draftHeld',
    'change:draftRead',
  ])(
    'never changes the directory of a sync confirmed at %s',
    async (checkpoint) => {
      const source = await addSource();
      has([person('ada')]);
      const { id, shown } = await ready(source);
      const held = holdAt(checkpoint);
      const changing = update(source.id, { authenticator: 'spare' }, eve);
      await held.reached;
      const confirmed = await confirm(id, shown);
      held.release();
      const changed = await changing;
      // Exactly one of the two goes ahead.
      expect([confirmed.status, changed.status]).toEqual(
        confirmed.status === 202
          ? [202, expect.toSatisfy((status) => status >= 400)]
          : [409, 200],
      );
      if (confirmed.status === 202) await finished(id);
      const authenticatorNow = (await send('GET', `/sources/${source.id}`)).body
        .data.authenticator;
      expect(authenticatorNow).toBe(
        confirmed.status === 202 ? 'corp' : 'spare',
      );
      expect(await linksOf(source.id)).toHaveLength(
        confirmed.status === 202 ? 1 : 0,
      );
    },
  );

  it('leaves a sync of the new directory alone when an older change goes on late', async () => {
    const source = await addSource();
    has([person('ada')]);
    const held = holdAt('change:configRead');
    const late = update(source.id, { authenticator: 'spare' });
    await held.reached;
    expect(
      (await update(source.id, { authenticator: 'spare' }, eve)).status,
    ).toBe(200);
    const { id, shown } = await ready(source);
    held.release();
    expect(await late).toMatchObject(refusal(409, 'USER_SYNC_SOURCE_CHANGED'));
    expect((await confirm(id, shown)).status).toBe(202);
    expect((await finished(id)).result).toBe('success');
  });

  /** A source that only recorded two people who had signed in before, so that it may still change. */
  const recorded = async () => {
    const source = await addSource();
    for (const id of ['ada', 'bob']) await signInWith('corp', person(id));
    has([person('ada'), person('bob')]);
    expect(await sync(source)).toMatchObject({ result: 'success', items: {} });
    const links = await linksOf(source.id);
    expect(links).toMatchObject([
      { ownedUserId: expect.any(String), sourceState: 'active' },
      { ownedUserId: expect.any(String), sourceState: 'active' },
    ]);
    return { source, links };
  };

  it.each(
    (
      [
        'change:configRead',
        'change:draftHeld',
        'change:draftRead',
        'the save fails',
        'other saves win every time',
      ] as const
    ).flatMap((stop) => [
      [stop, 'finished'] as const,
      [stop, 'waiting to be written'] as const,
    ]),
  )(
    'loses nothing about people when a change stops (%s) and the last sync is %s',
    async (stop, last) => {
      const { source, links } = await recorded();
      let waiting: string | undefined;
      if (last !== 'finished') {
        has([person('ada'), person('bob'), person('cid')]);
        const { id, shown } = await ready(source);
        const remove = stopAt('confirm:registered');
        expect((await confirm(id, shown)).status).toBe(500);
        remove();
        waiting = id;
      }
      if (stop === 'the save fails')
        store.beforeWrite = () => Promise.reject(new Error('stopped'));
      else if (stop === 'other saves win every time') {
        const other = async () => {
          await configure({ 'app.other': { value: randomUUID() } });
          store.beforeWrite = other;
        };
        store.beforeWrite = other;
      } else stopAt(stop);
      expect(
        (await update(source.id, { authenticator: 'spare' }, eve)).status,
      ).toBe(
        { 'the save fails': 503, 'other saves win every time': 409 }[
          stop as string
        ] ?? 500,
      );
      for (const done of release.splice(0)) done();
      store.beforeWrite = undefined;

      expect(await linksOf(source.id)).toEqual(links);
      expect(
        (await send('GET', `/sources/${source.id}`)).body.data.authenticator,
      ).toBe('corp');
      // Nothing was changed, so the sync that waits is still what it was.
      if (waiting) {
        expect(await get(waiting)).toMatchObject({
          phase: 'ready',
          invalidReason: null,
          counts: { created: 1 },
        });
        expect(
          await select('userSyncRunItems', { runId: waiting }),
        ).not.toEqual([]);
      }
      // It syncs as before, and still knows who has left.
      has([person('ada')]);
      expect(await sync(source)).toMatchObject({
        result: 'success',
        items: {
          bob: { result: 'reminder', notes: [{ code: 'SOURCE_MISSING' }] },
        },
      });
      expect(await userOf({ username: 'cid' })).toBeUndefined();
    },
  );

  it('keeps who the new directory recorded when an older change goes on late', async () => {
    const { source } = await recorded();
    const held = holdAt('change:configRead');
    const late = update(source.id, { authenticator: 'spare' });
    await held.reached;
    await update(source.id, { authenticator: 'spare' }, eve);
    const zoe = person('zoe', { id: 'z-1' });
    await signInWith('spare', zoe);
    has([zoe, person('yan', { id: 'y-1', disabled: true })]);
    expect(await sync(source)).toMatchObject({ items: {} });
    const links = await linksOf(source.id);
    expect(links).toMatchObject([{ externalId: 'z-1' }]);
    held.release();
    expect(await late).toMatchObject(refusal(409, 'USER_SYNC_SOURCE_CHANGED'));
    expect(await linksOf(source.id)).toEqual(links);
    has([]);
    expect((await sync(source)).items).toMatchObject({
      'z-1': { result: 'reminder', notes: [{ code: 'SOURCE_MISSING' }] },
    });
    // What was recorded in the first directory ended with that sync, so nobody there is missed.
    await update(source.id, { authenticator: 'corp' });
    has([person('ada')]);
    expect((await sync(source)).items).toEqual({});
  });

  it('offers a link that could not be written again, but only in the same directory', async () => {
    const source = await addSource();
    await addUser('Ada');
    has([person('ada', { name: 'Somebody else' })]);
    refuses.linkAccount = true;
    expect(await sync(source, always('link'))).toMatchObject({
      result: 'failed',
    });
    delete refuses.linkAccount;
    const offered = async () => {
      const id = await start(source);
      await read(id);
      return (await review(id))[0].preset;
    };
    expect(await offered()).toMatchObject({ action: 'link' });
    expect((await update(source.id, { name: 'Renamed' })).status).toBe(200);
    expect(await offered()).toMatchObject({ action: 'link' });
    await update(source.id, { authenticator: 'spare' });
    expect(await offered()).toBeNull();
  });

  it.each<[string, () => Promise<unknown>, () => Promise<unknown>]>([
    [
      'authenticator',
      () => update(moving, { authenticator: 'spare' }),
      () => update(moving, { authenticator: 'corp' }),
    ],
    [
      'external ID attribute',
      () => configure(authenticator('corp', { idAttribute: 'entryUUID' })),
      () => configure(authenticator('corp')),
    ],
  ])(
    'forgets people of another %s only once the new one is confirmed',
    async (_, away, home) => {
      const source = await addSource();
      moving = source.id;
      const names = ['Ada', 'Bob'];
      // They signed in before, so a sync only records them.
      for (const name of names)
        await signInWith('corp', person(name.toLowerCase()));
      has(names.map((name) => person(name.toLowerCase())));
      expect(await sync(source)).toMatchObject({
        counts: { created: 0, linked: 0, updated: 0 },
        items: {},
      });
      expect(await linksOf(source.id)).toHaveLength(2);
      await away();
      has([person('grace', { id: 'g-1' })]);
      const id = await start(source);
      await read(id);
      const shown = await preview(id);
      expect(await itemsOf(id, `&planVersion=${shown.planVersion}`)).toEqual({
        'g-1': expect.objectContaining({ result: 'create' }),
      });
      expect(await linksOf(source.id)).toHaveLength(2);

      // Back in the old one, what is known about it counts again.
      await home();
      has([person('ada')]);
      const back = await sync(source);
      expect(back.items).toMatchObject({
        bob: { result: 'reminder', notes: [{ code: 'SOURCE_MISSING' }] },
      });

      await away();
      has([person('grace', { id: 'g-1' })]);
      await sync(source);
      expect(
        (await linksOf(source.id)).map(({ externalId }) => externalId),
      ).toEqual(['g-1']);
    },
  );

  it('asks again about who was always ignored in another directory', async () => {
    const source = await addSource();
    await addUser('Ada');
    has([person('ada', { name: 'Somebody else' })]);
    await sync(source, always('ignoreAlways'));
    const ignored = async () =>
      (await send('GET', `/sources/${source.id}/ignoredItems`)).body.meta.total;
    expect(await ignored()).toBe(1);
    // The same external ID may be another person there.
    await update(source.id, { authenticator: 'spare' });
    expect(await ignored()).toBe(0);
    expect((await read(await start(source))).reviewCount).toBe(1);
    expect(
      await select('userSyncDecisions', { action: 'ignoreAlways' }),
    ).toHaveLength(1);
    // Back in the first one, the choice counts again.
    await update(source.id, { authenticator: 'corp' });
    expect(await ignored()).toBe(1);
    expect((await sync(source)).items).toMatchObject({
      ada: { result: 'ignore', notes: [{ code: 'IGNORED_ALWAYS' }] },
    });
  });

  it('cannot be synced once its external ID changed after writing, until that is undone', async () => {
    const source = await addSource();
    has([person('ada')]);
    await sync(source);
    await configure(authenticator('corp', { idAttribute: 'entryUUID' }));
    expect(await send('POST', `/sources/${source.id}/startSync`)).toMatchObject(
      refusal(400, 'USER_SYNC_SOURCE_UNAVAILABLE', {
        problems: ['identityChanged'],
      }),
    );
    expect((await send('GET', '/sources')).body.data[0].problems).toEqual([
      'identityChanged',
    ]);
    await configure(authenticator('corp'));
    const count = (await select('user')).length;
    expect(await sync(source)).toMatchObject({ result: 'success', items: {} });
    expect(await select('user')).toHaveLength(count);
  });

  it('does not double anybody when it is deleted and added again', async () => {
    const source = await addSource();
    has([person('ada'), person('bob', { email: undefined })]);
    const { id } = await sync(source);
    await send('DELETE', `/sources/${source.id}`);
    expect(await linksOf(source.id)).toEqual([]);
    expect((await send('GET', '/runs')).body.data).toMatchObject([
      { id, sourceName: source.name, sourceDeleted: true },
    ]);
    expect((await send('GET', '/runSources')).body).toEqual({
      data: [{ sourceId: source.id, sourceName: source.name, deleted: true }],
      meta: { total: 1 },
    });
    const count = (await select('user')).length;
    expect(await sync(await addSource())).toMatchObject({
      result: 'success',
      items: {},
    });
    expect(await select('user')).toHaveLength(count);
  });

  it('works with an authenticator that is turned off, but not without syncing users', async () => {
    const source = await addSource();
    await configure(authenticator('corp', { enabled: false }));
    has([person('ada')]);
    expect((await sync(source)).counts.created).toBe(1);
    const departments = await addSource({
      authenticator: 'spare',
      users: {
        enabled: false,
        linkByUsername: true,
        linkByEmail: true,
        createAccounts: true,
      },
      departments: {
        enabled: true,
        parentId: null,
        createDepartment: false,
        departmentName: null,
      },
    });
    expect(
      await send('POST', `/sources/${departments.id}/startSync`),
    ).toMatchObject(refusal(400, 'USER_SYNC_USERS_OFF'));
  });
});

describe('one person in two sources', () => {
  const pair = async () => ({
    company: await addSource(),
    plant: await addSource({ authenticator: 'spare' }),
  });
  const owner = async () =>
    (
      await select<{ sourceId: string; ownedUserId: string | null }>(
        'userSyncUsers',
      )
    ).filter(({ ownedUserId }) => ownedUserId)[0]?.sourceId;

  it('is updated by the first one however often they take turns', async () => {
    await configure({
      ...authenticator('corp', { updateEmail: true }),
      ...authenticator('spare', { updateEmail: true }),
    });
    const { company, plant } = await pair();
    const roger = person('roger');
    has([roger]);
    await sync(company);
    has([person('roger', { id: 'p-9', email: 'roger@plant.example.com' })]);
    expect((await sync(plant, always('link'))).items).toMatchObject({
      'p-9': {
        result: 'link',
        notes: [
          { code: 'LINKED_AUTO' },
          { code: 'PROFILE_KEPT', params: { sourceName: company.name } },
        ],
      },
    });
    for (let round = 0; round < 2; round += 1) {
      has([roger]);
      expect((await sync(company)).items).toEqual({});
      has([person('roger', { id: 'p-9', email: 'roger@plant.example.com' })]);
      expect((await sync(plant)).items).toEqual({});
      expect((await userOf({ username: 'roger' })).email).toBe(
        'roger@example.com',
      );
    }
  });

  it('changes hands only after a complete read once the first one lost them', async () => {
    const { company, plant } = await pair();
    has([person('roger')]);
    await sync(company);
    const inPlant = person('roger', { id: 'p-9', name: 'Roger' });
    has([inPlant]);
    await sync(plant);
    const renamed = { ...inPlant, name: 'Roger of the plant' };
    const broken = [{ item: 'cn=x', code: 'UNREADABLE' as const }];

    // Not read is not gone.
    has([], broken);
    await sync(company);
    has([renamed]);
    expect((await sync(plant)).items).toEqual({});
    expect(await owner()).toBe(company.id);

    has([]);
    await sync(company);
    has([renamed], broken);
    expect((await sync(plant)).items).toEqual({});
    has([renamed]);
    expect((await sync(plant)).items).toMatchObject({
      'p-9': {
        result: 'update',
        notes: [{ code: 'PROFILE_TAKEN', params: { sourceName: plant.name } }],
      },
    });
    expect(await owner()).toBe(plant.id);
    expect((await userOf({ username: 'roger' })).name).toBe(
      'Roger of the plant',
    );

    // Coming back does not take them over again.
    has([person('roger')]);
    expect((await sync(company)).items).toEqual({});
    expect(await owner()).toBe(plant.id);
  });

  it('is linked instead of created when the old directory is replaced', async () => {
    const old = await addSource();
    has([person('ada')]);
    await sync(old);
    await send('DELETE', `/sources/${old.id}`);
    const next = await addSource({ authenticator: 'spare' });
    has([person('ada', { id: 'new-id' })]);
    const count = (await select('user')).length;
    expect((await sync(next)).items).toMatchObject({
      'new-id': { result: 'link' },
    });
    expect(await select('user')).toHaveLength(count);
    expect(await owner()).toBe(next.id);
  });
});

describe('the history', () => {
  it('pages, and filters by source and several results', async () => {
    const source = await addSource();
    const other = await addSource({ authenticator: 'spare' });
    has([person('ada')]);
    await sync(source);
    has([person('ada'), person('bob')]);
    refuses.createUser = true;
    const failed = await sync(source);
    delete refuses.createUser;
    has([person('zoe', { id: 'z-1' })]);
    await sync(other);
    const list = async (query: string) =>
      (await send('GET', `/runs?${query}`)).body;
    expect((await list('')).data.map((run: any) => run.sourceId)).toEqual([
      other.id,
      source.id,
      source.id,
    ]);
    expect(await list('result=partial,failed')).toMatchObject({
      data: [{ id: failed.id, result: 'failed', counts: { errors: 1 } }],
      meta: { total: 1 },
    });
    expect(await list(`sourceId=${source.id}&pageSize=1&page=2`)).toMatchObject(
      {
        data: [{ result: 'success' }],
        meta: { total: 2, page: 2, pageSize: 1 },
      },
    );
    expect((await list('result=nonsense')).error).toBeTruthy();
  });
});
