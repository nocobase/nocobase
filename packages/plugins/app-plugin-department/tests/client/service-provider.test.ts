import {
  UserScopeTypeRegistry,
  userScopeTypesToken,
} from '@nocobase/app-plugin-users/client';
import { PeopleProvider } from '../../client/providers/people.js';
import { ServiceContainer } from '@nocobase/service-provider';
import { it, expect } from 'vitest';
import { DepartmentServiceProvider } from '../../client/providers/department.js';
import { departmentClientExtensionsToken } from '../../client/index.js';
import directoryMessages from '../../shared/directory-locales/en-US.js';
it('orders actions, rejects collisions and removes only the original registration', () => {
  const container = new ServiceContainer();
  new DepartmentServiceProvider({ container }).register();
  const { memberListActions: actions, memberEditorSections: sections } =
    container.resolve(departmentClientExtensionsToken);
  const action = {
    key: 'import',
    order: 2,
    render: () => null,
    Panel: () => null,
  };
  const remove = actions.add(action);
  expect(() => actions.add(action)).toThrow('duplicate');
  actions.add({ ...action, key: 'first', order: 1 });
  expect(actions.list().map((a) => a.key)).toEqual(['first', 'import']);
  remove();
  actions.add(action);
  remove();
  expect(actions.list()).toHaveLength(2);
  const dispose = sections.add({ key: 'test', order: 1, Section: () => null });
  dispose();
  expect(sections.list()).toEqual([]);
});
it('offers people by the subject’s department and by chosen ones, and says whom each saved condition names', async () => {
  const container = new ServiceContainer();
  const registry = new UserScopeTypeRegistry();
  container.instance(userScopeTypesToken, registry);
  const provider = new PeopleProvider({ container });
  await provider.boot();
  expect(
    registry
      .list()
      .map(({ key, retired, choices }) => [
        key,
        retired ? 'retired' : choices?.map((choice) => choice.key),
      ]),
  ).toEqual([
    ['department.subjectSuperiors', undefined],
    ['department.leaders', ['subject', 'fixed']],
    ['department.members', ['subject', 'fixed']],
    ['department.subjectLeaders', 'retired'],
  ]);
  const text = (path: string) =>
    path
      .split('.')
      .reduce<unknown>(
        (value, key) => (value as Record<string, unknown>)[key],
        directoryMessages,
      ) as string;
  const describe = (key: string, params: unknown) => {
    const type = registry.get('department.' + key)!;
    expect(type.validate!(params)).toBe(true);
    return type.describe!(params, {
      t: (path, values) =>
        text(path).replace(/\{\{(\w+)\}\}/gu, (_, name: string) =>
          String(values[name]),
        ),
      subject: 'the applicant',
      name: (id) => ({ eng: 'Engineering', ops: 'Operations' })[id],
    });
  };
  expect([
    describe('leaders', { from: 'subject', up: 0, onVacant: 'ascend' }),
    describe('leaders', { from: 'subject', up: 2, onVacant: 'stop' }),
    describe('leaders', { departmentIds: ['eng', 'ops'] }),
    describe('leaders', { departmentIds: ['unreadable'] }),
    describe('members', { from: 'subject', up: 1, includeDescendants: true }),
    describe('members', { departmentIds: ['eng'], includeDescendants: false }),
    describe('subjectSuperiors', { level: 1, type: 'department' }),
    describe('subjectSuperiors', { level: 2, type: 'direct' }),
    describe('subjectLeaders', {}),
  ]).toEqual([
    "Leaders of the applicant's department",
    "Leaders of the applicant's level-2 parent department (vacant when nobody leads it)",
    'Leaders of Engineering, Operations',
    'Leaders of specific departments',
    "Members of the applicant's level-1 parent department (including subdepartments)",
    'Members of Engineering',
    'Direct superior of the applicant',
    'Level-2 superior of the applicant (direct superiors first)',
    "Leaders of the applicant's primary department",
  ]);
  const { validate, isComplete, needs } = registry.get('department.leaders')!;
  expect(isComplete!({ departmentIds: [] })).toBe(false);
  expect(needs!({ departmentIds: ['eng'] })).toEqual({});
  expect(needs!({ from: 'subject', up: 0 })).toEqual({ subject: true });
  for (const params of [
    { from: 'subject', departmentIds: ['eng'] },
    { departmentIds: ['eng'], onVacant: 'stop' },
    { from: 'subject', up: -1 },
    {},
  ])
    expect(validate!(params)).toBe(false);
  expect(
    registry.get('department.subjectSuperiors')?.isComplete?.({ level: 0 }),
  ).toBe(false);
  await provider.shutdown();
  expect(registry.list()).toEqual([]);
});
