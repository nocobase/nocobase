// @vitest-environment node
import knex from 'knex';
import type { DatabaseConnection } from '@nocobase/db';
import { candidates } from '../../person-directory.js';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMigrator } from '@nocobase/db';
import {
  createUserAdministrationService,
  type UserRemovalHook,
} from '../../user-administration.js';
import { countBlockedAccounts } from '../../settings-service.js';
import { authenticationMigrations, createAuthFixture } from './support.js';

describe('user administration', () => {
  const fixtures: Awaited<ReturnType<typeof createAuthFixture>>[] = [];
  const setup = async (
    naming?: { readonly underscored: boolean; readonly tablePrefix?: string },
    options: Parameters<typeof createAuthFixture>[0] = {},
    upgradeAfter?: string,
  ) => {
    const fixture = await createAuthFixture(options, naming, [], upgradeAfter);
    fixtures.push(fixture);
    const disconnectUser = vi.fn();
    const beforeRemove = new Set<UserRemovalHook>();
    const users = createUserAdministrationService({
      beforeRemove,
      auth: fixture.auth,
      connection: fixture.connection,
      realtime: { disconnectUser } as never,
    });
    return { ...fixture, users, disconnectUser, beforeRemove };
  };
  const setupList = async (naming?: { readonly underscored: boolean }) => {
    const fixture = await setup(naming);
    const now = new Date();
    for (const [id, name, email, disabled] of [
      ['plain', 'Alice Smith', 'alice@example.com', false],
      ['percent', '100% Coverage', 'percent@example.com', false],
      ['underscore', 'a_c report', 'underscore@example.com', false],
      ['literal', 'abc report', 'literal@example.com', false],
      ['inactive', 'Alice Retired', 'retired@example.com', true],
    ] as const) {
      await fixture.connection.query
        .insertInto('user')
        .values({
          id,
          name,
          email,
          emailVerified: false,
          ...(disabled ? { disabledAt: now } : {}),
          createdAt: now,
          updatedAt: now,
        })
        .execute();
    }
    return fixture;
  };
  afterEach(async () => {
    vi.useRealTimers();
    await Promise.all(fixtures.splice(0).map((fixture) => fixture.dispose()));
  });

  it.each(['mssql', 'oracledb'])(
    'binds literal searches and resolves the directory schema on %s',
    async (client) => {
      const db = knex({ client });
      try {
        const connection = {
          client: async () => db,
          dialect: client === 'mssql' ? 'mssql' : 'oracle',
          collections: {
            getPhysical: async () => ({
              schema: 'tenant',
              tableName: 'app_user',
              columns: [{ columnName: 'deleted_at' }],
            }),
          },
        } as unknown as DatabaseConnection;
        const ids = Array.from({ length: 2500 }, (_, i) => String(i));
        const { query } = await candidates(connection, {
          search: '[!%_',
          excludeUserIds: ids,
        });
        const { sql, bindings } = query.toSQL();
        expect(sql).toContain('tenant');
        expect(sql).toContain('app_user');
        expect(bindings).toContain(
          client === 'mssql' ? '%![!!!%!_%' : '%[!!!%!_%',
        );
        if (client === 'mssql') {
          expect(sql).toContain('openjson(?)');
          expect(bindings).toContain(JSON.stringify(ids));
        }
      } finally {
        await db.destroy();
      }
    },
  );
  it('keeps service accounts outside person administration', async () => {
    const { users } = await setup();
    const robot = await users.createServiceAccount({ name: 'Robot' });
    expect(await users.get(robot.id, undefined, 'person')).toBeUndefined();
    for (const action of [
      () => users.update(robot.id, { email: 'change@example.com' }),
      () => users.disable(robot.id, 'person'),
      () => users.enable(robot.id, 'person'),
      () => users.revokeSessions(robot.id, 'person'),
    ]) {
      await expect(action()).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
    }
    expect(await users.get(robot.id)).toEqual(robot);
  });

  it('rolls back a failed credential creation even inside a caller transaction', async () => {
    const { connection, users } = await setup(undefined, {
      databaseHooks: {
        account: {
          create: {
            before: async () => {
              throw new Error('rejected account');
            },
          },
        },
      },
    });
    await connection.transaction(async (tx) => {
      await expect(
        users.withConnection(tx).create({
          email: 'failed@example.com',
          name: 'Failed',
          password: 'strong-password',
        }),
      ).rejects.toThrow('rejected account');
    });
    expect((await users.list()).total).toBe(0);
  });

  it('preserves cached sessions and realtime connections on outer rollback', async () => {
    const { users, connection, signUp, router, disconnectUser } = await setup();
    const { cookie } = await signUp();
    const { id } = (await users.list()).items[0]!;
    await expect(
      connection.transaction(async (tx) => {
        const bound = users.withConnection(tx);
        await bound.update(id, { name: 'Temporary' });
        await bound.disable(id);
        await bound.enable(id);
        await bound.resetPassword(id, 'temporary-password');
        await bound.revokeSessions(id);
        throw new Error('cancel');
      }),
    ).rejects.toThrow('cancel');
    expect(disconnectUser).not.toHaveBeenCalled();
    const response = await router.request('/private', { headers: { cookie } });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      auth: { user: { name: 'Alice' } },
    });
  });

  it.each(['', 'tenant_'])(
    'adds and removes only the live person indexes with prefix %s',
    async (tablePrefix) => {
      const { database, connection } = await setup(
        { underscored: true, tablePrefix },
        {},
        '202612180003_add_user_last_disabled_at',
      );
      const names = async () =>
        (await connection.collections.getPhysical('user'))!.indexes.map(
          (i) => i.name,
        );
      expect(await names()).toEqual(
        expect.arrayContaining(
          ['usr_live_created', 'usr_live_name'].map((name) =>
            tablePrefix
              ? expect.stringMatching(new RegExp('^' + name + '_[a-f0-9]{12}$'))
              : name,
          ),
        ),
      );
      const migrator = createMigrator({
        database,
        sources: authenticationMigrations,
      });
      await migrator.rollback();
      expect(
        (await names()).filter((name) => name.startsWith('usr_live_')),
      ).toEqual([]);
      expect(
        (await connection.collections.getPhysical('user'))!.columns.some(
          (c) => c.columnName === 'last_disabled_at',
        ),
      ).toBe(true);
    },
  );

  it('filters large roles and literal brackets before paging', async () => {
    const { connection, users } = await setupList();
    const ids = Array.from({ length: 3000 }, (_, i) => 'other' + i);
    expect(
      await users.list({
        userIds: [...ids, 'plain', 'plain', 'inactive'],
        pageSize: 1,
        page: 2,
      }),
    ).toMatchObject({ total: 2, items: [{ id: 'plain' }] });
    await connection.query
      .updateTable('user')
      .set({ name: '[Alice]' })
      .where('id', '=', 'plain')
      .execute();
    expect(
      await users.listPeople({ search: '[', excludeUserIds: ids }),
    ).toMatchObject({ total: 1, items: [{ id: 'plain' }] });
    await connection.query
      .updateTable('user')
      .set({ email: 'Mixed@example.com' })
      .where('id', '=', 'plain')
      .execute();
    await expect(
      users.update('inactive', { email: 'mixed@example.com' }),
    ).rejects.toMatchObject({ code: 'USER_EMAIL_CONFLICT' });
  });
  it('reports stable conflicts for duplicate email and username', async () => {
    const { users, signUp } = await setup();
    await signUp();
    await expect(
      users.create({
        name: 'Duplicate email',
        username: 'another.user',
        email: 'ALICE@EXAMPLE.COM',
        password: 'strong-password',
      }),
    ).rejects.toMatchObject({ code: 'USER_EMAIL_CONFLICT' });
    await expect(
      users.create({
        name: 'Duplicate username',
        username: 'ALICE.ADMIN',
        email: 'another@example.com',
        password: 'strong-password',
      }),
    ).rejects.toMatchObject({ code: 'USER_USERNAME_CONFLICT' });
  });

  it('updates an identity without treating its own values as conflicts', async () => {
    const { users, signUp, connection } = await setup();
    await signUp();
    const alice = await connection.query
      .selectFrom('user')
      .select('id')
      .where('email', '=', 'alice@example.com')
      .executeTakeFirstOrThrow();
    const bob = await users.create({
      name: 'Bob',
      username: 'bob',
      email: 'bob@example.com',
      password: 'strong-password',
    });
    await expect(
      users.update(String(alice.id), {
        email: 'ALICE@EXAMPLE.COM',
        username: 'ALICE.ADMIN',
      }),
    ).resolves.toMatchObject({
      email: 'alice@example.com',
      username: 'alice.admin',
    });
    await expect(
      users.update(String(alice.id), { email: bob.email }),
    ).rejects.toMatchObject({ code: 'USER_EMAIL_CONFLICT' });
    await expect(
      users.update(String(alice.id), { username: bob.username }),
    ).rejects.toMatchObject({ code: 'USER_USERNAME_CONFLICT' });
    await expect(
      users.update('unknown', { name: 'Nobody' }),
    ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
  });

  it('asks for a new verification when an administrator changes an email address', async () => {
    const { users, connection } = await setup();
    const bob = await users.create({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'strong-password',
    });
    await connection.query
      .updateTable('user')
      .set({ emailVerified: true })
      .where('id', '=', bob.id)
      .execute();
    await expect(
      users.update(bob.id, { email: 'BOB@EXAMPLE.COM', name: 'Bobby' }),
    ).resolves.toMatchObject({ emailVerified: true });
    await expect(
      users.update(bob.id, { email: 'robert@example.com' }),
    ).resolves.toMatchObject({
      email: 'robert@example.com',
      emailVerified: false,
    });
  });

  it.each([
    { storage: 'secondary storage', options: {} },
    { storage: 'the database', options: { secondaryStorage: undefined } },
  ])(
    'invalidates a reset link sent before an administrator set a password, kept in $storage',
    async ({ options }) => {
      const sender = vi.fn();
      const { users, signUp, connection, router } = await setup(undefined, {
        ...options,
        emailAndPassword: { enabled: true, sendResetPassword: sender },
      });
      await signUp();
      const json = (body: unknown) => ({
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify(body),
      });
      expect(
        (
          await router.request(
            '/api/auth/request-password-reset',
            json({ email: 'alice@example.com' }),
          )
        ).status,
      ).toBe(200);
      await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce());
      const token = sender.mock.calls[0]![0].token as string;
      const { id } = await connection.query
        .selectFrom('user')
        .select('id')
        .where('email', '=', 'alice@example.com')
        .executeTakeFirstOrThrow();
      await users.resetPassword(String(id), 'administrator-password');
      const reset = await router.request(
        '/api/auth/reset-password',
        json({ token, newPassword: 'attacker-password' }),
      );
      expect(reset.status).toBe(400);
      expect(
        (
          await router.request(
            '/api/auth/sign-in/email',
            json({
              email: 'alice@example.com',
              password: 'administrator-password',
            }),
          )
        ).status,
      ).toBe(200);
    },
  );

  it.each(
    [
      { storage: 'secondary storage', options: {} },
      { storage: 'the database', options: { secondaryStorage: undefined } },
    ].flatMap((storage) =>
      [
        { lifetime: 'the default lifetime', expiresIn: undefined },
        // Better Auth still issues one-hour links when the lifetime is 0.
        { lifetime: 'a lifetime of 0', expiresIn: 0 },
        {
          lifetime: 'a lifetime shortened after sending',
          expiresIn: 3600,
          shortenedTo: 60,
        },
      ].map((lifetime) => ({ ...storage, ...lifetime })),
    ),
  )(
    'never accepts again a reset link sent before the user was disabled, kept in $storage with $lifetime',
    async ({ options, expiresIn, shortenedTo }) => {
      const sender = vi.fn();
      const { users, signUp, connection, router, auth } = await setup(
        undefined,
        {
          ...options,
          emailAndPassword: {
            enabled: true,
            sendResetPassword: sender,
            ...(expiresIn === undefined
              ? {}
              : { resetPasswordTokenExpiresIn: expiresIn }),
          },
        },
      );
      await signUp();
      const json = (body: unknown) => ({
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify(body),
      });
      await router.request(
        '/api/auth/request-password-reset',
        json({ email: 'alice@example.com' }),
      );
      await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce());
      const token = sender.mock.calls[0]![0].token as string;
      const { id } = await connection.query
        .selectFrom('user')
        .select('id')
        .where('email', '=', 'alice@example.com')
        .executeTakeFirstOrThrow();
      if (shortenedTo !== undefined)
        (
          await auth.administrationContext()
        ).options.emailAndPassword!.resetPasswordTokenExpiresIn = shortenedTo;
      await users.disable(String(id));
      await users.enable(String(id));
      // Past the shortened lifetime, still within the old link's own.
      if (shortenedTo !== undefined)
        vi.useFakeTimers({
          toFake: ['Date'],
          now: Date.now() + (shortenedTo + 1) * 1000,
        });
      const reset = await router.request(
        '/api/auth/reset-password',
        json({ token, newPassword: 'attacker-password' }),
      );
      expect(reset.status).toBe(400);
      expect(
        (
          await router.request(
            '/api/auth/sign-in/email',
            json({
              email: 'alice@example.com',
              password: 'correct horse battery staple',
            }),
          )
        ).status,
      ).toBe(200);
      // A link requested after re-enabling works as usual.
      await router.request(
        '/api/auth/request-password-reset',
        json({ email: 'alice@example.com' }),
      );
      await vi.waitFor(() => expect(sender).toHaveBeenCalledTimes(2));
      expect(
        (
          await router.request(
            '/api/auth/reset-password',
            json({
              token: sender.mock.calls[1]![0].token as string,
              newPassword: 'a-new-password',
            }),
          )
        ).status,
      ).toBe(200);
    },
  );

  it.each([
    { storage: 'secondary storage', options: {} },
    { storage: 'the database', options: { secondaryStorage: undefined } },
  ])(
    'never accepts again a reset link sent before the user was disabled by an earlier version, kept in $storage',
    async ({ options }) => {
      const sender = vi.fn();
      const { users, signUp, connection, router, database } = await setup(
        undefined,
        {
          ...options,
          emailAndPassword: { enabled: true, sendResetPassword: sender },
        },
        '202610020101_add_user_kind',
      );
      await signUp();
      const json = (body: unknown) => ({
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify(body),
      });
      await router.request(
        '/api/auth/request-password-reset',
        json({ email: 'alice@example.com' }),
      );
      await vi.waitFor(() => expect(sender).toHaveBeenCalledOnce());
      const token = sender.mock.calls[0]![0].token as string;
      const { id } = await connection.query
        .selectFrom('user')
        .select('id')
        .where('email', '=', 'alice@example.com')
        .executeTakeFirstOrThrow();
      // Back to the earlier version, which disabled an account by setting `disabledAt` alone.
      const migrator = createMigrator({
        database,
        sources: authenticationMigrations,
      });
      await migrator.rollback();
      await connection.query
        .updateTable('user')
        .set({ disabledAt: new Date() })
        .where('id', '=', id)
        .execute();
      await migrator.latest();
      await users.enable(String(id));
      expect(
        (
          await router.request(
            '/api/auth/reset-password',
            json({ token, newPassword: 'attacker-password' }),
          )
        ).status,
      ).toBe(400);
      expect(
        (
          await router.request(
            '/api/auth/sign-in/email',
            json({
              email: 'alice@example.com',
              password: 'correct horse battery staple',
            }),
          )
        ).status,
      ).toBe(200);
      await router.request(
        '/api/auth/request-password-reset',
        json({ email: 'alice@example.com' }),
      );
      await vi.waitFor(() => expect(sender).toHaveBeenCalledTimes(2));
      expect(
        (
          await router.request(
            '/api/auth/reset-password',
            json({
              token: sender.mock.calls[1]![0].token as string,
              newPassword: 'a-new-password',
            }),
          )
        ).status,
      ).toBe(200);
    },
  );

  it('refuses a username that breaks the username rules on create and update', async () => {
    const { users, connection } = await setup();
    for (const username of ['zhang-san', '张三', 'ab', 'a'.repeat(31)])
      await expect(
        users.create({
          name: 'Zhang San',
          username,
          email: 'zhang@example.com',
          password: 'strong-password',
        }),
      ).rejects.toMatchObject({ code: 'INVALID_USERNAME' });
    expect(
      await connection.query.selectFrom('user').select('id').execute(),
    ).toHaveLength(0);
    const user = await users.create({
      name: 'Zhang San',
      username: 'Zhang_San.1',
      email: 'zhang@example.com',
      password: 'strong-password',
    });
    expect(user.username).toBe('zhang_san.1');
    await expect(
      users.update(user.id, { username: 'zhang-san' }),
    ).rejects.toMatchObject({ code: 'INVALID_USERNAME' });
    await expect(users.update(user.id, { username: null })).resolves.toEqual(
      expect.not.objectContaining({ username: expect.anything() }),
    );
  });

  it('disables a user, revokes sessions, disconnects realtime, and permits login after enabling', async () => {
    const { users, signUp, connection, router, disconnectUser } = await setup();
    const { cookie } = await signUp();
    const user = await connection.query
      .selectFrom('user')
      .select('id')
      .where('email', '=', 'alice@example.com')
      .executeTakeFirstOrThrow();
    const id = String(user.id);
    expect(
      (await router.request('/private', { headers: { cookie } })).status,
    ).toBe(200);
    await users.disable(id);
    expect(disconnectUser).toHaveBeenCalledWith(id);
    expect(
      await connection.query
        .selectFrom('session')
        .select('id')
        .where('userId', '=', id)
        .execute(),
    ).toEqual([]);
    expect(
      (await router.request('/private', { headers: { cookie } })).status,
    ).toBe(401);
    await users.enable(id);
    const response = await router.request('/api/auth/sign-in/username', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'alice.admin',
        password: 'correct horse battery staple',
      }),
    });
    expect(response.status).toBe(200);
  });

  it('applies the configured maximum to administrator creation and reset', async () => {
    const { users } = await setup(undefined, {
      emailAndPassword: { enabled: true, maxPasswordLength: 16 },
    });
    expect(await users.passwordPolicy()).toEqual({
      minLength: 8,
      maxLength: 16,
    });
    const create = (length: number) =>
      users.create({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'a'.repeat(length),
      });
    await expect(create(17)).rejects.toMatchObject({
      code: 'PASSWORD_TOO_LONG',
    });
    const user = await create(16);
    await expect(
      users.resetPassword(user.id, 'b'.repeat(17)),
    ).rejects.toMatchObject({ code: 'PASSWORD_TOO_LONG' });
    await users.resetPassword(user.id, 'b'.repeat(16));
  });

  it('validates a new password and revokes existing sessions after reset', async () => {
    const { users, signUp, connection, router } = await setup();
    const { cookie } = await signUp();
    const user = await connection.query
      .selectFrom('user')
      .select('id')
      .where('email', '=', 'alice@example.com')
      .executeTakeFirstOrThrow();
    const id = String(user.id);
    await expect(users.resetPassword(id, 'short')).rejects.toMatchObject({
      code: 'PASSWORD_TOO_SHORT',
    });
    await users.resetPassword(id, 'replacement-password');
    expect(
      (await router.request('/private', { headers: { cookie } })).status,
    ).toBe(401);
    const response = await router.request('/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'alice@example.com',
        password: 'replacement-password',
      }),
    });
    expect(response.status).toBe(200);
  });

  it('adds credential login when resetting a user who has no password account', async () => {
    const { users, connection, router } = await setup();
    await connection.query
      .insertInto('user')
      .values({
        id: 'sso-user',
        name: 'SSO User',
        username: 'sso-user',
        email: 'sso@example.com',
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
    await users.resetPassword('sso-user', 'replacement-password');
    const response = await router.request('/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'sso@example.com',
        password: 'replacement-password',
      }),
    });
    expect(response.status).toBe(200);
  });

  it('keeps service actors out of current people but retains their names in history', async () => {
    const { users } = await setupList();
    const robot = await users.createServiceAccount({ name: 'Service' });
    await users.remove('plain', 'operator');
    const ids = [
      'inactive',
      'absent',
      robot.id,
      'plain',
      'inactive',
      'percent',
    ];
    expect(await users.findPeopleByIds(ids)).toEqual([
      { id: 'inactive', name: 'Alice Retired', email: 'retired@example.com' },
      { id: 'percent', name: '100% Coverage', email: 'percent@example.com' },
    ]);
    expect(await users.historicalPersonNames(ids)).toEqual([
      { id: 'inactive', name: 'Alice Retired' },
      { id: robot.id, name: 'Service' },
      { id: 'plain', name: 'Alice Smith' },
      { id: 'percent', name: '100% Coverage' },
    ]);
    expect(await users.findPeopleByIds([])).toEqual([]);
    expect(await users.historicalPersonNames([])).toEqual([]);
    const page = await users.listPeople({ pageSize: 500 });
    const listed = page.items.map(({ id }) => id);
    expect(listed).not.toContain('plain');
    expect(listed).not.toContain(robot.id);
    expect(await users.countPeople()).toBe(4);
    expect(await users.list({ pageSize: 500 })).toMatchObject({
      total: 4,
      pageSize: 100,
    });
    await users.remove(robot.id, 'operator');
    expect(await users.historicalPersonNames([robot.id])).toEqual([
      { id: robot.id, name: 'Service' },
    ]);
  });

  it.each([undefined, { underscored: false }] as const)(
    'filters before paging and counts the same people under naming %s',
    async (naming) => {
      const { users, connection } = await setupList(naming);
      await connection.query
        .updateTable('user')
        .set({ name: 'Alice Smith', username: 'second_alice' })
        .where('id', '=', 'inactive')
        .execute();
      const omitted = Array.from({ length: 20000 }, (_, i) => 'missing-' + i);
      const filters = {
        excludeUserIds: [
          'percent',
          ...omitted,
          'percent',
          'literal',
          'underscore',
        ],
      };
      const first = await users.listPeople({ ...filters, pageSize: 1 });
      expect(first).toMatchObject({
        total: 2,
        items: [{ id: 'inactive', username: 'second_alice' }],
      });
      expect(
        await users.listPeople({ ...filters, pageSize: 1, page: 2 }),
      ).toMatchObject({ total: 2, items: [{ id: 'plain' }] });
      expect(
        await users.listPeople({ ...filters, pageSize: 1, page: 3 }),
      ).toMatchObject({ total: 2, items: [] });
      expect(await users.countPeople(filters)).toBe(2);
      expect(await users.countPeople({ ...filters, search: 'SECOND_' })).toBe(
        1,
      );
      expect(await users.countPeople({ search: 'A_C' })).toBe(1);
      expect(
        await users.countPeople({ search: '%', excludeUserIds: ['percent'] }),
      ).toBe(0);
      expect(await users.countPeople({ search: 'RETIRED@' })).toBe(1);
      const ids = ['plain', ...omitted.slice(0, 901), 'plain', 'inactive'];
      expect((await users.findPeopleByIds(ids)).map(({ id }) => id)).toEqual([
        'plain',
        'inactive',
      ]);
    },
  );

  it('runs removal hooks once for each live target and repeats only cleanup', async () => {
    const { users, beforeRemove, connection, disconnectUser } =
      await setupList();
    const seen: string[] = [];
    beforeRemove.add(async ({ connection: tx, user, actorId, locale }) => {
      expect(tx).not.toBe(connection);
      expect(actorId).toBe('operator');
      expect(locale).toBe('fr');
      expect(await users.withConnection(tx).get(user.id)).toMatchObject(user);
      seen.push(user.id);
    });
    await users.removeMany(
      ['plain', 'plain', 'inactive', 'absent'],
      'operator',
      'fr',
    );
    await users.remove('plain', 'operator');
    expect(seen).toEqual(['inactive', 'plain']);
    expect(disconnectUser).toHaveBeenCalledWith('plain');
    expect(await users.get('plain')).toBeUndefined();
    expect(await users.get('inactive')).toBeUndefined();
  });

  it('rolls back the entire batch and hook writes if a later hook rejects', async () => {
    const { users, beforeRemove, disconnectUser } = await setupList();
    beforeRemove.add(async ({ connection, user }) => {
      await connection.query
        .updateTable('user')
        .set({ name: 'Changed' })
        .where('id', '=', 'literal')
        .execute();
      if (user.id === 'plain') throw new Error('refused');
    });
    await expect(
      users.removeMany(['inactive', 'plain'], 'operator'),
    ).rejects.toThrow('refused');
    expect((await users.get('literal'))?.name).toBe('abc report');
    expect((await users.list()).total).toBe(5);
    expect(disconnectUser).not.toHaveBeenCalled();
  });

  it('rolls back a completed hook when the account update is declined', async () => {
    const fixture = await createAuthFixture({
      databaseHooks: { user: { update: { before: async () => false } } },
    });
    fixtures.push(fixture);
    const { cookie } = await fixture.signUp();
    const cleanup: UserRemovalHook = async ({ connection, user }) => {
      await connection.query
        .updateTable('user')
        .set({ name: 'Changed' })
        .where('id', '=', user.id)
        .execute();
    };
    const users = createUserAdministrationService({
      ...fixture,
      beforeRemove: new Set([cleanup]),
    });
    const [alice] = (await users.list()).items;
    await expect(users.remove(alice!.id, 'operator')).rejects.toThrow(
      'User deletion was declined.',
    );
    expect((await users.get(alice!.id))?.name).toBe('Alice');
    expect(
      (await fixture.router.request('/private', { headers: { cookie } }))
        .status,
    ).toBe(200);
  });

  it('defers session effects and hook writes to the caller’s outer commit', async () => {
    const { users, connection, signUp, router, disconnectUser, beforeRemove } =
      await setup();
    const { cookie } = await signUp();
    const [alice] = (await users.list()).items;
    const committed = vi.fn();
    beforeRemove.add(async ({ connection: tx }) => {
      tx.afterCommit(committed);
    });
    await expect(
      connection.transaction(async (tx) => {
        const bound = users.withConnection(tx);
        await bound.remove(alice!.id, 'operator');
        expect(await bound.get(alice!.id)).toBeUndefined();
        throw new Error('cancel');
      }),
    ).rejects.toThrow('cancel');
    expect(disconnectUser).not.toHaveBeenCalled();
    expect(committed).not.toHaveBeenCalled();
    expect(
      (await router.request('/private', { headers: { cookie } })).status,
    ).toBe(200);
    expect(
      await connection.query.selectFrom('account').select('id').execute(),
    ).toHaveLength(1);
  });

  it('soft deletes another user and removes login records', async () => {
    const { users, signUp, connection, disconnectUser } = await setup();
    await signUp();
    const user = await connection.query
      .selectFrom('user')
      .select('id')
      .where('email', '=', 'alice@example.com')
      .executeTakeFirstOrThrow();
    const id = String(user.id);
    await expect(users.remove(id, id)).rejects.toThrow(
      'You cannot delete your own account',
    );
    await users.remove(id, 'actor');
    expect(await users.get(id)).toBeUndefined();
    expect(
      await connection.query
        .selectFrom('user')
        .select(['deletedAt', 'deletedBy'])
        .where('id', '=', id)
        .executeTakeFirst(),
    ).toMatchObject({
      deletedAt: expect.any(String),
      deletedBy: 'actor',
    });
    expect(
      await connection.query
        .selectFrom('account')
        .select('id')
        .where('userId', '=', id)
        .execute(),
    ).toEqual([]);
    expect(disconnectUser).toHaveBeenCalledWith(id);
  });

  it.each([undefined, { underscored: false }] as const)(
    'searches literal text under naming %s',
    async (naming) => {
      const { users } = await setupList(naming);
      await expect(users.list({ search: '%' })).resolves.toMatchObject({
        total: 1,
        items: [{ id: 'percent' }],
      });
      const underscore = await users.list({ search: 'a_c' });
      expect(underscore.items.map(({ id }) => id)).toEqual(['underscore']);
      expect(
        (await users.list({ search: 'alice' })).items.map(({ id }) => id),
      ).toEqual(['inactive', 'plain']);
      await expect(users.list({ status: 'disabled' })).resolves.toMatchObject({
        total: 1,
        items: [{ id: 'inactive' }],
      });
    },
  );

  it('keeps pages stable when users have the same creation time', async () => {
    const { users } = await setupList();
    const first = await users.list({ pageSize: 3 });
    const second = await users.list({ page: 2, pageSize: 3 });
    expect(first.total).toBe(5);
    expect([
      ...first.items.map(({ id }) => id),
      ...second.items.map(({ id }) => id),
    ]).toEqual(['inactive', 'literal', 'percent', 'plain', 'underscore']);
  });

  it('sorts names before pagination and uses IDs to break ties', async () => {
    const { users, connection } = await setupList();
    for (const id of ['tie-b', 'tie-a'])
      await connection.query
        .insertInto('user')
        .values({
          id,
          name: 'Tie',
          email: `${id}@example.test`,
          emailVerified: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();
    const ascending = await users.list({
      sort: 'name',
      order: 'asc',
      pageSize: 1,
    });
    const descending = await users.list({
      sort: 'name',
      order: 'desc',
      pageSize: 1,
    });
    expect(
      ascending.items[0]?.name.localeCompare(descending.items[0]!.name),
    ).toBeLessThan(0);
    const ties = await users.list({
      search: 'Tie',
      sort: 'name',
      order: 'asc',
    });
    expect(ties.items.map((user) => user.id)).toEqual(['tie-a', 'tie-b']);
  });

  it('sorts by email or creation time, newest first by default', async () => {
    const { users } = await setupList();
    const emails = (await users.list({ sort: 'email' })).items.map(
      (user) => user.email,
    );
    expect(emails).toEqual([...emails].sort());
    expect(
      (await users.list({ sort: 'email', order: 'desc' })).items.map(
        (user) => user.email,
      ),
    ).toEqual([...emails].reverse());
    const created = (await users.list({ sort: 'createdAt' })).items.map(
      (user) => user.createdAt.getTime(),
    );
    expect(created).toEqual([...created].sort((a, b) => b - a));
  });

  it('combines status and ID filters and hides soft-deleted users', async () => {
    const { users } = await setupList();
    expect((await users.list({ status: 'enabled' })).total).toBe(4);
    expect(
      (
        await users.list({ userIds: ['plain', 'inactive', 'absent'] })
      ).items.map(({ id }) => id),
    ).toEqual(['inactive', 'plain']);
    await expect(
      users.list({ userIds: ['plain', 'inactive'], status: 'enabled' }),
    ).resolves.toMatchObject({ total: 1, items: [{ id: 'plain' }] });
    await expect(
      users.list({ userIds: ['plain', 'percent'], search: 'alice' }),
    ).resolves.toMatchObject({ total: 1, items: [{ id: 'plain' }] });
    await expect(users.list({ userIds: [] })).resolves.toMatchObject({
      total: 0,
      items: [],
    });
    await users.remove('plain', 'operator');
    expect((await users.list()).total).toBe(4);
    await expect(users.list({ search: 'alice' })).resolves.toMatchObject({
      total: 1,
      items: [{ id: 'inactive' }],
    });
    await expect(users.list({ userIds: ['plain'] })).resolves.toMatchObject({
      total: 0,
      items: [],
    });
  });
  it('sorts names on the server before pagination and uses stable order for equal names', async () => {
    const { users, connection } = await setupList();
    for (const id of ['tie-b', 'tie-a'])
      await connection.query
        .insertInto('user')
        .values({
          id,
          name: 'Tie',
          email: `${id}@example.test`,
          emailVerified: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();
    const first = await users.list({ sort: 'name', order: 'asc', pageSize: 2 });
    const second = await users.list({
      sort: 'name',
      order: 'asc',
      pageSize: 2,
      page: 2,
    });
    const all = await users.list({ sort: 'name', order: 'asc', pageSize: 100 });
    expect([...first.items, ...second.items].map((row) => row.id)).toEqual(
      all.items.slice(0, 4).map((row) => row.id),
    );
    expect(
      new Set([...first.items, ...second.items].map((row) => row.id)).size,
    ).toBe(4);
    const descending = await users.list({
      sort: 'name',
      order: 'desc',
      pageSize: 100,
    });
    expect(descending.items.map((row) => row.name)).toEqual(
      all.items.map((row) => row.name).reverse(),
    );
  });

  it('counts the accounts that cannot sign in as the user list shows them', async () => {
    const { users, connection } = await setupList();
    // `inactive` is the one disabled person.
    expect(await countBlockedAccounts(connection)).toEqual({
      disabledUsers: 1,
      serviceAccounts: 0,
    });
    await users.createServiceAccount({ name: 'Service' });
    const now = new Date();
    // A deleted account is gone from the list and from the count.
    await connection.query
      .insertInto('user')
      .values({
        id: 'gone',
        name: 'Gone',
        email: 'gone@example.com',
        emailVerified: false,
        disabledAt: now,
        deletedAt: now,
        createdAt: now,
        updatedAt: now,
      })
      .execute();
    expect(await countBlockedAccounts(connection)).toEqual({
      disabledUsers: 1,
      serviceAccounts: 1,
    });
    expect((await users.list({ status: 'disabled' })).total).toBe(1);
  });
});
