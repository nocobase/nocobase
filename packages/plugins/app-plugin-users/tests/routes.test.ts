import { setImmediate } from 'node:timers/promises';

import {
  authenticationToken,
  Auth,
  createUserAdministrationService,
  userAdministrationServiceToken,
  UserAdministrationError,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  createAppAuthorization,
  type Authorization,
} from '@nocobase/app-plugin-authorization';
import { loggingToken } from '@nocobase/app-server/logging';
import { Application } from '@nocobase/app-server/application';
import { auditServiceToken, type AuditEvent } from '@nocobase/audit';
import { AuditProvider } from '@nocobase/audit/runtime';
import { AppConfig, createAppPaths } from '@nocobase/app-server/config';
import {
  defineApiRoutes,
  repositoryIdempotencyToken,
  deriveCliCommands,
  type AppApiRouteContribution,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { AuthorizationDeniedError } from '@nocobase/authorization/core';
import { PermissionSetLastAssignmentError } from '@nocobase/authorization/permission-sets';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it, vi } from 'vitest';

import packageMetadata from '../package.json' with { type: 'json' };
import { buildCatalog } from '../../app-plugin-agents/server/mcp/catalog.js';
import { createUsersRouter } from './helpers/users-router.js';
import { createApplicationUserRoleScope } from '../server/services/permission-set-scope.js';
import {
  authenticationMigrations,
  authorizationMigrations,
  usersMigrations,
} from './fixtures/migrations.js';
import usersPlugin from '../server/plugin.js';
import { UsersProvider } from '../server/providers/users.js';
import {
  UserManagementError,
  UserRoleScopeError,
  userAccountEventsToken,
  userManagementServiceToken,
  userRoleScopeRegistryToken,
  type UserAccountEvent,
  type UserManagementService,
} from '../server/tokens.js';

const accountTest = createDatabaseTest({
  migrations: [
    authenticationMigrations,
    authorizationMigrations,
    usersMigrations,
  ],
});

