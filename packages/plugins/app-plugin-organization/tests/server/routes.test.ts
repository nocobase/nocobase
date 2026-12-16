import { randomUUID } from 'node:crypto';
import {
  beforeUserRemovalToken,
  userAdministrationServiceToken,
  type UserRemovalHook,
} from '@nocobase/app-plugin-authentication/server';
import { signIn } from '@nocobase/app-plugin-authentication/testing';
import usersPlugin from '@nocobase/app-plugin-users/server';
import {
  authorizationToken,
  condition,
  anyScope,
  scopeAst,
} from '@nocobase/app-plugin-authorization/server';
import {
  findUndeclaredApiRoutes,
  findApiDocumentSchemaProblems,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { createAppTest, type TestApp } from '@nocobase/app-testing/server';
import type { DatabaseDriverRuntimeContext } from '@nocobase/db';
import { expect, vi } from 'vitest';
import {
  organizationQueryServiceToken,
  organizationServiceToken,
} from '../../server/index.js';
import { dataScopeFilter } from '../../server/index.js';
import { findUsers } from '../../server/route-kit.js';
import {
  OrganizationIndex,
  transferMembers,
  removeDepartment,
  type Assignment,
  type Department,
} from '../../shared/index.js';
import { organizationServer } from '../fixtures/app.js';
import { commits, extension, planId } from '../fixtures/extension.js';

const test = createAppTest({
  createServer: organizationServer([usersPlugin, extension]),
});
const live = '/organization';
const draft = `${live}/plans/${planId}`;

function json(method: string, body?: object): RequestInit {
  return {
    method,
    headers: {
      origin: 'http://localhost',
      'content-type': 'application/json',
      'accept-language': 'zh-CN',
    },
    ...(body && { body: JSON.stringify(body) }),
  };
}

async function person(
  app: TestApp,
  name: string,
  actions: readonly string[],
  settings = 'organization',
) {
  const key = `organization-${name.toLowerCase().replaceAll(' ', '-')}-${randomUUID().slice(0, 8)}`;
  const email = `${key}@example.com`;
  const password = 'organization-fixture-password';
  const response = await app.request(
    '/auth/sign-up/email',
    json('POST', { name, email, password }),
  );
  expect(response.status).toBe(200);
  const session = await signIn(app, { email, password });
  const authz = app.application.container.resolve(authorizationToken);
  if (actions.length) {
    await authz.permissionSets.create({
      key,
      grants: [
        {
          resource: { type: 'resource', id: settings },
          actions: actions.map((action) => ({ action })),
        },
      ],
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: String(session.user.id) },
      permissionSet: key,
    });
  }
  return session;
}
type Session = Awaited<ReturnType<typeof person>>;

async function read<T>(response: Response, status = 200): Promise<T> {
  const body: unknown = await response.json();
  if (response.status !== status)
    throw new Error(
      `Expected ${status}, received ${response.status}: ${JSON.stringify(body)}`,
    );
  return body as T;
}

async function addDepartment(
  session: Session,
  name: string,
  parentId: string | null,
  options: { prefix?: string; label?: string } = {},
) {
  const response = await session.fetch(
    `${options.prefix ?? live}/departments`,
    json('POST', {
      name,
      parentId,
      ...(options.label && { label: options.label }),
    }),
  );
  return (await read<{ data: Department }>(response, 201)).data;
}

test('drives the live API, checks permissions first and serializes competing writers', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'Manager', ['read', 'manage']);
  const reader = await person(testApp, 'Reader', ['read']);
  const outsider = await person(testApp, 'Outsider', []);
  expect(
    (await testApp.request(`${live}/departments`, json('POST', {}))).status,
  ).toBe(401);
  expect((await outsider.fetch(`${live}/departments`)).status).toBe(403);
  expect(
    (await reader.fetch(`${live}/departments`, json('POST', {}))).status,
  ).toBe(403);

  const roots = await Promise.all([
    manager.fetch(
      `${live}/departments`,
      json('POST', { name: 'Organization', parentId: null }),
    ),
    manager.fetch(
      `${live}/departments`,
      json('POST', { name: 'Concurrent root', parentId: null }),
    ),
  ]);
  expect(roots.map(({ status }) => status).sort()).toEqual([201, 409]);
  const { data: root } = await read<{ data: Department }>(
    roots.find(({ status }) => status === 201)!,
    201,
  );
  const team = await addDepartment(manager, 'Engineering', root.id, {
    label: 'Engineering marker',
  });
  const nested = await addDepartment(manager, 'Platform', team.id);
  expect(
    await testApp.connection
      .repository('organizationFixtureMarkers')
      .findOne({ filter: { id: team.id } }),
  ).toMatchObject({ label: 'Engineering marker' });
  expect(commits.at(-1)).toMatchObject({
    actorId: manager.user.id,
    summary: '新建部门「Platform」',
  });
  const positions = await testApp.connection
    .repository('organizationPositions')
    .findMany({ filter: { departmentId: team.id } });
  expect(positions.map((row) => row.name)).toEqual(
    expect.arrayContaining(['部门负责人', '成员']),
  );

  const retired = await addDepartment(manager, 'Retired Team', root.id);
  const retiredMembers = `${live}/departments/${retired.id}/members`;
  await read(
    await manager.fetch(
      retiredMembers,
      json('POST', { userIds: [outsider.user.id] }),
    ),
  );
  expect(
    (
      await manager.fetch(
        `${retiredMembers}/${outsider.user.id}`,
        json('DELETE'),
      )
    ).status,
  ).toBe(204);
  expect(
    (await manager.fetch(`${live}/departments/${retired.id}`, json('DELETE')))
      .status,
  ).toBe(204);
  expect(
    await testApp.connection
      .repository('organizationPositions')
      .findMany({ filter: { departmentId: retired.id } }),
  ).toEqual([]);

  const members = `${live}/departments/${team.id}/members`;
  expect(
    await read(
      await manager.fetch(
        members,
        json('POST', { userIds: [reader.user.id, outsider.user.id] }),
      ),
    ),
  ).toEqual({
    data: { added: [reader.user.id, outsider.user.id], skipped: [] },
  });
  const beforeNoop = commits.length;
  const queries = testApp.application.container.resolve(
    organizationQueryServiceToken,
  );
  const beforeRevision = await queries.revision();
  expect(
    await read(
      await manager.fetch(members, json('POST', { userIds: [reader.user.id] })),
    ),
  ).toEqual({
    data: { added: [], skipped: [reader.user.id] },
  });
  expect(commits).toHaveLength(beforeNoop);
  expect(await queries.revision()).toBe(beforeRevision);
  await read(
    await manager.fetch(
      `${members}/${reader.user.id}`,
      json('PATCH', { isHead: true }),
    ),
  );
  await read(
    await manager.fetch(
      `${members}/${outsider.user.id}`,
      json('PATCH', { isHead: true }),
    ),
  );
  const { data: departments } = await read<{ data: unknown[] }>(
    await reader.fetch(`${live}/departments`),
  );
  expect(departments).toContainEqual(
    expect.objectContaining({
      id: team.id,
      head: { id: outsider.user.id, nickname: 'Outsider' },
      memberCount: 2,
    }),
  );
  await read(
    await manager.fetch(
      `${live}/departments/${nested.id}/members`,
      json('POST', { userIds: [reader.user.id] }),
    ),
  );
  expect(
    await read(
      await reader.fetch(
        `${members}?includeDescendants=true&q=reader&pageSize=1`,
      ),
    ),
  ).toMatchObject({
    data: [
      {
        user: { id: reader.user.id },
        departments: [
          { id: team.id, isMain: true },
          { id: nested.id, isMain: false },
        ],
      },
    ],
    meta: { page: 1, pageSize: 1, total: 1 },
  });
  await read(
    await manager.fetch(
      `${live}/departments/${nested.id}/members/${reader.user.id}`,
      json('PATCH', { isMain: true }),
    ),
  );
  expect(
    await read(
      await reader.fetch(`${live}/users/${reader.user.id}/departments`),
    ),
  ).toMatchObject({
    data: [
      expect.objectContaining({
        id: nested.id,
        isMain: true,
        path: [root.name, team.name, nested.name],
      }),
      expect.objectContaining({ id: team.id, isMain: false }),
    ],
  });
  expect(
    await read(await reader.fetch(`${live}/search?q=engineer`)),
  ).toMatchObject({ data: { departments: [{ id: team.id }] } });
  expect(
    (await manager.fetch(`${live}/departments/${team.id}`, json('DELETE')))
      .status,
  ).toBe(400);
  expect(
    (await manager.fetch(`${members}/${reader.user.id}`, json('DELETE')))
      .status,
  ).toBe(204);
  const assignments = await testApp.connection
    .repository<Assignment>('organizationAssignments')
    .findMany({ filter: { userId: reader.user.id } });
  expect(
    assignments.some((row) => row.status === 'ended' && row.endDate !== null),
  ).toBe(true);
  await read(
    await manager.fetch(
      `${live}/departments/${nested.id}/move`,
      json('POST', { parentId: root.id }),
    ),
  );
  await read(
    await manager.fetch(
      `${live}/departments/${nested.id}`,
      json('PATCH', { name: 'Infrastructure' }),
    ),
  );
});

