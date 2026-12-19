import { randomUUID } from 'node:crypto';
import { signIn } from '@nocobase/app-plugin-authentication/testing';
import {
  authorizationToken,
  condition,
  scopeAst,
} from '@nocobase/app-plugin-authorization/server';
import { actionAccess } from '@nocobase/authorization/core/access';
import { createAppTest, type TestApp } from '@nocobase/app-testing/server';
import { expect, vi } from 'vitest';
import {
  businessDepartmentsToken,
  organizationServiceToken,
} from '../../server/index.js';
import {
  addMembers,
  removeMember,
  type DepartmentOptionsResult,
  type DepartmentNamesResult,
} from '../../shared/index.js';
import { organizationServer } from '../fixtures/app.js';
import { qualityAccounts, seedOrganization } from '../fixtures/quality-seed.js';

const base = '/organization/departmentSources/contracts.';
const viewContracts = actionAccess('contracts', 'view');
const post = (body: object) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: 'http://localhost' },
  body: JSON.stringify(body),
});

async function contracts(app: TestApp) {
  const password = randomUUID();
  const accounts = await qualityAccounts(app, password);
  const account = (key: string) => accounts.find((a) => a.key === key)!;
  const login = (key: string) =>
    signIn(app, { email: account(key).signIn.email, password });
  const { departments } = await seedOrganization(
    app.connection,
    { departments: 2000, users: 0 },
    ['reader', 'manager', 'spare', 'outsider', 'members-reader'].map(
      (key) => account(key).id,
    ),
  );
  const [root, sales, marketing, east, , support] = departments;
  const retired = departments.at(-1)!;
  const seller = await login('spare');
  const userId = seller.user.id;
  const service = app.application.container.resolve(organizationServiceToken);
  const operation = { actorId: null, summary: 'Prepare contract departments' };
  await service.mutate(operation, (model) => {
    for (const team of [sales, support])
      addMembers(model, team.id, [userId], {
        today: '2026-12-10',
        createdAt: '2026-12-10T12:00:00.000Z',
        newId: randomUUID,
      });
    model.departments.find((row) => row.id === retired.id)!.status = 'revoked';
    for (const row of model.positions)
      if (row.departmentId === retired.id) row.status = 'revoked';
  });
  const business = app.application.container.resolve(businessDepartmentsToken);
  await app.database.repository('contracts').createMany({
    values: [
      { id: 'own', ownerId: userId, departmentId: marketing.id },
      { id: 'peer', ownerId: 'peer', departmentId: root.id },
    ],
  });
  business.register('contracts.listLabels', {
    action: viewContracts,
    scenario: 'filter',
    async scope({ authorization, connection, requestedIds }) {
      if (!requestedIds?.length) return { ids: [] };
      const { contracts } = await authorization.policies(viewContracts);
      const rows = await connection
        .repository('contracts')
        .withPolicy(contracts)
        .findMany({
          filter: (f) => f.string('departmentId').in([...requestedIds]),
          distinct: ['departmentId'],
          select: (s) => s.fields('departmentId'),
        });
      return { ids: [], labelIds: rows.map((row) => String(row.departmentId)) };
    },
  });
  const authz = app.application.container.resolve(authorizationToken);
  const principal = { type: 'user', id: userId };
  const authorize = (source: string) =>
    business.authorize(authz.for({ principal }), 'contracts.' + source);
  return {
    root,
    sales,
    marketing,
    east,
    support,
    retired,
    seller,
    login,
    service,
    operation,
    business,
    principal,
    authz,
    authorize,
  };
}

const test = createAppTest({
  createServer: organizationServer(),
  config: {
    database: { connections: { main: { seeds: { autoRun: false } } } },
  },
}).extend<{ fixture: Awaited<ReturnType<typeof contracts>> }>({
  fixture: [
    async ({ testApp }, use) => use(await contracts(testApp)),
    { scope: 'file' },
  ],
});

for (const [key, scope] of [
  ['manager', 'All records'],
  ['spare', 'My departments'],
] as const) {
  test(`limits contract options and resolves readable labels with ${scope}`, async ({
    fixture,
  }) => {
    const { login, authz, marketing, root } = fixture;
    const user = await login(key);
    const context = authz.for({
      principal: { type: 'user', id: user.user.id },
    });
    expect(await context.authorize(viewContracts)).toMatchObject({
      effect: 'conditional',
    });
    expect(await context.can(viewContracts)).toBe(true);
    const result = await user.fetch(base + 'list/options?q=Operations');
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ data: [] });
    const ids = [marketing.id, root.id, marketing.id];
    const names = await user.fetch(
      base + 'listLabels/resolveNames',
      post({ ids }),
    );
    const { data } = (await names.json()) as DepartmentNamesResult;
    expect(data.map((row) => row.id)).toEqual(
      key === 'manager' ? [marketing.id, root.id] : [marketing.id],
    );
    expect(
      await (await user.fetch(base + 'listLabels/options')).json(),
    ).toMatchObject({ data: [] });
  });
}