describe('user account state routes', () => {
  const it = accountTest.extend({
    accounts: async ({ database, connection }, runFixture) => {
      const config = new AppConfig();
      await config.loadAll();
      const app = { ...createApplication('allowed', undefined), config };
      const logger = { info: vi.fn(), error: vi.fn() };
      const { container } = app;
      container.instance(loggingToken, { getLogger: () => logger } as never);
      container.instance(databaseManagerToken, database);
      container.instance(
        userAdministrationServiceToken,
        createUserAdministrationService({
          connection,
          auth: new Auth({
            connection,
            secret: 'account-routes-test-secret-at-least-32-characters',
            baseURL: 'http://example.test',
          }),
        }),
      );
      const { permissionSets } = createAppAuthorization({ connection });
      Object.assign(container.resolve(authorizationToken), { permissionSets });
      const provider = new UsersProvider(app);
      provider.register();
      container
        .resolve(userRoleScopeRegistryToken)
        .register(createApplicationUserRoleScope(permissionSets));
      container.resolve(userRoleScopeRegistryToken).register({
        key: 'test',
        label: 'Test roles',
        selection: 'multiple',
        options: async () => [],
        get: async () => [],
        findUserIds: async () => [],
        replace: async () => {},
        assertCanDelete: async () => {},
        onDelete: async () => {},
      });
      const service = container.resolve(userManagementServiceToken);
      const events = container.resolve(userAccountEventsToken);
      const { id } = await service.create({
        name: 'Alice',
        email: 'alice@example.test',
        password: 'synthetic-password',
      });
      const router = await createUsersRouter(app);
      try {
        await runFixture({
          id,
          service,
          events,
          router,
          logger,
          permissionSets,
        });
      } finally {
        await provider.shutdown();
      }
    },
  });

  it('denies out-of-scope assignments on create but replays creation without assignments', async ({
    accounts: { service },
    database,
    connection,
  }) => {
    const sendVerificationEmail = vi.fn(() => Promise.resolve());
    const app = createApplication('allowed', service, {
      limitedRoles: true,
      requestLocale: 'zh-CN',
      sendVerificationEmail,
    });
    app.container.instance(databaseManagerToken, database);
    app.container.instance(repositoryIdempotencyToken, {
      required: false,
      principal: () => 'admin-1',
    });
    await connection.builder.createCollection('mutationReceipts', (c) => {
      c.string('id', { length: 64 }).primary();
      c.string('digest', { length: 64 }).notNull();
      c.json('result').nullable();
      c.datetime('expiresAt').notNull();
    });
    const router = await createUsersRouter(app);
    const create = (extra: object, key: string) =>
      router.request('/users', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': key },
        body: JSON.stringify({
          name: 'New',
          email: 'new@example.test',
          password: 'synthetic-password',
          ...extra,
        }),
      });
    const denied = await create(
      { roleScopes: { app: [] } },
      Date.now() + '.' + crypto.randomUUID(),
    );
    expect(await denied.json()).toMatchObject({
      error: { reason: 'AUTHORIZATION_DENIED' },
    });
    expect(denied.status).toBe(403);
    const key = Date.now() + '.' + crypto.randomUUID();
    const first = await create({}, key);
    expect(first.status).toBe(201);
    const replay = await create({}, key);
    expect(replay.headers.get('idempotency-replayed')).toBe('true');
    const body = await first.json();
    expect(await replay.json()).toEqual(body);
    // Neither the rolled back creation nor the replayed answer sends one.
    expect(sendVerificationEmail).toHaveBeenCalledExactlyOnceWith(
      body.data.id,
      { locale: 'zh-CN' },
    );
  });

  it('paginates a large role in directory order without an unbounded ID filter', async ({
    accounts: { service, id, permissionSets },
    connection,
  }) => {
    await permissionSets.create({ key: 'large', grants: [] });
    const now = new Date();
    for (let n = 0; n < 1100; n += 100) {
      const ids = Array.from({ length: 100 }, (_, j) => 'large' + (n + j));
      await connection.query
        .insertInto('user')
        .values(
          ids.map((key) => ({
            id: key,
            name: key,
            email: key + '@example.test',
            emailVerified: true,
            createdAt: now,
            updatedAt: now,
          })),
        )
        .execute();
      await connection.query
        .insertInto('authorizationPermissionSetAssignments')
        .values(
          ids.map((key) => ({
            id: key,
            subjectType: 'user',
            subjectId: key,
            permissionSetKey: 'large',
            createdAt: now,
            updatedAt: now,
          })),
        )
        .execute();
    }
    const page = await service.list({
      roleScope: 'app',
      role: 'large',
      sort: 'name',
      page: 11,
      pageSize: 100,
    });
    expect(page.total).toBe(1100);
    expect(page.items).toHaveLength(100);
    expect(page.items.map((item) => item.id)).not.toContain(id);
    expect(page.items.at(-1)?.name).toBe('large999');
  });

  it('points to the original conflicting invitation field without revealing account details', async ({
    accounts: { router, id },
    connection,
  }) => {
    await connection.query
      .updateTable('user')
      .set({ deletedAt: new Date() })
      .where('id', '=', id)
      .execute();
    const response = await router.request('/users/invitations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        emails: ['new@example.test', 'NEW@example.test', 'Alice@example.test'],
      }),
    });
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body).toMatchObject({
      error: {
        reason: 'USER_IDENTITY_CONFLICT',
        fieldViolations: [{ field: 'emails.2' }],
      },
    });
    expect(JSON.stringify(body)).not.toMatch(
      /alice@example|deleted|service account/i,
    );
    expect(await connection.repository('userInvitations').count()).toBe(0);
  });

  it('deletes preferences and direct grants atomically with the account', async ({
    accounts: { service, id, permissionSets },
    connection,
    database,
  }) => {
    await permissionSets.create({ key: 'member', grants: [] });
    await permissionSets.assign({
      subject: { type: 'user', id },
      permissionSet: 'member',
    });
    const now = new Date();
    await connection.query
      .insertInto('userPreferences')
      .values({
        id: 'pref',
        userId: id,
        key: 'mode',
        value: 'true',
        createdAt: now,
        updatedAt: now,
      })
      .execute();
    const count = () =>
      connection
        .repository('userPreferences')
        .count({ filter: { userId: id } });
    await expect(
      database.transaction(async (tx) => {
        await service.withConnection(tx).remove(id, 'admin-1');
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');
    expect(await count()).toBe(1);
    expect(await permissionSets.listAssignments('member')).toHaveLength(1);
    await service.remove(id, 'admin-1');
    expect(await count()).toBe(0);
    expect(await permissionSets.listAssignments('member')).toHaveLength(0);
  });

  it('protects unrestricted accounts and isolates service accounts on individual routes', async ({
    accounts: { id, router, permissionSets },
    connection,
  }) => {
    await permissionSets.create({ key: 'root', grants: [] });
    for (const target of [id, 'second-owner'])
      await permissionSets.assign({
        subject: { type: 'user', id: target },
        permissionSet: 'root',
      });
    const call = (method: string, suffix: string, body?: unknown) =>
      router.request('/users/' + id + suffix, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    const writes = () => [
      () =>
        call('POST', '/resetPassword', { password: 'another-test-password' }),
      () => call('PATCH', '', { name: 'Renamed' }),
      () => call('POST', '/disable'),
      () => call('POST', '/enable'),
      () => call('POST', '/revokeSessions'),
      () => call('PUT', '/roleScopes/app', { value: [] }),
      () => call('DELETE', '?confirm=true'),
    ];
    for (const write of writes()) {
      const response = await write();
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({
        error: { reason: 'PROTECTED_ACCOUNT' },
      });
    }
    await connection.query
      .updateTable('user')
      .set({ kind: 'service' })
      .where('id', '=', id)
      .execute();
    for (const run of [
      () => call('GET', ''),
      ...writes(),
      () =>
        router.request('/users/scopes/resolve', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            subjectId: id,
            conditions: [{ type: 'user', params: {} }],
          }),
        }),
    ]) {
      const response = await run();
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        error: { reason: 'USER_NOT_FOUND' },
      });
    }
  });

  it('checks the acting user on creation, updates and role replacement', async ({
    accounts: { id, router, permissionSets },
    connection,
  }) => {
    await permissionSets.create({ key: 'editor', grants: [] });
    const roleScopes = { app: ['editor'] };
    await connection.query
      .insertInto('user')
      .values({
        id: 'admin-1',
        name: 'Delegate',
        email: 'delegate@example.test',
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
    for (const [method, path, body, reason] of [
      [
        'POST',
        '/users/invitations',
        { emails: ['new@example.test'], roleScopes },
        'ROLE_ASSIGNMENT_DENIED',
      ],
      [
        'PUT',
        '/users/admin-1/roleScopes/app',
        { value: ['editor'] },
        'SELF_ROLE_CHANGE_DENIED',
      ],
      [
        'POST',
        '/users',
        {
          email: 'other@example.test',
          name: 'Other',
          password: 'synthetic-password',
          roleScopes,
        },
        'ROLE_ASSIGNMENT_DENIED',
      ],
      [
        'PATCH',
        '/users/' + id,
        { name: 'Uncommitted', roleScopes },
        'ROLE_ASSIGNMENT_DENIED',
      ],
      [
        'PUT',
        '/users/' + id + '/roleScopes/app',
        { value: ['editor'] },
        'ROLE_ASSIGNMENT_DENIED',
      ],
    ] as const) {
      const response = await router.request(path, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      expect(await response.json()).toMatchObject({ error: { reason } });
      expect(response.status).toBe(403);
    }
    expect(
      await connection.query
        .selectFrom('user')
        .select('name')
        .where('id', '!=', 'admin-1')
        .execute(),
    ).toEqual([{ name: 'Alice' }]);
  });

  it('broadcasts each committed account transition and skips repeated actions', async ({
    accounts: { id, events, router },
  }) => {
    const first = vi.fn<(event: UserAccountEvent) => void>();
    const second = vi.fn<(event: UserAccountEvent) => void>();
    const unsubscribe = events.subscribe(first);
    events.subscribe(second);
    const post = (action: string) =>
      router.request(`/users/${id}/${action}`, { method: 'POST' });
    for (const [action, type] of [
      ['disable', 'disabled'],
      ['enable', 'enabled'],
    ]) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await post(action);
        expect(response.status).toBe(200);
        expect(await response.json()).toMatchObject({
          data: {
            id,
            disabledAt: type === 'enabled' ? null : expect.any(String),
          },
        });
      }
    }
    await setImmediate();
    expect(first.mock.calls).toEqual(second.mock.calls);
    expect(first.mock.calls.map(([event]) => event.type)).toEqual([
      'disabled',
      'enabled',
    ]);
    unsubscribe();
    const remove = () =>
      router.request(`/users/${id}?confirm=true`, { method: 'DELETE' });
    expect((await remove()).status).toBe(204);
    expect((await remove()).status).toBe(404);
    await setImmediate();
    expect(first).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledTimes(3);
    expect(second.mock.calls[2][0].type).toBe('deleted');
    for (const [event] of second.mock.calls) {
      expect(event).toEqual({
        type: event.type,
        userId: id,
        actorId: 'admin-1',
        occurredAt: new Date(event.occurredAt).toISOString(),
      });
    }
  });

  it('waits for the outer commit and drops events on outer rollback', async ({
    database,
    accounts: { id, events, service },
  }) => {
    const listener = vi.fn<(event: UserAccountEvent) => void>();
    events.subscribe(listener);
    await expect(
      database.transaction(async (connection) => {
        await service.withConnection(connection).disable(id);
        await setImmediate();
        expect(listener).not.toHaveBeenCalled();
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');
    await setImmediate();
    expect(listener).not.toHaveBeenCalled();
    await expect(service.get(id)).resolves.toMatchObject({
      disabledAt: null,
    });

    await database.transaction(async (connection) => {
      await service.withConnection(connection).disable(id);
      await setImmediate();
      expect(listener).not.toHaveBeenCalled();
    });
    await setImmediate();
    expect(listener).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        type: 'disabled',
        userId: id,
        actorId: null,
      }),
    );
  });

  it('returns the account response despite throwing and pending listeners', async ({
    accounts: { id, events, router, logger },
  }) => {
    const failure = new Error('synchronous listener failed');
    const rejection = new Error('asynchronous listener failed');
    const pending = Promise.withResolvers<void>();
    const skippedWait = vi.fn(() => pending.promise);
    const received = vi.fn<(event: UserAccountEvent) => void>();
    events.subscribe(() => {
      throw failure;
    });
    events.subscribe(() => Promise.reject(rejection));
    events.subscribe(skippedWait);
    events.subscribe(received);
    try {
      const response = await router.request(`/users/${id}/disable`, {
        method: 'POST',
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        data: { id, disabledAt: expect.any(String) },
      });
      await setImmediate();
      expect(skippedWait).toHaveBeenCalledTimes(1);
      expect(received).toHaveBeenCalledTimes(1);
      for (const err of [failure, rejection]) {
        expect(logger.error).toHaveBeenCalledWith(
          expect.objectContaining({ err, type: 'disabled', userId: id }),
          'User account event listener failed.',
        );
      }
    } finally {
      pending.resolve();
    }
  });
});