test('grants departments and members only through the organization resource', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'SettingsManager', ['read', 'manage']);
  const reader = await person(testApp, 'SettingsReader', ['read']);
  const formerItem = await person(testApp, 'SettingsItem', []);
  const authz = testApp.application.container.resolve(authorizationToken);
  const key = `organization-settings-item-${randomUUID().slice(0, 8)}`;
  // A grant stored on the settings item of the same name, as an application could have saved before the resource.
  await authz.permissionSets.create({
    key,
    grants: [
      {
        resource: { type: 'settings', id: 'organization' },
        actions: [{ action: 'read' }, { action: 'manage' }],
      },
    ],
  });
  for (const session of [formerItem, reader])
    await authz.permissionSets.assign({
      subject: { type: 'user', id: String(session.user.id) },
      permissionSet: key,
    });
  const status = async (session: Session, path: string, init?: RequestInit) =>
    (await session.fetch(live + path, init)).status;
  expect(await status(manager, '/departments')).toBe(200);
  expect(await status(formerItem, '/departments')).toBe(403);
  expect(await status(formerItem, '/search?q=Settings')).toBe(403);
  expect(
    await status(
      formerItem,
      '/departments',
      json('POST', { name: 'Settings root', parentId: null }),
    ),
  ).toBe(403);
  // Beside a resource grant, the settings grant adds nothing: `read` works and `manage` is still refused.
  expect(await status(reader, '/departments')).toBe(200);
  expect(
    await status(
      reader,
      '/departments',
      json('POST', { name: 'Settings root', parentId: null }),
    ),
  ).toBe(403);
});

test('returns ORGANIZATION_BUSY when another transaction holds the write lock', async ({
  testApp,
  skip,
}) => {
  if (testApp.connection.dialect === 'sqlite') skip();

  const manager = await person(testApp, 'LockManager', ['read', 'manage']);
  const root = await getRoot(manager);
  const service = testApp.application.container.resolve(
    organizationServiceToken,
  );
  const client =
    await testApp.connection.client<
      ReturnType<DatabaseDriverRuntimeContext['getClient']>
    >();
  let lockError: Error | undefined;
  const recordQueryError = (error: Error): void => {
    lockError = error;
  };
  client.on('query-error', recordQueryError);
  const locked = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const holder = service.mutate(
    { actorId: manager.user.id, summary: 'Hold organization lock' },
    async () => {
      locked.resolve();
      await release.promise;
    },
  );
  try {
    await Promise.race([locked.promise, holder]);
    const candidate = { name: 'Write after lock release', parentId: root.id };
    const response = await manager.fetch(
      `${live}/departments`,
      json('POST', candidate),
    );
    if (response.status !== 409 && lockError)
      throw new Error(`Expected 409, received ${response.status}`, {
        cause: lockError,
      });
    expect(await read(response, 409)).toMatchObject({
      error: { reason: 'ORGANIZATION_BUSY' },
    });
  } finally {
    client.off('query-error', recordQueryError);
    release.resolve();
    await holder;
  }
  expect(
    await addDepartment(manager, 'Write after lock release', root.id),
  ).toMatchObject({
    parentId: root.id,
  });
}, 15_000);

async function storedDepartment(connection: TestApp['connection'], id: string) {
  const row = await connection.query
    .selectFrom('user')
    .select('departmentId')
    .where('id', '=', id)
    .executeTakeFirst<{ departmentId: string | null }>();
  return row?.departmentId;
}

test('Users follows the live primary assignment in the same session, including concurrent bulk transfers', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'Directory Manager', [
    'read',
    'manage',
  ]);
  const actor = await person(testApp, 'Directory Viewer', []);
  const id = actor.user.id;
  const [eastMember, westMember, peer] = await Promise.all(
    ['East', 'West', 'Moving'].map(
      async (name) => (await person(testApp, 'Directory ' + name, [])).user.id,
    ),
  );
  const root = await getRoot(manager);
  const east = await addDepartment(manager, 'Directory East', root.id);
  const west = await addDepartment(manager, 'Directory West', root.id);
  const members = (team: Department) =>
    `${live}/departments/${team.id}/members`;
  const join = async (team: Department, ...userIds: string[]) =>
    read(await manager.fetch(members(team), json('POST', { userIds })));
  const leave = async (team: Department) => {
    expect(
      (await manager.fetch(members(team) + '/' + id, json('DELETE'))).status,
    ).toBe(204);
  };
  await join(east, eastMember);
  await join(west, westMember);
  const { container } = testApp.application;
  const queries = container.resolve(organizationQueryServiceToken);
  const sets = container.resolve(authorizationToken).permissionSets;
  const key = 'directory-' + randomUUID();
  await sets.create({
    key,
    grants: [
      {
        resource: { type: 'resource', id: 'users' },
        actions: [
          {
            action: 'view',
            policy: {
              type: 'composite',
              scopes: { user: 'users.myDepartment' },
            },
          },
        ],
      },
    ],
  });
  await sets.assign({ subject: { type: 'user', id }, permissionSet: key });
  const check = async (team: Department | null, ...others: string[]) => {
    const expected = team?.id ?? null;
    expect(await storedDepartment(testApp.connection, id)).toBe(expected);
    const rows = (await queries.membershipsOf([id])).get(id)!;
    expect(
      rows.filter((row) => row.isMain).map((row) => row.departmentId),
    ).toEqual(team ? [expected] : []);
    const visible = team
      ? [id, team.id === east.id ? eastMember : westMember, ...others]
      : [];
    const { data, meta } = await read<{
      data: { id: string }[];
      meta: { total: number };
    }>(await actor.fetch('/users'));
    expect(data.map((row) => row.id).sort()).toEqual(visible.sort());
    expect(meta.total).toBe(visible.length);
  };
  await check(null);
  await join(east, id);
  await check(east);
  await join(west, id);
  await check(east);
  expect((await queries.membershipsOf([id])).get(id)).toHaveLength(2);
  await read(
    await actor.fetch(
      '/auth/update-user',
      json('POST', { name: 'Directory Renamed', departmentId: west.id }),
    ),
  );
  await check(east);
  await read(
    await manager.fetch(
      members(west) + '/' + id,
      json('PATCH', { isMain: true }),
    ),
  );
  await check(west);
  await leave(west);
  await check(east);
  await leave(east);
  await check(null);

  const transfer = async (team: Department, dryRun = false) =>
    read(
      await manager.fetch(
        live + '/members/transfer',
        json('POST', {
          userIds: [id, peer],
          departmentId: team.id,
          previousMain: 'end',
          dryRun,
        }),
      ),
    );
  const before = commits.length;
  await transfer(east, true);
  await check(null);
  expect(commits).toHaveLength(before);
  await Promise.all([transfer(east), transfer(west)]);
  expect(commits).toHaveLength(before + 2);
  const last = new OrganizationIndex(commits.at(-1)!.after);
  const team = last.memberships(id).find((row) => row.isMain)!.department;
  await check(team, peer);
  expect(await storedDepartment(testApp.connection, peer)).toBe(team.id);
  const revision = await queries.revision();
  const service = container.resolve(organizationServiceToken);
  await expect(
    service.mutate(
      {
        actorId: manager.user.id,
        summary: 'Retire a department',
        source: 'plan',
      },
      (model) => {
        model.departments.find((row) => row.id === team.id)!.status = 'revoked';
      },
      {
        force: true,
        async finalize({ connection }) {
          expect(await storedDepartment(connection, id)).toBeNull();
          throw new Error('Cancel after directory update');
        },
      },
    ),
  ).rejects.toThrow('Cancel after directory update');
  expect(await queries.revision()).toBe(revision);
  expect(commits).toHaveLength(before + 2);
  await check(team, peer);
});

