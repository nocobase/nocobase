import {
  UserScopeTypeRegistry,
  userScopeTypesToken,
} from '@nocobase/app-plugin-users/client';
import { PeopleProvider } from '../../client/providers/people.js';
import { ServiceContainer } from '@nocobase/service-provider';
import { it, expect } from 'vitest';
import { DepartmentServiceProvider } from '../../client/providers/department.js';
import { departmentClientExtensionsToken } from '../../client/index.js';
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
it('offers static conditions in every scene and relative conditions with a subject', async () => {
  const container = new ServiceContainer();
  const registry = new UserScopeTypeRegistry();
  container.instance(userScopeTypesToken, registry);
  const provider = new PeopleProvider({ container });
  await provider.boot();
  expect(registry.list().map((t) => [t.key, !!t.requires?.subject])).toEqual([
    ['department.members', false],
    ['department.leaders', false],
    ['department.subjectLeaders', true],
    ['department.subjectSuperiors', true],
  ]);
  expect(
    registry.get('department.subjectSuperiors')?.isComplete?.({ level: 0 }),
  ).toBe(false);
  expect(
    registry.get('department.members')?.isComplete?.({ departmentIds: [] }),
  ).toBe(false);
  await provider.shutdown();
  expect(registry.list()).toEqual([]);
});