describe('@nocobase/app-plugin-users API routes', () => {
  it('masks the full invitation link in audit events while returning it to the inviter', async () => {
    const service = userService();
    const result = {
      email: 'invitee@example.test',
      outcome: 'invited' as const,
      invitationId: 'invitation-1',
      emailSent: false,
      inviteUrl: 'https://example.test/invite/a-test-invitation-token',
    };
    vi.mocked(service.invite).mockResolvedValue([result]);
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({
      audit: {
        captureBody: true,
        transports: { capture: { driver: 'memory' } },
      },
    });
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: import.meta.dirname }),
    });
    app.addServiceProvider(AuditProvider);
    const events: AuditEvent[] = [];
    app.container.resolve(auditServiceToken).registerDriver({
      name: 'memory',
      createTransport: () => ({
        write: (event) => {
          events.push(event);
        },
      }),
    });
    app.addRoutes(
      defineApiRoutes(() =>
        createUsersRouter(createApplication('allowed', service)),
      ),
    );
    try {
      const response = await app.fetch(
        new Request('http://localhost/api/users/invitations', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ emails: [result.email] }),
        }),
      );
      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ data: [result] });
      expect(events[0]).toMatchObject({
        action: 'users/invite',
        operationName: 'Invite people by email',
        operationNameI18n: {
          ns: '@nocobase/app-plugin-users',
          key: 'audit.operations.inviteUsers',
        },
        targets: [{ collection: 'userInvitations', key: result.invitationId }],
        response: { data: [{ ...result, inviteUrl: '******' }] },
      });
    } finally {
      await app.shutdown();
    }
  });

  it('reports a closed invitation as a conflict', async () => {
    const service = userService();
    vi.mocked(service.revokeInvitation).mockRejectedValue(
      new UserManagementError('INVITATION_CLOSED', 'Already accepted.', 409),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );
    const response = await router.request('/users/invitations/invitation-1', {
      method: 'DELETE',
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: { reason: 'INVITATION_CLOSED' },
    });
  });

  it('audits and logs a revoked invitation', async () => {
    const service = userService();
    const logger = { info: vi.fn() };
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({
      audit: { transports: { capture: { driver: 'memory' } } },
    });
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: import.meta.dirname }),
    });
    app.addServiceProvider(AuditProvider);
    const events: AuditEvent[] = [];
    app.container.resolve(auditServiceToken).registerDriver({
      name: 'memory',
      createTransport: () => ({
        write: (event) => {
          events.push(event);
        },
      }),
    });
    app.addRoutes(
      defineApiRoutes(() =>
        createUsersRouter(createApplication('allowed', service, { logger })),
      ),
    );
    try {
      const response = await app.fetch(
        new Request('http://localhost/api/users/invitations/invitation-1', {
          method: 'DELETE',
        }),
      );
      expect(response.status).toBe(204);
      expect(service.revokeInvitation).toHaveBeenCalledWith('invitation-1');
      expect(events[0]).toMatchObject({
        action: 'users/invite',
        operationName: 'Revoke an invitation',
        operationNameI18n: {
          ns: '@nocobase/app-plugin-users',
          key: 'audit.operations.revokeInvitation',
        },
        targets: [{ collection: 'userInvitations', key: 'invitation-1' }],
      });
      expect(logger.info).toHaveBeenCalledWith(
        {
          event: 'user.invitation.revoke',
          actorId: 'admin-1',
          targetUserId: 'admin-1',
          invitationId: 'invitation-1',
        },
        'user.invitation.revoke',
      );
    } finally {
      await app.shutdown();
    }
  });

  it.each(['anonymous', 'forbidden', 'allowed'] as const)(
    'guards latest user reads for %s callers',
    async (mode) => {
      const service = userService();
      const router = await createUsersRouter(createApplication(mode, service));
      const response = await router.request('/users/user-1');
      expect(response.status).toBe(
        mode === 'anonymous' ? 401 : mode === 'forbidden' ? 403 : 200,
      );
      if (mode === 'allowed') {
        expect(service.get).toHaveBeenCalledExactlyOnceWith(
          'user-1',
          expect.objectContaining({ read: true }),
        );
        expect(await response.json()).toMatchObject({
          data: { id: 'user-1', name: 'Alice' },
        });
      } else expect(service.get).not.toHaveBeenCalled();
    },
  );
  it('returns a missing latest user as 404', async () => {
    const service = userService();
    vi.mocked(service.get).mockRejectedValue(
      new UserManagementError('USER_NOT_FOUND', 'Unknown user', 404),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );
    expect((await router.request('/users/missing')).status).toBe(404);
  });

  it.each([
    { canCreateUsers: false, canAssignRoles: true },
    { canCreateUsers: true, canAssignRoles: false },
    { canCreateUsers: false, canAssignRoles: false },
  ])(
    'returns shareable links without global user creation permissions: %j',
    async (permissions) => {
      for (const emailSent of [true, false]) {
        const service = userService();
        const result = {
          email: 'victim@example.test',
          outcome: 'invited' as const,
          invitationId: 'invitation-1',
          emailSent,
          inviteUrl: 'https://example.test/invite/registration-secret',
        };
        vi.mocked(service.invite).mockResolvedValue([result]);
        vi.mocked(service.resendInvitation).mockResolvedValue(result);
        const router = await createUsersRouter(
          createApplication('allowed', service, {
            requireAction: async ({ action }) => {
              if (
                (action === 'create' && !permissions.canCreateUsers) ||
                (action === 'assignRole' && !permissions.canAssignRoles)
              )
                throw denied();
            },
          }),
        );
        const created = await router.request('/users/invitations', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ emails: [result.email] }),
        });
        expect(created.status).toBe(201);
        expect(await created.json()).toEqual({ data: [result] });
        const resent = await router.request(
          '/users/invitations/invitation-1/resend',
          { method: 'POST' },
        );
        expect(resent.status).toBe(200);
        expect(await resent.json()).toEqual({ data: result });
        const copy = await router.request(
          '/users/invitations/invitation-1/resend?sendEmail=false',
          { method: 'POST' },
        );
        expect(copy.status).toBe(200);
        expect(service.resendInvitation).toHaveBeenCalledTimes(2);
      }
    },
  );

  it.each(['anonymous', 'forbidden', 'allowed'] as const)(
    'guards link rotation for %s callers',
    async (mode) => {
      const service = userService();
      const router = await createUsersRouter(createApplication(mode, service));
      const response = await router.request(
        '/users/invitations/invitation-1/resend?sendEmail=false',
        { method: 'POST' },
      );
      expect(response.status).toBe(
        mode === 'anonymous' ? 401 : mode === 'forbidden' ? 403 : 200,
      );
      if (mode === 'allowed') {
        expect(service.resendInvitation).toHaveBeenCalledWith('invitation-1', {
          actorId: 'admin-1',
          origin: 'http://localhost',
          sendEmail: false,
        });
        expect(await response.json()).toMatchObject({
          data: {
            inviteUrl: 'https://example.test/invite/new-token',
            emailSent: true,
          },
        });
      } else expect(service.resendInvitation).not.toHaveBeenCalled();
    },
  );

  it('defaults to sending mail and rejects invalid sendEmail options', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );
    expect(
      (
        await router.request('/users/invitations/invitation-1/resend', {
          method: 'POST',
        })
      ).status,
    ).toBe(200);
    expect(service.resendInvitation).toHaveBeenCalledWith('invitation-1', {
      actorId: 'admin-1',
      origin: 'http://localhost',
      sendEmail: true,
    });
    expect(
      (
        await router.request(
          '/users/invitations/invitation-1/resend?sendEmail=no',
          { method: 'POST' },
        )
      ).status,
    ).toBe(400);
    expect(service.resendInvitation).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])(
    "never exposes another inviter's credential when emailSent=%s",
    async (emailSent) => {
      const service = userService();
      const invitation = await service.getInvitation('invitation-1');
      if (!invitation) throw new Error('Missing fixture');
      vi.mocked(service.getInvitation).mockResolvedValue({
        ...invitation,
        invitedBy: { id: 'other-admin', name: 'Other admin' },
        roleScopes: { app: ['editor'] },
      });
      vi.mocked(service.resendInvitation).mockResolvedValue({
        email: invitation.email,
        outcome: 'invited',
        invitationId: invitation.id,
        emailSent,
        inviteUrl: 'https://example.test/invite/secret',
      });
      const router = await createUsersRouter(
        createApplication('allowed', service, {
          requireAction: async ({ action }) => {
            if (action !== 'invite' && action !== 'assignRole') throw denied();
          },
        }),
      );
      const copy = await router.request(
        '/users/invitations/invitation-1/resend?sendEmail=false',
        { method: 'POST' },
      );
      expect(copy.status).toBe(403);
      expect(service.resendInvitation).not.toHaveBeenCalled();
      const resend = await router.request(
        '/users/invitations/invitation-1/resend',
        { method: 'POST' },
      );
      expect(resend.status).toBe(200);
      expect(await resend.json()).toEqual({
        data: {
          email: invitation.email,
          outcome: 'invited',
          invitationId: invitation.id,
          emailSent,
        },
      });
    },
  );

  it.each(['true', 'false'])(
    'rechecks assign-role before rotating an owned role-bearing invitation (sendEmail=%s)',
    async (sendEmail) => {
      const service = userService();
      const invitation = await service.getInvitation('invitation-1');
      if (!invitation) throw new Error('Missing fixture');
      vi.mocked(service.getInvitation).mockResolvedValue({
        ...invitation,
        roleScopes: { app: ['editor'] },
      });
      const requireAction = vi.fn(async ({ action }: { action: string }) => {
        if (action === 'assignRole') throw denied();
      });
      const router = await createUsersRouter(
        createApplication('allowed', service, { requireAction }),
      );
      const response = await router.request(
        `/users/invitations/invitation-1/resend?sendEmail=${sendEmail}`,
        { method: 'POST' },
      );
      expect(response.status).toBe(403);
      expect(
        requireAction.mock.calls.map(([request]) => request.action),
      ).toEqual(['invite', 'assignRole']);
      expect(service.resendInvitation).not.toHaveBeenCalled();
    },
  );

  it.each([true, false])(
    'keeps owned plugin invitation credentials behind their domain authorization when emailSent=%s',
    async (emailSent) => {
      const service = userService();
      const invitation = await service.getInvitation('invitation-1');
      if (!invitation) throw new Error('Missing fixture');
      vi.mocked(service.getInvitation).mockResolvedValue({
        ...invitation,
        status: 'expired',
        expiresAt: '2020-01-01T00:00:00.000Z',
        roleScopes: {},
        data: {
          '@nocobase/app-plugin-authorization': { scopeIds: ['private-scope'] },
        },
      });
      vi.mocked(service.resendInvitation).mockResolvedValue({
        email: invitation.email,
        outcome: 'invited',
        invitationId: invitation.id,
        emailSent,
        inviteUrl: 'https://example.test/invite/secret',
      });
      const router = await createUsersRouter(
        createApplication('allowed', service),
      );
      const copy = await router.request(
        '/users/invitations/invitation-1/resend?sendEmail=false',
        { method: 'POST' },
      );
      expect(copy.status).toBe(403);
      expect(service.resendInvitation).not.toHaveBeenCalled();
      const resend = await router.request(
        '/users/invitations/invitation-1/resend',
        { method: 'POST' },
      );
      expect(resend.status).toBe(200);
      expect(await resend.json()).toEqual({
        data: {
          email: invitation.email,
          outcome: 'invited',
          invitationId: invitation.id,
          emailSent,
        },
      });
    },
  );

  it('takes the acceptance identity only from the session', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service, {
        authenticatedUserId: 'invited-user',
      }),
    );
    const input = { token: 'abc', name: 'Nia', password: '' };
    const post = (body: unknown) =>
      router.request('/users/invitations/accept', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    expect((await post(input)).status).toBe(200);
    expect(service.acceptInvitation).toHaveBeenCalledWith(
      input,
      'invited-user',
    );
    expect(
      (await post({ ...input, authenticatedUserId: 'another-user' })).status,
    ).toBe(400);
    expect(service.acceptInvitation).toHaveBeenCalledTimes(1);
  });

  it('rejects scoped credentials before consuming an invitation', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service, {
        authenticatedUserId: 'invited-user',
        scopedSession: true,
      }),
    );
    const response = await router.request('/users/invitations/accept', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: 'abc', name: 'Nia', password: '' }),
    });
    expect(response.status).toBe(403);
    expect(service.acceptInvitation).not.toHaveBeenCalled();
  });

  it.each(['lookup', 'accept'])(
    'limits repeated invitation %s attempts before reaching the service',
    async (action) => {
      const service = userService();
      const router = await createUsersRouter(
        createApplication('anonymous', service),
      );
      const post = () =>
        router.request('/users/invitations/' + action, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(
            action === 'accept'
              ? { token: 'abc', name: 'Nia', password: 'secret-password' }
              : { token: 'abc' },
          ),
        });
      for (let i = 0; i < 10; i++) await post();
      expect((await post()).status).toBe(429);
      expect(
        action === 'lookup'
          ? service.lookupInvitation
          : service.acceptInvitation,
      ).toHaveBeenCalledTimes(10);
    },
  );
  it('serves the invitee without a session but guards invitation management', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('anonymous', service),
    );
    const post = (path: string, body: unknown) =>
      router.request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

    const lookup = await post('/users/invitations/lookup', {
      token: 'abc',
    });
    const accept = await post('/users/invitations/accept', {
      token: 'abc',
      name: 'Nia',
      password: 'secret-password',
    });
    const invite = await post('/users/invitations', {
      emails: ['new@example.com'],
    });

    expect(lookup.status).toBe(200);
    expect(await accept.json()).toEqual({
      data: { email: 'new@example.com', existingAccount: false },
    });
    expect(service.acceptInvitation).toHaveBeenCalledWith(
      {
        token: 'abc',
        name: 'Nia',
        password: 'secret-password',
      },
      undefined,
    );
    expect(invite.status).toBe(401);
    expect(service.invite).not.toHaveBeenCalled();
  });

  it.each(['missing', 'limited'])(
    'refuses %s assignment access for creation and another manager’s resend',
    async (access) => {
      const service = userService();
      const original = (await service.getInvitation('invitation-1'))!;
      const roleScopes = { app: ['editor'] };
      const pending = {
        ...original,
        invitedBy: { id: 'other', name: 'Other' },
        roleScopes,
        data: { plugin: { private: 'sensitive' } },
      };
      vi.mocked(service.getInvitation).mockResolvedValue(pending);
      vi.mocked(service.listInvitations).mockResolvedValue([pending]);
      const router = await createUsersRouter(
        createApplication('allowed', service, {
          limitedRoles: access === 'limited',
          requireAction: async ({ action }) => {
            if (access === 'missing' && action === 'assignRole') throw denied();
          },
        }),
      );
      const list = await router.request('/users/invitations');
      expect(await list.json()).toEqual({
        data: [{ ...pending, data: { redacted: true } }],
        meta: { total: 1 },
      });
      for (const [suffix, body] of [
        ['', { emails: ['new@example.test'], roleScopes }],
        ['/invitation-1/resend', undefined],
      ] as const) {
        const response = await router.request('/users/invitations' + suffix, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
        expect(response.status).toBe(403);
      }
      expect(service.invite).not.toHaveBeenCalled();
      expect(service.resendInvitation).not.toHaveBeenCalled();
    },
  );

  it('rejects an unbounded personal key on invitation acceptance', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service, { authenticatedUserId: 'invited' }),
    );
    const response = await router.request('/users/invitations/accept', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': 'test-session',
      },
      body: JSON.stringify({
        token: 'invite-token',
        name: 'Nia',
        password: '',
      }),
    });
    expect(response.status).toBe(403);
    expect(service.acceptInvitation).not.toHaveBeenCalled();
  });

  it('requires assign-role before an invitation may carry roles', async () => {
    const service = userService();
    const requireAction = vi.fn(async (request: { action: string }) => {
      if (request.action === 'assignRole') throw denied();
    });
    const router = await createUsersRouter(
      createApplication('allowed', service, { requireAction }),
    );

    const response = await router.request('/users/invitations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        emails: ['new@example.com'],
        roleScopes: { app: ['editor'] },
      }),
    });

    expect(response.status).toBe(403);
    expect(requireAction.mock.calls.map(([request]) => request.action)).toEqual(
      ['invite', 'assignRole'],
    );
    expect(service.invite).not.toHaveBeenCalled();
  });

  it("passes the chosen language and the inviter's interface language", async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service, { requestLocale: 'zh-CN' }),
    );
    const send = (body: object) =>
      router.request('/users/invitations', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ emails: ['new@example.com'], ...body }),
      });

    expect((await send({ locale: 'ja-JP' })).status).toBe(201);
    expect((await send({})).status).toBe(201);
    expect(
      vi.mocked(service.invite).mock.calls.map(([input]) => input),
    ).toEqual([
      expect.objectContaining({ locale: 'ja-JP', inviterLocale: 'zh-CN' }),
      expect.not.objectContaining({ locale: expect.anything() }),
    ]);
    expect((await send({ locale: '' })).status).toBe(400);
  });

  it('lists invitations with a total and answers an unknown token as invalid input', async () => {
    const service = userService();
    vi.mocked(service.lookupInvitation).mockRejectedValue(
      new UserManagementError(
        'INVITATION_NOT_FOUND',
        'This invitation does not exist.',
        404,
      ),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const list = await router.request('/users/invitations');
    const lookup = await router.request('/users/invitations/lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: 'unknown' }),
    });

    expect(await list.json()).toEqual({ data: [], meta: { total: 0 } });
    expect(lookup.status).toBe(400);
    expect(await lookup.json()).toMatchObject({
      error: {
        status: 'INVALID_ARGUMENT',
        reason: 'INVITATION_NOT_FOUND',
        domain: 'users',
        fieldViolations: [{ field: 'token' }],
      },
    });
  });

  it('rejects anonymous requests before calling the service', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('anonymous', service),
    );

    const response = await router.request('/users');

    expect(response.status).toBe(401);
    expect(service.list).not.toHaveBeenCalled();
  });

  // An application mounts its copy of a route in place of the plugin's, so each route file stands on its own and
  // authenticates before anything else looks at the request. The two routes an invitee reaches before having an account
  // are public, and refuse the invalid input instead.
  it.each(Object.entries(packageMetadata.nocobase.ejectable.server))(
    'serves %s from a route file that refuses an anonymous, otherwise invalid request when mounted on its own',
    async (operationId, file) => {
      const { default: route } = (await import(`../${file}`)) as {
        default: AppApiRouteContribution<AppPluginApplication>;
      };
      // The unit's file is the one the plugin mounts, so a copy of it replaces what the plugin serves.
      expect(usersPlugin.routes).toContain(route);
      const service = userService();
      const router = await createUsersRouter(
        createApplication('anonymous', service),
        [route],
      );
      const [method, path, body] = invalidRequests[operationId] ?? [];
      if (!method || !path) throw new Error(`No request for ${operationId}`);

      const response = await router.request(path, {
        method,
        ...(body === undefined
          ? {}
          : {
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            }),
      });

      expect(response.status).toBe(
        publicOperations.has(operationId) ? 400 : 401,
      );
      expect(
        Object.values(service)
          .filter((member) => vi.isMockFunction(member))
          .flatMap((mock) => mock.mock.calls),
      ).toEqual([]);
      const document = await generateApiDocument(router, {
        info: { title: 'Test', version: '1.0.0' },
      });
      expect(
        Object.values(document.paths ?? {}).flatMap((item) =>
          Object.values(item ?? {}).map(
            (operation) => (operation as { operationId?: string }).operationId,
          ),
        ),
      ).toEqual([operationId]);
    },
  );

  it('rejects authenticated users without the requested action', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('forbidden', service),
    );

    const response = await router.request('/users');

    expect(response.status).toBe(403);
    expect(service.list).not.toHaveBeenCalled();
  });

  it('requires create and assign-role before creating an account', async () => {
    const service = userService();
    const requireAction = vi.fn(async (request: { action: string }) => {
      if (request.action === 'assignRole') throw denied();
    });
    const router = await createUsersRouter(
      createApplication('allowed', service, { requireAction }),
    );

    const response = await router.request('/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'secret123',
        roleScopes: { hub: 'hub-viewer' },
      }),
    });

    expect(response.status).toBe(403);
    expect(requireAction.mock.calls.map(([request]) => request.action)).toEqual(
      ['create', 'assignRole'],
    );
    expect(service.create).not.toHaveBeenCalled();
  });

  it('writes a safe structured event after account creation', async () => {
    const service = userService();
    const logger = { info: vi.fn() };
    const router = await createUsersRouter(
      createApplication('allowed', service, { logger }),
    );

    const response = await router.request('/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'do-not-log-this',
        roleScopes: { hub: 'hub-viewer' },
      }),
    });

    expect(response.status).toBe(201);
    expect(logger.info).toHaveBeenCalledWith(
      {
        event: 'user.create',
        actorId: 'admin-1',
        targetUserId: 'user-1',
        roleScopes: ['hub'],
      },
      'user.create',
    );
    expect(JSON.stringify(logger.info.mock.calls)).not.toContain(
      'do-not-log-this',
    );
  });

  it('reports a failure inside the service as a server error, not as invalid input', async () => {
    const service = userService();
    // A defect in a service or a registered role scope commonly surfaces as a
    // TypeError. Answering 400 for it would hide the fault from monitoring and
    // hand the caller an internal message.
    vi.mocked(service.disable).mockRejectedValue(
      new TypeError("Cannot read properties of undefined (reading 'key')"),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const response = await router.request('/users/user-1/disable', {
      method: 'POST',
    });

    expect(response.status).toBe(500);
    await expect(response.text()).resolves.not.toContain('INVALID_INPUT');
  });

  it('returns 409 when an administrator creates a duplicate identity', async () => {
    const service = userService();
    vi.mocked(service.create).mockRejectedValue(
      new UserAdministrationError(
        'USER_EMAIL_CONFLICT',
        'A user with this email already exists',
      ),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const response = await router.request('/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'secret123',
        roleScopes: { hub: 'hub-viewer' },
      }),
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 409,
        status: 'ALREADY_EXISTS',
        reason: 'USER_EMAIL_CONFLICT',
        domain: 'authentication',
        message: 'A user with this email already exists',
      },
    });
  });

  it('returns 400 naming the username field when the username breaks its rules', async () => {
    const service = userService();
    vi.mocked(service.create).mockRejectedValue(
      new UserAdministrationError(
        'INVALID_USERNAME',
        'Username may contain only letters, digits, underscores and dots',
      ),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const response = await router.request('/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Zhang San',
        username: 'zhang-san',
        email: 'zhang@example.com',
        password: 'secret123',
        roleScopes: { hub: 'hub-viewer' },
      }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 400,
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_USERNAME',
        domain: 'authentication',
        fieldViolations: [{ field: 'username' }],
      },
    });
  });

  it('answers FAILED_PRECONDITION when disabling would remove the last assignment', async () => {
    const service = userService();
    vi.mocked(service.disable).mockRejectedValue(
      new PermissionSetLastAssignmentError('system-administrator'),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const response = await router.request('/users/user-1/disable', {
      method: 'POST',
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        status: 'FAILED_PRECONDITION',
        reason: 'LAST_ASSIGNMENT',
        domain: 'authorization',
        message: expect.stringContaining('system-administrator'),
      },
    });
  });

  it('checks permission before validating input', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('forbidden', service),
    );

    const deleted = await router.request('/users/user-1', {
      method: 'DELETE',
    });
    const created = await router.request('/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ unknown: true }),
    });

    expect(deleted.status).toBe(403);
    expect(created.status).toBe(403);
    expect(service.remove).not.toHaveBeenCalled();
  });

  it('answers a denial with the standard error body', async () => {
    const router = await createUsersRouter(
      createApplication('forbidden', userService()),
    );

    const response = await router.request('/users');

    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 403,
        status: 'PERMISSION_DENIED',
        reason: 'AUTHORIZATION_DENIED',
        domain: 'authorization',
      },
    });
  });

  it('lists users as data with page-number meta and searches with q', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const response = await router.request(
      '/users?q=ali&page=1&pageSize=20&status=enabled',
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: [{ id: 'user-1' }],
      meta: { page: 1, pageSize: 20, total: 1 },
    });
    expect(service.list).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 20,
        status: 'enabled',
        search: 'ali',
      },
      expect.objectContaining({ read: true }),
    );
  });

  it.each(['asc', 'desc'] as const)(
    'preserves name sorting in %s order through query validation',
    async (order) => {
      const service = userService();
      const router = await createUsersRouter(
        createApplication('allowed', service),
      );
      const response = await router.request(`/users?sort=name&order=${order}`);
      expect(response.status).toBe(200);
      expect(service.list).toHaveBeenCalledWith(
        expect.objectContaining({ sort: 'name', order }),
        expect.objectContaining({ read: true }),
      );
    },
  );

  it('rejects an unknown body field and invalid paging before calling the service', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const created = await router.request('/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'secret123',
        role: 'admin',
      }),
    });
    const listed = await router.request('/users?page=0');

    expect(created.status).toBe(400);
    await expect(created.json()).resolves.toMatchObject({
      error: {
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain: 'app',
      },
    });
    expect(listed.status).toBe(400);
    await expect(listed.json()).resolves.toMatchObject({
      error: {
        reason: 'INVALID_INPUT',
        fieldViolations: [expect.objectContaining({ field: 'page' })],
      },
    });
    expect(service.create).not.toHaveBeenCalled();
    expect(service.list).not.toHaveBeenCalled();
  });

  it('answers 404 for a user the service cannot find', async () => {
    const service = userService();
    vi.mocked(service.enable).mockRejectedValue(
      new UserManagementError('USER_NOT_FOUND', 'Unknown user: user-9', 404),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const response = await router.request('/users/user-9/enable', {
      method: 'POST',
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: { status: 'NOT_FOUND', reason: 'USER_NOT_FOUND', domain: 'users' },
    });
  });

  it('reports a role scope refusal as a failed precondition', async () => {
    const service = userService();
    vi.mocked(service.remove).mockRejectedValue(
      new UserRoleScopeError('USER_HAS_APPS', 'The user owns apps.', 409),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const response = await router.request('/users/user-1?confirm=true', {
      method: 'DELETE',
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        status: 'FAILED_PRECONDITION',
        reason: 'USER_HAS_APPS',
        domain: 'users',
      },
    });
  });

  it.each([
    ['DELETE', '/users/user-1?confirm=true', 'delete', 204],
    ['PATCH', '/users/user-1', 'edit', 200],
    ['POST', '/users/user-1/disable', 'disable', 200],
    ['POST', '/users/user-1/enable', 'enable', 200],
    ['PUT', '/users/user-1/roleScopes/hub', 'assignRole', 200],
    ['POST', '/users/user-1/resetPassword', 'resetPassword', 204],
    ['POST', '/users/user-1/revokeSessions', 'revokeSessions', 204],
  ] as const)(
    'checks %s %s with user:%s',
    async (method, path, action, status) => {
      const requireAction = vi.fn(() => Promise.resolve());
      const router = await createUsersRouter(
        createApplication('allowed', userService(), { requireAction }),
      );
      const body = path.endsWith('resetPassword')
        ? { password: 'secret123' }
        : path.includes('roleScopes')
          ? { value: 'hub-viewer' }
          : method === 'PATCH'
            ? { name: 'Updated' }
            : undefined;

      const response = await router.request(path, {
        method,
        ...(body
          ? {
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            }
          : {}),
      });

      expect(response.status).toBe(status);
      expect(requireAction).toHaveBeenCalledWith({
        resource: { type: 'resource', id: 'users' },
        action,
      });
    },
  );

  it('hands every account action the authenticated actor', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );
    const send = (path: string, method: string, body?: unknown) =>
      router.request(path, {
        method,
        ...(body === undefined
          ? {}
          : {
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            }),
      });
    await send('/users/user-1', 'PATCH', { name: 'Updated' });
    await send('/users/user-1/disable', 'POST');
    await send('/users/user-1/enable', 'POST');
    await send('/users/user-1/roleScopes/hub', 'PUT', { value: 'hub-viewer' });
    await send('/users/user-1/resetPassword', 'POST', {
      password: 'secret123',
    });
    await send('/users/user-1/revokeSessions', 'POST');
    expect(service.update).toHaveBeenCalledWith(
      'user-1',
      { name: 'Updated' },
      'admin-1',
    );
    expect(service.disable).toHaveBeenCalledWith('user-1', 'admin-1');
    expect(service.enable).toHaveBeenCalledWith('user-1', 'admin-1');
    expect(service.replaceRoleScope).toHaveBeenCalledWith(
      'user-1',
      'hub',
      'hub-viewer',
      'admin-1',
    );
    expect(service.resetPassword).toHaveBeenCalledWith(
      'user-1',
      'secret123',
      'admin-1',
    );
    expect(service.revokeSessions).toHaveBeenCalledWith('user-1', 'admin-1');
  });

  it('answers a role scope refusing the actor as a failed precondition', async () => {
    const service = userService();
    vi.mocked(service.resetPassword).mockRejectedValue(
      new UserRoleScopeError('PROTECTED_ACCOUNT', 'Not yours to change', 409),
    );
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );
    const response = await router.request('/users/user-1/resetPassword', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'secret123' }),
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { status: 'FAILED_PRECONDITION', reason: 'PROTECTED_ACCOUNT' },
    });
  });

  it('requires explicit deletion confirmation and records the actor and language after success', async () => {
    const service = userService();
    const logger = { info: vi.fn() };
    const router = await createUsersRouter(
      createApplication('allowed', service, { logger, requestLocale: 'zh-CN' }),
    );
    for (const query of ['', '?confirm=false', '?confirm=1']) {
      expect(
        (await router.request(`/users/user-1${query}`, { method: 'DELETE' }))
          .status,
      ).toBe(400);
    }
    expect(service.remove).not.toHaveBeenCalled();
    expect(logger.info).not.toHaveBeenCalled();
    const response = await router.request('/users/user-1?confirm=true', {
      method: 'DELETE',
    });
    expect(response.status).toBe(204);
    await expect(response.text()).resolves.toBe('');
    expect(service.remove).toHaveBeenCalledWith('user-1', 'admin-1', 'zh-CN');
    expect(logger.info).toHaveBeenCalledWith(
      { event: 'user.delete', actorId: 'admin-1', targetUserId: 'user-1' },
      'user.delete',
    );
  });

  it('allows an optional multi-role scope to be cleared', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('allowed', service),
    );

    const response = await router.request('/users/user-1/roleScopes/teams', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ value: [] }),
    });

    expect(response.status).toBe(200);
    expect(service.replaceRoleScope).toHaveBeenCalledWith(
      'user-1',
      'teams',
      [],
      'admin-1',
    );
  });

  it.each([
    { input: { name: 'Alice' }, actions: ['edit'], status: 200 },
    { input: { name: 'Alice' }, actions: ['assignRole'], status: 403 },
    {
      input: { roleScopes: { hub: 'hub-viewer' } },
      actions: ['assignRole'],
      status: 200,
    },
    {
      input: { roleScopes: { hub: 'hub-viewer' } },
      actions: ['edit'],
      status: 403,
    },
    {
      input: { name: 'Alice', roleScopes: { hub: 'hub-viewer' } },
      actions: ['edit'],
      status: 403,
    },
    {
      input: { name: 'Alice', roleScopes: { hub: 'hub-viewer' } },
      actions: ['assignRole'],
      status: 403,
    },
    {
      input: { name: 'Alice', roleScopes: { hub: 'hub-viewer' } },
      actions: ['edit', 'assignRole'],
      status: 200,
    },
  ])(
    'authorizes every part of an atomic update: %j',
    async ({ input, actions, status }) => {
      const service = userService();
      const router = await createUsersRouter(
        createApplication('allowed', service, {
          requireAction: async ({ action }) => {
            if (!actions.includes(action)) throw denied();
          },
        }),
      );
      const response = await router.request('/users/user-1', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      });
      expect(response.status).toBe(status);
      if (status === 200)
        expect(service.update).toHaveBeenCalledWith('user-1', input, 'admin-1');
      else expect(service.update).not.toHaveBeenCalled();
    },
  );

  it('rejects an unauthorized invalid PATCH before validation', async () => {
    const service = userService();
    const router = await createUsersRouter(
      createApplication('forbidden', service),
    );
    const response = await router.request('/users/user-1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ unknown: true }),
    });
    expect(response.status).toBe(403);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('declares every route in the API document', async () => {
    const router = await createUsersRouter(
      createApplication('allowed', userService()),
    );

    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Test', version: '1.0.0' },
    });
    const commandsFor = (actions: string[]) =>
      deriveCliCommands(document, {
        kind: 'person',
        userId: 'admin-1',
        displayName: 'Admin',
        actions: new Set(actions),
      });
    const visible = (...actions: string[]) =>
      commandsFor(actions.map((action) => 'users/' + action)).commands.map(
        (command) => command.operationId,
      );
    const directory = [
      'usersListUsers',
      'usersListUserOptions',
      'usersGetUser',
    ];
    const management = [
      'usersCreateUser',
      'usersUpdateUser',
      'usersReplaceUserRoleScope',
      'usersDeleteUser',
      'usersDisableUser',
      'usersEnableUser',
      'usersResetUserPassword',
      'usersRevokeUserSessions',
      'usersListInvitations',
      'usersInviteUsers',
      'usersResendInvitation',
      'usersRevokeInvitation',
    ];
    expect(
      visible().filter((id) => [...directory, ...management].includes(id)),
    ).toEqual([]);
    expect(visible('view')).toEqual(expect.arrayContaining(directory));
    expect(visible('view').filter((id) => management.includes(id))).toEqual([]);
    expect(
      visible('create', 'assignRole', 'invite', 'edit', 'delete').filter((id) =>
        management.includes(id),
      ),
    ).toEqual([]);
    expect(visible('view', 'create')).not.toContain('usersCreateUser');
    expect(visible('view', 'edit')).toContain('usersUpdateUser');
    expect(visible('view', 'assignRole')).toContain('usersUpdateUser');
    expect(visible('view', 'create', 'assignRole')).toContain(
      'usersCreateUser',
    );
    const manifest = commandsFor(
      [
        'view',
        'create',
        'edit',
        'assignRole',
        'invite',
        'disable',
        'enable',
        'delete',
        'resetPassword',
        'revokeSessions',
      ].map((action) => 'users/' + action),
    );
    expect(manifest.commands.map((c) => c.operationId)).toEqual(
      expect.arrayContaining(management),
    );
    const catalog = buildCatalog(document, manifest.commands, () => false);
    const eligible = [...catalog.actions.values()].map(
      (action) => action.command.operationId,
    );
    expect(eligible).toEqual(expect.arrayContaining(directory));
    expect(eligible).toEqual(expect.arrayContaining(management));
    for (const command of manifest.commands.filter((c) =>
      management.includes(c.operationId),
    )) {
      const operation =
        document.paths?.[command.path]?.[command.method.toLowerCase()];
      expect(operation?.security).toEqual([
        { cookieAuth: [] },
        { apiKeyAuth: [] },
        { runToken: [] },
      ]);
    }
    // Every user command sits under `user`, so the CLI and the MCP Server list them in one group.
    expect(
      manifest.commands
        .map((command) => command.id)
        .filter((id) => !id.startsWith('user:')),
    ).toEqual([]);
    expect(
      manifest.commands.find((command) => command.id === 'user:get')
        ?.operationId,
    ).toBe('usersGetUser');
    expect(document.paths?.['/api/users/{userId}']?.get?.['x-cli']).toEqual({
      command: 'user get',
      flags: { userId: { name: 'user' } },
      action: 'users/view',
    });
    expect(
      manifest.commands.find((command) => command.id === 'user:preference:list')
        ?.parameters,
    ).toContainEqual(
      expect.objectContaining({
        field: 'expectedUserId',
        description:
          'Refuse the read if the authenticated user changed before it reached the server.',
        required: false,
      }),
    );
    expect(
      manifest.commands.find(
        (command) => command.id === 'user:invitation:create',
      )?.output.columns,
    ).toEqual(['email', 'outcome', 'invitationId', 'emailSent', 'inviteUrl']);
    const acceptResponses =
      document.paths?.['/api/users/invitations/accept']?.post?.responses;
    expect(Object.keys(acceptResponses ?? {})).toEqual(
      expect.arrayContaining(['200', '400', '401', '403', '409', '500']),
    );
    expect(JSON.stringify(acceptResponses?.['400'])).toContain(
      'INVITATION_SIGN_IN_REQUIRED',
    );
    expect(
      manifest.commands.find(
        (command) => command.id === 'user:invitation:resend',
      )?.parameters,
    ).toContainEqual(
      expect.objectContaining({
        name: 'send-email',
        in: 'query',
        field: 'sendEmail',
        required: false,
      }),
    );
    const operationIds = Object.values(document.paths ?? {}).flatMap((item) =>
      Object.values(item ?? {}).map(
        (operation) => (operation as { operationId?: string }).operationId,
      ),
    );
    expect(operationIds.sort()).toEqual(
      [
        'usersAcceptInvitation',
        'usersCreateUser',
        'usersDeleteUser',
        'usersDisableUser',
        'usersEnableUser',
        'usersGetUser',
        'usersInviteUsers',
        'usersListInvitations',
        'usersListMyPreferences',
        'usersListScopeCandidates',
        'usersListScopeTypes',
        'usersListUserOptions',
        'usersListUsers',
        'usersLookupInvitation',
        'usersRemoveMyPreference',
        'usersReplaceUserRoleScope',
        'usersResendInvitation',
        'usersResetUserPassword',
        'usersResolveScope',
        'usersRevokeInvitation',
        'usersRevokeUserSessions',
        'usersSetMyPreference',
        'usersUpdateMyPreferences',
        'usersUpdateUser',
      ].sort(),
    );
    expect(document.paths?.['/api/users/{userId}/disable']?.post?.tags).toEqual(
      ['Users'],
    );
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      document.paths?.['/api/users/invitations/accept']?.post?.security,
    ).toEqual([]);
  });
});