test('projects only the final live state when an extension moves people and removes a department', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'Extension Manager', [
    'read',
    'manage',
  ]);
  const id = manager.user.id;
  const root = await getRoot(manager);
  const retiring = await addDepartment(manager, 'Retiring', root.id);
  const target = await addDepartment(manager, 'Successor', root.id);
  const org = testApp.application.container.resolve(organizationServiceToken);
  const defaults = {
    today: '2026-01-01',
    createdAt: '2026-01-01T00:00:00.000Z',
    newId: () => randomUUID(),
  };
  const before = commits.length;
  await org.mutate(
    { actorId: id, summary: 'Import', source: 'import' },
    (model) => transferMembers(model, [id], retiring.id, 'end', defaults),
  );
  expect(await storedDepartment(testApp.connection, id)).toBe(retiring.id);
  await org.mutate(
    { actorId: id, summary: 'Reorganize', source: 'plan' },
    (model) => {
      transferMembers(model, [id], root.id, 'end', defaults);
      transferMembers(model, [id], target.id, 'end', defaults);
      removeDepartment(model, retiring.id);
    },
  );
  expect(await storedDepartment(testApp.connection, id)).toBe(target.id);
  await org.mutate(
    { actorId: id, summary: 'Roll back', source: 'rollback' },
    (model) => transferMembers(model, [id], root.id, 'end', defaults),
  );
  expect(await storedDepartment(testApp.connection, id)).toBe(root.id);
  expect(commits.slice(before).map((row) => row.source)).toEqual([
    'import',
    'plan',
    'rollback',
  ]);
});

test('limits new assignments to current person accounts and ends assignments when the account is deleted', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'AccountManager', ['read', 'manage']);
  const employee = await person(testApp, 'FormerEmployee', []);
  const legacy = await person(testApp, 'LegacyEmployee', []);
  const auth = testApp.application.container.resolve(
    userAdministrationServiceToken,
  );
  const service = await auth.createServiceAccount({
    name: 'FormerEmployee Service',
  });
  const root = await getRoot(manager);
  const team = await addDepartment(manager, 'Account Team', root.id);
  const nested = await addDepartment(manager, 'Account Subteam', team.id);
  const members = `${live}/departments/${team.id}/members`;
  const nestedMembers = `${live}/departments/${nested.id}/members`;
  const forbidden = { error: { reason: 'USER_NOT_FOUND' } };
  const expectIneligible = async (userId: string) => {
    expect(
      await read(
        await manager.fetch(members, json('POST', { userIds: [userId] })),
        404,
      ),
    ).toMatchObject(forbidden);
    for (const change of [{ isHead: true }, { isMain: true }])
      expect(
        await read(
          await manager.fetch(`${members}/${userId}`, json('PATCH', change)),
          404,
        ),
      ).toMatchObject(forbidden);
  };

  await expectIneligible(service.id);
  for (const path of [members, nestedMembers]) {
    await read(
      await manager.fetch(path, json('POST', { userIds: [employee.user.id] })),
    );
    await read(
      await manager.fetch(
        `${path}/${employee.user.id}`,
        json('PATCH', { isHead: true }),
      ),
    );
  }
  const search = `${live}/search?q=FormerEmployee`;
  expect(await read(await manager.fetch(search))).toMatchObject({
    data: { users: [expect.objectContaining({ id: employee.user.id })] },
  });

  const before = commits.length;
  const queries = testApp.application.container.resolve(
    organizationQueryServiceToken,
  );
  const revision = await queries.revision();
  const memberships = async () =>
    (await queries.membershipsOf([employee.user.id])).get(employee.user.id);
  expect(await memberships()).toHaveLength(2);
  const assignments = testApp.connection.repository<Assignment>(
    'organizationAssignments',
  );
  const employeeAssignments = () =>
    assignments.findMany({ filter: { userId: employee.user.id } });
  // The authentication plugin's removal runs the organization's hook inside its own transaction.
  const removeEmployee = (connection: TestApp['connection']) =>
    auth
      .withConnection(connection)
      .remove(employee.user.id, manager.user.id, 'zh-CN');
  await expect(
    testApp.connection.transaction(async (connection) => {
      await removeEmployee(connection);
      const local = queries.withConnection(connection);
      expect(await local.revision()).not.toBe(revision);
      expect(
        (await local.membershipsOf([employee.user.id])).get(employee.user.id),
      ).toEqual([]);
      throw new Error('Roll back the user deletion');
    }),
  ).rejects.toThrow('Roll back the user deletion');
  expect(await auth.get(employee.user.id)).toBeDefined();
  expect(
    (await employeeAssignments()).filter(({ status }) => status === 'active'),
  ).toHaveLength(2);
  expect(commits).toHaveLength(before);

  expect(await queries.revision()).toBe(revision);
  expect(await memberships()).toHaveLength(2);
  await testApp.connection.transaction(removeEmployee);
  expect(await queries.revision()).not.toBe(revision);
  expect(await memberships()).toEqual([]);
  expect(commits).toHaveLength(before + 1);
  expect(commits.at(-1)).toMatchObject({
    actorId: manager.user.id,
    locale: 'zh-CN',
    summary: '删除账号 FormerEmployee，移出所有部门',
  });
  expect(await read(await manager.fetch(search))).toMatchObject({
    data: { users: [] },
  });
  expect(await read(await manager.fetch(`${live}/departments`))).toMatchObject({
    data: expect.arrayContaining([
      expect.objectContaining({ id: team.id, head: null, memberCount: 0 }),
      expect.objectContaining({ id: nested.id, head: null, memberCount: 0 }),
    ]),
  });
  const history = await employeeAssignments();
  expect(history.filter(({ status }) => status === 'active')).toEqual([]);
  expect(history.every(({ endDate }) => endDate != null)).toBe(true);
  await expectIneligible(employee.user.id);
  // Earlier history keeps the deleted person's name for a caller that authorizes the history read, while current reads
  // drop the account: an organization reader finds nothing of it, and a person without organization access is refused.
  expect(
    await auth.historicalPersonNames([employee.user.id, manager.user.id]),
  ).toEqual([
    { id: employee.user.id, name: 'FormerEmployee' },
    { id: manager.user.id, name: 'AccountManager' },
  ]);
  expect(await auth.findPeopleByIds([employee.user.id])).toEqual([]);
  expect((await legacy.fetch(search)).status).toBe(403);
  expect(
    (await legacy.fetch(`${live}/users/${employee.user.id}/departments`))
      .status,
  ).toBe(403);

  // Restore the soft-deleted record without creating any new assignments.
  await testApp.connection.query
    .updateTable('user')
    .set({ deletedAt: null, deletedBy: null, disabledAt: null })
    .where('id', '=', employee.user.id)
    .execute();
  expect(
    await read(
      await manager.fetch(`${live}/users/${employee.user.id}/departments`),
    ),
  ).toEqual({ data: [], meta: { total: 0 } });

  // A leaf department, so only the deleted account's assignment can stand in the way of deleting it.
  await read(
    await manager.fetch(
      nestedMembers,
      json('POST', { userIds: [legacy.user.id] }),
    ),
  );
  await read(
    await manager.fetch(
      `${nestedMembers}/${legacy.user.id}`,
      json('PATCH', { isHead: true }),
    ),
  );
  const softDelete = (connection: TestApp['connection'], id: string) =>
    connection.query
      .updateTable('user')
      .set({ deletedAt: new Date() })
      .where('id', '=', id)
      .execute();
  const people = auth.withConnection(testApp.connection);
  // The service reads on the connection it is given, so a deletion inside a transaction is visible to that
  // transaction's reads before it commits, and gone again after a rollback.
  await expect(
    testApp.connection.transaction(async (connection) => {
      await softDelete(connection, legacy.user.id);
      expect(
        await findUsers(auth.withConnection(connection), [legacy.user.id]),
      ).toEqual([]);
      throw new Error('Roll back the soft deletion');
    }),
  ).rejects.toThrow('Roll back the soft deletion');
  // One batched lookup of the distinct IDs; a search keeps disabled people and leaves out service accounts.
  await people.disable(legacy.user.id);
  const ids = [service.id, ...Array.from({ length: 99 }, () => randomUUID())];
  const lookup = vi.spyOn(people, 'findPeopleByIds');
  expect(
    await findUsers(
      people,
      [...ids, legacy.user.id, legacy.user.id],
      'Employee',
    ),
  ).toEqual([expect.objectContaining({ id: legacy.user.id })]);
  expect(lookup.mock.calls).toEqual([[[...ids, legacy.user.id]]]);

  // An account deleted without the removal hook keeps its assignment rows; every read leaves it out.
  await softDelete(testApp.connection, legacy.user.id);
  const nestedView = async () =>
    (
      await read<{ data: { id: string }[] }>(
        await manager.fetch(`${live}/departments`),
      )
    ).data.find(({ id }) => id === nested.id);
  expect(await read(await manager.fetch(nestedMembers))).toEqual({
    data: [],
    meta: {
      total: 0,
      page: 1,
      pageSize: 20,
      counts: { withDescendants: 0, own: 0 },
    },
  });
  // The leftover assignment still blocks deletion, and the view says so although no member is shown.
  expect(await nestedView()).toMatchObject({
    head: null,
    memberCount: 0,
    hasAssignments: true,
  });
  expect(
    await read(
      await manager.fetch(`${live}/departments/${nested.id}`, json('DELETE')),
      400,
    ),
  ).toMatchObject({ error: { reason: 'DEPARTMENT_NOT_EMPTY' } });
  expect(
    await read(await manager.fetch(`${live}/search?q=LegacyEmployee`)),
  ).toMatchObject({ data: { users: [] } });
  // Adding, making department manager and setting a primary department still need a current account.
  expect(
    await read(
      await manager.fetch(
        nestedMembers,
        json('POST', { userIds: [legacy.user.id] }),
      ),
      404,
    ),
  ).toMatchObject(forbidden);
  for (const change of [{ isHead: true }, { isMain: true }])
    expect(
      await read(
        await manager.fetch(
          `${nestedMembers}/${legacy.user.id}`,
          json('PATCH', change),
        ),
        404,
      ),
    ).toMatchObject(forbidden);

  // Clearing the deleted account's department manager role works from its assignment alone.
  const activeLegacy = async () =>
    (
      await assignments.findMany({
        filter: { userId: legacy.user.id, status: 'active' },
      })
    ).map(({ positionId }) => positionId);
  const [headPosition] = await activeLegacy();
  expect(
    await read(
      await manager.fetch(
        `${nestedMembers}/${legacy.user.id}`,
        json('PATCH', { isHead: false }),
      ),
    ),
  ).toMatchObject({ data: { isHead: false, user: { id: legacy.user.id } } });
  const remaining = await activeLegacy();
  expect(remaining).toHaveLength(1);
  expect(remaining[0]).not.toBe(headPosition);

  // Removing the deleted account from the department ends its last assignment, so deletion is allowed again.
  expect(
    (await manager.fetch(`${nestedMembers}/${legacy.user.id}`, json('DELETE')))
      .status,
  ).toBe(204);
  expect(await activeLegacy()).toEqual([]);
  expect(await nestedView()).toMatchObject({ hasAssignments: false });
  expect(
    (await manager.fetch(`${live}/departments/${nested.id}`, json('DELETE')))
      .status,
  ).toBe(204);
});