test('only the registered business action opens a source, without access to Organization settings', async ({
  fixture,
}) => {
  const { seller, sales, support, east, login, root, marketing } = fixture;
  const manager = await login('manager');
  const outsider = await login('members-reader');
  expect((await seller.fetch('/organization/departments')).status).toBe(403);
  expect((await outsider.fetch(base + 'list/options?pageSize=0')).status).toBe(
    403,
  );
  expect(
    (
      await outsider.fetch(
        base + 'list/resolveNames',
        post({ ids: [sales.id] }),
      )
    ).status,
  ).toBe(403);
  expect((await seller.fetch(base + 'admin/options')).status).toBe(403);
  expect((await seller.fetch(base + 'unknown/options')).status).toBe(403);
  expect(
    (await seller.fetch(base + 'list/options?userId=other&scenario=admin'))
      .status,
  ).toBe(400);
  expect(
    (
      await seller.fetch(
        base + 'list/resolveNames',
        post({ ids: [sales.id], includeRevoked: true }),
      )
    ).status,
  ).toBe(400);
  const page = await manager.fetch(base + 'admin/options?pageSize=1');
  expect(await page.json()).toMatchObject({
    data: [{ id: root.id }],
    meta: { total: 1999, page: 1, pageSize: 1 },
  });
  const mine = await seller.fetch(base + 'create/options');
  expect(mine.headers.get('cache-control')).toContain('no-store');
  const { data, meta } = (await mine.json()) as DepartmentOptionsResult;
  expect(data).toEqual(
    [
      [sales, [root.name, sales.name]],
      [support, [root.name, marketing.name, support.name]],
    ].map(([{ id, name }, path], i) => ({
      id,
      name,
      status: 'active',
      // The ancestors are no choice of this source: they are named in the path, without their IDs.
      parentId: null,
      path,
      isMember: true,
      isMain: i === 0,
    })),
  );
  const search = await seller.fetch(
    base + 'list/options?q=fixture%204&pageSize=1',
  );
  expect(await search.json()).toMatchObject({
    data: [
      {
        id: east.id,
        parentId: sales.id,
        path: [root.name, sales.name, east.name],
        isMember: false,
        isMain: false,
      },
    ],
    meta: { revision: meta.revision },
  });
  const viewer = await login('reader');
  expect(
    await (await viewer.fetch(base + 'list/options?q=Operations')).json(),
  ).toMatchObject({ data: [] });
  expect((await viewer.fetch(base + 'create/options')).status).toBe(403);
  expect((await viewer.fetch(base + 'transfer/options')).status).toBe(403);
});

test('resolves a page of distinct historical labels in one authorized batch with full paths, naming but never exposing ancestors outside the source', async ({
  fixture,
}) => {
  const {
    business,
    root,
    seller,
    sales,
    east,
    marketing,
    retired,
    support,
    login,
    principal,
  } = fixture;
  // Support is active but granted for display only, like a former transfer target.
  const scope = vi.fn(({ userId }: { userId: string }) => ({
    ids: [sales.id, east.id, retired.id],
    labelIds: userId === principal.id ? [retired.id, support.id] : [],
  }));
  business.register('contracts.labels', {
    scenario: 'filter',
    action: actionAccess('contracts', 'view'),
    scope,
  });
  const ids = [
    east.id,
    east.id,
    retired.id,
    marketing.id,
    randomUUID(),
    support.id,
    sales.id,
  ];
  const path = base + 'labels/resolveNames';
  const result = (await (
    await seller.fetch(path, post({ ids }))
  ).json()) as DepartmentNamesResult;
  expect(scope).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ requestedIds: [...new Set(ids)] }),
  );
  expect(result.data).toEqual([
    {
      id: east.id,
      name: east.name,
      path: [root.name, sales.name, east.name],
      status: 'active',
      selectable: true,
    },
    {
      id: retired.id,
      name: retired.name,
      path: expect.arrayContaining([root.name, retired.name]),
      status: 'revoked',
      selectable: false,
    },
    {
      id: support.id,
      name: support.name,
      path: [root.name, marketing.name, support.name],
      status: 'active',
      selectable: false,
    },
    {
      id: sales.id,
      name: sales.name,
      path: [root.name, sales.name],
      status: 'active',
      selectable: true,
    },
  ]);
  const retiredPath = result.data[1]!.path;
  expect(retiredPath[0]).toBe(root.name);
  expect(retiredPath.at(-1)).toBe(retired.name);
  // Ancestors give their names only: neither their IDs nor a name of their own when asked for directly.
  expect(JSON.stringify(result)).not.toContain(root.id);
  expect(
    await (
      await seller.fetch(path, post({ ids: [root.id, marketing.id] }))
    ).json(),
  ).toMatchObject({ data: [], meta: { total: 0 } });
  const options = (await (
    await seller.fetch(base + 'labels/options?q=fixture%204')
  ).json()) as DepartmentOptionsResult;
  expect(options.data).toEqual([
    expect.objectContaining({
      id: east.id,
      parentId: sales.id,
      path: [root.name, sales.name, east.name],
    }),
  ]);
  const other = await login('reader');
  expect(
    await (
      await other.fetch(path, post({ ids: [retired.id, marketing.id] }))
    ).json(),
  ).toMatchObject({
    data: [],
    meta: { total: 0, revision: result.meta.revision },
  });
  expect(
    await (await seller.fetch(base + 'labels/options')).json(),
  ).toMatchObject({ meta: { total: 2 } });
  expect(
    (await seller.fetch(path, post({ ids: Array(501).fill(east.id) }))).status,
  ).toBe(400);
});

