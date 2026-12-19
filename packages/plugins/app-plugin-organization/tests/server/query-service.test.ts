import {
  authorizationToken,
  condition,
  anyScope,
} from '@nocobase/app-plugin-authorization/server';
import { dataScopeFilter } from '../../server/index.js';
import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import { createAppTest, type TestApp } from '@nocobase/app-testing/server';
import { createDatabaseManager } from '@nocobase/db';
import { expect, it, vi } from 'vitest';
import { departmentGrantCandidates } from '../../server/services/department-subject.js';
import { DefaultOrganizationService } from '../../server/services/pipeline.js';
import { defaultManagementLine } from '../../server/services/query-rules.js';
import { listAllMembers } from '../../server/services/queries.js';
import { createOrganizationQueries } from '../../server/services/query-service.js';
import {
  organizationQueryServiceToken,
  organizationServiceToken,
  type OrganizationQueryService,
} from '../../server/tokens.js';
import {
  addMembers,
  createDepartment,
  renameDepartment,
  type OrganizationModel,
} from '../../shared/index.js';
import type {
  ListPeopleInput,
  UserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import { organizationServer } from '../fixtures/app.js';
import {
  memberCases,
  person,
  queryCases,
  queryModel,
  seedQueryCases,
} from '../fixtures/query-cases.js';

const test = createAppTest({ createServer: organizationServer() }).extend<{
  queries: OrganizationQueryService;
}>({
  queries: [
    async ({ testApp }, use) => {
      await seedQueryCases(testApp);
      await use(
        testApp.application.container.resolve(organizationQueryServiceToken),
      );
    },
    { scope: 'file', auto: true },
  ],
});

function reader(app: TestApp, connection = app.connection) {
  const service = new DefaultOrganizationService(connection);
  const queries = createOrganizationQueries(
    service.snapshots,
    app.application.container.resolve(userAdministrationServiceToken),
  );
  return { service, queries };
}

for (const { rule, user, departmentId, expected, overrides } of queryCases) {
  test(rule, async ({ queries, testApp }) => {
    let directory = queries;
    if (overrides) {
      const other = reader(testApp);
      other.service.registerManagementLine((model, index) => {
        const next = defaultManagementLine(model, index);
        const targets = new Map(Object.entries(overrides));
        return (id) => targets.get(id) ?? next(id);
      });
      other.service.snapshots.start();
      directory = other.queries;
    }
    const options = { departmentId };
    expect(
      await directory.managementChainsOf([user, 'absent', user], options),
    ).toEqual(
      new Map([
        [user, expected],
        ['absent', []],
      ]),
    );
    expect((await directory.managersOf([user], options)).get(user)).toEqual(
      expected[0]?.people ?? [],
    );
  });
}

for (const { rule, id, includeDescendants, expected } of memberCases) {
  test(rule, async ({ queries }) => {
    const rows = await queries.membersOf([id, id], { includeDescendants });
    expect([...rows.keys()]).toEqual([id]);
    expect([...(rows.get(id) ?? [])].sort()).toEqual(expected);
  });
}

test('physical memberships are independent of account visibility', async ({
  queries,
}) => {
  expect(
    await queries.headsOf([
      'team',
      'vacant',
      'absent',
      'old',
      'automated',
      'formerTeam',
    ]),
  ).toEqual(
    new Map([
      ['team', person('lead', true)],
      ['vacant', null],
      ['absent', null],
      ['old', null],
      ['automated', null],
      ['formerTeam', null],
    ]),
  );
  const rows = await queries.membershipsOf([
    'lead',
    'deleted',
    'absent',
    'former',
    'retired',
  ]);
  expect(rows.get('lead')).toEqual([
    {
      departmentId: 'team',
      isMain: true,
      isHead: true,
      ancestorIds: ['root', 'division'],
    },
    {
      departmentId: 'division',
      isMain: false,
      isHead: true,
      ancestorIds: ['root'],
    },
  ]);
  expect(rows.get('deleted')).toMatchObject([{ departmentId: 'formerTeam' }]);
  for (const id of ['absent', 'former', 'retired'])
    expect(rows.get(id)).toEqual([]);
  const info = await queries.departmentsById([
    'old',
    'absent',
    'division',
    'root',
  ]);
  expect(info.get('old')).toEqual({
    id: 'old',
    name: 'old',
    status: 'revoked',
    ancestorIds: ['root'],
    descendantIds: [],
  });
  expect(info.get('absent')).toBeNull();
  expect(info.get('division')?.descendantIds).toEqual(['team', 'vacant']);
  expect(info.get('root')?.descendantIds).not.toContain('old');
});

test('resolves the service before boot but freezes the rule only at start', async ({
  testApp,
  app,
}) => {
  const { service, queries } = reader(testApp);
  await expect(queries.revision()).rejects.toThrow(/after all plugins/);
  await expect(queries.membersOf([])).rejects.toThrow(/after all plugins/);
  const create = vi.fn((model: Readonly<OrganizationModel>) => {
    expect(model.assignments.every((row) => row.status === 'active')).toBe(
      true,
    );
    return (id: string) => (id === 'team-member' ? 'other-head' : null);
  });
  service.registerManagementLine(create);
  expect(() => service.registerManagementLine(create)).toThrow(
    /already registered/,
  );
  service.snapshots.start();
  expect((await queries.managersOf(['member'])).get('member')).toEqual([
    person('deputy'),
  ]);
  await queries.membershipsOf(['member']);
  expect(create).toHaveBeenCalledTimes(1);
  expect(() =>
    app.container
      .resolve(organizationServiceToken)
      .registerManagementLine(create),
  ).toThrow(/before Organization starts/);
});

test('isolates uncommitted writes and account status on the caller connection, including SQLite', async ({
  testApp,
  queries,
  app,
}) => {
  const db = createDatabaseManager({
    connections: { main: testApp.config.testDatabases.connectionConfig() },
  });
  const other = reader(testApp, db.connection());
  other.service.snapshots.start();
  const outside = other.queries;
  const name = async (q: OrganizationQueryService) =>
    (await q.departmentsById(['team'])).get('team')?.name;
  const service = app.container.resolve(organizationServiceToken);
  const rename = (value: string) => (model: OrganizationModel) =>
    renameDepartment(model, 'team', value);
  const operation = { actorId: null, summary: 'Rename team' };
  try {
    const revision = await outside.revision();
    const original = await name(outside);
    await expect(
      service.mutate(operation, rename('Pending'), {
        async finalize({ connection }) {
          const local = queries.withConnection(connection);
          expect(await local.revision()).not.toBe(revision);
          expect(await name(local)).toBe('Pending');
          expect((await local.headsOf(['team'])).get('team')).toEqual(
            person('lead', true),
          );
          await connection.query
            .updateTable('user')
            .set({ disabledAt: null })
            .where('id', '=', 'lead')
            .execute();
          expect((await local.managersOf(['member'])).get('member')).toEqual([
            person('lead'),
          ]);
          if (connection.dialect === 'mssql') {
            // READ COMMITTED may wait behind a writer when row versioning is off.
            const start = performance.now();
            const result = await outside.revision().catch((error: unknown) => {
              expect(error).toMatchObject({ reason: 'ORGANIZATION_BUSY' });
              return revision;
            });
            expect(result).toBe(revision);
            expect(performance.now() - start).toBeLessThan(1500);
          } else {
            expect(await outside.revision()).toBe(revision);
            expect(await name(outside)).toBe(original);
          }
          throw new Error('Abort pending rename');
        },
      }),
    ).rejects.toThrow('Abort pending rename');
    expect(await queries.revision()).toBe(revision);
    expect(await name(queries)).toBe(original);
    expect((await queries.headsOf(['team'])).get('team')).toEqual(
      person('lead', true),
    );
    await service.mutate(operation, rename('Committed'));
    expect(await outside.revision()).not.toBe(revision);
    expect(await name(outside)).toBe('Committed');
  } finally {
    await db.destroy();
  }
});

test('a transaction does not join an outer load of the same revision', async ({
  testApp,
  connection,
}) => {
  const { service, queries } = reader(testApp);
  const loading = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  service.registerCollection({
    name: 'pause',
    id: () => 'pause',
    fields: [],
    write: async () => {},
    async load(session) {
      if (session === connection) {
        loading.resolve();
        await release.promise;
      }
      return [];
    },
  });
  service.snapshots.start();
  const outer = queries.membersOf(['team']);
  try {
    await Promise.race([loading.promise, outer]);
    await connection.transaction(async (session) => {
      const members = await queries.withConnection(session).membersOf(['team']);
      expect(members.get('team')).toContain('member');
    });
  } finally {
    release.resolve();
    await outer;
  }
});

test('merges concurrent loads, retries an intervening commit and bounds continuous churn', async ({
  testApp,
  app,
}) => {
  const writer = app.container.resolve(organizationServiceToken);
  const { service, queries } = reader(testApp);
  let remaining = 1;
  let loads = 0;
  // This collection runs after the base rows have been read. A different instance
  // commits before the final revision check, without sleeps or database mocks.
  service.registerCollection({
    name: 'probe',
    id: () => 'probe',
    fields: [],
    write: async () => {},
    async load() {
      loads++;
      if (remaining > 0) {
        remaining--;
        await writer.mutate(
          { actorId: null, summary: 'Commit during load' },
          (model) => renameDepartment(model, 'division', `Version ${loads}`),
        );
      }
      return [];
    },
  });
  service.snapshots.start();
  const read = async () =>
    (await queries.departmentsById(['division'])).get('division')?.name;
  const names = await Promise.all(Array.from({ length: 20 }, read));
  expect(new Set(names)).toEqual(new Set(['Version 1']));
  expect(loads).toBe(2);
  await writer.mutate(
    { actorId: null, summary: 'Invalidate snapshot' },
    (model) => renameDepartment(model, 'division', 'Next'),
  );
  remaining = 3;
  await expect(read()).rejects.toMatchObject({ reason: 'ORGANIZATION_BUSY' });
  expect(loads).toBe(5);
  expect(await read()).toBe('Version 5');
});

test('builds lazy views once per snapshot, including former departments only for their recipients', async ({
  testApp,
}) => {
  const { service, queries } = reader(testApp);
  const create = vi.fn(
    () => (id: string) => (id === 'vacant' ? ['old', 'earlier'] : []),
  );
  service.registerFormerDepartments(create);
  expect(() => service.registerFormerDepartments(create)).toThrow(
    /already registered/,
  );
  const names = service.registerSnapshotView((_model, index) =>
    index.path('team'),
  );
  await expect(names.get()).rejects.toThrow(/after all plugins/);
  service.snapshots.start();
  expect(() => service.registerSnapshotView(create)).toThrow(
    /before Organization starts/,
  );
  expect(() => service.registerFormerDepartments(create)).toThrow(
    /before Organization starts/,
  );
  await queries.membershipsOf(['lead']);
  expect(create).not.toHaveBeenCalled();
  const scope = await service.snapshots.scopes.get();
  expect(scope('lead', false).departmentIds).toEqual(['team', 'division']);
  expect(new Set(scope('lead', true).departmentIds)).toEqual(
    new Set(['team', 'division', 'vacant', 'old', 'earlier']),
  );
  expect(
    (await service.snapshots.scopes.get())('deputy', true).departmentIds,
  ).toEqual(['other', 'branch']);
  expect(create).toHaveBeenCalledTimes(1);
  const path = await names.get();
  expect(await names.get()).toBe(path);
  await expect(
    service.mutate(
      { actorId: null, summary: 'Check transactional view' },
      (model) => renameDepartment(model, 'team', 'Pending'),
      {
        async finalize({ connection }) {
          expect(await names.get(connection)).toEqual([
            ...path.slice(0, -1),
            'Pending',
          ]);
          throw new Error('Roll back view');
        },
      },
    ),
  ).rejects.toThrow('Roll back view');
  expect(await names.get()).toBe(path);
});

/**
 * 250 people named `p000`…`p249`, everyone in a department except `unassigned`, behind a stand-in for the
 * authentication plugin's service that pages and filters like it (100 rows at most) and records each call.
 */
function roster(unassigned: number[]) {
  const people = Array.from({ length: 250 }, (_, i) => {
    const name = `p${String(i).padStart(3, '0')}`;
    return { id: `id-${name}`, name, username: name, email: `${name}@x` };
  });
  let id = 0;
  const defaults = {
    today: '2026-12-10',
    createdAt: '2026-12-10T09:00:00.000Z',
    newId: () => `row-${++id}`,
    head: 'Head',
    member: 'Member',
  };
  const model: OrganizationModel = {
    departments: [],
    positions: [],
    assignments: [],
  };
  const root = createDepartment(
    model,
    { name: 'Org', parentId: null },
    defaults,
  );
  const left = new Set(unassigned);
  addMembers(
    model,
    root.id,
    people.filter((_, i) => !left.has(i)).map((user) => user.id),
    defaults,
  );
  const calls: { method: string; input: ListPeopleInput }[] = [];
  const matching = (input: ListPeopleInput) =>
    people.filter(
      (user) =>
        !input.excludeUserIds?.includes(user.id) &&
        (!input.search || user.name.includes(input.search)),
    );
  const users = {
    listPeople(input: ListPeopleInput = {}) {
      calls.push({ method: 'listPeople', input });
      const page = input.page ?? 1;
      const pageSize = Math.min(input.pageSize ?? 20, 100);
      const rows = matching(input);
      return Promise.resolve({
        items: rows.slice((page - 1) * pageSize, page * pageSize),
        total: rows.length,
        page,
        pageSize,
      });
    },
    countPeople(input: ListPeopleInput = {}) {
      calls.push({ method: 'countPeople', input });
      return Promise.resolve(matching(input).length);
    },
  } as unknown as UserAdministrationService;
  const list = (query: { q?: string; unassigned?: boolean; page?: number }) =>
    listAllMembers(model, users, {
      unassigned: false,
      page: 1,
      pageSize: 20,
      ...query,
    });
  return { calls, list };
}

it('pages the unassigned people in the directory and counts the other tab once', async () => {
  const gaps = [
    ...Array.from({ length: 20 }, (_, i) => 80 + i),
    ...Array.from({ length: 40 }, (_, i) => 110 + i * 3),
  ];
  const expected = gaps.map((i) => `p${String(i).padStart(3, '0')}`);
  for (const page of [1, 2, 3, 4]) {
    const context = roster(gaps);
    const result = await context.list({ unassigned: true, page });
    expect(result.data.map(({ user }) => user.nickname)).toEqual(
      expected.slice((page - 1) * 20, page * 20),
    );
    expect(result.meta).toMatchObject({
      total: 60,
      counts: { all: 250, unassigned: 60 },
    });
    // One page read leaves out the 190 assigned people; one count answers the other tab.
    expect(context.calls.map(({ method }) => method).sort()).toEqual([
      'countPeople',
      'listPeople',
    ]);
    const read = context.calls.find(({ method }) => method === 'listPeople');
    expect(read?.input).toMatchObject({ page, pageSize: 20 });
    expect(read?.input.excludeUserIds).toHaveLength(190);
  }
});

it('counts a search on both tabs', async () => {
  const context = roster([7]);
  const hit = await context.list({ q: 'p007' });
  expect(hit.data.map(({ user }) => user.nickname)).toEqual(['p007']);
  expect(hit.meta).toMatchObject({
    total: 1,
    counts: { all: 1, unassigned: 1 },
  });
  const all = await context.list({ q: 'p00' });
  expect(all.meta.counts).toEqual({ all: 10, unassigned: 1 });
  const unassigned = await context.list({ q: 'p00', unassigned: true });
  expect(unassigned.data.map(({ user }) => user.nickname)).toEqual(['p007']);
  expect(unassigned.meta.counts).toEqual({ all: 10, unassigned: 1 });
});

it('matches the owner or any of 250 departments with one set condition', () => {
  const departmentIds = Array.from({ length: 250 }, (_, i) => String(i));
  expect(dataScopeFilter('member', { self: true, departmentIds })).toEqual(
    anyScope([
      condition('ownerId', '$eq', 'member'),
      condition('departmentId', '$in', departmentIds),
    ]),
  );
  // An empty department set matches no row, leaving only the owner.
  expect(dataScopeFilter('member', { self: true, departmentIds: [] })).toEqual(
    condition('ownerId', '$eq', 'member'),
  );
});

test('combines every active membership and deny identities without one', async ({
  app,
}) => {
  const { recordAccess } = app.container.resolve(authorizationToken);
  const resolve = (id: string, below = false, type = 'user') =>
    recordAccess.resolve(
      below
        ? 'organization.myDepartmentsAndBelow'
        : 'organization.myDepartments',
      {
        principal: { id, type },
        collection: 'orders',
        action: 'read',
        params: undefined,
      },
    );
  const expected = (...departments: string[]) =>
    anyScope([
      condition('ownerId', '$eq', 'member'),
      condition('departmentId', '$in', departments),
    ]);
  expect(await resolve('member')).toEqual(expected('team', 'other'));
  expect(await resolve('member', true)).toEqual(
    expected('team', 'vacant', 'other', 'branch'),
  );
  for (const id of ['missing', 'former', 'retired'])
    expect(await resolve(id, true)).toBe(false);
  expect(await resolve('member', true, 'job')).toBe(false);
  expect(
    dataScopeFilter(
      'user',
      { self: true, departmentIds: ['team'] },
      { owner: null, department: null },
    ),
  ).toBe(false);
  expect(
    dataScopeFilter(
      'user',
      { self: true, departmentIds: ['team'] },
      { owner: null, department: 'teamId' },
    ),
  ).toEqual(condition('teamId', '$in', ['team']));
});

test('resolves every active branch once and limits the role picker to live paths', async ({
  app,
}) => {
  const authz = app.container.resolve(authorizationToken);
  const type = 'organization.department';
  const department = authz.subjects.get(type)!;
  expect(
    (await department.resolveFor!({ type: 'user', id: 'member' }))
      .slice()
      .sort(),
  ).toEqual(['division', 'other', 'root', 'team']);
  expect(await department.resolveFor!({ type: 'job', id: 'member' })).toEqual(
    [],
  );
  expect(await department.resolveFor!({ type: 'user', id: 'retired' })).toEqual(
    [],
  );
  expect(await department.filterActive(['other', 'old', 'unknown'])).toEqual([
    'other',
  ]);
  const selection = department.administration!.selection;
  if (selection.type !== 'collection')
    throw new Error('Expected a department picker');
  const context = {
    authz: authz.for({ principal: { type: 'user', id: 'director' } }),
  };
  const team = {
    id: 'branch',
    title: 'branch',
    description: 'root / other / branch',
  };
  expect(
    await selection.list({ search: 'OTHER', page: 2, pageSize: 1 }, context),
  ).toEqual({ total: 2, items: [team] });
  expect(
    await selection.resolve(['old', 'branch', 'missing'], context),
  ).toEqual([team]);
  await expect(
    authz.permissionSets.assign({
      subject: { type, id: 'team' },
      permissionSet: 'root',
    }),
  ).rejects.toMatchObject({ name: 'PermissionSetSubjectNotAllowedError' });
});

test('denies incomplete collections and propagates failed membership reads', async ({
  app,
}) => {
  const authz = app.container.resolve(authorizationToken);
  const name = 'organizationPositions';
  authz.database.collections.add({ name, title: 'Positions' });
  const principal = { type: 'user', id: 'member' };
  await authz.permissionSets.create({
    key: 'incomplete',
    grants: [
      {
        resource: { type: 'database.collection', id: name },
        actions: [
          {
            action: 'read',
            policy: {
              type: 'database',
              fields: ['id'],
              recordAccess: ['organization.myDepartments'],
            },
          },
        ],
      },
    ],
  });
  await authz.permissionSets.assign({
    subject: principal,
    permissionSet: 'incomplete',
  });
  expect(
    (await authz.database.policyFor(name, authz.for({ principal }))).read,
  ).toBe(false);
  const { snapshots } = app.container.resolve(
    organizationServiceToken,
  ) as DefaultOrganizationService;
  const lookup = vi
    .spyOn(snapshots, 'get')
    .mockRejectedValueOnce(new Error('Unavailable'));
  try {
    await expect(
      authz.recordAccess.resolve('organization.myDepartmentsAndBelow', {
        principal,
        collection: 'orders',
        action: 'read',
        params: undefined,
      }),
    ).rejects.toThrow('Unavailable');
    lookup.mockRejectedValueOnce(new Error('Unavailable'));
    await expect(authz.subjects.resolveFor(principal)).rejects.toThrow(
      'Unavailable',
    );
  } finally {
    lookup.mockRestore();
  }
});

test('checks only reassigned users, changed positions and members of affected subtrees', ({
  app,
}) => {
  const org = app.container.resolve(organizationServiceToken);
  const before = queryModel();
  const after = structuredClone(before);
  const candidates = () =>
    departmentGrantCandidates({
      before,
      after,
      changes: org.compare(before, after),
    });
  after.departments.find((row) => row.id === 'root')!.name = 'Renamed';
  after.assignments.find((row) => row.userId === 'assistant')!.userId = 'new';
  expect(candidates()).toEqual(new Set(['assistant', 'new']));

  after.positions.find((row) => row.id === 'other-head')!.status = 'revoked';
  after.departments.find((row) => row.id === 'division')!.parentId = 'other';
  expect(candidates()).toEqual(
    new Set(['assistant', 'new', 'deputy', 'lead', 'member', 'junior']),
  );
});

test('uses transactional validity and discards refreshes when a retirement rolls back', async ({
  app,
}) => {
  const authz = app.container.resolve(authorizationToken);
  const org = app.container.resolve(organizationServiceToken);
  const subjects = [{ type: 'organization.department', id: 'branch' }];
  const notify = vi.fn();
  const unsubscribe = authz.onGrantsChanged(notify);
  try {
    await expect(
      org.mutate(
        { actorId: null, summary: 'Test retirement rollback' },
        (model) => {
          model.departments.find((d) => d.id === 'branch')!.status = 'revoked';
        },
        {
          force: true,
          async finalize({ connection }) {
            expect(
              await authz.subjects.filterActive(subjects, connection),
            ).toEqual([]);
            expect(notify).not.toHaveBeenCalled();
            throw new Error('Rollback');
          },
        },
      ),
    ).rejects.toThrow('Rollback');
    expect(await authz.subjects.filterActive(subjects)).toEqual(subjects);
    expect(notify).not.toHaveBeenCalled();
  } finally {
    unsubscribe();
  }
});