test('pages more than 100 current members of one department through the user service without gaps or repeats', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'CrowdManager', ['read', 'manage']);
  const root = await getRoot(manager);
  const crowd = await addDepartment(manager, 'Crowd', root.id);
  // The user service returns at most 100 people per page, so 121 members span two batches.
  const now = new Date();
  const rows = Array.from({ length: 121 }, (_, index) => ({
    id: randomUUID(),
    name: `Crowd ${String(index).padStart(3, '0')}`,
    username: null,
    email: `crowd-${index}-${randomUUID().slice(0, 8)}@example.test`,
    emailVerified: false,
    image: null,
    kind: 'person',
    createdAt: now,
    updatedAt: now,
  }));
  for (let i = 0; i < rows.length; i += 50)
    await testApp.connection.query
      .insertInto('user')
      .values(rows.slice(i, i + 50))
      .execute();
  const members = `${live}/departments/${crowd.id}/members`;
  const notify = vi.fn();
  const unsubscribe = testApp.application.container
    .resolve(authorizationToken)
    .onGrantsChanged(notify);
  try {
    await read(
      await manager.fetch(
        members,
        json('POST', { userIds: rows.map(({ id }) => id) }),
      ),
    );
    expect(notify).toHaveBeenCalledExactlyOnceWith({
      type: 'organization.department',
      id: '*',
    });
  } finally {
    unsubscribe();
  }
  const seen: string[] = [];
  for (let page = 1; page <= 3; page++) {
    const { data, meta } = await read<{
      data: { user: { id: string } }[];
      meta: { total: number };
    }>(await manager.fetch(`${members}?page=${page}&pageSize=50`));
    expect(meta.total).toBe(rows.length);
    seen.push(...data.map(({ user }) => user.id));
  }
  expect(
    await testApp.connection.query
      .selectFrom('user')
      .select('id')
      .where('departmentId', '=', crowd.id)
      .execute(),
  ).toHaveLength(rows.length);
  expect(seen).toHaveLength(rows.length);
  expect(new Set(seen)).toEqual(new Set(rows.map(({ id }) => id)));
  expect(
    (
      await read<{ data: { id: string; memberCount: number }[] }>(
        await manager.fetch(`${live}/departments`),
      )
    ).data.find(({ id }) => id === crowd.id),
  ).toMatchObject({ memberCount: rows.length });
});

