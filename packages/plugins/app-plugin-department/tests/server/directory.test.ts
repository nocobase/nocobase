import { fixture, directoryManifest } from '../fixtures/directory.js';
import { registerPeople } from '../../server/directory/people.js';
import type { UserScopeResolution } from '@nocobase/app-plugin-users/server';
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
    { id: 'leaf', ancestorIds: ['top', 'mid'], jobTitle: { name: 'Engineer' } },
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
      jobTitleName: 'Engineer',
    },
    {
      id: 'mid',
      name: 'mid',
      path: 'top/mid',
      isPrimary: false,
      isLeader: false,
      jobTitleName: null,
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

type Condition = (
  key: string,
  params: unknown,
  subjectId?: string,
) => Promise<UserScopeResolution>;

/** The condition types on the fixture directory, called the way the user scope service calls them. */
function conditions(connection: DatabaseConnection): {
  explain: Condition;
  resolve: (...args: Parameters<Condition>) => Promise<readonly string[]>;
  types: Map<string, unknown>;
  off: () => void;
} {
  const container = new ServiceContainer();
  new DepartmentProvider({ container }).register();
  const queries = createQueries(
    () => connection,
    container.resolve(departmentExtensionsToken),
  );
  const types = new Map<
    string,
    (params: unknown, subjectId?: string) => Promise<UserScopeResolution>
  >();
  const off = registerPeople(queries, {
    register({ key, params, resolve }) {
      types.set(key, async (value, subjectId) => {
        const found = await resolve(params.parse(value), {
          connection,
          subjectId,
        });
        return 'userIds' in found ? found : { userIds: found, trace: [] };
      });
      return () => {
        types.delete(key);
      };
    },
  });
  const explain: Condition = (key, params, subjectId) => {
    const run = types.get('department.' + key);
    if (!run) throw new Error('Unknown condition');
    return run(params, subjectId);
  };
  return {
    explain,
    resolve: async (...args) => (await explain(...args)).userIds,
    types,
    off,
  };
}

test('offers exact and relative conditions without replacing the host user policy', async ({
  connection,
}) => {
  await fixture(connection);
  const { resolve, types, off } = conditions(connection);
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

test('finds the leaders and members of the subject’s department and the ones above it', async ({
  connection,
}) => {
  await fixture(connection);
  const { resolve, explain } = conditions(connection);
  const leaders = (subject: string, params: object = {}) =>
    resolve('leaders', { from: 'subject', ...params }, subject);
  const lead = (id: string, isLeader: boolean) =>
    connection.query
      .updateTable('departmentAssignments')
      .set({ isLeader })
      .where('id', '=', id)
      .execute();

  // top is led by d, mid by b and the disabled c, and nobody leads leaf, where a works.
  expect(await leaders('a')).toEqual(['b']);
  expect(await leaders('a', { onVacant: 'stop' })).toEqual([]);
  expect(await leaders('a', { up: 1, onVacant: 'stop' })).toEqual(['b']);
  expect(await leaders('a', { up: 2, onVacant: 'stop' })).toEqual(['d']);
  // Nobody decides on their own request, so the department above does, whether or not vacancies are passed on.
  expect(await leaders('b', { onVacant: 'stop' })).toEqual(['d']);
  expect(await leaders('d')).toEqual([]);
  // No primary department, and more levels than there are departments.
  expect(await leaders('other')).toEqual([]);
  expect(await leaders('a', { up: 3 })).toEqual([]);
  await expect(resolve('leaders', { from: 'subject' })).rejects.toMatchObject({
    code: 'USER_SCOPE_SUBJECT_REQUIRED',
  });

  expect(await explain('leaders', { from: 'subject' }, 'a')).toMatchObject({
    trace: [
      { label: { text: 'leaf' }, note: { text: 'no leader' } },
      {
        label: {
          text: 'Parent department, level 1: mid',
          i18nKey: 'peopleTrace.up',
          values: { up: 1, department: 'mid' },
        },
      },
    ],
  });
  expect(
    (await explain('leaders', { from: 'subject', up: 2 }, 'a')).trace,
  ).toMatchObject([
    { label: { text: 'leaf' } },
    { label: { text: 'Parent department, level 2: top' } },
  ]);
  expect(
    (await explain('leaders', { from: 'subject' }, 'other')).trace,
  ).toMatchObject([{ label: { i18nKey: 'peopleTrace.noPrimary' } }]);

  // With mid led by a disabled account only, two levels up is still top, and one level up passes on to top.
  await lead('job2', false);
  expect(await leaders('a', { up: 2, onVacant: 'stop' })).toEqual(['d']);
  expect(await leaders('a')).toEqual(['d']);
  // The rule for a vacant department still applies to the one reached because the subject leads the first.
  await lead('job1', true);
  expect(await leaders('a')).toEqual(['d']);
  expect(await leaders('a', { onVacant: 'stop' })).toEqual([]);

  const members = async (params: object) =>
    [...(await resolve('members', { from: 'subject', ...params }, 'a'))].sort();
  expect(await members({})).toEqual(['a']);
  expect(await members({ up: 1 })).toEqual(['a', 'b', 'c']);
  expect(await members({ up: 2 })).toEqual(['d']);
  expect(await members({ up: 2, includeDescendants: true })).toEqual([
    'a',
    'b',
    'c',
    'd',
  ]);
  expect(await members({ up: 3 })).toEqual([]);

  // A condition names departments or the subject's, not both.
  for (const params of [
    { from: 'subject', departmentIds: ['top'] },
    { departmentIds: ['top'], up: 1 },
    { from: 'subject', up: -1 },
    { from: 'subject', onVacant: 'skip' },
  ])
    await expect(resolve('leaders', params, 'a')).rejects.toThrow();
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
