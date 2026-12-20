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