test('ends the memberships of several deleted accounts together, rolls back with a failing hook and succeeds on retry', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'BatchManager', ['read', 'manage']);
  const first = await person(testApp, 'BatchFirst', []);
  const second = await person(testApp, 'BatchSecond', []);
  const root = await getRoot(manager);
  const team = await addDepartment(manager, 'Batch Team', root.id);
  const members = `${live}/departments/${team.id}/members`;
  const ids = [first.user.id, second.user.id];
  await read(await manager.fetch(members, json('POST', { userIds: ids })));
  await read(
    await manager.fetch(
      `${members}/${second.user.id}`,
      json('PATCH', { isHead: true }),
    ),
  );
  const queries = testApp.application.container.resolve(
    organizationQueryServiceToken,
  );
  const assigned = async () =>
    [...(await queries.membershipsOf(ids)).values()].map((rows) => rows.length);
  const auth = testApp.application.container.resolve(
    userAdministrationServiceToken,
  );
  const hooks = testApp.application.container.resolve(beforeUserRemovalToken);
  const seen: { id: string; locale?: string; actorId: string }[] = [];
  // Registered after the organization's hook, so it runs once the second account's memberships already ended.
  const failing: UserRemovalHook = ({ user, locale, actorId }) => {
    seen.push({ id: user.id, locale, actorId });
    return user.id === second.user.id
      ? Promise.reject(new Error('A later removal step failed'))
      : Promise.resolve();
  };
  hooks.add(failing);
  try {
    await expect(
      auth.removeMany(ids, manager.user.id, 'en-US'),
    ).rejects.toThrow('A later removal step failed');
  } finally {
    hooks.delete(failing);
  }
  expect(seen.map(({ locale, actorId }) => [locale, actorId])).toEqual([
    ['en-US', manager.user.id],
    ['en-US', manager.user.id],
  ]);
  // Nothing was kept: both accounts, their memberships and the department manager are back.
  expect(await assigned()).toEqual([1, 1]);
  for (const id of ids)
    expect(await storedDepartment(testApp.connection, id)).toBe(team.id);
  expect(await auth.get(first.user.id)).toBeDefined();
  const before = commits.length;
  await auth.removeMany(ids, manager.user.id, 'en-US');
  expect(await assigned()).toEqual([0, 0]);
  for (const id of ids)
    expect(await storedDepartment(testApp.connection, id)).toBeNull();
  expect(commits.slice(before).map(({ summary }) => summary)).toEqual([
    expect.stringContaining('BatchFirst'),
    expect.stringContaining('BatchSecond'),
  ]);
  expect(
    (
      await read<{ data: Department[] }>(
        await manager.fetch(`${live}/departments`),
      )
    ).data,
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: team.id, head: null, memberCount: 0 }),
    ]),
  );
});

test('a department scope of 2,500 departments selects rows in the database and pages consistently', async ({
  testApp,
}) => {
  // The markers table stands in for a business table: `label` plays the owner and `id` the department.
  const table = 'organizationFixtureMarkers';
  const rows = Array.from({ length: 3000 }, (_, i) => ({
    id: `scope-${String(i).padStart(4, '0')}`,
    label: i % 100 === 99 ? 'mine' : i % 7 === 0 ? 'skip' : 'other',
  }));
  for (let start = 0; start < rows.length; start += 200)
    await testApp.connection.query
      .insertInto(table)
      .values(rows.slice(start, start + 200))
      .execute();
  const departmentIds = rows.slice(0, 2500).map(({ id }) => id);
  const markers = testApp.connection.repository<{ id: string; label: string }>(
    table,
  );
  const select = async (ids: readonly string[]) => {
    const scope = dataScopeFilter(
      'mine',
      { self: true, departmentIds: ids },
      { owner: 'label', department: 'id' },
    );
    if (typeof scope === 'boolean') throw new Error('Expected a condition');
    // The request's own condition narrows the scope, as a role's policy does with a caller filter.
    const filter = scopeAst(table, {
      kind: 'group',
      logic: 'and',
      items: [scope, condition('label', '$ne', 'skip')],
    });
    const total = await markers.count({ filter });
    const pages: string[] = [];
    for (let offset = 0; offset < total; offset += 100)
      for (const row of await markers.findMany({
        filter,
        sort: (sort) => sort.field('id').asc(),
        limit: 100,
        offset,
      }))
        pages.push(row.id);
    return { total, pages };
  };
  const expected = (ids: ReadonlySet<string>) =>
    rows
      .filter(
        ({ id, label }) =>
          (ids.has(id) || label === 'mine') && label !== 'skip',
      )
      .map(({ id }) => id);
  const wide = await select(departmentIds);
  expect(wide.pages).toEqual(expected(new Set(departmentIds)));
  expect(wide.total).toBe(wide.pages.length);
  // Without departments only the owner's rows remain.
  const own = await select([]);
  expect(own.pages).toEqual(expected(new Set()));
  expect(own.total).toBe(30);
  await testApp.connection.query
    .deleteFrom(table)
    .where('id', 'like', 'scope-%')
    .execute();
});

async function getRoot(manager: Session): Promise<Department> {
  const { data } = await read<{ data: Department[] }>(
    await manager.fetch(`${live}/departments`),
  );
  return (
    data.find(({ parentId }) => parentId === null) ??
    addDepartment(manager, 'Organization root', null)
  );
}

test('removes registered department and position references and lets validators reject deletion with a custom reason', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'ExtensionManager', ['read', 'manage']);
  const organization = testApp.application.container.resolve(
    organizationServiceToken,
  );
  const root = await getRoot(manager);
  const removable = await addDepartment(manager, 'Without history', root.id, {
    label: 'Department settings',
  });
  const markers = testApp.connection.repository('organizationFixtureMarkers');
  const positionId = randomUUID();
  const markerId = randomUUID();
  const operation = { actorId: manager.user.id, summary: 'Adjust position' };
  await organization.mutate(operation, (model) => {
    model.positions.push({
      id: positionId,
      departmentId: removable.id,
      name: 'Extra',
      isHead: false,
      isDefault: false,
      sort: 2,
      status: 'active',
    });
    model.markers.push({
      id: markerId,
      label: 'Position settings',
      departmentId: null,
      positionId,
    });
  });
  await organization.mutate(operation, (model) => {
    model.positions = model.positions.filter(({ id }) => id !== positionId);
  });
  expect(await markers.findOne({ filter: { id: markerId } })).toBeUndefined();
  expect(commits.at(-1)?.changes).toContainEqual(
    expect.objectContaining({
      collection: 'markers',
      id: markerId,
      op: 'remove',
    }),
  );
  expect(
    (await manager.fetch(`${live}/departments/${removable.id}`, json('DELETE')))
      .status,
  ).toBe(204);
  expect(
    await markers.findOne({ filter: { id: removable.id } }),
  ).toBeUndefined();

  const protectedDepartment = await addDepartment(
    manager,
    'With history',
    root.id,
    { label: 'Keep history' },
  );
  const members = `${live}/departments/${protectedDepartment.id}/members`;
  const english = json('POST', { userIds: [manager.user.id] });
  english.headers = { ...english.headers, 'accept-language': 'en-US' };
  await read(await manager.fetch(members, english));
  expect(commits.at(-1)?.summary).toBe('Add 1 member to “With history”');
  expect(
    (await manager.fetch(`${members}/${manager.user.id}`, json('DELETE')))
      .status,
  ).toBe(204);
  const before = commits.length;
  expect(
    await read(
      await manager.fetch(
        `${live}/departments/${protectedDepartment.id}`,
        json('DELETE'),
      ),
      400,
    ),
  ).toMatchObject({
    error: { reason: 'DEPARTMENT_HAS_HISTORY' },
  });
  expect(
    await markers.findOne({ filter: { id: protectedDepartment.id } }),
  ).toMatchObject({ label: 'Keep history' });
  expect(commits).toHaveLength(before);
});

