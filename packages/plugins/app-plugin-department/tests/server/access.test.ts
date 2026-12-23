import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import department from '@nocobase/app-plugin-department/server';
import { Hono } from 'hono';
import { actionAccess, type KeyScope } from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization';
import { randomUUID } from 'node:crypto';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import {
  authorizationOptions,
  authorizationToken,
} from '@nocobase/app-plugin-authorization';
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server';
import { createAppTest } from '@nocobase/app-testing/server';
import { expect, vi } from 'vitest';
import enUS from '../../server/locales/en-US.js';
import jaJP from '../../server/locales/ja-JP.js';
import { departmentSourcesToken } from '../../server/tokens.js';
import { createStandaloneServer } from '../fixtures/app.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: randomUUID() },
    apiKeys: { allowSameAsMe: true },
  },
});
const post = (body: unknown) => ({
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
  },
  body: JSON.stringify(body),
});
const paths = [
  '/departments/me',
  '/departments/options',
  '/departments/names?ids=qa,former',
];
// Signed-in like the three above, but it also needs users.view.
const candidates = '/departments/candidates';
const view = {
  resource: { type: 'resource', id: 'users' },
  actions: [
    {
      action: 'view',
      policy: {
        type: 'composite',
        scopes: { user: { type: 'records', ids: ['demo-0', 'demo-3'] } },
      },
    },
  ],
};

test(
  'documents all four picker endpoints',
  { timeout: 120000 },
  async ({ app }) => {
    const router = new Hono();
    for (const route of department.routes ?? [])
      router.route('/', await route.createRouter(app));
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const doc = await generateApiDocument(router, {
      info: { title: 'Directory', version: '1.0.0' },
    });
    expect(findApiDocumentSchemaProblems(doc)).toEqual([]);
    for (const path of [...paths, candidates])
      expect(
        doc.paths?.['/api' + path.split('?')[0]]?.get?.operationId,
      ).toBeTruthy();
  },
);