test('rechecks targets in the write transaction and refreshes choices on organization or grant changes', async ({
  connection,
  fixture,
}) => {
  const {
    seller,
    authorize,
    service,
    operation,
    sales,
    support,
    marketing,
    retired,
    login,
    authz,
    business,
  } = fixture;
  const create = await authorize('create');
  const transfer = await authorize('transfer');
  const list = await authorize('list');
  expect((await transfer.options()).data.map((d) => d.id)).toEqual([
    marketing.id,
  ]);
  business.register('contracts.restrictedCreate', {
    scenario: 'create',
    action: actionAccess('contracts', 'create'),
    scope: () => ({ ids: [support.id, marketing.id] }),
  });
  const restricted = await authorize('restrictedCreate');
  expect((await restricted.options()).data.map((row) => row.id)).toEqual([
    support.id,
  ]);
  await expect(
    restricted.requireSelection(connection, undefined),
  ).rejects.toMatchObject({ reason: 'DEPARTMENT_ACCESS_DENIED' });
  const check = (id?: string) =>
    connection.transaction((tx) => create.requireSelection(tx, id));
  expect(await check()).toBe(sales.id);
  expect(await check(support.id)).toBe(support.id);
  await expect(check(marketing.id)).rejects.toMatchObject({
    reason: 'DEPARTMENT_ACCESS_DENIED',
  });
  expect(
    await connection.transaction((tx) =>
      transfer.requireSelection(tx, marketing.id),
    ),
  ).toBe(marketing.id);
  await expect(
    transfer.requireSelection(connection, sales.id),
  ).rejects.toMatchObject({ reason: 'DEPARTMENT_ACCESS_DENIED' });
  await expect(
    list.requireSelection(connection, sales.id),
  ).rejects.toMatchObject({ reason: 'DEPARTMENT_ACCESS_DENIED' });
  const manager = await login('manager');
  const admin = await business.authorize(
    authz.for({ principal: { type: 'user', id: manager.user.id } }),
    'contracts.admin',
  );
  expect(await admin.requireSelection(connection, support.id)).toBe(support.id);
  await expect(
    admin.requireSelection(connection, retired.id),
  ).rejects.toMatchObject({ reason: 'DEPARTMENT_ACCESS_DENIED' });
  // Use a separate account and team so other cases retain their fixtures.
  const subject = { type: 'user', id: manager.user.id };
  const grant = await authz.permissionSets.assign({
    subject,
    permissionSet: 'spare',
  });
  const url = base + 'create/options';
  const result = (await (
    await manager.fetch(url)
  ).json()) as DepartmentOptionsResult;
  expect(result.data.map((d) => d.id)).toEqual([sales.id]);
  const managerCreate = await business.authorize(
    authz.for({ principal: subject }),
    'contracts.create',
  );
  await service.mutate(operation, (model) =>
    removeMember(model, sales.id, subject.id, '2026-12-11'),
  );
  await expect(
    managerCreate.requireSelection(connection, sales.id),
  ).rejects.toMatchObject({ reason: 'DEPARTMENT_ACCESS_DENIED' });
  expect(await (await manager.fetch(url)).json()).toMatchObject({
    data: [],
    meta: { revision: expect.not.stringMatching(result.meta.revision) },
  });
  await authz.permissionSets.revoke(grant.id);
  expect((await manager.fetch(url)).status).toBe(403);
  expect((await seller.fetch(url)).status).toBe(200);
});