test('isolates draft changes, rejects new errors, and rolls back when a commit hook fails', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'LiveManager', ['read', 'manage']);
  const planner = await person(
    testApp,
    'Planner',
    ['read', 'manage'],
    'organization.plans',
  );
  const service = testApp.application.container.resolve(
    organizationServiceToken,
  );
  const { data: liveRows } = await read<{ data: Department[] }>(
    await manager.fetch(`${live}/departments`),
  );
  const root =
    liveRows.find((row) => row.parentId === null) ??
    (await addDepartment(manager, 'Live', null));
  expect((await manager.fetch(`${draft}/departments`)).status).toBe(403);
  expect((await planner.fetch(`${live}/departments`)).status).toBe(403);
  // Neither manager writes to the other's organization, and a refused write changes nothing on either side.
  const commitsBeforeRefusals = commits.length;
  expect(
    (
      await manager.fetch(
        `${draft}/departments`,
        json('POST', { name: 'Live into plan', parentId: null }),
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await planner.fetch(
        `${live}/departments`,
        json('POST', { name: 'Plan into live', parentId: root.id }),
      )
    ).status,
  ).toBe(403);
  expect(commits).toHaveLength(commitsBeforeRefusals);
  expect(
    (
      await read<{ data: Department[] }>(
        await manager.fetch(`${live}/departments`),
      )
    ).data.map(({ name }) => name),
  ).not.toContain('Plan into live');
  const before = commits.length;
  const queries = testApp.application.container.resolve(
    organizationQueryServiceToken,
  );
  const revision = await queries.revision();
  const planRoot = await addDepartment(planner, 'Planned Org', null, {
    prefix: draft,
    label: 'Plan-only marker',
  });
  expect(await read(await planner.fetch(`${draft}/departments`))).toMatchObject(
    { data: [{ id: planRoot.id }] },
  );
  // A draft reads no number from the current roster: a reader holding only `organization.plans:read`, without
  // managing plans or reading the live organization, gets the draft's members, but the people total is neither
  // queried nor returned, whatever the request asks for.
  const planReader = await person(
    testApp,
    'PlanReader',
    ['read'],
    'organization.plans',
  );
  expect((await planReader.fetch(`${live}/departments`)).status).toBe(403);
  await read(
    await planner.fetch(
      `${draft}/departments/${planRoot.id}/members`,
      json('POST', { userIds: [planner.user.id] }),
    ),
  );
  expect(
    await storedDepartment(testApp.connection, planner.user.id),
  ).toBeNull();
  const peopleCount = vi.spyOn(
    Object.getPrototypeOf(
      testApp.application.container
        .resolve(userAdministrationServiceToken)
        .withConnection(testApp.connection),
    ) as { countPeople: () => Promise<number> },
    'countPeople',
  );
  try {
    const planned = await read<{ meta: Record<string, unknown> }>(
      await planReader.fetch(
        `${draft}/departments/${planRoot.id}/members?includePeopleTotal=true`,
      ),
    );
    expect(planned.meta).toMatchObject({ total: 1 });
    expect(planned.meta).not.toHaveProperty('peopleTotal');
    expect(peopleCount).not.toHaveBeenCalled();
    // The same request on the live organization does count the roster.
    const current = await read<{ meta: Record<string, unknown> }>(
      await manager.fetch(
        `${live}/departments/${root.id}/members?includePeopleTotal=true`,
      ),
    );
    expect(current.meta).toHaveProperty('peopleTotal');
    expect(peopleCount).toHaveBeenCalledOnce();
  } finally {
    peopleCount.mockRestore();
  }
  expect(
    (
      await read<{ data: Department[] }>(
        await manager.fetch(`${live}/departments`),
      )
    ).data.map(({ id }) => id),
  ).not.toContain(planRoot.id);
  expect(
    await testApp.connection
      .repository('organizationFixtureMarkers')
      .findOne({ filter: { id: planRoot.id } }),
  ).toBeUndefined();
  expect(commits).toHaveLength(before);

  expect(await queries.revision()).toBe(revision);
  const create = (name: string, label?: string) =>
    manager.fetch(
      `${live}/departments`,
      json('POST', { name, parentId: root.id, ...(label && { label }) }),
    );
  expect(await read(await create('New error', 'Invalid'), 400)).toMatchObject({
    error: {
      reason: 'VALIDATION_FAILED',
      metadata: { problems: [{ category: 'fixture' }] },
    },
  });
  expect(
    await read(await create('Reject in hook', 'Rolled back'), 400),
  ).toMatchObject({ error: { reason: 'FIXTURE_REJECTED' } });
  expect(
    await testApp.connection
      .repository('organizationFixtureMarkers')
      .findOne({ filter: { label: 'Rolled back' } }),
  ).toBeUndefined();
  expect(
    await testApp.connection
      .repository('organizationDepartments')
      .findOne({ filter: { name: 'Reject in hook' } }),
  ).toBeUndefined();

  expect(await queries.revision()).toBe(revision);
  const legacy = await addDepartment(manager, 'Legacy', root.id, {
    label: 'Initial',
  });
  const forced = await service.mutate(
    { actorId: manager.user.id, summary: 'Restore an existing marker' },
    (model) => {
      const marker = (model.markers as { id: string; label: string }[]).find(
        (row) => row.id === legacy.id,
      )!;
      marker.label = 'Invalid';
    },
    { force: true },
  );
  expect(forced.changes).toEqual([
    {
      collection: 'markers',
      id: legacy.id,
      op: 'update',
      field: 'label',
      from: 'Initial',
      to: 'Invalid',
    },
  ]);
  expect((await create('Allowed after existing error')).status).toBe(201);

  // Reads the same existing problem again. Bookkeeping alone is also a no-op.
  const changed = await service.mutate(
    { actorId: manager.user.id, summary: 'Compare assignment timestamps' },
    (model) => {
      for (const row of model.assignments)
        row.createdAt = '2024-01-01T00:00:00Z';
    },
  );
  expect(changed.changes).toEqual([]);
});

test('adds the registered response fields from the write transaction and leaves other responses unchanged', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'Responder', ['read', 'manage']);
  const planner = await person(
    testApp,
    'ResponsePlanner',
    ['read', 'manage'],
    'organization.plans',
  );
  const { data: rows } = await read<{ data: Department[] }>(
    await manager.fetch(`${live}/departments`),
  );
  const root =
    rows.find((row) => row.parentId === null) ??
    (await addDepartment(manager, 'Responses', null));
  const team = await addDepartment(manager, 'Response team', root.id);
  expect(team).not.toHaveProperty('changed');
  const rename = (name: string, prefix = live, id = team.id) =>
    (prefix === live ? manager : planner).fetch(
      `${prefix}/departments/${id}`,
      json('PATCH', { name }),
    );
  expect(
    (await read<{ data: object }>(await rename('Response desk'))).data,
  ).toMatchObject({ name: 'Response desk', changed: true, storage: 'live' });
  expect(
    (await read<{ data: object }>(await rename('Response desk'))).data,
  ).toMatchObject({ changed: false, storage: 'live' });
  const { data: planRows } = await read<{ data: Department[] }>(
    await planner.fetch(`${draft}/departments`),
  );
  const planRoot =
    planRows.find((row) => row.parentId === null) ??
    (await addDepartment(planner, 'Planned responses', null, {
      prefix: draft,
    }));
  expect(
    (
      await read<{ data: object }>(
        await rename('Planned desk', draft, planRoot.id),
      )
    ).data,
  ).toMatchObject({ changed: true, storage: 'fixture-draft' });
  const other = await addDepartment(manager, 'Response other', root.id);
  const { data: moved } = await read<{ data: object }>(
    await manager.fetch(
      `${live}/departments/${other.id}/move`,
      json('POST', { parentId: team.id }),
    ),
  );
  expect(Object.keys(moved).sort()).toEqual(
    ['id', 'name', 'parentId', 'sort', 'status'].sort(),
  );
});

