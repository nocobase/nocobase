import {
  UserScopeError,
  userScopeServiceToken,
  type UserScopeService,
  type UserScopeType,
} from '@nocobase/app-plugin-users/server';
import type { Application } from '@nocobase/app-server/application';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';

import UserScopeExamplesProvider from '../../server/providers/user-scope-examples.js';
import {
  EXAMPLE_PEOPLE,
  USER_SCOPE_EXAMPLE_TYPES,
  departmentPeople,
  leadersAbove,
} from '../../shared/user-scopes.js';

describe('the sample hierarchy', () => {
  it('names the leaders above a person, nearest first, as many levels as asked and no more than there are', () => {
    expect(leadersAbove('jack', 1)).toEqual(['iris']);
    expect(leadersAbove('jack', 2)).toEqual(['iris', 'henry']);
    expect(leadersAbove('jack', 3)).toEqual(['iris', 'henry', 'grace']);
    // A leader starts from the department above their own.
    expect(leadersAbove('iris', 1)).toEqual(['henry']);
    expect(leadersAbove('mia', 3)).toEqual(['liam', 'grace']);
    expect(leadersAbove('grace', 2)).toEqual([]);
    expect(leadersAbove('nobody', 2)).toEqual([]);
  });

  it('names a department’s people and those of the departments below it, leaders first', () => {
    expect(departmentPeople(['sales'])).toEqual([
      'henry',
      'iris',
      'jack',
      'kate',
    ]);
    expect(departmentPeople(['support', 'sales-east'])).toEqual([
      'liam',
      'mia',
      'iris',
      'jack',
      'kate',
    ]);
  });
});

describe('the registered condition types', () => {
  // Every sample person has an account `id-<key>`, except Kate, who was never created.
  const rows = EXAMPLE_PEOPLE.filter((person) => person.key !== 'kate').map(
    (person) => ({ id: `id-${person.key}`, email: person.email }),
  );
  /** A connection whose `user` repository answers from `rows`, applying the provider's `id`/`email` filters. */
  const connection = {
    repository: () => {
      const match = (filter: (f: unknown) => unknown) => {
        const f = {
          string: (field: string) => ({
            eq: (value: string) => (row: Record<string, string>) =>
              row[field] === value,
          }),
          or:
            (tests: ((row: Record<string, string>) => boolean)[]) =>
            (row: Record<string, string>) =>
              tests.some((test) => test(row)),
        };
        const test = filter(f) as (row: Record<string, string>) => boolean;
        return rows.filter(test);
      };
      return {
        findMany: ({ filter }: { filter: (f: unknown) => unknown }) =>
          Promise.resolve(match(filter)),
        findOne: ({ filter }: { filter: (f: unknown) => unknown }) =>
          Promise.resolve(match(filter)[0]),
      };
    },
  } as unknown as DatabaseConnection;

  async function boot() {
    const types = new Map<string, UserScopeType<never>>();
    const container = new ServiceContainer();
    container.instance(userScopeServiceToken, {
      register: (type: UserScopeType<never>) => {
        types.set(type.key, type);
        return () => types.delete(type.key);
      },
    } as unknown as UserScopeService);
    const provider = new UserScopeExamplesProvider({
      container,
    } as unknown as Application);
    await provider.boot();
    const resolve = (key: string, params: unknown, subjectId?: string) => {
      const type = types.get(key)!;
      return type.resolve(type.params.parse(params) as never, {
        connection,
        ...(subjectId ? { subjectId } : {}),
      });
    };
    return { types, provider, resolve };
  }

  it('resolves the leaders above the person the scope is resolved for, by level', async () => {
    const { resolve } = await boot();
    const leaders = USER_SCOPE_EXAMPLE_TYPES.leaders;
    await expect(resolve(leaders, { levels: 1 }, 'id-jack')).resolves.toEqual([
      'id-iris',
    ]);
    await expect(resolve(leaders, { levels: 2 }, 'id-jack')).resolves.toEqual([
      'id-iris',
      'id-henry',
    ]);
    await expect(resolve(leaders, { levels: 3 }, 'id-jack')).resolves.toEqual([
      'id-iris',
      'id-henry',
      'id-grace',
    ]);
    // Someone outside the sample organization, such as the administrator, has no leaders in it.
    await expect(resolve(leaders, { levels: 2 }, 'id-admin')).resolves.toEqual(
      [],
    );
    await expect(resolve(leaders, { levels: 2 })).rejects.toMatchObject({
      code: 'USER_SCOPE_SUBJECT_REQUIRED',
    });
  });

  it('refuses levels beyond the hierarchy, and several departments without multiple', async () => {
    const { types } = await boot();
    const leaders = types.get(USER_SCOPE_EXAMPLE_TYPES.leaders)!;
    expect(leaders.params.safeParse({ levels: 0 }).success).toBe(false);
    expect(leaders.params.safeParse({ levels: 4 }).success).toBe(false);
    const department = types.get(USER_SCOPE_EXAMPLE_TYPES.department)!;
    expect(
      department.params.safeParse({ departmentIds: ['sales', 'support'] })
        .success,
    ).toBe(false);
    expect(
      department.params.safeParse({
        departmentIds: ['sales', 'support'],
        multiple: true,
      }).success,
    ).toBe(true);
  });

  it('resolves one or several departments with the departments below them, leaving out people without an account', async () => {
    const { resolve } = await boot();
    const department = USER_SCOPE_EXAMPLE_TYPES.department;
    await expect(
      resolve(department, { departmentIds: ['sales'] }),
    ).resolves.toEqual(['id-henry', 'id-iris', 'id-jack']);
    await expect(
      resolve(department, {
        departmentIds: ['support', 'sales-east'],
        multiple: true,
      }),
    ).resolves.toEqual(['id-liam', 'id-mia', 'id-iris', 'id-jack']);
    const error = await resolve(department, {
      departmentIds: ['support', 'closed'],
      multiple: true,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(UserScopeError);
    expect(error).toMatchObject({
      code: 'USER_SCOPE_REFERENCE_NOT_FOUND',
      field: 'params.departmentIds.1',
    });
  });

  it('removes its types on shutdown', async () => {
    const { types, provider } = await boot();
    expect([...types.keys()]).toEqual([
      USER_SCOPE_EXAMPLE_TYPES.department,
      USER_SCOPE_EXAMPLE_TYPES.leaders,
    ]);
    await provider.shutdown();
    expect(types.size).toBe(0);
  });
});
