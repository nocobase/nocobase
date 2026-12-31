// @vitest-environment node

import assert from 'node:assert/strict';
import type { DatabaseConnection } from '@nocobase/db';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  authTransactionConnection,
  type AuthUserChanges,
  type NewAuthUser,
} from '../../index.js';
import { createAuthFixture } from './support.js';

describe('authTransactionConnection', () => {
  const fixtures: Awaited<ReturnType<typeof createAuthFixture>>[] = [];

  async function setup(options: Parameters<typeof createAuthFixture>[0]) {
    const fixture = await createAuthFixture(options);
    fixtures.push(fixture);
    return fixture;
  }

  afterEach(async () => {
    await Promise.all(fixtures.splice(0).map((fixture) => fixture.dispose()));
  });

  it.each([false, true])(
    'keeps extension and authentication writes atomic (reject: %s)',
    async (reject) => {
      const afterCommit: (DatabaseConnection | undefined)[] = [];
      const finished = Promise.withResolvers<void>();
      let detachedLookup: Promise<DatabaseConnection | undefined> | undefined;
      const fixture = await setup({
        databaseHooks: {
          session: {
            create: {
              async before(session) {
                const transaction = await authTransactionConnection();
                assert(transaction);
                expect(transaction).not.toBe(fixture.connection);
                expect(await authTransactionConnection()).toBe(transaction);
                expect(
                  await transaction.query
                    .selectFrom('user')
                    .select('email')
                    .where('id', '=', session.userId)
                    .executeTakeFirst(),
                ).toEqual({ email: 'alice@example.com' });
                await transaction.query
                  .insertInto('signInGrant')
                  .values({ userId: session.userId })
                  .execute();
                detachedLookup = finished.promise.then(() =>
                  authTransactionConnection(),
                );
                if (reject) return false;
              },
              async after() {
                afterCommit.push(await authTransactionConnection());
              },
            },
          },
        },
      });
      const { connection } = fixture;
      await connection.builder.createCollection('signInGrant', (collection) => {
        collection.string('userId', { length: 64 }).notNull().unique();
      });

      const { response, cookie } = await fixture.signUp();
      finished.resolve();
      expect(response.status).toBe(reject ? 400 : 200);
      expect(cookie.includes('nocobase3.session_token=')).toBe(!reject);
      await expect(authTransactionConnection()).resolves.toBeUndefined();
      await expect(detachedLookup).resolves.toBeUndefined();
      expect(afterCommit).toEqual(reject ? [] : [undefined]);

      const users = await connection.query
        .selectFrom('user')
        .select('id')
        .execute();
      const userIds = users.map(({ id }) => ({ userId: id }));
      expect(users).toHaveLength(reject ? 0 : 1);
      for (const collection of ['account', 'session', 'signInGrant']) {
        expect(
          await connection.query
            .selectFrom(collection)
            .select('userId')
            .execute(),
        ).toEqual(userIds);
      }
    },
  );

  it('returns undefined outside a transaction, including ordinary sign-in', async () => {
    const seen: (DatabaseConnection | undefined)[] = [];
    const fixture = await setup({
      emailAndPassword: { enabled: true, autoSignIn: false },
      databaseHooks: {
        session: {
          create: {
            async before() {
              seen.push(await authTransactionConnection());
            },
          },
        },
      },
    });
    await expect(authTransactionConnection()).resolves.toBeUndefined();
    expect((await fixture.signUp()).response.status).toBe(200);

    const response = await fixture.router.request('/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'alice@example.com',
        password: 'correct horse battery staple',
      }),
    });
    expect(response.status).toBe(200);
    expect(seen).toEqual([undefined]);
  });

  it('isolates overlapping callbacks on independent databases', async () => {
    // Independent databases let both callbacks hold a transaction concurrently on SQLite too.
    const entered = Promise.withResolvers<void>();
    const connections: (DatabaseConnection | undefined)[] = [];
    async function run(email: string) {
      const fixture = await setup({
        databaseHooks: {
          session: {
            create: {
              async before(session) {
                const transaction = await authTransactionConnection();
                connections.push(transaction);
                if (connections.length === 2) entered.resolve();
                await entered.promise;
                assert(transaction);
                expect(await authTransactionConnection()).toBe(transaction);
                expect(
                  await transaction.query
                    .selectFrom('user')
                    .select('email')
                    .where('id', '=', session.userId)
                    .executeTakeFirst(),
                ).toEqual({ email });
              },
            },
          },
        },
      });
      return (await fixture.signUp({ email })).response.status;
    }

    const statuses = await Promise.all([
      run('first@example.com'),
      run('second@example.com'),
    ]);
    expect(statuses).toEqual([200, 200]);
    expect(connections[0]).not.toBe(connections[1]);
  });
});

