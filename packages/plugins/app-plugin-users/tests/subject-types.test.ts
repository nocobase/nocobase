import type {
  AdministratedUser,
  ListAdministratedUsersInput,
  UserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  createAppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it, vi } from 'vitest';
import type { AuthorizationContext } from '@nocobase/app-plugin-authorization';

import { UsersProvider } from '../server/providers/users.js';

/** Permission Sets build their store from it; nothing here queries. */
const connection = { query: {} } as unknown as DatabaseConnection;

function provider(container: ServiceContainer): UsersProvider {
  return new UsersProvider({
    appName: 'test',
    publicBasePath: '',
    config: {
      get: () => ({ permissionSets: false }),
    } as unknown as AppPluginApplication['config'],
    paths: {} as AppPluginApplication['paths'],
    router: {} as AppPluginApplication['router'],
    container,
  });
}

function userAdministration(
  enabled: ReadonlySet<string>,
  calls: ListAdministratedUsersInput[],
  accounts: Readonly<Record<string, Partial<AdministratedUser>>> = {},
): UserAdministrationService {
  const service: UserAdministrationService = {
    withConnection: () => service,
    list: (input = {}) => {
      calls.push(input);
      // Like the real service, people only unless asked otherwise.
      const kind = input.kind ?? 'person';
      const items = (input.userIds ?? [...enabled])
        .filter((id) => enabled.has(id))
        .filter(
          (id) => kind === 'all' || (accounts[id]?.kind ?? 'person') === kind,
        )
        .map((id) => ({ id, ...accounts[id] }) as AdministratedUser);
      return Promise.resolve({
        items,
        total: items.length,
        page: 1,
        pageSize: 100,
      });
    },
    get: () => Promise.resolve(undefined),
    create: () => Promise.reject(new Error('not used')),
    update: () => Promise.reject(new Error('not used')),
    disable: () => Promise.reject(new Error('not used')),
    enable: () => Promise.reject(new Error('not used')),
    resetPassword: () => Promise.reject(new Error('not used')),
    revokeSessions: () => Promise.reject(new Error('not used')),
  };
  return service;
}

describe('the user subject type this plugin declares', () => {
  it('drops a disabled account and asks for the whole batch at once', async () => {
    const container = new ServiceContainer();
    const authorization = createAppAuthorization({ connection });
    const calls: ListAdministratedUsersInput[] = [];
    container.instance(authorizationToken, authorization);
    container.instance(
      userAdministrationServiceToken,
      userAdministration(new Set(['root']), calls),
    );

    await provider(container).boot();

    await expect(
      authorization.subjects.filterActive([
        { type: 'user', id: 'root' },
        { type: 'user', id: 'retired' },
        { type: 'authenticated', id: '*' },
      ]),
    ).resolves.toEqual([
      { type: 'user', id: 'root' },
      { type: 'authenticated', id: '*' },
    ]);
    expect(calls).toEqual([
      { userIds: ['root', 'retired'], status: 'enabled', pageSize: 100 },
    ]);
  });

  it('checks read permission for both searches and name resolution before querying users', async () => {
    const container = new ServiceContainer();
    const authorization = createAppAuthorization({ connection });
    const calls: ListAdministratedUsersInput[] = [];
    container.instance(authorizationToken, authorization);
    container.instance(
      userAdministrationServiceToken,
      userAdministration(new Set(['one']), calls),
    );
    await provider(container).boot();
    const selection =
      authorization.subjects.get('user')?.administration?.selection;
    if (selection?.type !== 'collection') throw new Error('Missing selector');
    const policy = vi.fn().mockRejectedValue(new Error('Forbidden'));
    const context = { authz: { policy } as unknown as AuthorizationContext };
    await expect(
      selection.list({ search: 'abc', page: 2, pageSize: 30 }, context),
    ).rejects.toThrow('Forbidden');
    await expect(selection.resolve(['one'], context)).rejects.toThrow(
      'Forbidden',
    );
    expect(calls).toEqual([]);
    expect(policy).toHaveBeenCalledWith({
      resource: { type: 'resource', id: 'users' },
      action: 'view',
    });
    policy.mockResolvedValue({ read: true });
    await selection.list({ search: 'abc', page: 2, pageSize: 30 }, context);
    await selection.resolve(['one'], context);
    expect(calls).toEqual([
      { search: 'abc', page: 2, pageSize: 30, status: 'enabled' },
      { userIds: ['one'], pageSize: 100 },
    ]);
    const ids = Array.from({ length: 200 }, (_, i) => String(i));
    expect(await selection.resolve([...ids, 'one'], context)).toMatchObject([
      { id: 'one' },
    ]);
    expect(calls.slice(2).map((call) => call.userIds?.length)).toEqual([
      100, 100, 1,
    ]);
  });

  it('describes people by their email, or by their username when they have no email, in searches and name resolution', async () => {
    const container = new ServiceContainer();
    const authorization = createAppAuthorization({ connection });
    const calls: ListAdministratedUsersInput[] = [];
    container.instance(authorizationToken, authorization);
    container.instance(
      userAdministrationServiceToken,
      userAdministration(new Set(['ada', 'bob', 'bot']), calls, {
        ada: {
          name: 'Ada',
          kind: 'person',
          username: 'ada',
          email: 'ada@example.com',
        },
        bob: { name: 'Bob', kind: 'person', username: 'bob', email: '' },
        bot: {
          name: 'Sync',
          kind: 'service',
          email: '0b9e@service.invalid',
        },
      }),
    );
    await provider(container).boot();
    const selection =
      authorization.subjects.get('user')?.administration?.selection;
    if (selection?.type !== 'collection') throw new Error('Missing selector');
    const context = {
      authz: {
        policy: () => Promise.resolve({ read: true }),
      } as unknown as AuthorizationContext,
    };
    const expected = [
      { id: 'ada', title: 'Ada', description: 'ada@example.com' },
      { id: 'bob', title: 'Bob', description: 'bob' },
    ];

    await expect(selection.list({}, context)).resolves.toEqual({
      items: expected,
      total: 2,
    });
    await expect(
      selection.resolve(['ada', 'bob', 'bot'], context),
    ).resolves.toEqual(expected);
    // The whole page resolves in one read.
    expect(calls).toHaveLength(2);
  });

  it('boots an application that has no authorization at all', async () => {
    const container = new ServiceContainer();
    const booting = provider(container);

    await expect(booting.boot()).resolves.toBeUndefined();
    await expect(booting.shutdown()).resolves.toBeUndefined();
  });
});