test('picker routes authenticate before validation and refuse restricted credentials', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  for (const path of [
    ...paths,
    candidates,
    '/departments/me?userId=demo-0',
    '/departments/names',
    candidates + '?pageSize=999',
  ])
    expect((await testApp.request(path)).status).toBe(401);
  expect((await admin.fetch('/departments/me?userId=demo-0')).status).toBe(400);
  expect(
    (
      await admin.fetch(
        '/departments/names?ids=' + Array(201).fill('qa').join(','),
      )
    ).status,
  ).toBe(400);
  expect(
    (await admin.fetch('/departments/options?source=unknown')).status,
  ).toBe(400);
  expect(
    (await admin.fetch('/departments/options?search=' + 'a'.repeat(201)))
      .status,
  ).toBe(400);
  const me = await (await admin.fetch(paths[0])).json();
  expect(me.data[0]).toEqual({
    id: 'qa',
    name: 'Quality',
    path: 'Operations/Engineering/Quality',
    isLeader: false,
    isPrimary: true,
    jobTitleName: 'Engineer',
  });
  const names = await (await admin.fetch(paths[2])).json();
  expect(names.data[1]).toEqual({
    id: 'former',
    name: 'Former team',
    path: 'Former team',
    deleted: true,
  });
  const options = await (
    await admin.fetch('/departments/options?source=mine&search=Quality')
  ).json();
  expect(options.meta.total).toBe(3);
  expect(options.data.find((row: { id: string }) => row.id === 'eng')).toEqual({
    id: 'eng',
    name: 'Engineering',
    path: 'Operations/Engineering',
    parentId: 'ops',
    selectable: false,
  });
  const crowded = vi
    .spyOn(app.container.resolve(departmentSourcesToken), 'options')
    .mockResolvedValue(
      Array.from({ length: 2001 }, (_, i) => ({
        id: String(i),
        name: String(i),
        ancestorIds: [],
      })),
    );
  const refused = await admin.fetch('/departments/options', {
    headers: { 'accept-language': 'ja-JP' },
  });
  crowded.mockRestore();
  expect(refused.status).toBe(400);
  expect((await refused.json()).error).toMatchObject({
    message: enUS.errors.TOO_MANY_DEPARTMENT_OPTIONS,
    localizedMessage: {
      locale: 'ja-JP',
      message: jaJP.errors.TOO_MANY_DEPARTMENT_OPTIONS,
    },
  });
  const release = app.container
    .resolve(authenticationToken)
    .addCredentialResolver(async (headers) =>
      headers.has('x-test-run')
        ? {
            type: 'run',
            id: 'fixture',
            scheme: 'runToken',
            userId: admin.user.id,
            data: {},
          }
        : undefined,
    );
  try {
    for (const target of [...paths, candidates]) {
      const result = await testApp.request(target, {
        headers: { 'x-test-run': 'fixture' },
      });
      expect(result.status).toBe(403);
    }
    // Managing departments is not one of the pickers: an agent gets past its access check, to validation.
    const input = post({});
    const managed = await testApp.request('/departments/job-titles', {
      ...input,
      headers: { ...input.headers, 'x-test-run': 'fixture' },
    });
    expect(managed.status).toBe(400);
  } finally {
    release();
  }
  for (const [path, permissions, status] of [
    ['apiKeys', null, 200],
    ['apiKeys', { grants: [view] }, 403],
    ['systemApiKeys', { grants: [view] }, 403],
  ] as const) {
    const issued = await admin.fetch(
      '/' + path,
      post({ name: randomUUID(), expiresInDays: 7, permissions }),
    );
    expect(issued.status).toBe(201);
    const { data } = await issued.json();
    for (const target of permissions ? [...paths, candidates] : paths) {
      const result = await testApp.request(target, {
        headers: { 'x-api-key': data.secret },
      });
      expect(result.status).toBe(status);
    }
    // An unrestricted key is accepted and then holds exactly the users.view the Users plugin gives it.
    if (!permissions) {
      const ask = (target: string) =>
        testApp.request(target, { headers: { 'x-api-key': data.secret } });
      expect((await ask(candidates)).status).toBe(
        (await ask('/users/scopes/candidates')).status,
      );
    }
  }
});