describe('Auth.withTransaction', () => {
  const fixtures: Awaited<ReturnType<typeof createAuthFixture>>[] = [];

  async function setup(options: Parameters<typeof createAuthFixture>[0] = {}) {
    const fixture = await createAuthFixture(options);
    fixtures.push(fixture);
    return fixture;
  }

  afterEach(async () => {
    await Promise.all(fixtures.splice(0).map((fixture) => fixture.dispose()));
  });

  async function rows(connection: DatabaseConnection) {
    return {
      users: await connection.query
        .selectFrom('user')
        .select(['email', 'name'])
        .orderBy('email')
        .execute(),
      accounts: await connection.query
        .selectFrom('account')
        .select(['providerId', 'accountId'])
        .orderBy('accountId')
        .execute(),
    };
  }

  it('creates, links, finds and updates users and accounts on the caller’s transaction, running the hooks', async () => {
    const hooks: string[] = [];
    const hookConnections: (DatabaseConnection | undefined)[] = [];
    const fixture = await setup({
      databaseHooks: {
        user: {
          create: {
            async before(user) {
              hooks.push(`user.create.before ${user.email}`);
              hookConnections.push(await authTransactionConnection());
            },
            async after(user) {
              // After the caller's commit, outside its transaction.
              hooks.push(
                `user.create.after ${user.email} ${String(await authTransactionConnection())}`,
              );
            },
          },
          update: {
            async before(user) {
              hooks.push(`user.update.before ${String(user.name)}`);
            },
          },
        },
        account: {
          create: {
            async before(account) {
              hooks.push(`account.create.before ${account.providerId}`);
              hookConnections.push(await authTransactionConnection());
            },
          },
        },
      },
    });
    const { auth, connection } = fixture;
    const initialized: DatabaseConnection[] = [];
    fixture.auth.addUserInitializer(async (_user, transaction) => {
      initialized.push(transaction);
    });

    const userId = await connection.transaction((transaction) =>
      auth.withTransaction(transaction, async (tx) => {
        expect(tx.connection).toBe(transaction);
        expect(await authTransactionConnection()).toBe(transaction);
        const created = await tx.createUserWithAccount(
          { name: 'Ada', email: 'Ada@Example.com', username: 'Ada.L' },
          { providerId: 'directory', accountId: 'ada-1' },
        );
        assert(created);
        expect(created.user).toMatchObject({
          name: 'Ada',
          email: 'ada@example.com',
          username: 'ada.l',
          emailVerified: false,
        });
        expect(created.account).toMatchObject({
          providerId: 'directory',
          accountId: 'ada-1',
          userId: created.user.id,
        });
        const id = created.user.id;
        // Reads go through the transaction, so they see its uncommitted rows.
        expect((await tx.findUserById(id))?.email).toBe('ada@example.com');
        expect((await tx.findUserByEmail('ADA@example.com'))?.id).toBe(id);
        expect((await tx.findUserByUsername(' Ada.L '))?.id).toBe(id);
        expect(await tx.findUserByUsername('nobody')).toBeNull();
        expect(
          await tx.findAccount({ providerId: 'directory', accountId: 'ada-1' }),
        ).toMatchObject({ userId: id });
        expect(
          await tx.findAccount({
            providerId: 'directory',
            accountId: 'nobody',
          }),
        ).toBeNull();
        expect(
          await tx.linkAccount({
            providerId: 'other',
            accountId: 'ada-2',
            userId: id,
          }),
        ).toMatchObject({ providerId: 'other', userId: id });
        expect(
          (await tx.listAccounts(id)).map((account) => account.providerId),
        ).toEqual(expect.arrayContaining(['directory', 'other']));
        expect(await tx.updateUser(id, { name: 'Ada Lovelace' })).toMatchObject(
          { id, name: 'Ada Lovelace' },
        );
        expect(
          await tx.betterAuth(async (context) => {
            expect(await authTransactionConnection()).toBe(transaction);
            return context.internalAdapter.findUserById(id);
          }),
        ).toMatchObject({ name: 'Ada Lovelace' });
        return id;
      }),
    );

    expect(hooks).toEqual([
      'user.create.before ada@example.com',
      'account.create.before directory',
      'account.create.before other',
      'user.update.before Ada Lovelace',
      'user.create.after ada@example.com undefined',
    ]);
    // Every hook ran on the caller's transaction, or a savepoint of it, never on the main connection.
    expect(hookConnections).toHaveLength(3);
    for (const hookConnection of hookConnections) {
      assert(hookConnection);
      expect(hookConnection).not.toBe(connection);
    }
    expect(initialized).toHaveLength(1);
    expect(initialized[0]).not.toBe(connection);
    await expect(authTransactionConnection()).resolves.toBeUndefined();
    expect(await rows(connection)).toEqual({
      users: [{ email: 'ada@example.com', name: 'Ada Lovelace' }],
      accounts: [
        { providerId: 'directory', accountId: 'ada-1' },
        { providerId: 'other', accountId: 'ada-2' },
      ],
    });
    expect(
      await connection.query
        .selectFrom('account')
        .select('userId')
        .distinct()
        .execute(),
    ).toEqual([{ userId }]);
  });

  it('rolls every write back with the caller’s transaction, and drops the hooks that wait for its commit', async () => {
    const after: string[] = [];
    const { auth, connection } = await setup({
      databaseHooks: {
        user: {
          create: {
            async after(user) {
              after.push(user.email);
            },
          },
        },
      },
    });
    await connection.builder.createCollection('grant', (collection) => {
      collection.string('userId', { length: 64 }).notNull();
    });
    await expect(
      connection.transaction((transaction) =>
        auth.withTransaction(transaction, async (tx) => {
          const created = await tx.createUserWithAccount(
            { name: 'Ada', email: 'ada@example.com' },
            { providerId: 'directory', accountId: 'ada-1' },
          );
          assert(created);
          await tx.connection.query
            .insertInto('grant')
            .values({ userId: created.user.id })
            .execute();
          await tx.updateUser(created.user.id, { name: 'Ada Lovelace' });
          throw new Error('refused');
        }),
      ),
    ).rejects.toThrow('refused');
    expect(await rows(connection)).toEqual({ users: [], accounts: [] });
    expect(after).toEqual([]);
    expect(
      await connection.query.selectFrom('grant').select('userId').execute(),
    ).toEqual([]);
  });

  it('leaves a signed-in user’s cached session as committed: unchanged after a rollback, refreshed after a commit', async () => {
    const { auth, connection, router, signUp } = await setup();
    const { response, cookie } = await signUp();
    expect(response.status).toBe(200);
    const { id } = await connection.query
      .selectFrom('user')
      .select('id')
      .executeTakeFirstOrThrow<{ id: string }>();
    const sessionName = async () => {
      const read = await router.request('/private', {
        headers: { cookie: cookie.split(';')[0]! },
      });
      expect(read.status).toBe(200);
      return ((await read.json()) as { auth: { user: { name: string } } }).auth
        .user.name;
    };
    expect(await sessionName()).toBe('Alice');

    await expect(
      connection.transaction((transaction) =>
        auth.withTransaction(transaction, async (tx) => {
          await tx.updateUser(id, { name: 'Rejected' });
          throw new Error('refused');
        }),
      ),
    ).rejects.toThrow('refused');
    expect(
      await connection.query
        .selectFrom('user')
        .select('name')
        .where('id', '=', id)
        .executeTakeFirst(),
    ).toEqual({ name: 'Alice' });
    expect(await sessionName()).toBe('Alice');

    await connection.transaction((transaction) =>
      auth.withTransaction(transaction, async (tx) => {
        await tx.updateUser(id, { name: 'Committed' });
      }),
    );
    expect(await sessionName()).toBe('Committed');
  });

  it('keeps the session refresh of a successful update when an overlapping update is declined', async () => {
    // The declined update starts first and is declined only once the other has finished.
    const updated = Promise.withResolvers<void>();
    const { auth, connection, router, signUp } = await setup({
      databaseHooks: {
        user: {
          update: {
            async before(user) {
              if (user.name !== 'Declined') return;
              await updated.promise;
              return false;
            },
          },
        },
      },
    });
    const ada = await signUp();
    const bob = await signUp({ email: 'bob@example.com', username: 'bob' });
    const ids = Object.fromEntries(
      (
        await connection.query
          .selectFrom('user')
          .select(['id', 'email'])
          .execute()
      ).map((row) => [String(row.email), String(row.id)]),
    );
    const sessionName = async (cookie: string) =>
      (
        (await (
          await router.request('/private', {
            headers: { cookie: cookie.split(';')[0]! },
          })
        ).json()) as { auth: { user: { name: string } } }
      ).auth.user.name;
    await connection.transaction((transaction) =>
      auth.withTransaction(transaction, async (tx) => {
        const declined = tx.updateUser(ids['bob@example.com']!, {
          name: 'Declined',
        });
        expect(
          (await tx.updateUser(ids['alice@example.com']!, { name: 'Updated' }))
            ?.name,
        ).toBe('Updated');
        updated.resolve();
        expect(await declined).toBeNull();
      }),
    );
    expect(await sessionName(ada.cookie)).toBe('Updated');
    expect(await sessionName(bob.cookie)).toBe('Alice');
  });

  it('runs every after-commit hook once the transaction commits, a failing one rejecting nothing', async () => {
    const after: string[] = [];
    const { auth, connection } = await setup({
      databaseHooks: {
        user: {
          create: {
            async after(user) {
              if (user.email === 'ada@example.com')
                throw new Error('after hook failed');
              after.push(user.email);
            },
          },
        },
      },
    });
    const failures: unknown[] = [];
    const reported = (warning: Error) => failures.push(warning);
    process.on('warning', reported);
    try {
      await connection.transaction((transaction) =>
        auth.withTransaction(transaction, async (tx) => {
          for (const name of ['ada', 'bob'])
            assert(
              await tx.createUserWithAccount(
                { name, email: `${name}@example.com` },
                { providerId: 'directory', accountId: name },
              ),
            );
          expect(after).toEqual([]);
        }),
      );
      // The failure goes to the connection's transaction-callback report, not to the caller.
      await vi.waitFor(() =>
        expect(failures).toContainEqual(
          expect.objectContaining({ code: 'TRANSACTION_CALLBACK_FAILED' }),
        ),
      );
    } finally {
      process.off('warning', reported);
    }
    expect(after).toEqual(['bob@example.com']);
    expect(await rows(connection)).toMatchObject({
      users: [{ email: 'ada@example.com' }, { email: 'bob@example.com' }],
    });
  });

  it('creates neither the user nor its account when an account hook declines the link', async () => {
    const fixture = await setup({
      databaseHooks: {
        account: {
          create: {
            async before(account) {
              if (account.providerId === 'declined') return false;
            },
          },
        },
      },
    });
    const { auth, connection } = fixture;
    await connection.transaction((transaction) =>
      auth.withTransaction(transaction, async (tx) => {
        const kept = await tx.createUserWithAccount(
          { name: 'Ada', email: 'ada@example.com' },
          { providerId: 'directory', accountId: 'ada-1' },
        );
        assert(kept);
        expect(
          await tx.createUserWithAccount(
            { name: 'Bob', email: 'bob@example.com' },
            { providerId: 'declined', accountId: 'bob-1' },
          ),
        ).toBeNull();
        expect(await tx.findUserByEmail('bob@example.com')).toBeNull();
        expect(
          await tx.linkAccount({
            providerId: 'declined',
            accountId: 'ada-2',
            userId: kept.user.id,
          }),
        ).toBeNull();
      }),
    );
    expect(await rows(connection)).toEqual({
      users: [{ email: 'ada@example.com', name: 'Ada' }],
      accounts: [{ providerId: 'directory', accountId: 'ada-1' }],
    });
  });

  it('answers null when a user hook declines a profile change, and propagates a refused or failing creation', async () => {
    const fixture = await setup({
      databaseHooks: {
        user: {
          create: {
            async before(user) {
              if (user.email === 'refused@example.com') return false;
              if (user.email === 'failing@example.com')
                throw new Error('hook failed');
            },
          },
          update: {
            async before(user) {
              if (user.name === 'Declined') return false;
            },
          },
        },
      },
    });
    const { auth, connection } = fixture;
    await connection.transaction((transaction) =>
      auth.withTransaction(transaction, async (tx) => {
        const created = await tx.createUserWithAccount(
          { name: 'Ada', email: 'ada@example.com' },
          { providerId: 'directory', accountId: 'ada-1' },
        );
        assert(created);
        expect(
          await tx.updateUser(created.user.id, { name: 'Declined' }),
        ).toBeNull();
        expect((await tx.findUserById(created.user.id))?.name).toBe('Ada');
        await expect(
          tx.createUserWithAccount(
            { name: 'Refused', email: 'refused@example.com' },
            { providerId: 'directory', accountId: 'refused-1' },
          ),
        ).rejects.toThrow();
        await expect(
          tx.createUserWithAccount(
            { name: 'Failing', email: 'failing@example.com' },
            { providerId: 'directory', accountId: 'failing-1' },
          ),
        ).rejects.toThrow('hook failed');
      }),
    );
    expect(await rows(connection)).toEqual({
      users: [{ email: 'ada@example.com', name: 'Ada' }],
      accounts: [{ providerId: 'directory', accountId: 'ada-1' }],
    });
  });

  it('writes only the profile fields, whatever else the object passed holds', async () => {
    const { auth, connection } = await setup();
    // Typed as the profile, carrying more at runtime.
    const newUser: NewAuthUser = Object.assign(
      { name: 'Ada', email: 'ada@example.com' },
      { kind: 'service', disabledAt: new Date(), id: 'chosen-id' },
    );
    const changes: AuthUserChanges = Object.assign(
      { name: 'Ada Lovelace' },
      { kind: 'service', disabledAt: new Date(), deletedBy: 'someone' },
    );
    await connection.transaction((transaction) =>
      auth.withTransaction(transaction, async (tx) => {
        const created = await tx.createUserWithAccount(newUser, {
          providerId: 'directory',
          accountId: 'ada-1',
        });
        assert(created);
        expect(created.user.id).not.toBe('chosen-id');
        await tx.updateUser(created.user.id, changes);
      }),
    );
    expect(
      await connection.query
        .selectFrom('user')
        .select(['name', 'kind', 'disabledAt', 'deletedBy'])
        .execute(),
    ).toEqual([
      {
        name: 'Ada Lovelace',
        kind: 'person',
        disabledAt: null,
        deletedBy: null,
      },
    ]);
  });

  it('refuses a connection that is not a transaction', async () => {
    const { auth, connection } = await setup();
    let ran = false;
    await expect(
      auth.withTransaction(connection, async () => {
        ran = true;
      }),
    ).rejects.toThrow(TypeError);
    expect(ran).toBe(false);
  });

  it('holds a second transaction locking the same user until the first ends', async () => {
    const { auth, connection, signUp } = await setup();
    expect((await signUp()).response.status).toBe(200);
    const { id } = await connection.query
      .selectFrom('user')
      .select('id')
      .executeTakeFirstOrThrow<{ id: string }>();
    // SQLite runs one transaction at a time, so there the second only starts once the first has ended; the server
    // dialects run both at once on separate connections, so there only the row lock makes the second wait.
    const serialized = connection.dialect === 'sqlite';
    const events: string[] = [];
    const firstLocked = Promise.withResolvers<void>();
    const secondReady = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    const pause = () => new Promise((resolve) => setTimeout(resolve, 300));
    let first: Promise<void> | undefined;
    let second: Promise<void> | undefined;
    try {
      first = connection.transaction((transaction) =>
        auth.withTransaction(transaction, async (tx) => {
          await tx.lockUser(id);
          events.push('first locked');
          firstLocked.resolve();
          await release.promise;
          await tx.updateUser(id, { name: 'First' });
          events.push('first done');
        }),
      );
      // A first transaction that fails before its lock ends the wait instead of leaving it open.
      await Promise.race([firstLocked.promise, first]);
      second = connection.transaction((transaction) =>
        auth.withTransaction(transaction, async (tx) => {
          // An ordinary read first: on a server dialect it proves the transaction has a connection of its own.
          expect(await tx.findUserById(id)).not.toBeNull();
          events.push('second ready');
          secondReady.resolve();
          await tx.lockUser(id);
          events.push('second locked');
          // Under the lock, the second transaction reads what the first committed.
          expect((await tx.findUserById(id))?.name).toBe('First');
        }),
      );
      if (!serialized) await Promise.race([secondReady.promise, second]);
      // Ready and only waiting on the row lock: any time it then takes the lock would show here.
      await pause();
      expect(events).toEqual(
        serialized ? ['first locked'] : ['first locked', 'second ready'],
      );
      release.resolve();
      await Promise.all([first, second]);
      expect(events).toEqual(
        serialized
          ? ['first locked', 'first done', 'second ready', 'second locked']
          : ['first locked', 'second ready', 'first done', 'second locked'],
      );
    } finally {
      release.resolve();
      await Promise.allSettled([first, second]);
    }
  });
});
