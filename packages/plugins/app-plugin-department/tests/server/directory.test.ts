import { fixture, directoryManifest } from '../fixtures/directory.js';
import { registerPeople } from '../../server/directory/people.js';
import type { ZodType } from 'zod';
import { databaseManagerToken, type DatabaseManager } from '@nocobase/db';
import { registerDirectory } from '../../server/directory/register.js';
import { departmentRules } from '../../server/directory/record-access.js';
import {
  myDepartments,
  departmentOptions,
  departmentNames,
} from '../../server/directory/pickers.js';
import {
  departmentScopeServiceToken,
  departmentSourcesToken,
} from '../../server/tokens.js';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { expect, vi } from 'vitest';
import { ServiceContainer } from '@nocobase/service-provider';
import { DepartmentProvider } from '../../server/providers/department.js';
import { departmentExtensionsToken } from '../../server/tokens.js';
import { createQueries } from '../../server/directory/queries.js';
import { createScopes, checkField } from '../../server/directory/scope.js';
import { createSources } from '../../server/directory/sources.js';

const test = createDatabaseTest();

test('resolves batches, alternate assignments and direct fallback in the supplied transaction', async ({
  connection,
}) => {
  await fixture(connection);
  const container = new ServiceContainer();
  new DepartmentProvider({ container }).register();
  const extensions = container.resolve(departmentExtensionsToken);
  const q = createQueries(() => connection, extensions);
  expect(
    (await q.membersOf(['mid'], { includeDescendants: true }))
      .map((p) => p.id)
      .sort(),
  ).toEqual(['a', 'b', 'c']);
  expect((await q.membersOf(['leaf'])).map((p) => p.id)).toEqual(['a']);
  expect(await q.leadersOf(['leaf', 'mid'])).toMatchObject({
    leaf: [],
    mid: [
      { id: 'b', disabled: false },
      { id: 'c', disabled: true },
    ],
  });
  expect((await q.departmentsOf(['a'])).a).toMatchObject([
    { id: 'leaf', ancestorIds: ['top', 'mid'], position: { name: 'Engineer' } },
    { id: 'mid' },
  ]);
  expect(
    await q.superiorsOf(['a', 'b'], { levels: 4, type: 'direct' }),
  ).toMatchObject({
    a: {
      fallback: 'directSourceUnavailable',
      levels: [[{ id: 'b' }, { id: 'c' }], [{ id: 'd' }]],
    },
    b: { levels: [[{ id: 'd' }]] },
  });
  const off = extensions.superiorEdges.register({
    key: 'direct',
    title: 'Direct',
    edges: async () => ({ a: ['b'], b: ['a'] }),
    all: async () => ({}),
  });
  expect(
    await q.superiorsOf(['a', 'c'], { levels: 10, type: 'direct' }),
  ).toMatchObject({
    a: { levels: [[{ id: 'b' }]], fallback: null },
    c: { levels: [[{ id: 'd' }]], fallback: 'noDirectSuperior' },
  });
  off();
  await connection.transaction(async (tx) => {
    await tx.query
      .updateTable('departmentAssignments')
      .set({ departmentId: 'top' })
      .where('id', '=', 'job0')
      .execute();
    expect(
      (
        await q.superiorsOf(['a'], {
          levels: 1,
          connection: tx,
          fromAssignmentId: 'job0',
        })
      ).a.levels,
    ).toMatchObject([[{ id: 'd' }]]);
  });
});
test('rechecks the field, unions historical scope entries and validates active choices independently', async ({
  connection,
}) => {
  await fixture(connection);
  const scopes = createScopes(() => connection);
  const sources = createSources(() => connection, scopes);
  await checkField(connection, 'departmentAssignments');
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    for (const name of ['other.departmentAssignments', 'departments', 'absent'])
      await expect(checkField(connection, name)).rejects.toThrow('unavailable');
  } finally {
    log.mockRestore();
  }
  expect(
    await scopes.departmentFilter({ scope: 'mine', userId: 'other' }),
  ).toBe(false);
  expect(await scopes.departmentFilter({ scope: 'mine', userId: 'a' })).toEqual(
    {
      kind: 'condition',
      path: ['departmentId'],
      operator: '$in',
      value: expect.arrayContaining(['mid', 'leaf', 'old']),
    },
  );
  expect(
    (await scopes.visibleDepartmentIds('b', 'mineAndBelow')).slice().sort(),
  ).toEqual(['leaf', 'mid', 'old']);
  expect((await sources.options('mine', 'b')).map((d) => d.id)).toEqual([
    'mid',
  ]);
  await expect(
    sources.assertSelectable('mine', 'b', ['old']),
  ).rejects.toMatchObject({
    reason: 'DEPARTMENT_NOT_SELECTABLE',
    metadata: { departmentId: 'old' },
  });
  await sources.assertSelectable('mineAndBelow', 'b', ['leaf']);
  const dispose = sources.register({
    key: 'custom',
    resolve: async () => ['top'],
  });
  await sources.assertSelectable('custom', 'b', ['top']);
  dispose();
  await expect(sources.options('custom', 'b')).rejects.toMatchObject({
    reason: 'INVALID_INPUT',
  });
  await connection.query
    .updateTable('departmentAssignments')
    .set({ endedAt: 'yes' })
    .where('userId', '=', 'b')
    .execute();
  expect(await scopes.visibleDepartmentIds('b', 'mineAndBelow')).toEqual([]);
});