test('Users checks the reference person and filters IDs, total and preview without department grants', async ({
  testApp,
  app,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const account = { username: 'pickerreader', password: randomUUID() };
  const created = await admin.fetch(
    '/users',
    post({
      ...account,
      name: 'Picker Reader',
      email: 'pickerreader@example.test',
      roleScopes: { app: [] },
    }),
  );
  expect(created.status).toBe(201);
  const reader = await signIn(testApp, account);
  for (const path of paths) expect((await reader.fetch(path)).status).toBe(200);
  const conditions = [
    {
      type: 'department.members',
      params: { departmentIds: ['eng'], includeDescendants: true },
    },
    { type: 'department.leaders', params: { departmentIds: ['eng'] } },
  ];
  const endpoint = '/users/scopes/resolve';
  const ask = (subjectId?: string) =>
    reader.fetch(endpoint, post({ conditions, subjectId }));
  expect((await testApp.request(endpoint, post({ conditions }))).status).toBe(
    401,
  );
  expect((await ask()).status).toBe(403);
  expect((await reader.fetch(candidates)).status).toBe(403);
  const sets = app.container.resolve(authorizationToken).permissionSets;
  await sets.create({ key: 'picker-view', grants: [view] });
  await sets.assign({
    subject: { type: 'user', id: reader.user.id },
    permissionSet: 'picker-view',
  });
  expect((await ask('demo-1')).status).toBe(404);
  expect((await ask('demo-0')).status).toBe(403);
  const result = await ask();
  expect(result.status).toBe(200);
  expect(await result.json()).toMatchObject({
    data: { total: 1, userIds: ['demo-0'], users: [{ id: 'demo-0' }] },
  });
  // The business picker lists and counts the same people as the condition preview, and nothing more about them.
  const maya = { id: 'demo-0', name: 'Maya Chen', username: 'sample0' };
  expect(
    await (await reader.fetch(candidates + '?departmentId=eng')).json(),
  ).toEqual({ data: [maya], meta: { total: 1, page: 1, pageSize: 20 } });
  // Hidden (demo-1) and disabled (demo-3) people are neither found, named nor counted.
  for (const query of [
    '?q=alex',
    '?departmentId=eng&q=ALEX',
    '?ids=demo-1,demo-3',
  ])
    expect(await (await reader.fetch(candidates + query)).json()).toMatchObject(
      { data: [], meta: { total: 0 } },
    );
  expect(
    (
      await (
        await reader.fetch(candidates + '?ids=demo-1,demo-0,demo-3')
      ).json()
    ).data,
  ).toEqual([maya]);
  const service = app.container.resolve(userScopeServiceToken);
  const unrestricted = await service.resolve(conditions);
  expect(unrestricted).toContain('demo-1');
  expect(unrestricted).not.toContain('demo-3');
  await expect(
    service.resolve([{ type: 'department.subjectLeaders', params: {} }]),
  ).rejects.toMatchObject({ code: 'USER_SCOPE_SUBJECT_REQUIRED' });
  expect(
    await service.resolve(
      [{ type: 'department.subjectSuperiors', params: { level: 2 } }],
      { subjectId: admin.user.id },
    ),
  ).toEqual(['demo-2']);
});

test('main database rules restrict rows, counts and updates after assignment and metadata changes', async ({
  app,
  testApp,
}) => {
  const authz = app.container.resolve(authorizationToken);
  const db = testApp.connection;
  const name = 'directoryContracts';
  for (const [table, field] of [
    [name, 'departmentId'],
    ['otherContracts', 'deptId'],
  ]) {
    await db.builder.createCollection(table, (t) => {
      t.string('id').primary();
      t.string(field).nullable();
      t.string('note').nullable();
    });
    authz.database.collections.add({ name: table, title: table });
  }
  const options = await authorizationOptions(authz, { rules: true });
  const rules = ['department.myDepartment', 'department.myDepartmentAndBelow'];
  expect(
    options.collections.find((c) => c.name === name)?.recordAccess,
  ).toEqual(expect.arrayContaining(rules));
  expect(
    options.collections.find((c) => c.name === 'otherContracts')?.recordAccess,
  ).not.toContain(rules[0]);
  expect(
    options.collections.some((c) => c.name === 'departmentAssignments'),
  ).toBe(false);
  const principal = { type: 'user', id: 'demo-0' };
  await db.query
    .insertInto(name)
    .values(
      ['eng', 'qa', 'former', 'design', 'ops', 'archived'].map((id) => ({
        id,
        departmentId: id,
        note: 'original',
      })),
    )
    .execute();
  const sets = authz.permissionSets;
  await sets.create({
    key: 'directory-contracts',
    grants: [
      {
        resource: { type: 'database.collection', id: name },
        actions: ['read', 'update'].map((action) => ({
          action,
          policy: { type: 'database', fields: '*', recordAccess: [rules[1]] },
        })),
      },
    ],
  });
  await sets.assign({
    subject: principal,
    permissionSet: 'directory-contracts',
  });
  const resource = authz.resources.define({
    id: 'example.contracts',
    title: 'Contracts',
    collection: name,
    actions: { view: {}, edit: { on: 'update' } },
  });
  const read = actionAccess(resource.id, 'view');
  const edit = actionAccess(resource.id, 'edit');
  const set = definePermissionSet('contracts-actions')
    .grant(read, { scope: rules[1] })
    .grant(edit, { scope: rules[1] })
    .build();
  await sets.create({ key: set.key, grants: set.grants });
  await sets.assign({ subject: principal, permissionSet: set.key });
  const key: KeyScope = {
    keyId: 'test',
    permissions: null,
    allows: () => true,
    objects: () => 'all',
  };
  const system = authz.for({
    principal,
    keyScope: { ...key, personless: true },
  });
  for (const action of [read, edit])
    await expect(system.policy(action)).rejects.toMatchObject({ status: 403 });
  for (const [keyScope, ids] of [
    [undefined, ['design', 'eng', 'former', 'qa']],
    [key, ['design', 'eng', 'former', 'qa']],
    [{ ...key, objects: () => ['qa', 'ops'] }, ['qa']],
  ] as const) {
    const ctx = authz.for({ principal, keyScope });
    const repo = db.repository(name).withPolicy(await ctx.policy(read));
    expect((await repo.findMany()).map((r) => r.id).sort()).toEqual(ids);
    expect(await repo.count()).toBe(ids.length);
    const note = randomUUID();
    const write = db.repository(name).withPolicy(await ctx.policy(edit));
    for (const id of ['qa', 'eng', 'ops'])
      await write.updateMany({ filter: { id }, values: { note } });
    expect(
      (
        await db.query
          .selectFrom(name)
          .select('id')
          .where('note', '=', note)
          .execute()
      )
        .map((r) => r.id)
        .sort(),
    ).toEqual(ids.filter((id) => ['qa', 'eng'].includes(id)));
  }
  const service = { type: 'user', id: 'service-without-assignments' };
  await sets.assign({ subject: service, permissionSet: set.key });
  const serviceContext = authz.for({ principal: service });
  const empty = db
    .repository(name)
    .withPolicy(await serviceContext.policy(read));
  expect(await empty.findMany()).toEqual([]);
  expect(await empty.count()).toBe(0);
  const serviceWrite = db
    .repository(name)
    .withPolicy(await serviceContext.policy(edit));
  expect(
    await serviceWrite.updateMany({
      filter: { id: 'qa' },
      values: { note: 'blocked' },
    }),
  ).toMatchObject({ updatedCount: 0 });
  const additional = definePermissionSet('independent-selection')
    .grant(read, { scope: { type: 'records', ids: ['ops'] } })
    .build();
  await sets.create({ key: additional.key, grants: additional.grants });
  await sets.assign({ subject: principal, permissionSet: additional.key });
  const limited = authz.for({
    principal,
    keyScope: { ...key, personless: true },
  });
  expect(
    (
      await db
        .repository(name)
        .withPolicy(await limited.policy(read))
        .findMany()
    ).map((r) => r.id),
  ).toEqual(['ops']);
  const policy = () => authz.database.policyFor(name, authz.for({ principal }));
  const contracts = db.repository(name).withPolicy(await policy());
  expect((await contracts.findMany()).map((r) => r.id).sort()).toEqual([
    'design',
    'eng',
    'former',
    'qa',
  ]);
  expect(await contracts.count()).toBe(4);
  await contracts.updateOne({
    filter: { id: 'eng' },
    values: { note: 'updated' },
  });
  expect(
    (
      await db.query
        .selectFrom(name)
        .select('note')
        .where('id', '=', 'eng')
        .executeTakeFirst()
    )?.note,
  ).toBe('updated');
  await db.query
    .updateTable('departmentAssignments')
    .set({ endedAt: '2026-01-01' })
    .where('userId', '=', principal.id)
    .execute();
  expect(
    await db
      .repository(name)
      .withPolicy(await policy())
      .count(),
  ).toBe(0);
  await db.builder.alterCollection(name, (t) => t.dropField('departmentId'));
  const denied = await policy();
  expect(denied.read).toBe(false);
  expect(denied.update).toBe(false);
  await db.builder.alterCollection(name, (t) => {
    t.string('linkedDepartment');
    t.belongsTo('departmentId', 'departments')
      .targetKey('id')
      .foreignKey('linkedDepartment')
      .constraints(false);
  });
  const relation = await policy();
  expect(relation.read).toBe(false);
  expect(relation.update).toBe(false);
});

test('candidates page members by name under one condition and refuse what they cannot answer', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const db = testApp.connection;
  const now = new Date();
  await db.query
    .insertInto('departments')
    .values(
      ['bulk', 'empty-team'].map((id, sort) => ({
        id,
        name: id,
        sort: 10 + sort,
        parentId: null,
      })),
    )
    .execute();
  // More than 500 members takes the ordered-intersection path; one disabled person and one service account stay out.
  const bulk = Array.from(
    { length: 520 },
    (_, i) => 'bulk-' + String(i).padStart(3, '0'),
  );
  const accounts = bulk.map((id, i) => ({
    id,
    // Two people share a name, so the ID decides their order.
    name: i === 1 ? 'Bulk 000' : 'Bulk ' + String(i).padStart(3, '0'),
    username: id,
    email: id + '@example.test',
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
    kind: i === 8 ? 'service' : 'person',
    disabledAt: i === 7 ? now : null,
  }));
  const jobs = bulk.map((userId, i) => ({
    id: 'bulk-assignment-' + i,
    userId,
    departmentId: 'bulk',
    isPrimary: true,
    isLeader: false,
    jobTitleId: null,
    endedAt: null,
  }));
  // SQLite limits the rows of one insert.
  for (let start = 0; start < bulk.length; start += 100) {
    await db.query
      .insertInto('user')
      .values(accounts.slice(start, start + 100))
      .execute();
    await db.query
      .insertInto('departmentAssignments')
      .values(jobs.slice(start, start + 100))
      .execute();
  }
  const page = async (query: string) => {
    const response = await admin.fetch(candidates + query);
    expect(response.status).toBe(200);
    return (await response.json()) as {
      data: { id: string; name: string }[];
      meta: { total: number; page: number; pageSize: number };
    };
  };
  const first = await page('?departmentId=bulk&pageSize=50');
  expect(first.meta).toEqual({ total: 518, page: 1, pageSize: 50 });
  expect(first.data.slice(0, 3).map((row) => row.id)).toEqual([
    'bulk-000',
    'bulk-001',
    'bulk-002',
  ]);
  const last = await page('?departmentId=bulk&pageSize=50&page=11');
  expect(last.data.map((row) => row.id)).toEqual(
    bulk.slice(-18).filter((id) => !['bulk-007', 'bulk-008'].includes(id)),
  );
  expect((await page('?departmentId=bulk&pageSize=50&page=12')).data).toEqual(
    [],
  );
  // A search reaches people on pages the picker has not loaded, with its own total.
  expect(await page('?departmentId=bulk&q=bulk 51')).toMatchObject({
    data: Array.from({ length: 10 }, (_, i) => ({ id: 'bulk-51' + i })),
    meta: { total: 10 },
  });
  for (const query of [
    '?departmentId=bulk&q=bulk 007',
    '?departmentId=bulk&ids=bulk-007,bulk-008',
  ])
    expect((await page(query)).meta.total).toBe(0);
  // Members of a department and its sub-departments, never everyone for a department without members.
  expect((await page('?departmentId=empty-team')).meta.total).toBe(0);
  expect(
    (await page('?departmentId=ops&includeDescendants=false')).data.map(
      (r) => r.id,
    ),
  ).toEqual(['demo-2']);
  expect((await page('?departmentId=ops')).meta.total).toBe(3);
  expect(
    (await page('?departmentId=eng&ids=demo-2,demo-1')).data.map((r) => r.id),
  ).toEqual(['demo-1']);
  expect((await page('')).meta.total).toBeGreaterThan(518);
  for (const [query, status] of [
    ['?departmentId=former', 404],
    ['?departmentId=missing', 404],
    ['?pageSize=51', 400],
    ['?page=0', 400],
    ['?ids=', 400],
    ['?ids=' + bulk.slice(0, 51).join(','), 400],
    ['?q=' + 'a'.repeat(201), 400],
    ['?includeDescendants=yes', 400],
    ['?scope=all', 400],
  ] as const)
    expect((await admin.fetch(candidates + query)).status).toBe(status);
});