test('documents the protected live and draft routes and their added input field', async ({
  testApp,
}) => {
  const app = testApp.application;
  const document = await generateApiDocument(app, {
    info: { title: 'Organization', version: '1.0.0' },
  });
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
  const entries = Object.entries(document.paths ?? {}).filter(([path]) =>
    path.includes('/organization'),
  );
  expect(
    entries.flatMap(([, path]) =>
      Object.values(path ?? {}).filter(
        (route) => typeof route === 'object' && route && 'operationId' in route,
      ),
    ),
  ).toHaveLength(27);
  expect(
    entries.find(([path]) => path.endsWith('/plans/{planId}/departments'))?.[1]
      ?.post,
  ).toMatchObject({
    operationId: 'organizationCreatePlanDepartment',
    'x-cli': { action: 'organization.plans/manage' },
  });
  // Both member lists document the two tab counts they return.
  const counts = (suffix: string) =>
    JSON.stringify(
      entries.find(([path]) => path.endsWith(suffix))?.[1]?.get?.responses,
    );
  expect(counts('/departments/{departmentId}/members')).toMatch(
    /withDescendants[\s\S]*own|own[\s\S]*withDescendants/,
  );
  // The people total is documented on the live route only, not on a plan draft's.
  const memberDocs = (path: string) =>
    JSON.stringify(entries.find(([key]) => key.endsWith(path))?.[1]?.get);
  expect(
    memberDocs('/organization/departments/{departmentId}/members'),
  ).toContain('peopleTotal');
  expect(
    memberDocs(
      '/organization/plans/{planId}/departments/{departmentId}/members',
    ),
  ).not.toContain('peopleTotal');
  expect(
    memberDocs(
      '/organization/plans/{planId}/departments/{departmentId}/members',
    ),
  ).toContain('withDescendants');
  expect(counts('/organization/members')).toMatch(/"all"[\s\S]*"unassigned"/);
  expect(JSON.stringify(entries)).toContain('A fixture marker.');
  expect(
    JSON.stringify(
      entries.find(([path]) =>
        path.endsWith('/departments/{departmentId}'),
      )?.[1]?.patch,
    ),
  ).toContain('A fixture response marker');
  expect(
    JSON.stringify(
      entries.find(([path]) =>
        path.endsWith('/departments/{departmentId}/move'),
      )?.[1]?.post,
    ),
  ).not.toContain('A fixture response marker');
});

test('department grants follow a new child immediately, independently of direct grants', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'GrantManager', ['read', 'manage']);
  const employee = await person(testApp, 'Employee', []);
  const direct = await person(testApp, 'Individual', ['read']);
  const root = await getRoot(manager);
  const parent = await addDepartment(manager, 'Products', root.id);
  const authz = testApp.application.container.resolve(authorizationToken);
  const type = 'organization.department';
  const list = async (session: Session) =>
    (await session.fetch(live + '/departments')).status;
  expect(await list(employee)).toBe(403);
  expect(await list(direct)).toBe(200);
  await authz.permissionSets.create({
    key: 'directory-reader',
    grants: [
      {
        resource: { type: 'resource', id: 'organization' },
        actions: [{ action: 'read' }],
      },
    ],
  });
  await authz.permissionSets.assign({
    subject: { type, id: parent.id },
    permissionSet: 'directory-reader',
  });
  const child = await addDepartment(manager, 'Product design', parent.id);
  const path = live + '/departments/' + child.id;
  const added = [employee.user.id, direct.user.id];
  const scope = () =>
    authz.recordAccess.resolve('organization.myDepartments', {
      principal: { type: 'user', id: employee.user.id },
      collection: 'orders',
      action: 'read',
      params: undefined,
    });
  expect(await scope()).toBe(false);
  const notify = vi.fn();
  const unsubscribe = authz.onGrantsChanged(notify);
  try {
    await read(
      await manager.fetch(path + '/members', json('POST', { userIds: added })),
    );
    expect(notify.mock.calls.map(([subject]) => subject)).toEqual(
      expect.arrayContaining(added.map((id) => ({ type: 'user', id }))),
    );
    expect(notify).toHaveBeenCalledTimes(2);
    expect(await list(employee)).toBe(200);
    expect(await scope()).toEqual(
      anyScope([
        condition('ownerId', '$eq', employee.user.id),
        condition('departmentId', '$in', [child.id]),
      ]),
    );
    notify.mockClear();
    await read(
      await manager.fetch(path + '/move', json('POST', { parentId: root.id })),
    );
    expect(notify).toHaveBeenCalledTimes(2);
    expect(await list(employee)).toBe(403);
    expect(await list(direct)).toBe(200);
    await read(
      await manager.fetch(
        path + '/move',
        json('POST', { parentId: parent.id }),
      ),
    );
    expect(await list(employee)).toBe(200);
    for (const id of added)
      expect(
        (await manager.fetch(path + '/members/' + id, json('DELETE'))).status,
      ).toBe(204);
    expect(await list(employee)).toBe(403);
    expect(await list(direct)).toBe(200);
    expect(await scope()).toBe(false);
    expect((await manager.fetch(path, json('DELETE'))).status).toBe(204);
    expect(
      (await manager.fetch(live + '/departments/' + parent.id, json('DELETE')))
        .status,
    ).toBe(204);
    expect(
      await authz.subjects.filterActive([{ type, id: parent.id }]),
    ).toEqual([]);
  } finally {
    unsubscribe();
  }
});