test('returns only personal fields and preserves unavailable ancestors and historical labels', async ({
  connection,
}) => {
  await fixture(connection);
  const container = new ServiceContainer();
  new DepartmentProvider({ container }).register();
  container.instance(databaseManagerToken, {
    connection: () => connection,
  } as DatabaseManager);
  registerDirectory(container);
  const sources = container.resolve(departmentSourcesToken);
  expect(await myDepartments(connection, 'a')).toEqual([
    {
      id: 'leaf',
      name: 'leaf',
      path: 'top/mid/leaf',
      isPrimary: true,
      isLeader: false,
      positionName: 'Engineer',
    },
    {
      id: 'mid',
      name: 'mid',
      path: 'top/mid',
      isPrimary: false,
      isLeader: false,
      positionName: null,
    },
  ]);
  expect(await myDepartments(connection, 'gone')).toEqual([]);
  expect(
    await departmentOptions(connection, sources, 'b', 'mine', 'mi'),
  ).toEqual(
    expect.arrayContaining([
      {
        id: 'top',
        name: 'top',
        path: 'top',
        parentId: null,
        selectable: false,
      },
      {
        id: 'mid',
        name: 'mid',
        path: 'top/mid',
        parentId: 'top',
        selectable: true,
      },
    ]),
  );
  expect(
    await departmentNames(connection, [
      ...directoryManifest.bindings.ids.split(','),
      'unknown',
    ]),
  ).toEqual([
    { id: 'old', name: 'old', path: 'old', deleted: true },
    { id: 'leaf', name: 'leaf', path: 'top/mid/leaf', deleted: false },
  ]);
  const options = Array.from({ length: 2001 }, (_, i) => ({
    id: String(i),
    name: String(i),
    ancestorIds: [],
  }));
  await expect(
    departmentOptions(
      connection,
      { ...sources, options: async () => options },
      'b',
      'any',
    ),
  ).rejects.toMatchObject({ code: 400, reason: 'TOO_MANY_DEPARTMENT_OPTIONS' });
  const scopes = container.resolve(departmentScopeServiceToken);
  const rules = departmentRules(() => connection, scopes);
  expect(rules.map((r) => r.key)).toEqual([
    'department.myDepartment',
    'department.myDepartmentAndBelow',
  ]);
  for (const [index, rule] of rules.entries()) {
    expect(rule).toMatchObject({
      requiredFields: ['departmentId'],
      collections: ['*'],
      personal: true,
    });
    const collection = 'departmentAssignments';
    expect(
      await rule.resolve({ principal: { type: 'anonymous' }, collection }),
    ).toBe(false);
    expect(
      await rule.resolve({ principal: { type: 'user', id: 'b' }, collection }),
    ).toEqual(
      await scopes.departmentFilter({
        userId: 'b',
        scope: index === 0 ? 'mine' : 'mineAndBelow',
      }),
    );
  }
});