test('intersects stored contract departments with row access and other filters before paging, counts, totals and export', async ({
  database,
  fixture,
}) => {
  const {
    authz,
    business,
    principal,
    sales,
    support,
    east,
    marketing,
    retired,
  } = fixture;
  const rows = database.repository('contracts');
  const contract = (
    id: string,
    departmentId: string,
    ownerId = 'peer',
    state = 'open',
  ) => ({ id, departmentId, ownerId, state, amount: Number(id) * 10 });
  await rows.createMany({
    values: [
      contract('1', sales.id),
      contract('2', east.id),
      contract('3', support.id),
      contract('4', marketing.id, principal.id),
      contract('5', marketing.id),
      contract('6', sales.id, 'peer', 'closed'),
      contract('7', east.id, principal.id),
    ],
  });
  const context = authz.for({ principal });
  const create = await business.authorize(context, 'contracts.create');
  const { contracts: createPolicy } = await context.policies(
    actionAccess('contracts', 'create'),
  );
  const save = (id: string, departmentId?: string) =>
    database.transaction(async (tx) => {
      const selected = await create.requireSelection(tx, departmentId);
      await tx
        .repository('contracts')
        .withPolicy(createPolicy)
        .createMany({
          values: [contract(id, selected, principal.id, 'closed')],
        });
    });
  await save('8');
  expect(await rows.findOne({ filter: { id: '8' } })).toMatchObject({
    departmentId: sales.id,
  });
  await expect(save('9', marketing.id)).rejects.toMatchObject({
    reason: 'DEPARTMENT_ACCESS_DENIED',
  });
  expect(await rows.count({ filter: { id: '9' } })).toBe(0);
  const transfer = await business.authorize(context, 'contracts.transfer');
  const { contracts: transferPolicy } = await context.policies(
    actionAccess('contracts', 'transfer'),
  );
  const move = (id: string, from: string) =>
    database.transaction(async (tx) => {
      const target = await transfer.requireSelection(tx, marketing.id, id);
      await tx
        .repository('contracts')
        .withPolicy(transferPolicy)
        .updateOne({
          filter: { id, departmentId: from },
          values: { departmentId: target },
        });
    });
  // The destination is allowed, but the peer's row would leave the transfer scope.
  await expect(move('1', sales.id)).rejects.toMatchObject({
    code: 'SCOPE_VIOLATION',
  });
  expect(await rows.findOne({ filter: { id: '1' } })).toMatchObject({
    departmentId: sales.id,
  });
  await expect(move('2', east.id)).rejects.toMatchObject({
    code: 'RECORD_NOT_FOUND',
  });
  await move('8', sales.id);
  expect(await rows.findOne({ filter: { id: '8' } })).toMatchObject({
    departmentId: marketing.id,
  });
  const list = await business.authorize(context, 'contracts.list');
  // The business policy is narrower than the option tree. Only the owner's East contract is readable.
  const { contracts: viewPolicy } = await context.policies(viewContracts);
  const view = rows.withPolicy(viewPolicy);
  const verify = async (selection: unknown, expected: string[]) => {
    const node = await list.filter(
      selection,
      condition('state', '$eq', 'open'),
    );
    const filter = scopeAst('contracts', node!);

    expect(await view.count({ filter })).toBe(expected.length);
    const stats = await view.aggregate({
      filter,
      aggregate: (a) => ({ total: a.sum('amount') }),
    });
    expect(stats.total).toBe(
      expected.length
        ? String(expected.reduce((sum, id) => sum + Number(id) * 10, 0))
        : null,
    );
    const pages: string[] = [];
    for (let offset = 0; offset <= expected.length; offset += 2) {
      const page = await view.findMany({
        filter,
        sort: (s) => s.field('id').asc(),
        limit: 2,
        offset,
      });
      pages.push(...page.map((row) => String(row.id)));
    }
    expect(pages).toEqual(expected);
    expect(
      (await view.findMany({ filter, sort: (s) => s.field('id').asc() })).map(
        (row) => row.id,
      ),
    ).toEqual(expected);
  };
  await verify(undefined, ['1', '3', '4', '7']);
  await verify({ departmentIds: [sales.id] }, ['1']);
  await verify({ departmentIds: [sales.id], includeDescendants: true }, [
    '1',
    '7',
  ]);
  await verify(
    {
      departmentIds: [sales.id, east.id, sales.id, support.id],
      includeDescendants: true,
    },
    ['1', '3', '7'],
  );
  for (const departmentIds of [
    [],
    [retired.id],
    [marketing.id],
    [sales.id, randomUUID()],
  ])
    await verify({ departmentIds }, []);
  for (const forged of [
    null,
    {},
    { departmentIds: ['bad'] },
    { departmentIds: [sales.id], includeDescendants: 'false' },
    { departmentIds: [sales.id], ownerId: principal.id },
  ])
    await expect(list.filter(forged)).rejects.toMatchObject({
      reason: 'INVALID_INPUT',
    });
});
