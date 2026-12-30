import {
  checkDirectory,
  departmentOperations as ops,
  readDirectory,
} from '../../server/directory-operations/index.js';
import { randomUUID } from 'node:crypto';
import { signIn } from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication/server';
import { createAppTest, type TestApp } from '@nocobase/app-testing/server';
import {
  findUndeclaredApiRoutes,
  findApiDocumentSchemaProblems,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';
import { expect, vi } from 'vitest';
import { z } from 'zod';
import {
  departmentExtensionsToken,
  type DirectoryChange,
} from '../../server/tokens.js';
import { mutate } from '../../server/directory.js';
import { startDay } from '../../server/storage.js';
import { departmentServer } from './app.js';
const test = createAppTest({ createServer: departmentServer() });
function json(method: string, body?: object) {
  return {
    method,
    headers: { origin: 'http://localhost', 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
}
async function account(app: TestApp, name: string, actions: string[] = []) {
  const key = 'directory-' + randomUUID(),
    email = key + '@example.com',
    password = randomUUID();
  expect(
    (
      await app.request(
        '/auth/sign-up/email',
        json('POST', { name, email, password }),
      )
    ).status,
  ).toBe(200);
  const session = await signIn(app, { email, password });
  const sets =
    app.application.container.resolve(authorizationToken).permissionSets;
  if (actions.length) {
    await sets.create({
      key,
      grants: [
        {
          resource: { type: 'resource', id: 'department' },
          actions: actions.map((action) => ({ action })),
        },
      ],
    });
    await sets.assign({
      subject: { type: 'user', id: session.user.id },
      permissionSet: key,
    });
  }
  return session;
}
test('documents management routes', async ({ testApp }) => {
  const app = testApp.application;
  const doc = await generateApiDocument(app, {
    info: { title: 'Departments', version: '1' },
  });
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  expect(findApiDocumentSchemaProblems(doc)).toEqual([]);
});
test('manages multiple roots, assignments and user lifecycle atomically', async ({
  testApp,
}) => {
  const admin = await account(testApp, 'Owner', ['read', 'manage']);
  const member = await account(testApp, 'Member');
  const id = member.user.id;
  const extensions = testApp.application.container.resolve(
    departmentExtensionsToken,
  );
  const changes: DirectoryChange[] = [];
  const stopListening = extensions.changeListeners.add(async (change) => {
    changes.push(change);
  });
  expect(() =>
    extensions.changeListeners.add(extensions.changeListeners.list()[0]!),
  ).toThrow(/Duplicate/);
  const call = async (
    path: string,
    method = 'GET',
    body?: object,
    status = 200,
  ) => {
    const res = await admin.fetch('/departments' + path, json(method, body));
    if (res.status !== status)
      throw new Error(path + ' ' + res.status + ' ' + (await res.text()));
    if (status !== 204) return res.json();
  };
  expect((await member.fetch('/departments/tree')).status).toBe(403);
  expect((await member.fetch('/departments', json('POST', {}))).status).toBe(
    403,
  );
  const create = async (name: string, parentId: string | null = null) =>
    (await call('', 'POST', { name, parentId }, 201)).data.id;
  const a = await create('Sales'),
    b = await create('Engineering'),
    c = await create('East', a);
  const p = (await call('/job-titles', 'POST', { name: 'Director' }, 201)).data
    .id;
  const add = (dep: string, status = 200) =>
    call(
      '/' + dep + '/addMembers',
      'POST',
      { members: [{ userId: id, jobTitleId: p, isLeader: true }] },
      status,
    );
  await add(c);
  await add(b);
  await add(b, 400);
  expect((await call('/tree')).data.totals.assigned).toBe(1);
  expect(
    (await call('/members?departmentId=' + a + '&includeDescendants=true'))
      .data[0].assignments,
  ).toHaveLength(1);
  // Members match by name or username, inside the filters around it, and an empty text matches everyone.
  const found = async (query: string) =>
    (await call('/members?' + query)).data.map(
      (row: { user: { id: string } }) => row.user.id,
    );
  expect(await found('search=embe')).toEqual([id]);
  expect(await found('search=embe&assignment=unassigned')).toEqual([]);
  expect(await found(`search=owner&departmentId=${b}`)).toEqual([]);
  expect(await found('search=')).toEqual(await found(''));
  expect((await call('/users/' + id)).data.assignments[0].departmentId).toBe(c);
  await call('/' + a, 'PATCH', { parentId: c }, 400);
  await call('', 'POST', { name: 'Bad/Path', parentId: null }, 400);
  await call('', 'POST', { name: 'Sales', parentId: null }, 409);
  for (const [locale, { default: copy }] of [
    ['ja-JP', await import('../../server/locales/ja-JP.js')],
    ['zh-CN', await import('../../server/locales/zh-CN.js')],
  ] as const) {
    const request = json('POST', { name: 'Sales', parentId: null });
    const refused = await admin.fetch('/departments', {
      ...request,
      headers: { ...request.headers, 'accept-language': locale },
    });
    expect((await refused.json()).error.localizedMessage).toEqual({
      locale,
      message: copy.errors.DEPARTMENT_NAME_TAKEN,
    });
  }
  await call('/job-titles/' + p, 'PATCH', { enabled: false });
  expect((await call('/job-titles?status=disabled')).data[0]).toMatchObject({
    activeCount: 1,
    departmentCount: 2,
    everUsed: true,
  });
  await call('/job-titles/' + p, 'DELETE', undefined, 400);
  const api = testApp.application.container.resolve(
    userAdministrationServiceToken,
  );
  await api.disable(id);
  expect((await call('/people?search=Member')).data[0].disabled).toBe(true);
  expect((await call('/search?q=East')).data.departments.total).toBe(1);
  const getPrimary = () =>
    testApp.connection.query
      .selectFrom('user')
      .where('id', '=', id)
      .value('departmentId');
  expect(await getPrimary()).toBe(c);
  const assign = (departmentId: string, isPrimary: boolean) => ({
    departmentId,
    isPrimary,
    isLeader: true,
    jobTitleId: p,
  });
  const replace = '/users/' + id + '/replaceAssignments';
  await call(
    replace,
    'POST',
    { assignments: [assign(c, true), assign(b, true)] },
    400,
  );
  await call(replace, 'POST', { assignments: [assign(a, true)] }, 400);
  await call(
    replace,
    'POST',
    { assignments: [assign(c, true)], extensions: { other: {} } },
    400,
  );
  await call(replace, 'POST', {
    assignments: [assign(c, true), assign(b, false)],
  });
  const getExpected = async (dep: string) => {
    const { data } = await call('/' + dep);
    return { count: data.memberCount, version: data.membersVersion };
  };
  const expected = await getExpected(c);
  const transfer = {
    members: { expected, default: { departmentId: b }, groups: [] },
    records: { mode: 'transfer', departmentId: b },
  };
  const stale = await call(
    '/' + c + '/remove',
    'POST',
    {
      ...transfer,
      members: {
        ...transfer.members,
        expected: { count: 1, version: 'stale' },
      },
    },
    409,
  );
  expect(JSON.stringify(stale)).toContain('MEMBERS_CHANGED');
  await call('/' + c + '/remove', 'POST', transfer, 204);
  expect(await getPrimary()).toBe(b);
  const removal = changes.at(-1)!;
  expect(removal).toMatchObject({
    operation: 'extension',
    actorId: admin.user.id,
  });
  expect(removal.before.departments.has(c)).toBe(true);
  expect(removal.after.departments.has(c)).toBe(false);
  expect(removal.removedDepartments.get(c)).toMatchObject({
    records: { mode: 'transfer', departmentId: b },
    members: [{ userId: id, to: b, wasPrimary: true }],
  });
  // A listener that throws rolls the whole write back.
  const refuse = extensions.changeListeners.add(async () => {
    throw new Error('listener refused');
  });
  await call('/job-titles', 'POST', { name: 'Refused' }, 500);
  refuse();
  expect((await call('/job-titles?search=Refused')).data).toEqual([]);
  const rows = await testApp.connection
    .repository('departmentScopeEntries')
    .findMany({ filter: { departmentId: c } });
  expect(rows).toMatchObject([{ ancestorId: b, mode: 'self' }]);
  await testApp.connection.query
    .updateTable('user')
    .set({ departmentId: a })
    .where('id', '=', id)
    .execute();
  expect(
    (await call('/users/syncPrimaryDepartments', 'POST', { dryRun: true })).data
      .updated,
  ).toBe(1);
  expect(await getPrimary()).toBe(a);
  await call('/users/syncPrimaryDepartments', 'POST', {});
  expect(await getPrimary()).toBe(b);
  const stop = testApp.application.container
    .resolve(departmentExtensionsToken)
    .onUserRemoved.add(async () => {
      throw new Error('rollback');
    });
  await expect(api.remove(id, admin.user.id)).rejects.toThrow();
  stop();
  expect(await getPrimary()).toBe(b);
  expect((await call('/users/' + id)).data.assignments).toHaveLength(1);
  await api.remove(id, admin.user.id);
  expect(await getPrimary()).toBeNull();
  expect(changes.at(-1)).toMatchObject({ operation: 'userRemoval' });
  expect(changes.at(-1)!.before.assignments.get(id)).toHaveLength(1);
  stopListening();
  expect((await getExpected(b)).count).toBe(0);
  await call(
    '/' + b + '/remove',
    'POST',
    {
      members: { expected: await getExpected(b), groups: [] },
      records: { mode: 'archive' },
    },
    204,
  );
  expect(
    await testApp.connection
      .repository('departmentScopeEntries')
      .findMany({ filter: { departmentId: c } }),
  ).toEqual([]);
});
test('serializes competing siblings and rejects user profile overrides', async ({
  testApp,
}) => {
  const manager = await account(testApp, 'Editor', ['manage']);
  const create = () =>
    manager.fetch(
      '/departments',
      json('POST', { name: 'Concurrent', parentId: null }),
    );
  expect(
    (await Promise.all([create(), create()])).map((r) => r.status).sort(),
  ).toEqual([201, 409]);
  const { CreateUserInput, UpdateUserInput } =
    await import('@nocobase/app-plugin-users/server/route-kit');
  const profile = {
    name: 'Alice',
    email: 'alice@example.test',
    password: randomUUID(),
  };
  expect(CreateUserInput.safeParse(profile).success).toBe(true);
  expect(
    CreateUserInput.safeParse({ ...profile, departmentId: 'forged' }).success,
  ).toBe(false);
  expect(
    UpdateUserInput.safeParse({ name: 'Alice', departmentId: 'forged' })
      .success,
  ).toBe(false);
});
for (const other of ['rename', 'removal'])
  test(`refuses a save whose lock expired once another process saved a ${other}`, async ({
    testApp,
  }) => {
    const { connection: db, application } = testApp;
    const container = application.container;
    const ext = container.resolve(departmentExtensionsToken);
    const manager = await account(testApp, 'Slow editor', ['manage']);
    const [team, parent] = [randomUUID(), randomUUID()];
    await ext.mutate(manager.user.id, async (d) => {
      for (const id of [team, parent])
        ops.createDepartment(d, id, { name: id, parentId: null });
    });
    const tables = [
      'departments',
      'departmentAssignments',
      'departmentScopeEntries',
      'departmentDirectoryState',
    ];
    const state = () =>
      Promise.all(tables.map((name) => db.repository(name).findMany()));
    let expected = await state();
    // Server databases commit the other save on its own connection. SQLite has a single one, so there it shares the
    // transaction and is rolled back with it.
    const concurrent = ['postgres', 'mysql'].includes(
      process.env.NOCOBASE_TEST_DB_DIALECT ?? '',
    );
    let paused = false;
    // Runs after the departments were read, as if this process had been paused there.
    const release = ext.superiorEdges.register({
      key: 'pause',
      title: 'Pause',
      edges: async () => ({}),
      all: async (connection) => {
        if (paused) return {};
        paused = true;
        await mutate(
          container,
          manager.user.id,
          async (d) => {
            if (other === 'rename')
              ops.updateDepartment(d, team, { name: 'Renamed' });
            else
              ext.removeDepartment(d, team, {
                members: new Map(),
                records: { mode: 'archive' },
              });
          },
          concurrent ? {} : { connection },
        );
        if (concurrent) expected = await state();
        return {};
      },
    });
    // After its lease, both processes believe they hold the directory lock.
    const lock = vi
      .spyOn(container.resolve(concurrencyServiceToken), 'getManager')
      .mockResolvedValue({
        createSynchronous: async () => ({
          tryRun: async (fn: () => unknown) => ({
            acquired: true,
            value: await fn(),
          }),
        }),
      } as never);
    try {
      const res =
        other === 'rename'
          ? await manager.fetch(
              '/departments/' + team,
              json('PATCH', { parentId: parent }),
            )
          : await manager.fetch(
              '/departments/' + team + '/addMembers',
              json('POST', {
                members: [
                  {
                    userId: manager.user.id,
                    jobTitleId: null,
                    isLeader: false,
                  },
                ],
              }),
            );
      expect(paused).toBe(true);
      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({
        error: { reason: 'LOCK_TIMEOUT' },
      });
      expect(await state()).toEqual(expected);
    } finally {
      lock.mockRestore();
      release();
    }
  });
/** Runs `other` once, after the next save has committed and released the directory lock but before it answers. */
async function afterNextSave(app: TestApp, other: () => Promise<void>) {
  const manager = await app.application.container
    .resolve(concurrencyServiceToken)
    .getManager();
  const create = manager.createSynchronous.bind(manager);
  let pending = true;
  const spy = vi
    .spyOn(manager, 'createSynchronous')
    .mockImplementation(async (name, ...rest) => {
      const lock = await create(name, ...rest);
      if (name !== 'department:directory' || !pending) return lock;
      pending = false;
      const tryRun = lock.tryRun.bind(lock);
      vi.spyOn(lock, 'tryRun').mockImplementationOnce(async (fn, ms) => {
        const outcome = await tryRun(fn, ms);
        await other();
        return outcome;
      });
      return lock;
    });
  return () => spy.mockRestore();
}
/** An administrator whose saves another administrator's request can follow before they answer. */
async function racingAdmin(app: TestApp) {
  const admin = await account(app, 'Saver', ['read', 'manage']);
  const send = (path: string, method: string, body?: object) =>
    admin.fetch('/departments' + path, json(method, body));
  return {
    id: admin.user.id,
    send,
    create: async (name: string): Promise<string> =>
      (await (await send('', 'POST', { name, parentId: null })).json()).data.id,
    department: (name: string) =>
      app.connection.query
        .selectFrom('departments')
        .where('name', '=', name)
        .select(['id', 'deletedAt'])
        .executeTakeFirstOrThrow<{ id: string; deletedAt: unknown }>(),
    async remove(id: string) {
      const { data } = await (await send('/' + id, 'GET')).json();
      const removed = await send('/' + id + '/remove', 'POST', {
        members: {
          expected: { count: data.memberCount, version: data.membersVersion },
          groups: [],
          default: 'leave',
        },
        records: { mode: 'archive' },
      });
      expect(removed.status).toBe(204);
    },
    async raced(save: () => Promise<Response>, other: () => Promise<void>) {
      let ran = false;
      const restore = await afterNextSave(app, async () => {
        await other();
        ran = true;
      });
      try {
        const response = await save();
        expect(ran).toBe(true);
        return { status: response.status, body: await response.json() };
      } finally {
        restore();
      }
    },
  };
}
test('answers a created department that is deleted right after', async ({
  testApp,
}) => {
  const admin = await racingAdmin(testApp);
  const name = 'Short-lived';
  expect(
    await admin.raced(
      () => admin.send('', 'POST', { name, parentId: null }),
      async () => admin.remove((await admin.department(name)).id),
    ),
  ).toMatchObject({ status: 201, body: { data: { name, path: name } } });
  expect((await admin.department(name)).deletedAt).not.toBeNull();
});
test('answers an updated department that is deleted right after', async ({
  testApp,
}) => {
  const admin = await racingAdmin(testApp);
  const id = await admin.create('Old name');
  expect(
    await admin.raced(
      () => admin.send('/' + id, 'PATCH', { name: 'New name' }),
      () => admin.remove(id),
    ),
  ).toMatchObject({ status: 200, body: { data: { id, name: 'New name' } } });
  expect((await admin.department('New name')).deletedAt).not.toBeNull();
});
test('answers the saved assignments of an account that is deleted right after', async ({
  testApp,
}) => {
  const admin = await racingAdmin(testApp);
  const userId = (await account(testApp, 'Leaver')).user.id;
  const departmentId = await admin.create('Last team');
  const users = testApp.application.container.resolve(
    userAdministrationServiceToken,
  );
  expect(
    await admin.raced(
      () =>
        admin.send('/users/' + userId + '/replaceAssignments', 'POST', {
          assignments: [
            {
              departmentId,
              jobTitleId: null,
              isPrimary: true,
              isLeader: false,
            },
          ],
        }),
      () => users.remove(userId, admin.id),
    ),
  ).toMatchObject({
    status: 200,
    body: { data: { assignments: [{ departmentId }] } },
  });
  expect(
    await testApp.connection.query
      .selectFrom('departmentAssignments')
      .where('departmentId', '=', departmentId)
      .pluck<string>('userId'),
  ).toEqual([userId]);
});
test('writes nothing when a save fails, also while reading its answer', async ({
  testApp,
}) => {
  const admin = await account(testApp, 'Refused', ['read', 'manage']);
  const id = admin.user.id;
  const send = async (path: string, method: string, body?: object) => {
    const response = await admin.fetch(
      '/departments' + path,
      json(method, body),
    );
    return { status: response.status, body: await response.json() };
  };
  const stored = async () => ({
    departments: await testApp.connection.query
      .selectFrom('departments')
      .select(['id', 'name', 'parentId'])
      .orderBy('id')
      .execute(),
    assignments: await testApp.connection.query
      .selectFrom('departmentAssignments')
      .where('userId', '=', id)
      .select(['id', 'departmentId', 'endedAt'])
      .execute(),
    primary: await testApp.connection.query
      .selectFrom('user')
      .where('id', '=', id)
      .value('departmentId'),
  });
  const create = (name: string) => send('', 'POST', { name, parentId: null });
  await create('Taken');
  const { data: own } = (await create('Own')).body;
  const assign = (departmentId: string) =>
    send('/users/' + id + '/replaceAssignments', 'POST', {
      assignments: [
        { departmentId, jobTitleId: null, isPrimary: true, isLeader: false },
      ],
    });
  const before = await stored();
  expect(await create('Taken')).toMatchObject({
    status: 409,
    body: { error: { reason: 'DEPARTMENT_NAME_TAKEN' } },
  });
  expect(await send('/' + own.id, 'PATCH', { name: 'Taken' })).toMatchObject({
    status: 409,
    body: { error: { reason: 'DEPARTMENT_NAME_TAKEN' } },
  });
  expect((await assign('missing')).status).toBe(400);
  const { memberEditor } = testApp.application.container.resolve(
    departmentExtensionsToken,
  );
  const unregister = memberEditor.register({
    key: 'unreadable',
    schema: z.unknown(),
    load: async () => {
      throw new Error('unreadable');
    },
    apply: async () => undefined,
  });
  try {
    expect((await assign(own.id)).status).toBe(500);
  } finally {
    unregister();
  }
  expect(await stored()).toEqual(before);
  expect((await assign(own.id)).status).toBe(200);
});
test('rejects a mixed reporting cycle and rolls back the proposed leader', async ({
  testApp,
}) => {
  const manager = await account(testApp, 'Manager', ['read', 'manage']);
  const staff = await account(testApp, 'Staff');
  const created = await manager.fetch(
    '/departments',
    json('POST', { name: 'Support', parentId: null }),
  );
  const id = (await created.json()).data.id;
  const url = '/departments/' + id;
  expect(
    (
      await manager.fetch(
        url + '/addMembers',
        json('POST', {
          members: [
            { userId: staff.user.id, isLeader: false, jobTitleId: null },
          ],
        }),
      )
    ).status,
  ).toBe(200);
  const ext = testApp.application.container.resolve(departmentExtensionsToken);
  const off = ext.superiorEdges.register({
    key: 'external',
    title: 'External',
    all: async () => ({ [manager.user.id]: [staff.user.id] }),
    edges: async () => ({}),
  });
  const assign = () =>
    manager.fetch(url, json('PATCH', { leaderIds: [manager.user.id] }));
  try {
    const res = await assign();
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: {
        reason: 'REPORTING_CYCLE',
        metadata: { chain: ['Staff', 'Manager', 'Staff'] },
      },
    });
    expect((await (await manager.fetch(url)).json()).data.leaders).toEqual([]);
  } finally {
    off();
  }
  expect((await assign()).status).toBe(200);
  const info = (await (await manager.fetch(url)).json()).data;
  expect(info.memberCount).toBe(2);
  expect(info.leaders[0].id).toBe(manager.user.id);
  expect(
    (
      await manager.fetch(
        url + '/remove',
        json('POST', { padding: 'a'.repeat(4194304) }),
      )
    ).status,
  ).toBe(413);
});
test('keeps each assignment start day through a directory draft', async ({
  testApp,
}) => {
  const manager = await account(testApp, 'Dated manager', ['read', 'manage']);
  const staff = await account(testApp, 'Dated staff');
  const created = await manager.fetch(
    '/departments',
    json('POST', { name: 'Dated', parentId: null }),
  );
  const departmentId = (await created.json()).data.id;
  const url = '/departments/' + departmentId;
  const ext = testApp.application.container.resolve(departmentExtensionsToken);
  const userId = staff.user.id;
  const stored = async () => {
    const rows = await testApp.connection.query
      .selectFrom('departmentAssignments')
      .select(['startedAt', 'updatedAt'])
      .where('userId', '=', userId)
      .where('endedAt', 'is', null)
      .execute<{ startedAt: Date | string; updatedAt: Date | string }>();
    expect(rows).toHaveLength(1);
    return {
      day: startDay(rows[0].startedAt),
      updatedAt: +new Date(rows[0].updatedAt),
    };
  };
  const write = (startedAt?: string) =>
    ext.mutate(manager.user.id, async (draft) => {
      draft.assignments.set(userId, [
        {
          departmentId,
          jobTitleId: null,
          isPrimary: true,
          isLeader: false,
          ...(startedAt ? { startedAt } : {}),
        },
      ]);
    });
  const read = () =>
    ext.mutate(manager.user.id, async (draft) => draft.assignments.get(userId));

  await write('2025-03-01');
  expect(await stored()).toMatchObject({ day: '2025-03-01' });
  expect(await read()).toMatchObject([
    { departmentId, startedAt: '2025-03-01' },
  ]);
  const first = await stored();
  // The same day, or no day at all, leaves the row untouched.
  await write('2025-03-01');
  await write();
  expect(await stored()).toEqual(first);
  // Another day is written, at the turn of a year and on a leap day.
  for (const day of ['2025-12-31', '2026-01-01', '2024-02-29']) {
    await write(day);
    expect((await stored()).day).toBe(day);
  }
  // A day the server's time zone skips is refused rather than stored as the next day, and the stored one stays.
  const zone = process.env.TZ;
  process.env.TZ = 'Pacific/Apia';
  try {
    await expect(write('2011-12-30')).rejects.toMatchObject({
      reason: 'INVALID_INPUT',
    });
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
  expect((await stored()).day).toBe('2024-02-29');
  // Editing the assignment through the members page keeps its start.
  expect(
    (
      await manager.fetch(
        '/departments/users/' + userId + '/replaceAssignments',
        json('POST', {
          assignments: [
            { departmentId, isPrimary: true, isLeader: true, jobTitleId: null },
          ],
        }),
      )
    ).status,
  ).toBe(200);
  expect((await stored()).day).toBe('2024-02-29');
  // A member added without a day starts today.
  const other = await account(testApp, 'Dated newcomer');
  expect(
    (
      await manager.fetch(
        url + '/addMembers',
        json('POST', {
          members: [
            { userId: other.user.id, isLeader: false, jobTitleId: null },
          ],
        }),
      )
    ).status,
  ).toBe(200);
  const newcomer = await testApp.connection.query
    .selectFrom('departmentAssignments')
    .select(['startedAt'])
    .where('userId', '=', other.user.id)
    .executeTakeFirstOrThrow<{ startedAt: Date | string }>();
  expect(startDay(newcomer.startedAt)).toBe(startDay(new Date()));
});

test('commits child and parent removals with new assignments, record recipients and reusable title names', async ({
  testApp,
}) => {
  const container = testApp.application.container;
  const ext = container.resolve(departmentExtensionsToken);
  const {
    user: { id: userId },
  } = await account(testApp, 'Directory member');
  const [parent, child, first, second, a, b, c, replacement] = Array.from(
    { length: 8 },
    () => randomUUID(),
  ) as string[];
  const read = () => readDirectory(container, testApp.connection);
  const archive = { mode: 'archive' } as const;
  await ext.mutate(userId, async (d) => {
    ops.createDepartment(d, parent, { name: 'Parent', parentId: null });
    ops.createDepartment(d, child, { name: 'Child', parentId: parent });
    for (const [id, name] of [
      [a, 'Alpha'],
      [b, 'Beta'],
      [c, 'Gamma'],
    ] as const)
      ops.createJobTitle(d, id, { name });
    ops.addMembers(d, child, {
      members: [{ userId, jobTitleId: a, isLeader: false }],
    });
  });
  const before = await read();
  await ext.mutate(userId, async (d) => {
    for (const id of [first, second]) {
      ops.createDepartment(d, id, { name: id, parentId: null });
      ops.addMembers(d, id, {
        members: [{ userId, jobTitleId: null, isLeader: false }],
      });
    }
    const remove = {
      members: new Map([[userId, 'leave' as const]]),
      records: { mode: 'transfer' as const, departmentId: first },
    };
    expect(() => ext.removeDepartment(d, parent, remove)).toThrow(
      'department has children',
    );
    expect(() =>
      ext.removeDepartment(d, child, { members: new Map(), records: archive }),
    ).toThrow('member disposition required');
    ext.removeDepartment(d, child, remove);
    ext.removeDepartment(d, parent, { members: new Map(), records: archive });
    ops.updateJobTitle(d, a, { name: 'Beta' });
    ops.updateJobTitle(d, b, { name: 'Alpha' });
    await ops.deleteJobTitle(d, c, () => false);
    ops.createJobTitle(d, replacement, { name: 'Gamma' });
    expect(checkDirectory(before, d)).toEqual([]);
  });
  const after = await read();
  expect(after.departments.has(child)).toBe(false);
  expect(after.departments.has(parent)).toBe(false);
  expect(
    after.assignments.get(userId)?.find((r) => r.isPrimary)?.departmentId,
  ).toBe(first);
  expect(
    [a, b, c, replacement].map((id) => after.jobTitles.get(id)?.name),
  ).toEqual(['Beta', 'Alpha', undefined, 'Gamma']);
  await expect(
    ext.mutate(userId, async (d) => {
      ops.removeDepartment(d, first, {
        members: new Map([[userId, 'leave']]),
        records: { mode: 'transfer', departmentId: second },
      });
      ops.removeDepartment(d, second, {
        members: new Map([[userId, 'leave']]),
        records: archive,
      });
      ops.updateJobTitle(d, a, { name: 'Alpha' });
      expect(checkDirectory(after, d).map((p) => p.reason)).toEqual([
        'REFERENCED_RESOURCE_NOT_FOUND',
        'JOB_TITLE_NAME_TAKEN',
      ]);
    }),
  ).rejects.toThrow('referenced resource not found');
  expect((await read()).departments.has(first)).toBe(true);
});

test('saves distinct names, parents and dispositions across batches in one transaction', async ({
  testApp,
}) => {
  const db = testApp.connection,
    container = testApp.application.container;
  const ext = container.resolve(departmentExtensionsToken);
  const actor = (await account(testApp, 'Directory editor')).user.id;
  const ids = Array.from({ length: 201 }, () => randomUUID());
  const parent = randomUUID();
  await ext.mutate(actor, async (d) => {
    for (const id of [parent, ...ids])
      ops.createDepartment(d, id, { name: id, parentId: null });
  });
  const save = () =>
    ext.mutate(actor, async (d) => {
      for (const [i, id] of ids.entries()) {
        if (i < 101)
          ops.updateDepartment(d, id, {
            name: "Team ' " + i,
            parentId: i % 2 ? parent : null,
          });
        else
          ext.removeDepartment(d, id, {
            members: new Map(),
            records:
              i % 2
                ? { mode: 'archive' }
                : { mode: 'transfer', departmentId: parent },
          });
      }
    });
  const release = ext.changeListeners.add(async () => {
    throw new Error('reject directory write');
  });
  try {
    await expect(save()).rejects.toThrow('reject directory write');
    const before = await readDirectory(container, db);
    for (const id of ids) expect(before.departments.get(id)?.name).toBe(id);
  } finally {
    release();
  }
  await save();
  const rows = await db
    .repository('departments')
    .findMany({ filter: (f) => f.string('id').in(ids) });
  const saved = new Map(rows.map((row) => [row.id, row]));
  for (const [i, id] of ids.entries()) {
    if (i < 101)
      expect(saved.get(id)).toMatchObject({
        name: "Team ' " + i,
        parentId: i % 2 ? parent : null,
        deletedAt: null,
      });
    else
      expect(saved.get(id)).toMatchObject({
        deletedById: actor,
        recordsDisposition: i % 2 ? 'archive' : 'transfer',
        recordsTransferredToId: i % 2 ? null : parent,
      });
  }
  expect(
    new Set(
      ids
        .slice(0, 101)
        .filter((_, i) => i % 2)
        .map((id) => saved.get(id)?.sort),
    ).size,
  ).toBe(50);
});

test('updates mixed titles across batches without replacing assignments or resetting their starts', async ({
  testApp,
}) => {
  const db = testApp.connection;
  const ext = testApp.application.container.resolve(departmentExtensionsToken);
  const user = (await account(testApp, 'Multiple positions')).user.id;
  const title = randomUUID();
  const ids = Array.from({ length: 337 }, () => randomUUID());
  await ext.mutate(user, async (d) => {
    ops.createJobTitle(d, title, { name: 'Batch editor' });
    for (const id of ids)
      ops.createDepartment(d, id, { name: id, parentId: null });
    d.assignments.set(
      user,
      ids.map((departmentId, i) => ({
        departmentId,
        isPrimary: i === 0,
        isLeader: false,
        jobTitleId: i % 2 ? null : title,
        startedAt: '2025-01-01',
      })),
    );
  });
  const read = () =>
    db
      .repository('departmentAssignments')
      .findMany({ filter: { userId: user } });
  const before = new Map((await read()).map((r) => [r.departmentId, r.id]));
  await ext.mutate(user, async (d) => {
    d.assignments.set(
      user,
      ids.map((departmentId, i) => ({
        departmentId,
        isPrimary: i === 336,
        isLeader: false,
        jobTitleId: i % 2 ? title : null,
        ...(i === 1 && { startedAt: '2025-01-03' }),
      })),
    );
  });
  const rows = await read();
  expect(rows).toHaveLength(ids.length);
  const saved = new Map(rows.map((r) => [r.departmentId, r]));
  for (const [i, id] of ids.entries()) {
    const row = saved.get(id)!;
    expect(row).toMatchObject({
      id: before.get(id),
      jobTitleId: i % 2 ? title : null,
      isPrimary: i === 336,
      endedAt: null,
    });
    expect(startDay(row.startedAt as string)).toBe(
      i === 1 ? '2025-01-03' : '2025-01-01',
    );
  }
  expect(
    await db.repository('user').findOne({ filter: { id: user } }),
  ).toMatchObject({ departmentId: ids[336] });
});

test('sorts every member and job title before paging, and keeps the default order without orderBy', async ({
  testApp,
}) => {
  const admin = await account(testApp, 'Sorting owner', ['read', 'manage']);
  const db = testApp.connection;
  const now = new Date();
  const stamps = { createdAt: now, updatedAt: now };
  const letters = [...'ABCDEFGHIJ'];
  const create = async (name: string, parentId: string | null) => {
    const response = await admin.fetch(
      '/departments',
      json('POST', { name, parentId }),
    );
    expect(response.status).toBe(201);
    return ((await response.json()) as { data: { id: string } }).data.id;
  };
  const one = await create('Sorted', null);
  const two = await create('Sorted below', one);
  // Twelve people and twelve job titles, so ten rows a page leaves two for the second. Ten of the titles nobody holds, two of them named in Chinese.
  const people = ['张三', '陈一', ...letters];
  const unheld = ['张师傅', '陈师傅', ...letters.slice(0, 8)];
  await db.query
    .insertInto('user')
    .values(
      people.map((name, index) => ({
        id: `sort-${index}`,
        name,
        username: `sort-${index}`,
        email: `sort-${index}@example.test`,
        emailVerified: false,
        kind: 'person',
        departmentId: index < 3 ? one : two,
        ...stamps,
      })),
    )
    .execute();
  await db.query
    .insertInto('departmentJobTitles')
    .values(
      ['Y three holders', 'X two departments', ...unheld].map(
        (name, index) => ({
          id: `title-${index}`,
          name: `Sorted ${name}`,
          enabled: true,
          ...stamps,
        }),
      ),
    )
    .execute();
  const assignment = (
    person: number,
    departmentId: string,
    jobTitleId: string | null,
    isPrimary = true,
  ) => ({
    id: `sort-${person}-${isPrimary}`,
    userId: `sort-${person}`,
    departmentId,
    isPrimary,
    isLeader: false,
    jobTitleId,
    startedAt: now,
    endedAt: null,
    ...stamps,
  });
  await db.query
    .insertInto('departmentAssignments')
    .values([
      // Three people in one department hold the first title; one person in both holds the second.
      ...[0, 1, 2].map((person) => assignment(person, one, 'title-0')),
      assignment(3, two, 'title-1'),
      assignment(3, one, 'title-1', false),
      ...[4, 5, 6, 7, 8, 9, 10, 11].map((person) =>
        assignment(person, two, null),
      ),
    ])
    .execute();

  /** The names of both pages of ten, read by a Chinese reader. */
  const names = async (path: 'members' | 'job-titles', orderBy?: string) => {
    const pages: string[][] = [];
    for (const page of [1, 2]) {
      const query = new URLSearchParams({ page: String(page), pageSize: '10' });
      if (path === 'members') {
        query.set('departmentId', one);
        query.set('includeDescendants', 'true');
      } else query.set('search', 'Sorted ');
      if (orderBy) query.set('orderBy', orderBy);
      const response = await admin.fetch(`/departments/${path}?${query}`, {
        headers: { 'accept-language': 'zh-CN' },
      });
      expect(response.status).toBe(200);
      const { data, meta } = (await response.json()) as {
        data: { name?: string; user?: { name: string } }[];
        meta: { total: number };
      };
      pages.push(
        data.map((row) => (row.user?.name ?? row.name)!.replace('Sorted ', '')),
      );
      expect(meta.total).toBe(12);
    }
    return pages.flat();
  };

  // Chinese names follow the reader's pinyin order.
  const byName = [...people].sort(new Intl.Collator('zh-CN').compare);
  expect(byName.indexOf('陈一')).toBeLessThan(byName.indexOf('张三'));
  expect(await names('members', 'name')).toEqual(byName);
  expect(await names('members', 'name desc')).toEqual([...byName].reverse());
  // Without the parameter, by primary department path and then name.
  const byDepartment = await names('members');
  expect(byDepartment.slice(0, 3).sort()).toEqual(['A', '张三', '陈一'].sort());
  expect(byDepartment.slice(3)).toEqual(letters.slice(1));

  const { compare } = new Intl.Collator('zh-CN');
  const held = ['Y three holders', 'X two departments'];
  const byTitle = [...held, ...unheld].sort(compare);
  expect((await names('job-titles')).sort()).toEqual([...byTitle].sort());
  expect(await names('job-titles', 'name')).toEqual(byTitle);
  expect(await names('job-titles', 'name desc')).toEqual(
    [...byTitle].reverse(),
  );
  // Titles with equal counts are by name in the reader's language, ascending in both directions.
  const tied = [...unheld].sort(compare);
  expect(tied.indexOf('陈师傅')).toBeLessThan(tied.indexOf('张师傅'));
  expect(await names('job-titles', 'activeCount')).toEqual([
    ...tied,
    'X two departments',
    'Y three holders',
  ]);
  expect(await names('job-titles', 'activeCount desc')).toEqual([
    'Y three holders',
    'X two departments',
    ...tied,
  ]);
  expect(await names('job-titles', 'departmentCount')).toEqual([
    ...tied,
    'Y three holders',
    'X two departments',
  ]);
  expect(await names('job-titles', 'departmentCount desc')).toEqual([
    'X two departments',
    'Y three holders',
    ...tied,
  ]);

  for (const path of [
    'members?orderBy=username',
    'members?orderBy=activeCount',
    'job-titles?orderBy=enabled',
  ])
    expect((await admin.fetch(`/departments/${path}`)).status).toBe(400);
});
