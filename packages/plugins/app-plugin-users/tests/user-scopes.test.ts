import {
  Auth,
  authenticationToken,
  createUserAdministrationService,
  userAdministrationServiceToken,
  type UserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  createAppAuthorization,
  type Authorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  deriveCliCommands,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import type { PermissionSetsAuthorizationApi } from '@nocobase/authorization/permission-sets';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { ServiceContainer } from '@nocobase/service-provider';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createPluginRouter } from './helpers/plugin-router.js';
import { createApplicationUserRoleScope } from '../server/services/permission-set-scope.js';
import { createUserRoleScopeRegistry } from '../server/services/users.js';
import {
  declaredUserScopes,
  declareUserScope,
  UserScopeError,
  userManagementServiceToken,
  userScopeServiceToken,
  type UserScopeService,
} from '../server/tokens.js';
import { createUserScopeService } from '../server/user-scopes/service.js';
import {
  authenticationMigrations,
  authorizationMigrations,
} from './fixtures/migrations.js';

describe('user scopes', () => {
  let fixture: TestDatabase;
  let users: UserAdministrationService;
  let authorization: Authorization & PermissionSetsAuthorizationApi;
  let scopes: UserScopeService;
  const ids: Record<string, string> = {};

  beforeEach(async () => {
    fixture = await createTestDatabase({
      template: true,
      migrations: [authenticationMigrations, authorizationMigrations],
    });
    const connection = fixture.database.connection();
    users = createUserAdministrationService({
      auth: new Auth({
        connection,
        baseURL: 'http://localhost/api/auth',
        secret: 'user-scope-test-secret-at-least-32-characters',
        session: { storeSessionInDatabase: true },
      }),
      connection,
    });
    for (const name of ['Alice', 'Bob', 'Carol', 'Dave', 'Erin'])
      ids[name] = (
        await users.create({
          name,
          email: `${name.toLowerCase()}@example.test`,
          password: 'secret-password',
        })
      ).id;
    ids.Robot = (await users.createServiceAccount({ name: 'Robot' })).id;
    await users.disable(ids.Dave!);

    authorization = createAppAuthorization({ connection });
    await authorization.permissionSets.create({
      key: 'reviewer',
      title: 'Reviewer',
      grants: [],
    });
    for (const name of ['Carol', 'Alice', 'Dave', 'Robot'])
      await authorization.permissionSets.assign({
        subject: { type: 'user', id: ids[name]! },
        permissionSet: 'reviewer',
      });
    const roleScopes = createUserRoleScopeRegistry();
    roleScopes.register(
      createApplicationUserRoleScope(authorization.permissionSets),
    );
    scopes = createUserScopeService({
      database: fixture.database,
      users,
      roleScopes,
    });
  });

  afterEach(async () => {
    await fixture.destroy();
  });

  const names = (resolved: readonly string[]) =>
    resolved.map((id) => Object.keys(ids).find((name) => ids[name] === id));

  describe('service', () => {
    it('looks up repeated roles once per resolution', async () => {
      const roleScopes = createUserRoleScopeRegistry();
      const scope = createApplicationUserRoleScope(
        authorization.permissionSets,
      );
      const options = vi.fn(scope.options);
      const findUserIds = vi.fn(scope.findUserIds);
      roleScopes.register({ ...scope, options, findUserIds });
      const resolver = createUserScopeService({
        database: fixture.database,
        users,
        roleScopes,
      });
      const conditions = Array.from({ length: 50 }, () => ({
        type: 'role',
        params: { scope: 'app', roles: Array<string>(100).fill('reviewer') },
      }));
      expect(await resolver.resolve(conditions)).toHaveLength(2);
      expect(options).toHaveBeenCalledTimes(1);
      expect(findUserIds).toHaveBeenCalledTimes(1);
    });
    it('merges specific users and a role without duplicates, in first-appearance order, leaving disabled accounts out', async () => {
      const resolved = await scopes.resolve([
        { type: 'users', params: { userIds: [ids.Bob, ids.Alice] } },
        { type: 'role', params: { scope: 'app', roles: ['reviewer'] } },
      ]);
      // Alice comes from the first condition, so the role adds only Carol; Dave is disabled and Robot is not a person.
      expect(names(resolved)).toEqual(['Bob', 'Alice', 'Carol']);
    });

    it('drops specific users that are disabled or no longer exist', async () => {
      await expect(
        scopes
          .resolve([
            {
              type: 'users',
              params: { userIds: [ids.Dave, 'missing', ids.Erin] },
            },
          ])
          .then(names),
      ).resolves.toEqual(['Erin']);
    });

    it('checks normalized dependencies before resolving and accepts an unset optional field', async () => {
      const resolve = vi.fn(async () => [ids.Alice!]);
      scopes.register({
        key: 'fixed',
        title: 'Fixed',
        params: z.strictObject({}),
        resolve,
      });
      scopes.register({
        key: 'field',
        title: 'Field',
        params: z.strictObject({ field: z.string().trim().min(1) }),
        needs: ({ field }) => ({
          subject: true,
          variables: [`values.${field}`],
        }),
        resolve: async ({ field }, { variables, subjectId }) => {
          const value = (variables!.values as Record<string, string>)[field];
          return value ? [subjectId!, value] : [];
        },
      });
      const conditions = [
        { type: 'fixed' },
        { type: 'field', params: { field: ' owner ' } },
      ];
      expect(() => scopes.validate([{ type: 'field' }])).toThrow(
        expect.objectContaining({ index: 0, field: 'params.field' }),
      );
      expect(() => scopes.validate(conditions)).toThrow(
        expect.objectContaining({
          code: 'USER_SCOPE_SUBJECT_REQUIRED',
          index: 1,
          field: 'subjectId',
        }),
      );
      expect(
        scopes.validate(conditions, { subject: true, variables: true }),
      ).toEqual([{}, { subject: true, variables: ['values.owner'] }]);
      await expect(
        scopes.resolve(conditions, { subjectId: ids.Bob }),
      ).rejects.toMatchObject({
        code: 'USER_SCOPE_VARIABLES_REQUIRED',
        index: 1,
        field: 'variables',
      });
      expect(resolve).not.toHaveBeenCalled();
      await expect(
        scopes.resolve(conditions, {
          subjectId: ids.Bob,
          variables: { values: {} },
        }),
      ).resolves.toEqual([ids.Alice]);
      await expect(
        scopes.resolve(conditions, {
          subjectId: ids.Bob,
          variables: { values: { owner: ids.Carol } },
        }),
      ).resolves.toEqual([ids.Alice, ids.Bob, ids.Carol]);
    });

    it('resolves a type another plugin registers, in its place in the order', async () => {
      const release = scopes.register({
        key: 'department',
        title: 'Department members',
        params: z.strictObject({ department: z.string() }),
        resolve: ({ department }) =>
          Promise.resolve(
            department === 'sales' ? [ids.Erin!, ids.Bob!, ids.Dave!] : [],
          ),
      });
      expect(scopes.list().map((type) => type.key)).toEqual([
        'users',
        'role',
        'department',
      ]);
      await expect(
        scopes
          .resolve([
            { type: 'department', params: { department: 'sales' } },
            { type: 'users', params: { userIds: [ids.Alice, ids.Bob] } },
          ])
          .then(names),
      ).resolves.toEqual(['Erin', 'Bob', 'Alice']);
      expect(() =>
        scopes.register({
          key: 'department',
          title: 'Again',
          params: z.object({}),
          resolve: () => Promise.resolve([]),
        }),
      ).toThrow(/already registered/u);

      release();
      await expect(
        scopes.resolve([
          { type: 'department', params: { department: 'sales' } },
        ]),
      ).rejects.toMatchObject({
        code: 'USER_SCOPE_TYPE_NOT_FOUND',
        index: 0,
      });
    });

    it('names the condition that refers to an unregistered type before resolving any', async () => {
      const error = await scopes
        .resolve([
          { type: 'users', params: { userIds: [ids.Alice] } },
          { type: 'manager', params: {} },
        ])
        .catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(UserScopeError);
      expect(error).toMatchObject({
        code: 'USER_SCOPE_TYPE_NOT_FOUND',
        index: 1,
        field: 'type',
      });
    });

    it('refuses invalid parameters', async () => {
      await expect(
        scopes.resolve([{ type: 'users', params: { userIds: [] } }]),
      ).rejects.toMatchObject({
        code: 'INVALID_USER_SCOPE_PARAMS',
        index: 0,
        field: 'params.userIds',
      });
    });

    it('resolves one role, or several in the configured order when the condition allows multiple roles', async () => {
      await authorization.permissionSets.create({
        key: 'approver',
        title: 'Approver',
        grants: [],
      });
      for (const name of ['Erin', 'Carol', 'Dave'])
        await authorization.permissionSets.assign({
          subject: { type: 'user', id: ids[name]! },
          permissionSet: 'approver',
        });
      const single = (role: string) =>
        scopes.resolve([
          { type: 'role', params: { scope: 'app', roles: [role] } },
        ]);
      const approvers = await single('approver');
      const reviewers = await single('reviewer');
      expect(names(approvers).sort()).toEqual(['Carol', 'Erin']);
      expect(names(reviewers).sort()).toEqual(['Alice', 'Carol']);
      // A saved single-role condition reads the same with `multiple: false`.
      await expect(
        scopes.resolve([
          {
            type: 'role',
            params: { scope: 'app', roles: ['approver'], multiple: false },
          },
        ]),
      ).resolves.toEqual(approvers);

      // Several roles: each role's people in the configured role order, each person once, disabled Dave left out.
      const several = await scopes.resolve([
        {
          type: 'role',
          params: {
            scope: 'app',
            roles: ['approver', 'reviewer'],
            multiple: true,
          },
        },
      ]);
      expect(several).toEqual([...new Set([...approvers, ...reviewers])]);
      expect(several).toHaveLength(3);
      const reversed = await scopes.resolve([
        {
          type: 'role',
          params: {
            scope: 'app',
            roles: ['reviewer', 'approver'],
            multiple: true,
          },
        },
      ]);
      expect(reversed).toEqual([...new Set([...reviewers, ...approvers])]);
    });

    it('resolves several roles saved before the multiple flag existed, in their order', async () => {
      await authorization.permissionSets.create({
        key: 'approver',
        title: 'Approver',
        grants: [],
      });
      await authorization.permissionSets.assign({
        subject: { type: 'user', id: ids.Erin! },
        permissionSet: 'approver',
      });
      // What the role editor saved before `multiple` existed: several roles, no flag.
      const legacy = await scopes.resolve([
        {
          type: 'role',
          params: { scope: 'app', roles: ['approver', 'reviewer'] },
        },
      ]);
      expect(legacy).toEqual(
        await scopes.resolve([
          {
            type: 'role',
            params: {
              scope: 'app',
              roles: ['approver', 'reviewer'],
              multiple: true,
            },
          },
        ]),
      );
      expect(names(legacy)[0]).toBe('Erin');
      expect(names(legacy).slice(1).sort()).toEqual(['Alice', 'Carol']);
    });

    it('refuses several roles in a condition that explicitly allows only one', async () => {
      await expect(
        scopes.resolve([
          { type: 'users', params: { userIds: [ids.Alice] } },
          {
            type: 'role',
            params: {
              scope: 'app',
              roles: ['reviewer', 'reviewer'],
              multiple: false,
            },
          },
        ]),
      ).rejects.toMatchObject({
        code: 'INVALID_USER_SCOPE_PARAMS',
        index: 1,
        field: 'params.roles',
      });
      await expect(
        scopes.resolve([
          {
            type: 'role',
            params: { scope: 'app', roles: ['reviewer'], multiple: 'yes' },
          },
        ]),
      ).rejects.toMatchObject({
        code: 'INVALID_USER_SCOPE_PARAMS',
        field: 'params.multiple',
      });
    });

    it('resolves one or several departments of a type another plugin registers with a multiple switch', async () => {
      const members: Record<string, string[]> = {
        sales: [ids.Erin!, ids.Bob!, ids.Dave!],
        support: [ids.Carol!, ids.Bob!, ids.Alice!],
      };
      // What a departments plugin registers: one department, or several with `multiple: true`.
      scopes.register({
        key: 'department',
        title: 'Department members',
        params: z
          .strictObject({
            departmentIds: z.array(z.string().min(1)).min(1),
            multiple: z.boolean().optional(),
          })
          .refine(
            (params) =>
              params.multiple === true || params.departmentIds.length === 1,
            { path: ['departmentIds'], message: 'Choose one department.' },
          ),
        resolve: ({ departmentIds }) => {
          const missing = departmentIds.findIndex((id) => !members[id]);
          if (missing >= 0)
            throw new UserScopeError(
              'USER_SCOPE_REFERENCE_NOT_FOUND',
              `Department "${departmentIds[missing]}" no longer exists.`,
              { field: `params.departmentIds.${missing}` },
            );
          return Promise.resolve(departmentIds.flatMap((id) => members[id]!));
        },
      });
      await expect(
        scopes
          .resolve([
            { type: 'department', params: { departmentIds: ['sales'] } },
          ])
          .then(names),
      ).resolves.toEqual(['Erin', 'Bob']);
      await expect(
        scopes
          .resolve([
            { type: 'users', params: { userIds: [ids.Alice] } },
            {
              type: 'department',
              params: { departmentIds: ['sales', 'support'], multiple: true },
            },
          ])
          .then(names),
      ).resolves.toEqual(['Alice', 'Erin', 'Bob', 'Carol']);
      await expect(
        scopes.resolve([
          {
            type: 'department',
            params: { departmentIds: ['sales', 'support'] },
          },
        ]),
      ).rejects.toMatchObject({
        code: 'INVALID_USER_SCOPE_PARAMS',
        index: 0,
        field: 'params.departmentIds',
      });
      await expect(
        scopes.resolve([
          {
            type: 'department',
            params: { departmentIds: ['sales', 'closed'], multiple: true },
          },
        ]),
      ).rejects.toMatchObject({
        code: 'USER_SCOPE_REFERENCE_NOT_FOUND',
        index: 0,
        field: 'params.departmentIds.1',
      });
    });

    it('resolves a condition relative to a person for the subject the caller names, and refuses it without one', async () => {
      const managers: Record<string, string> = {
        [ids.Bob!]: ids.Carol!,
        [ids.Carol!]: ids.Erin!,
      };
      scopes.register({
        key: 'manager',
        title: 'Manager',
        params: z.strictObject({}),
        resolve: (_params, { subjectId }) => {
          if (!subjectId)
            throw new UserScopeError(
              'USER_SCOPE_SUBJECT_REQUIRED',
              'A manager is relative to a person.',
            );
          return Promise.resolve(
            managers[subjectId] ? [managers[subjectId]] : [],
          );
        },
      });
      const conditions = [
        { type: 'manager', params: {} },
        { type: 'users', params: { userIds: [ids.Alice] } },
      ];
      await expect(
        scopes.resolve(conditions, { subjectId: ids.Bob }).then(names),
      ).resolves.toEqual(['Carol', 'Alice']);
      await expect(
        scopes.resolve(conditions, { subjectId: ids.Carol }).then(names),
      ).resolves.toEqual(['Erin', 'Alice']);
      await expect(scopes.resolve(conditions)).rejects.toMatchObject({
        code: 'USER_SCOPE_SUBJECT_REQUIRED',
        index: 0,
      });
    });

    it('refuses a role that has been deleted, and a role scope that does not exist', async () => {
      await authorization.permissionSets.create({
        key: 'temporary',
        title: 'Temporary',
        grants: [],
      });
      await authorization.permissionSets.delete('temporary');
      await expect(
        scopes.resolve([
          { type: 'users', params: { userIds: [ids.Alice] } },
          {
            type: 'role',
            params: {
              scope: 'app',
              roles: ['reviewer', 'temporary'],
              multiple: true,
            },
          },
        ]),
      ).rejects.toMatchObject({
        code: 'USER_SCOPE_REFERENCE_NOT_FOUND',
        index: 1,
        field: 'params.roles.1',
        message: 'Role "temporary" no longer exists.',
      });
      await expect(
        scopes.resolve([
          { type: 'role', params: { scope: 'hub', roles: ['reviewer'] } },
        ]),
      ).rejects.toMatchObject({
        code: 'USER_SCOPE_REFERENCE_NOT_FOUND',
        field: 'params.scope',
      });
    });

    it('resolves a role inside the caller’s transaction, seeing a role and member that transaction added', async () => {
      // A single-connection database (SQLite) waits forever for a second connection while the transaction holds the
      // first, so every read of the resolution has to go through the transaction's own connection.
      const resolved = await fixture.database.transaction(
        async (connection) => {
          const sets = authorization.permissionSets.withTransaction(connection);
          await sets.create({ key: 'approver', title: 'Approver', grants: [] });
          await sets.assign({
            subject: { type: 'user', id: ids.Erin! },
            permissionSet: 'approver',
          });
          return scopes.resolve(
            [{ type: 'role', params: { scope: 'app', roles: ['approver'] } }],
            { connection },
          );
        },
      );
      expect(names(resolved)).toEqual(['Erin']);
    });

    it('resolves a role with more members than a call can take as arguments', async () => {
      const members = Array.from(
        { length: 300_000 },
        (_, index) => `m${index}`,
      );
      const roleScopes = createUserRoleScopeRegistry();
      roleScopes.register({
        key: 'big',
        label: 'Big',
        selection: 'multiple',
        options: () => Promise.resolve([{ value: 'everyone', label: 'All' }]),
        get: () => Promise.resolve([]),
        findUserIds: () => Promise.resolve(members),
        replace: () => Promise.resolve(),
      });
      // Every account is an enabled person, so only the size of the role is under test.
      const enabled: UserAdministrationService = {
        withConnection: () => enabled,
        list: (input) =>
          Promise.resolve({
            items: (input?.userIds ?? []).map((id) => ({ id })),
            total: input?.userIds?.length ?? 0,
            page: 1,
            pageSize: 100,
          }),
      } as unknown as UserAdministrationService;
      const service = createUserScopeService({
        database: fixture.database,
        users: enabled,
        roleScopes,
      });
      const resolved = await service.resolve([
        { type: 'role', params: { scope: 'big', roles: ['everyone'] } },
      ]);
      expect(resolved).toHaveLength(300_000);
      expect(resolved.at(-1)).toBe('m299999');
    });

    it('checks enabled accounts in batches rather than one query per person', async () => {
      const calls: number[] = [];
      const counting: UserAdministrationService = {
        ...users,
        withConnection: (connection) => {
          const inner = users.withConnection(connection);
          return {
            ...inner,
            list: (input) => {
              calls.push(input?.userIds?.length ?? 0);
              return inner.list(input);
            },
          } as UserAdministrationService;
        },
      } as UserAdministrationService;
      const service = createUserScopeService({
        database: fixture.database,
        users: counting,
        roleScopes: createUserRoleScopeRegistry(),
      });
      const many = Array.from({ length: 250 }, (_, index) => `id-${index}`);
      await service.resolve([
        { type: 'users', params: { userIds: [ids.Alice, ...many] } },
      ]);
      expect(calls).toEqual([100, 100, 51]);
    });
  });

  describe('HTTP API', () => {
    function application(
      mode: 'anonymous' | 'forbidden' | 'allowed' | 'manager',
      visible: true | string[] = true,
    ): AppPluginApplication {
      const deny = () =>
        Promise.reject(
          new AuthorizationDeniedError({
            effect: 'deny',
            reasons: [{ code: 'DENIED', message: 'Forbidden' }],
          }),
        );
      const container = new ServiceContainer();
      container.instance(authenticationToken, {
        optional: () => async (_context, next) => {
          await next();
        },
        required: () => async (context, next) => {
          if (mode === 'anonymous')
            return context.json({ code: 'UNAUTHORIZED' }, 401);
          await next();
        },
      } as Auth);
      container.instance(authorizationToken, {
        guard: () => async (_context, next) => next(),
        middleware: () => async (context, next) => {
          context.set('authz', {
            identity: { principal: { type: 'user', id: ids.Alice } },
            // `allowed` may read users; `manager` may also update them. Anything else is unexpected.
            policy: (request: { resource: unknown; action: string }) =>
              mode === 'forbidden'
                ? deny()
                : request.action === 'view'
                  ? Promise.resolve({
                      read:
                        visible === true
                          ? true
                          : {
                              fields: [
                                'id',
                                'name',
                                'username',
                                'email',
                                'emailVerified',
                                'disabledAt',
                                'kind',
                                'description',
                                'createdAt',
                                'updatedAt',
                                'deletedAt',
                              ],
                              scope: {
                                kind: 'filter' as const,
                                version: 1 as const,
                                root: {
                                  kind: 'group' as const,
                                  logic: 'and' as const,
                                  items: [
                                    {
                                      kind: 'condition' as const,
                                      path: ['id'],
                                      operator: '$in' as const,
                                      value: visible,
                                    },
                                  ],
                                },
                              },
                            },
                      update: true,
                      create: true,
                      delete: true,
                    })
                  : request.action === 'edit'
                    ? mode === 'manager'
                      ? Promise.resolve({
                          read: true,
                          update: true,
                          create: true,
                          delete: true,
                        })
                      : deny()
                    : Promise.reject(new Error(`Unexpected ${request.action}`)),
          });
          await next();
        },
      } as unknown as Authorization);
      container.instance(userManagementServiceToken, {
        get: users.get.bind(users),
      } as never);
      container.instance(userAdministrationServiceToken, users);
      container.instance(userScopeServiceToken, scopes);
      return {
        appName: 'test',
        publicBasePath: '',
        config: {} as AppPluginApplication['config'],
        paths: {} as AppPluginApplication['paths'],
        router: {} as AppPluginApplication['router'],
        container,
      };
    }

    const post = (body: unknown): RequestInit => ({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

    it('resolves a scope with a named preview', async () => {
      const router = await createPluginRouter(application('allowed'));
      const response = await router.request(
        '/users/scopes/resolve',
        post({
          conditions: [
            { type: 'users', params: { userIds: [ids.Bob, ids.Alice] } },
            { type: 'role', params: { scope: 'app', roles: ['reviewer'] } },
          ],
          previewSize: 2,
        }),
      );
      expect(response.status).toBe(200);
      const { data } = (await response.json()) as {
        data: { userIds: string[]; total: number; users: { name: string }[] };
      };
      expect(names(data.userIds)).toEqual(['Bob', 'Alice', 'Carol']);
      expect(data.total).toBe(3);
      expect(data.users.map((user) => user.name)).toEqual(['Bob', 'Alice']);
    });

    it('previews several roles as the service resolves them, and refuses several roles with multiple off', async () => {
      const router = await createPluginRouter(application('allowed'));
      const conditions = [
        { type: 'users', params: { userIds: [ids.Erin] } },
        {
          type: 'role',
          params: {
            scope: 'app',
            roles: ['reviewer', 'reviewer'],
            multiple: true,
          },
        },
      ];
      const response = await router.request(
        '/users/scopes/resolve',
        post({ conditions }),
      );
      expect(response.status).toBe(200);
      const { data } = (await response.json()) as {
        data: { userIds: string[] };
      };
      expect(data.userIds).toEqual(await scopes.resolve(conditions));
      // The role scope answers its holders in no particular order; Erin comes first from the first condition.
      const [first, ...rest] = names(data.userIds);
      expect(first).toBe('Erin');
      expect(rest.sort()).toEqual(['Alice', 'Carol']);

      const refused = await router.request(
        '/users/scopes/resolve',
        post({
          conditions: [
            {
              type: 'role',
              params: {
                scope: 'app',
                roles: ['reviewer', 'reviewer'],
                multiple: false,
              },
            },
          ],
        }),
      );
      expect(refused.status).toBe(400);
      expect(await refused.json()).toMatchObject({
        error: {
          reason: 'INVALID_USER_SCOPE_PARAMS',
          fieldViolations: [{ field: 'conditions.0.params.roles' }],
        },
      });
    });

    it('refuses variable-dependent conditions even when a preview request supplies values', async () => {
      const resolve = vi.fn(async () => []);
      scopes.register({
        key: 'field',
        title: 'Field',
        params: z.strictObject({}),
        needs: () => ({ variables: ['values.owner'] }),
        resolve,
      });
      const router = await createPluginRouter(application('allowed'));
      const conditions = [{ type: 'field' }];
      for (const body of [
        { conditions },
        { conditions, variables: { values: { owner: ids.Alice } } },
      ]) {
        const response = await router.request(
          '/users/scopes/resolve',
          post(body),
        );
        expect(response.status).toBe(400);
        if (!('variables' in body))
          expect(await response.json()).toMatchObject({
            error: {
              reason: 'USER_SCOPE_VARIABLES_REQUIRED',
              fieldViolations: [{ field: 'conditions.0.variables' }],
            },
          });
      }
      expect(resolve).not.toHaveBeenCalled();
    });

    it('previews a condition relative to a person for the signed-in user, and for someone else only with update on that user', async () => {
      scopes.register({
        key: 'self',
        title: 'The person themselves',
        params: z.strictObject({}),
        resolve: (_params, { subjectId }) =>
          Promise.resolve(subjectId ? [subjectId] : []),
      });
      const conditions = [{ type: 'self', params: {} }];
      const ask = async (
        mode: 'allowed' | 'manager',
        body: object,
      ): Promise<{ status: number; userIds?: string[] }> => {
        const router = await createPluginRouter(application(mode));
        const response = await router.request(
          '/users/scopes/resolve',
          post({ conditions, ...body }),
        );
        const json = (await response.json()) as {
          data?: { userIds: string[] };
        };
        return { status: response.status, userIds: json.data?.userIds };
      };
      // Someone who may only read users previews for themselves, named or not.
      for (const body of [{}, { subjectId: ids.Alice }])
        expect(await ask('allowed', body)).toEqual({
          status: 200,
          userIds: [ids.Alice],
        });
      // Resolving for someone else could reveal what a type knows about them, such as their reporting line.
      expect(await ask('allowed', { subjectId: ids.Erin })).toEqual({
        status: 403,
      });
      // Who may update that person's account may preview for them.
      expect(await ask('manager', { subjectId: ids.Erin })).toEqual({
        status: 200,
        userIds: [ids.Erin],
      });
    });

    it('says how a condition found its people, naming only those the viewer may see', async () => {
      let found: string[] = [ids.Bob!];
      scopes.register({
        key: 'chain',
        title: 'By steps',
        params: z.strictObject({}),
        resolve: () =>
          Promise.resolve({
            userIds: found,
            trace: [
              { label: { text: 'Sales' }, userIds: [ids.Carol!] },
              { label: { text: 'Head office' }, note: { text: 'vacant' } },
            ],
          }),
      });
      const ask = async (viewer?: 'restricted') => {
        const router = await createPluginRouter(
          application('allowed', viewer === 'restricted' ? [ids.Bob!] : true),
        );
        const response = await router.request(
          '/users/scopes/resolve',
          post({
            conditions: [
              { type: 'users', params: { userIds: [ids.Alice] } },
              { type: 'chain', params: {} },
            ],
          }),
        );
        expect(response.status).toBe(200);
        return ((await response.json()) as { data: { traces: unknown } }).data
          .traces;
      };
      const trace = (carol: object[]) => [
        {
          condition: 1,
          steps: [
            { label: { text: 'Sales' }, users: carol },
            { label: { text: 'Head office' }, note: { text: 'vacant' } },
          ],
          total: 1,
          users: [{ id: ids.Bob, name: 'Bob' }],
        },
      ];
      expect(await ask()).toEqual(trace([{ id: ids.Carol, name: 'Carol' }]));
      expect(await ask('restricted')).toEqual(trace([]));
      // Finding nobody could mean a leader the viewer may not see, so how it went stays unsaid.
      found = [];
      expect(await ask('restricted')).toEqual([
        { condition: 1, steps: [], total: 0, users: [], withheld: true },
      ]);
    });

    it('answers an unregistered type and a deleted role with a field violation', async () => {
      const router = await createPluginRouter(application('allowed'));
      const unknown = await router.request(
        '/users/scopes/resolve',
        post({ conditions: [{ type: 'department', params: {} }] }),
      );
      expect(unknown.status).toBe(400);
      expect(await unknown.json()).toMatchObject({
        error: {
          status: 'INVALID_ARGUMENT',
          reason: 'USER_SCOPE_TYPE_NOT_FOUND',
          domain: 'users',
          fieldViolations: [{ field: 'conditions.0.type' }],
        },
      });
      const deleted = await router.request(
        '/users/scopes/resolve',
        post({
          conditions: [
            { type: 'role', params: { scope: 'app', roles: ['gone'] } },
          ],
        }),
      );
      expect(deleted.status).toBe(400);
      expect(await deleted.json()).toMatchObject({
        error: {
          reason: 'USER_SCOPE_REFERENCE_NOT_FOUND',
          fieldViolations: [{ field: 'conditions.0.params.roles.0' }],
        },
      });
    });

    it('searches enabled people by name, page by page, and looks up a saved selection', async () => {
      for (let index = 0; index < 30; index += 1)
        await users.create({
          name: `Zed ${String(index).padStart(2, '0')}`,
          email: `zed${index}@example.test`,
          password: 'secret-password',
        });
      const router = await createPluginRouter(application('allowed'));
      const first = await router.request(
        '/users/scopes/candidates?q=zed&pageSize=20',
      );
      expect(first.status).toBe(200);
      const firstPage = (await first.json()) as {
        data: { name: string }[];
        meta: { total: number; page: number };
      };
      expect(firstPage.meta).toMatchObject({ total: 30, page: 1 });
      expect(firstPage.data).toHaveLength(20);
      expect(firstPage.data[0]?.name).toBe('Zed 00');
      const second = (await (
        await router.request(
          '/users/scopes/candidates?q=zed&pageSize=20&page=2',
        )
      ).json()) as { data: { name: string }[] };
      expect(second.data.map((user) => user.name)).toEqual(
        Array.from({ length: 10 }, (_, index) => `Zed ${20 + index}`),
      );
      const disabled = (await (
        await router.request('/users/scopes/candidates?q=dave')
      ).json()) as { data: unknown[] };
      expect(disabled.data).toEqual([]);
      const saved = (await (
        await router.request(
          `/users/scopes/candidates?ids=${ids.Carol},${ids.Carol},${ids.Dave},${ids.Alice}`,
        )
      ).json()) as { data: { name: string }[] };
      expect(saved.data.map((user) => user.name)).toEqual(['Carol', 'Alice']);
    });

    it('lists registered types', async () => {
      const router = await createPluginRouter(application('allowed'));
      const response = await router.request('/users/scopes/types');
      expect(await response.json()).toMatchObject({
        data: [{ key: 'users' }, { key: 'role' }],
        meta: { total: 2 },
      });
    });

    it.each([
      ['anonymous', 401],
      ['forbidden', 403],
    ] as const)('refuses %s callers', async (mode, status) => {
      const router = await createPluginRouter(application(mode));
      for (const request of [
        router.request('/users/scopes/types'),
        router.request('/users/scopes/candidates?q=a'),
        router.request(
          '/users/scopes/resolve',
          post({ conditions: [{ type: 'users', params: { userIds: ['x'] } }] }),
        ),
      ])
        expect((await request).status).toBe(status);
    });

    it('declares its routes in the API document', async () => {
      const router = await createPluginRouter(application('allowed'));
      expect(findUndeclaredApiRoutes(router)).toEqual([]);
      const document = await generateApiDocument(router, {
        info: { title: 'Test', version: '1.0.0' },
      });
      expect(findApiDocumentSchemaProblems(document)).toEqual([]);
      expect(
        document.paths?.['/api/users/scopes/resolve']?.post?.operationId,
      ).toBe('usersResolveScope');
      expect(
        document.paths?.['/api/users/scopes/candidates']?.get?.operationId,
      ).toBe('usersListScopeCandidates');
      expect(
        document.paths?.['/api/users/scopes/types']?.get?.operationId,
      ).toBe('usersListScopeTypes');
      // The command line offers them only to callers holding the action their middleware checks.
      for (const operation of [
        document.paths?.['/api/users/scopes/resolve']?.post,
        document.paths?.['/api/users/scopes/candidates']?.get,
        document.paths?.['/api/users/scopes/types']?.get,
      ])
        expect(
          (operation as { 'x-cli'?: { action?: string } })['x-cli']?.action,
        ).toBe('users/view');
      const commandsOf = (actions: readonly string[]) =>
        deriveCliCommands(document, {
          kind: 'person',
          userId: 'someone',
          displayName: 'Someone',
          actions: new Set(actions),
        })
          .commands.map((command) => command.id)
          .filter((id) => id.startsWith('user:scope:'))
          .sort();
      expect(commandsOf([])).toEqual([]);
      expect(commandsOf(['users/view'])).toEqual([
        'user:scope:candidates',
        'user:scope:resolve',
        'user:scope:types',
      ]);
    });
  });
});

describe('declared user scopes', () => {
  it('checks conditions declared in register() without any service', () => {
    const container = new ServiceContainer();
    const declaration = {
      key: 'team.members',
      title: { key: 'team.members', defaultMessage: 'Team members' },
      params: z.strictObject({ team: z.string() }),
    };
    declareUserScope(container, declaration);
    const scopes = declaredUserScopes(container);
    expect(scopes.has('users')).toBe(true);
    expect(scopes.has('team.members')).toBe(true);
    expect(scopes.has('team.leaders')).toBe(false);
    expect(() =>
      scopes.validate([{ type: 'team.members', params: { team: 1 } }]),
    ).toThrow(UserScopeError);
    expect(() => declareUserScope(container, declaration)).toThrow(
      'already declared',
    );
  });
});