/** A request to each ejectable route that is invalid apart from lacking a session: bad input, an unknown user. */
const publicOperations: ReadonlySet<string> = new Set([
  'usersLookupInvitation',
  'usersAcceptInvitation',
]);

const invalidRequests: Readonly<
  Record<string, readonly [method: string, path: string, body?: unknown]>
> = {
  usersListUserOptions: ['GET', '/users/options'],
  usersListUsers: ['GET', '/users?page=0&status=unknown'],
  usersCreateUser: ['POST', '/users', { unknown: true }],
  usersGetUser: ['GET', '/users/missing'],
  usersUpdateUser: ['PATCH', '/users/missing', { unknown: true }],
  usersDeleteUser: ['DELETE', '/users/missing?confirm=false'],
  usersDisableUser: ['POST', '/users/missing/disable'],
  usersEnableUser: ['POST', '/users/missing/enable'],
  usersReplaceUserRoleScope: [
    'PUT',
    '/users/missing/roleScopes/missing',
    { value: 42 },
  ],
  usersResetUserPassword: ['POST', '/users/missing/resetPassword', {}],
  usersRevokeUserSessions: ['POST', '/users/missing/revokeSessions'],
  usersListMyPreferences: ['GET', '/users/me/preferences?expectedUserId='],
  usersUpdateMyPreferences: ['PATCH', '/users/me/preferences', 42],
  usersSetMyPreference: ['PUT', '/users/me/preferences/theme.mode', {}],
  usersRemoveMyPreference: ['DELETE', '/users/me/preferences/theme.mode'],
  usersLookupInvitation: ['POST', '/users/invitations/lookup', {}],
  usersAcceptInvitation: ['POST', '/users/invitations/accept', {}],
  usersListInvitations: ['GET', '/users/invitations'],
  usersInviteUsers: ['POST', '/users/invitations', { emails: 42 }],
  usersResendInvitation: [
    'POST',
    '/users/invitations/missing/resend?sendEmail=maybe',
  ],
  usersRevokeInvitation: ['DELETE', '/users/invitations/missing'],
  usersListScopeTypes: ['GET', '/users/scopes/types'],
  usersListScopeCandidates: ['GET', '/users/scopes/candidates?page=0'],
  usersResolveScope: ['POST', '/users/scopes/resolve', {}],
};