test('offers exact and relative conditions without replacing the host user policy', async ({
  connection,
}) => {
  await fixture(connection);
  const container = new ServiceContainer();
  new DepartmentProvider({ container }).register();
  const queries = createQueries(
    () => connection,
    container.resolve(departmentExtensionsToken),
  );
  const types = new Map<
    string,
    (params: unknown, subjectId?: string) => Promise<string[]>
  >();
  const off = registerPeople(queries, {
    register<P>({
      key,
      params,
      resolve,
    }: {
      key: string;
      params: ZodType<P>;
      resolve: (
        p: P,
        ctx: { connection: DatabaseConnection; subjectId?: string },
      ) => Promise<string[]>;
    }) {
      types.set(key, async (value, subjectId) =>
        resolve(params.parse(value), { connection, subjectId }),
      );
      return () => {
        types.delete(key);
      };
    },
  });
  function resolve(key: string, params: unknown, subjectId?: string) {
    const run = types.get('department.' + key);
    if (!run) throw new Error('Unknown condition');
    return run(params, subjectId);
  }
  expect(
    await resolve('members', {
      departmentIds: ['top'],
      includeDescendants: true,
    }),
  ).toEqual(expect.arrayContaining(['a', 'b', 'c', 'd']));
  expect(await resolve('leaders', { departmentIds: ['leaf'] })).toEqual([]);
  await expect(
    resolve('leaders', { departmentIds: ['old'] }),
  ).rejects.toMatchObject({ code: 'USER_SCOPE_REFERENCE_NOT_FOUND' });
  expect(await resolve('subjectLeaders', {}, 'b')).toEqual(['b', 'c']);
  expect(await resolve('subjectLeaders', {}, 'other')).toEqual([]);
  await expect(resolve('subjectSuperiors', { level: 1 })).rejects.toMatchObject(
    { code: 'USER_SCOPE_SUBJECT_REQUIRED' },
  );
  await expect(
    resolve('subjectSuperiors', { level: 0 }, 'a'),
  ).rejects.toThrow();
  expect(await resolve('subjectSuperiors', { level: 2 }, 'a')).toEqual(['d']);
  expect(
    await resolve('subjectSuperiors', { level: 3, type: 'direct' }, 'a'),
  ).toEqual([]);
  off();
  expect(types.size).toBe(0);
});

test('denies oversized and unavailable scopes instead of truncating or disclosing errors', async ({
  connection,
}) => {
  const scopes = createScopes(() => connection);
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    await expect(scopes.visibleDepartmentIds('b', 'mine')).rejects.toThrow(
      'Department data scope is unavailable.',
    );
    const rows = Array.from({ length: 20000 }, (_, i) => ({
      departmentId: String(i),
    }));
    const query = connection.query.selectFrom('departmentScopeEntries');
    vi.spyOn(query, 'execute').mockResolvedValue(rows);
    for (const method of ['innerJoin', 'where', 'select', 'distinct'] as const)
      vi.spyOn(query, method).mockReturnThis();
    const read = vi
      .spyOn(connection.query, 'selectFrom')
      .mockReturnValue(query);
    try {
      expect(await scopes.visibleDepartmentIds('b', 'mine')).toHaveLength(
        20000,
      );
      rows.push({ departmentId: 'extra' });
      await expect(
        scopes.visibleDepartmentIds('b', 'mine'),
      ).rejects.toMatchObject({ code: 'DEPARTMENT_SCOPE_TOO_LARGE' });
    } finally {
      read.mockRestore();
    }
  } finally {
    warn.mockRestore();
    error.mockRestore();
  }
});
