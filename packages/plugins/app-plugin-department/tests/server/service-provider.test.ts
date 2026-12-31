import {
  checkDirectory,
  departmentOperations as ops,
} from '../../server/directory-operations/index.js';
import type { DirectoryDraft } from '../../server/tokens.js';
import { ServiceContainer } from '@nocobase/service-provider';
import { it, expect, vi } from 'vitest';
import { z } from 'zod';
import { DepartmentProvider } from '../../server/providers/department.js';
import { departmentExtensionsToken } from '../../server/tokens.js';
function host() {
  const container = new ServiceContainer();
  new DepartmentProvider({ container }).register();
  return container.resolve(departmentExtensionsToken);
}
it('isolates sources by application and releases contributions on removal', () => {
  const extensions = host();
  const source = {
    key: 'test',
    title: 'Test',
    edges: async () => ({}),
    all: async () => ({}),
  };
  const off = extensions.superiorEdges.register(source);
  expect(() => extensions.superiorEdges.register(source)).toThrow('duplicate');
  expect(host().superiorEdges.list()).toEqual([]);
  const clear = extensions.memberEditor.register({
    key: 'test',
    schema: z.string(),
    load: async () => '',
    apply: async () => {},
  });
  const remove = extensions.onUserRemoved.add(async () => {});
  expect(extensions.superiorEdges.list()).toEqual([source]);
  off();
  clear();
  remove();
  expect(extensions.memberEditor.list()).toEqual([]);
  expect(extensions.onUserRemoved.list()).toEqual([]);
  expect(extensions.superiorEdges.list()).toEqual([]);
});
it('never executes a write outside the directory transaction', async () => {
  const plan = vi.fn();
  await expect(host().mutate('actor', plan)).rejects.toThrow('unavailable');
  expect(plan).not.toHaveBeenCalled();
});
it.each(['organization', 'organization-pro'])(
  'rejects %s during registration before migrations run',
  (name) => {
    const provider = new DepartmentProvider({
      container: new ServiceContainer(),
      registeredServerPlugins: [
        { packageName: '@nocobase/app-plugin-' + name },
      ],
    });
    expect(() => provider.register()).toThrow('Disable Organization');
  },
);
it('distinguishes new typed edges from an existing cycle and permits repairs', async () => {
  const { findCycle } = await import('../../shared/rules.js');
  const before = new Map([
    [
      'department',
      new Map([
        ['a', ['b']],
        ['b', ['a']],
      ]),
    ],
  ]);
  expect(findCycle(before, before)).toBeUndefined();
  const after = new Map(before).set('direct', new Map([['a', ['b']]]));
  expect(findCycle(before, after)).toEqual(['a', 'b', 'a']);
  expect(findCycle(after, before)).toBeUndefined();
});

it('a transfer only carries a disabled title to that exact assignment', () => {
  const before: DirectoryDraft = {
    departments: new Map(),
    assignments: new Map(),
    superiorEdges: new Map(),
    jobTitles: new Map(),
  };
  for (const id of ['one', 'two', 'three'])
    ops.createDepartment(before, id, { name: id, parentId: null });
  before.jobTitles.set('inactive', { name: 'Inactive', enabled: false });
  const member = { userId: 'person', jobTitleId: 'inactive', isLeader: false };
  ops.addMembers(before, 'one', { members: [member] });
  const draft = structuredClone(before);
  ops.removeDepartment(draft, 'one', {
    members: new Map([['person', { departmentId: 'two' }]]),
    records: { mode: 'archive' },
  });
  ops.addMembers(draft, 'three', { members: [member] });
  expect(checkDirectory(before, draft)).toMatchObject([
    { reason: 'JOB_TITLE_DISABLED', ids: ['person', 'three'] },
  ]);
  draft.carriedAssignments?.push({ ...member, departmentId: 'three' });
  expect(checkDirectory(before, draft)).toEqual([]);
});

it('reports independent reporting loops without changing either draft', () => {
  const before: DirectoryDraft = {
    departments: new Map(),
    assignments: new Map(),
    superiorEdges: new Map(),
    jobTitles: new Map(),
  };
  const after = structuredClone(before);
  after.superiorEdges.set(
    'manager',
    new Map([
      ['a', ['b']],
      ['b', ['a']],
      ['c', ['c']],
    ]),
  );
  after.jobTitles.set('job', { name: ' Job ', enabled: true });
  expect(checkDirectory(before, after).map((p) => p.ids)).toEqual([
    ['a', 'b', 'a'],
    ['c', 'c'],
  ]);
  expect(after.jobTitles.get('job')?.name).toBe(' Job ');
});

it('removes children first and processes incoming members in draft order', () => {
  const draft: DirectoryDraft = {
    departments: new Map(),
    assignments: new Map(),
    superiorEdges: new Map(),
    jobTitles: new Map(),
  };
  for (const id of ['parent', 'child', 'target'])
    ops.createDepartment(draft, id, {
      name: id,
      parentId: id === 'child' ? 'parent' : null,
    });
  for (const [userId, id] of [
    ['first', 'child'],
    ['second', 'parent'],
  ] as const)
    ops.addMembers(draft, id, {
      members: [{ userId, jobTitleId: userId, isLeader: true }],
    });
  const records = { mode: 'archive' } as const;
  host().removeDepartments(
    draft,
    new Map([
      [
        'child',
        { members: new Map([['first', { departmentId: 'parent' }]]), records },
      ],
      [
        'parent',
        {
          members: new Map(
            ['first', 'second'].map((id) => [id, { departmentId: 'target' }]),
          ),
          records,
        },
      ],
    ]),
  );
  expect([...draft.departments.keys()]).toEqual(['target']);
  expect(
    draft.carriedAssignments?.map((a) => [a.userId, a.departmentId]),
  ).toEqual([
    ['first', 'parent'],
    ['first', 'target'],
    ['second', 'target'],
  ]);
});