function createApplication(
  mode: 'anonymous' | 'forbidden' | 'allowed',
  service: UserManagementService | undefined,
  options: {
    readonly requireAction?: (request: {
      readonly resource: { readonly type: string; readonly id: string };
      readonly action: string;
    }) => Promise<void>;
    readonly authenticatedUserId?: string;
    readonly scopedSession?: boolean;
    readonly limitedRoles?: boolean;
    readonly logger?: { info: ReturnType<typeof vi.fn> };
    /** What the i18n middleware would have resolved for the request. */
    readonly requestLocale?: string;
    readonly sendVerificationEmail?: Auth['sendVerificationEmail'];
  } = {},
): AppPluginApplication {
  const container = new ServiceContainer();
  container.instance(authenticationToken, {
    sendVerificationEmail:
      options.sendVerificationEmail ?? (() => Promise.resolve()),
    isScopedSession: () => Promise.resolve(options.scopedSession ?? false),
    optional: () => async (context, next) => {
      context.set(
        'auth',
        options.authenticatedUserId
          ? {
              user: { id: options.authenticatedUserId },
              session: { token: 'test-session' },
            }
          : null,
      );
      await next();
    },
    required: () => async (context, next) => {
      if (mode === 'anonymous') {
        return context.json({ code: 'UNAUTHORIZED' }, 401);
      }
      if (options.requestLocale)
        context.set('locale' as never, options.requestLocale as never);
      await next();
    },
  } as Auth);
  container.instance(authorizationToken, {
    guard: () => async (_context, next) => {
      if (mode === 'forbidden') throw denied();
      await next();
    },
    middleware: () => async (context, next) => {
      context.set('authz', {
        identity: { principal: { type: 'user', id: 'admin-1' } },
        policy: async (check) => {
          await options.requireAction?.(check);
          if (options.limitedRoles && check.action === 'assignRole')
            return {
              create: false,
              update: false,
              delete: false,
              read: {
                fields: ['id', 'kind', 'deletedAt'],
                scope: {
                  id: 'admin-1',
                },
              },
            };
          return { read: true, update: true, create: true, delete: true };
        },
      });
      await next();
    },
  } as unknown as Authorization);
  if (service) container.instance(userManagementServiceToken, service);
  if (options.logger) {
    container.instance(loggingToken, {
      getLogger: () => options.logger,
    } as never);
  }
  return {
    appName: 'test',
    publicBasePath: '',
    config: {} as AppPluginApplication['config'],
    paths: {} as AppPluginApplication['paths'],
    router: {} as AppPluginApplication['router'],
    container,
  };
}