test('lists every person with organization:read and save or preview changes with organization:manage', async ({
  testApp,
}) => {
  // Organization access only: nobody here can read users through the Users plugin. Reading needs
  // `organization:read`, writing `organization:manage`, and neither implies the other.
  const manager = await person(testApp, 'PeopleManager', ['read', 'manage']);
  const reader = await person(testApp, 'PeopleReader', ['read']);
  const writer = await person(testApp, 'PeopleWriter', ['manage']);
  const root = await getRoot(manager);
  const sales = await addDepartment(manager, 'Field Sales', root.id);
  const hr = await addDepartment(manager, 'Field HR', root.id);
  const desk = await addDepartment(manager, 'Field Desk', sales.id);
  const [ann, bob, cy] = await Promise.all(
    ['Zeta Ann', 'Zeta Bob', 'Zeta Cy'].map((name) =>
      person(testApp, name, []),
    ),
  );
  type Member = {
    user: { id: string };
    departments: {
      id: string;
      name: string;
      path: string[];
      isMain: boolean;
      isHead: boolean;
    }[];
  };
  const people = async (query: string, as: Session = reader) =>
    read<{
      data: Member[];
      meta: {
        total: number;
        counts: { all: number; unassigned: number };
      };
    }>(await as.fetch(`${live}/members?q=Zeta&${query}`));
  const save = (userId: string, body: object) =>
    manager.fetch(`${live}/users/${userId}/departments`, json('PUT', body));
  const row = (departmentId: string, isMain = false, isHead = false) => ({
    departmentId,
    isMain,
    isHead,
  });
  type Change = {
    changes: string[];
    warnings: string[];
    departments: Member['departments'];
  };

  expect((await testApp.request(`${live}/members`)).status).toBe(401);
  expect((await ann.fetch(`${live}/members`)).status).toBe(403);
  // `organization:manage` alone opens no list: not everyone, not a department's members, not the tree.
  for (const path of [
    '/members',
    `/departments/${sales.id}/members`,
    `/departments/${sales.id}/members?includePeopleTotal=true`,
    '/departments',
  ])
    expect((await writer.fetch(live + path)).status).toBe(403);
  // The write routes check `organization:manage` alone, previews included.
  expect(
    (
      await writer.fetch(
        `${live}/users/${ann.user.id}/departments`,
        json('PUT', { rows: [row(hr.id, true)], dryRun: true }),
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await writer.fetch(
        `${live}/members/transfer`,
        json('POST', {
          userIds: [ann.user.id],
          departmentId: hr.id,
          previousMain: 'end',
          dryRun: true,
        }),
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await reader.fetch(
        `${live}/users/${ann.user.id}/departments`,
        json('PUT', { rows: [] }),
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await reader.fetch(
        `${live}/members/transfer`,
        json('POST', {
          userIds: [ann.user.id],
          departmentId: hr.id,
          previousMain: 'end',
        }),
      )
    ).status,
  ).toBe(403);
  // People without departments are listed without searching, with both tab counts.
  expect(await people('')).toMatchObject({
    data: [
      { user: { id: ann.user.id }, departments: [] },
      { user: { id: bob.user.id }, departments: [] },
      { user: { id: cy.user.id }, departments: [] },
    ],
    meta: { total: 3, counts: { all: 3, unassigned: 3 } },
  });
  expect((await people('unassigned=true&pageSize=1&page=2')).data).toEqual([
    expect.objectContaining({
      user: expect.objectContaining({ id: bob.user.id }),
    }),
  ]);

  // Preview: nothing is saved and no change is recorded.
  const recorded = commits.length;
  const preview = await read<{ data: Change }>(
    await save(ann.user.id, {
      rows: [row(sales.id, true), row(hr.id)],
      dryRun: true,
    }),
  );
  expect(preview.data.changes).toEqual([
    `加入：${root.name} / Field Sales（主部门）`,
    `加入：${root.name} / Field HR`,
  ]);
  expect(commits).toHaveLength(recorded);
  expect((await people('')).meta.counts.unassigned).toBe(3);
  // A misspelled `dryRun` is refused instead of saving.
  expect(
    (await save(ann.user.id, { rows: [row(hr.id, true)], dryrun: true }))
      .status,
  ).toBe(400);

  // Someone without departments gets two, one of them primary, in one change.
  const saved = await read<{ data: Change }>(
    await save(ann.user.id, { rows: [row(sales.id, true), row(hr.id)] }),
  );
  expect(saved.data.departments).toEqual([
    expect.objectContaining({ id: sales.id, isMain: true, isHead: false }),
    expect.objectContaining({ id: hr.id, isMain: false }),
  ]);
  expect(commits).toHaveLength(recorded + 1);
  expect(commits.at(-1)).toMatchObject({
    actorId: manager.user.id,
    summary: '调整 Zeta Ann 的部门',
  });
  // Saving the same rows again is not a change.
  await read(
    await save(ann.user.id, { rows: [row(sales.id, true), row(hr.id)] }),
  );
  expect(commits).toHaveLength(recorded + 1);

  // A new department manager, then a replacement whose preview warns about the previous one.
  await read(await save(bob.user.id, { rows: [row(sales.id, true, true)] }));
  const replace = await read<{ data: Change }>(
    await save(cy.user.id, {
      rows: [row(sales.id, true, true)],
      dryRun: true,
    }),
  );
  expect(replace.data).toMatchObject({
    changes: [`加入：${root.name} / Field Sales（主部门），担任负责人`],
    warnings: ['「Field Sales」现在的负责人Zeta Bob会改为普通成员'],
  });
  await read(await save(cy.user.id, { rows: [row(sales.id, true, true)] }));
  const listed = await people('');
  expect(listed.meta.counts).toEqual({ all: 3, unassigned: 0 });
  expect(
    listed.data.find(({ user }) => user.id === bob.user.id)?.departments,
  ).toEqual([
    {
      id: sales.id,
      name: 'Field Sales',
      path: [root.name, 'Field Sales'],
      isMain: true,
      isHead: false,
    },
  ]);

  // Clearing everything leaves no department manager and no department, and the person is unassigned again.
  const cleared = await read<{ data: Change }>(
    await save(cy.user.id, { rows: [] }),
  );
  expect(cleared.data.warnings).toEqual([
    'Zeta Cy不再属于任何部门，会出现在「未分配部门」里',
    '「Field Sales」将没有负责人',
  ]);
  expect(
    (await people('unassigned=true')).data.map(({ user }) => user.id),
  ).toEqual([cy.user.id]);

  // Refusals: no or several primary departments, a repeated department, and any missing department saves nothing.
  const refused = commits.length;
  for (const rows of [
    [row(hr.id)],
    [row(hr.id, true), row(sales.id, true)],
    [row(hr.id, true), row(hr.id)],
  ])
    expect((await save(bob.user.id, { rows })).status).toBe(400);
  expect(
    await read(
      await save(bob.user.id, { rows: [row(hr.id, true), row(sales.id)] }).then(
        () =>
          save(bob.user.id, { rows: [row(hr.id, true), row(randomUUID())] }),
      ),
      404,
    ),
  ).toMatchObject({ error: { reason: 'DEPARTMENT_NOT_FOUND' } });
  expect(commits).toHaveLength(refused + 1);
  expect((await save(randomUUID(), { rows: [] })).status).toBe(404);

  // Ann and Bob move their primary department to HR, Cy without a department joins it; a preview first.
  const transfer = (body: object) =>
    manager.fetch(`${live}/members/transfer`, json('POST', body));
  const users = [ann.user.id, bob.user.id, cy.user.id];
  const moving = await read<{
    data: { done: string[]; skipped: string[]; changes: string[] };
  }>(
    await transfer({
      userIds: users,
      departmentId: hr.id,
      previousMain: 'end',
      dryRun: true,
    }),
  );
  const lines = [
    'Zeta Ann：Field Sales → Field HR，移出Field Sales',
    'Zeta Bob：主部门已经是这里，跳过',
    'Zeta Cy：未分配部门 → Field HR',
  ];
  expect(moving.data).toEqual({
    done: [ann.user.id, cy.user.id],
    skipped: [bob.user.id],
    changes: lines,
    warnings: [],
  });
  const before = commits.length;
  const moved = await read<{
    data: { done: string[]; skipped: string[]; changes: string[] };
  }>(
    await transfer({
      userIds: users,
      departmentId: hr.id,
      previousMain: 'end',
    }),
  );
  expect(moved.data).toMatchObject({
    done: [ann.user.id, cy.user.id],
    skipped: [bob.user.id],
    changes: lines,
  });
  expect(commits).toHaveLength(before + 1);
  expect(commits.at(-1)?.summary).toBe('将 2 人的主部门改为「Field HR」');
  // Everyone skipped is not a change.
  await read(
    await transfer({
      userIds: users,
      departmentId: hr.id,
      previousMain: 'end',
    }),
  );
  expect(commits).toHaveLength(before + 1);
  // Keep: Ann's previous primary department stays as another department.
  await read(
    await transfer({
      userIds: [ann.user.id],
      departmentId: desk.id,
      previousMain: 'keep',
    }),
  );
  expect(
    (
      await read<{ data: Member['departments'] }>(
        await reader.fetch(`${live}/users/${ann.user.id}/departments`),
      )
    ).data.map(({ id, isMain }) => [id, isMain]),
  ).toEqual([
    [desk.id, true],
    [hr.id, false],
  ]);
  expect(
    (
      await transfer({
        userIds: [randomUUID()],
        departmentId: hr.id,
        previousMain: 'end',
      })
    ).status,
  ).toBe(404);

  // Tab counts for a department and the subtree totals of the tree.
  expect(
    (
      await read<{ meta: object }>(
        await reader.fetch(`${live}/departments/${sales.id}/members`),
      )
    ).meta,
  ).toMatchObject({ total: 1, counts: { withDescendants: 2, own: 1 } });
  // Asked for, a department's list also brings the number of all people, unassigned ones included, whatever the
  // search; its own total, counts and paging stay the same.
  const everyone = (
    await read<{ meta: { counts: { all: number; unassigned: number } } }>(
      await reader.fetch(`${live}/members?pageSize=1`),
    )
  ).meta.counts;
  expect(everyone.unassigned).toBeGreaterThan(0);
  const withTotal = async (query: string) =>
    (
      await read<{ data: unknown[]; meta: Record<string, unknown> }>(
        await reader.fetch(
          `${live}/departments/${sales.id}/members?includePeopleTotal=true&${query}`,
        ),
      )
    ).meta;
  expect(await withTotal('includeDescendants=true&pageSize=1')).toEqual({
    total: 2,
    page: 1,
    pageSize: 1,
    counts: { withDescendants: 2, own: 1 },
    peopleTotal: everyone.all,
  });
  expect(await withTotal('q=Zeta')).toMatchObject({
    peopleTotal: everyone.all,
  });
  expect(
    (
      await read<{ meta: object }>(
        await reader.fetch(`${live}/departments/${sales.id}/members`),
      )
    ).meta,
  ).not.toHaveProperty('peopleTotal');
  const { data: tree } = await read<{
    data: { id: string; memberCount: number; totalMemberCount: number }[];
  }>(await reader.fetch(`${live}/departments`));
  expect(tree.find(({ id }) => id === sales.id)).toMatchObject({
    memberCount: 1,
    totalMemberCount: 2,
  });
});