function userService(): UserManagementService {
  const now = new Date();
  const user = {
    id: 'user-1',
    name: 'Alice',
    email: 'alice@example.com',
    emailVerified: false,
    disabledAt: null,
    createdAt: now,
    updatedAt: now,
    roleScopes: { hub: 'hub-viewer' },
  } as const;
  return {
    withTargetPolicies() {
      return this;
    },
    withConnection() {
      return this;
    },
    assertCanAdminister: vi.fn(async () => {}),
    get: vi.fn(() => Promise.resolve(user)),
    options: vi.fn(() => Promise.resolve({ roleScopes: [] })),
    list: vi.fn(() =>
      Promise.resolve({ items: [user], total: 1, page: 1, pageSize: 20 }),
    ),
    create: vi.fn(() => Promise.resolve(user)),
    update: vi.fn(() => Promise.resolve(user)),
    disable: vi.fn(() => Promise.resolve({ ...user, disabledAt: now })),
    enable: vi.fn(() => Promise.resolve(user)),
    replaceRoleScope: vi.fn(() => Promise.resolve(user)),
    resetPassword: vi.fn(() => Promise.resolve()),
    remove: vi.fn(() => Promise.resolve()),
    revokeSessions: vi.fn(() => Promise.resolve()),
    invite: vi.fn(() => Promise.resolve([])),
    listInvitations: vi.fn(() => Promise.resolve([])),
    getInvitation: vi.fn(() =>
      Promise.resolve({
        id: 'invitation-1',
        email: 'new@example.com',
        status: 'pending' as const,
        invitedBy: { id: 'admin-1', name: 'Admin' },
        roleScopes: {},
        data: {},
        summary: [],
        expiresAt: now.toISOString(),
        sentAt: now.toISOString(),
        createdAt: now.toISOString(),
      }),
    ),
    resendInvitation: vi.fn(() =>
      Promise.resolve({
        email: 'new@example.com',
        outcome: 'invited' as const,
        invitationId: 'invitation-1',
        emailSent: true,
        inviteUrl: 'https://example.test/invite/new-token',
      }),
    ),
    revokeInvitation: vi.fn(() => Promise.resolve()),
    lookupInvitation: vi.fn(() =>
      Promise.resolve({
        email: 'new@example.com',
        inviterName: 'Alice',
        summary: [],
        expiresAt: now.toISOString(),
      }),
    ),
    acceptInvitation: vi.fn(() =>
      Promise.resolve({
        email: 'new@example.com',
        userId: 'user-2',
        existingAccount: false,
      }),
    ),
    onInvitationAccepted: vi.fn(() => () => undefined),
  };
}

function denied(): AuthorizationDeniedError {
  return new AuthorizationDeniedError({
    effect: 'deny',
    reasons: [{ code: 'USER_ACCESS_DENIED', message: 'Forbidden' }],
  });
}
