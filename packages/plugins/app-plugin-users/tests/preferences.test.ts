import {
  authenticationToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import {
  authenticationMigrations,
  usersMigrations,
} from './fixtures/migrations.js';
import type { DatabaseManager } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import type { Knex } from 'knex';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { I18nRuntime } from '@nocobase/i18n';
import { resolveUserLocale } from '../server/preferences/locale.js';
import createUserPreferences from '../database/migrations/202610020201_create_user_preferences.js';
import {
  createUserPreferencesService,
  MAX_USER_PREFERENCE_BYTES,
  type UserPreferencesService,
} from '../server/preferences/service.js';
import { createPluginRouter } from './helpers/plugin-router.js';
import {
  userManagementServiceToken,
  userPreferencesServiceToken,
} from '../server/tokens.js';

describe('the userPreferences migration', () => {
  let testDatabase: TestDatabase;
  let database: DatabaseManager;

  beforeEach(async () => {
    testDatabase = await createTestDatabase();
    database = testDatabase.database;
  });

  afterEach(async () => {
    await testDatabase.destroy();
  });

  it('creates the table with one row per person and key, and drops it again', async () => {
    const connection = database.connection();
    const context = {
      builder: connection.builder,
      query: connection.query,
      connection,
    } as unknown as Parameters<typeof createUserPreferences.up>[0];
    await createUserPreferences.up(context);
    const client = await connection.client<Knex>();

    for (const column of [
      'id',
      'user_id',
      'key',
      'value',
      'created_at',
      'updated_at',
    ])
      await expect(
        client.schema.hasColumn('user_preferences', column),
      ).resolves.toBe(true);
    const now = new Date();
    const row = {
      user_id: 'ann',
      key: 'theme.mode',
      value: '"dark"',
      created_at: now,
      updated_at: now,
    };
    await client('user_preferences').insert({ id: 'p1', ...row });
    await expect(
      client('user_preferences').insert({ id: 'p2', ...row }),
    ).rejects.toThrow();

    await createUserPreferences.down(context);
    await expect(client.schema.hasTable('user_preferences')).resolves.toBe(
      false,
    );
  });
});

describe('user preferences', () => {
  let testDatabase: TestDatabase;
  let database: DatabaseManager;
  let service: UserPreferencesService;

  beforeEach(async () => {
    testDatabase = await createTestDatabase({
      template: true,
      migrations: [authenticationMigrations, usersMigrations],
    });
    database = testDatabase.database;
    const now = new Date();
    await database
      .connection()
      .query.insertInto('user')
      .values(
        ['ann', 'bob'].map((id) => ({
          id,
          name: id,
          email: id + '@example.test',
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        })),
      )
      .execute();
    service = createUserPreferencesService({ database });
  });

  afterEach(async () => {
    await testDatabase.destroy();
  });

  it('serializes concurrent first writes and checks the combined quota under the same lock', async () => {
    await Promise.all(
      Array.from({ length: 6 }, (_, i) => service.set('ann', 'mode', i)),
    );
    expect(Object.keys(await service.list('ann'))).toEqual(['mode']);
    const values = Object.fromEntries(
      Array.from({ length: 198 }, (_, i) => ['value' + i, i]),
    );
    await service.setMany('ann', values);
    const writes = await Promise.allSettled([
      service.set('ann', 'a', 1),
      service.setMany('ann', { b: 2 }),
    ]);
    expect(
      writes.filter((result) => result.status === 'rejected'),
    ).toMatchObject([{ reason: { code: 'TOO_MANY_PREFERENCES' } }]);
    expect(Object.keys(await service.list('ann'))).toHaveLength(200);
    await expect(
      service.setMany('ann', { ...values, a: 1, b: 2, c: 3 }),
    ).rejects.toMatchObject({ code: 'TOO_MANY_PREFERENCES' });
    await service.setMany('ann', { value1: 42, value2: 43 });
    expect(await service.list('ann')).toMatchObject({ value1: 42, value2: 43 });
  });
  it('reads a preference through the caller transaction without acquiring a second connection', async () => {
    await database.transaction(async (connection) => {
      const now = new Date();
      await connection.query
        .insertInto('userPreferences')
        .values({
          id: 'transaction-locale',
          userId: 'ann',
          key: 'i18n.locale',
          value: '"zh-CN"',
          createdAt: now,
          updatedAt: now,
        })
        .execute();
      await expect(service.get('ann', 'i18n.locale', connection)).resolves.toBe(
        'zh-CN',
      );
    });
  });

  it('reads one key for many people at once, leaving out who has none', async () => {
    await service.set('ann', 'i18n.locale', 'en-US');
    await service.set('bob', 'i18n.locale', 'zh-CN');
    await service.set('bob', 'theme', 'dark');
    const found = await service.getForUsers(
      ['ann', 'bob', 'cid', 'ann'],
      'i18n.locale',
    );
    expect(Object.fromEntries(found)).toEqual({ ann: 'en-US', bob: 'zh-CN' });
  });

  it('tells notify() the language each person chose', async () => {
    const { ServiceContainer } = await import('@nocobase/service-provider');
    const { notificationLocaleResolverToken } =
      await import('@nocobase/notification');
    const { registerNotificationUserLocales } =
      await import('../server/preferences/notification-locales.js');
    await service.set('ann', 'i18n.locale', 'en-US');
    await service.set('bob', 'i18n.locale', 42);
    const container = new ServiceContainer();
    await expect(
      registerNotificationUserLocales({ container } as never, () => service),
    ).resolves.toBe(true);
    const resolver = container.resolve(notificationLocaleResolverToken);
    expect(
      Object.fromEntries(await resolver.resolve(['ann', 'bob', 'cid'])),
    ).toEqual({ ann: 'en-US' });
    await service.set('bob', 'i18n.locale', 'zh-CN');
    const found = await resolver.resolve(['ann', 'bob']);
    expect(Object.fromEntries(found)).toEqual({ ann: 'en-US', bob: 'zh-CN' });
    const { createTestNotificationRuntime } =
      await import('@nocobase/notification/testing');
    const runtime = createTestNotificationRuntime({
      preset: 'default',
      users: { ann: {}, bob: {} },
      userLocales: Object.fromEntries(found),
    });
    try {
      runtime.templates.register({
        id: 'users.example',
        contributor: 'users',
        category: 'Accounts',
        name: 'Example',
        trigger: 'Test',
        recipients: 'Members',
        businessRule: 'Once',
        languagePolicy: 'User',
        variables: [],
        channels: { 'in-app': 'on' },
        defaults: {
          'en-US': { title: 'Hello', body: 'Example' },
          'zh-CN': { title: '你好', body: '示例' },
        },
        sample: {},
      });
      await runtime.send({
        template: 'users.example',
        to: { users: ['ann', 'bob'] },
      });
      expect(runtime.sent.map(({ title }) => title).sort()).toEqual([
        'Hello',
        '你好',
      ]);
    } finally {
      await runtime.close();
    }
  });

  it('resolves durable recipient languages through a fresh service, validating types and supported tags', async () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'zh-CN',
      locales: ['en-US', 'zh-CN'],
    });
    await runtime.init();
    await service.set('ann', 'i18n.locale', 'en-US');
    const fresh = createUserPreferencesService({ database });
    await expect(resolveUserLocale(fresh, runtime, 'ann')).resolves.toBe(
      'en-US',
    );
    await expect(resolveUserLocale(fresh, runtime, 'bob')).resolves.toBe(
      'zh-CN',
    );
    for (const invalid of [null, 42, {}, ['en-US'], 'xx-invalid', 'en']) {
      await service.set('ann', 'i18n.locale', invalid);
      await expect(resolveUserLocale(fresh, runtime, 'ann')).resolves.toBe(
        'zh-CN',
      );
    }
    await expect(
      resolveUserLocale(
        fresh,
        { getLocales: () => [], getDefaultLocale: () => 'bad' },
        'ann',
      ),
    ).resolves.toBe('en-US');
  });

  it('keeps each person’s values on the server, by key', async () => {
    await service.set('ann', 'theme.mode', 'dark');
    await service.set('ann', 'inbox.chime', false);
    await service.set('bob', 'theme.mode', 'light');
    await service.set('ann', 'theme.mode', 'system');

    await expect(service.list('ann')).resolves.toEqual({
      'inbox.chime': false,
      'theme.mode': 'system',
    });
    await expect(service.get('bob', 'theme.mode')).resolves.toBe('light');
    // A second service on the same database sees the same values: nothing is held in memory.
    await expect(
      createUserPreferencesService({ database }).list('ann'),
    ).resolves.toMatchObject({ 'theme.mode': 'system' });

    await service.setMany('ann', { locale: 'zh-CN', 'theme.preset': 'blue' });
    await service.remove('ann', 'inbox.chime');
    await expect(service.list('ann')).resolves.toEqual({
      locale: 'zh-CN',
      'theme.mode': 'system',
      'theme.preset': 'blue',
    });
  });

  it('refuses a bad key or a value that is not small JSON', async () => {
    await expect(service.set('ann', 'Theme', 'x')).rejects.toMatchObject({
      code: 'INVALID_PREFERENCE_KEY',
    });
    await expect(
      service.set('ann', 'notes', 'x'.repeat(MAX_USER_PREFERENCE_BYTES)),
    ).rejects.toMatchObject({ code: 'INVALID_PREFERENCE_VALUE' });
    await expect(service.set('ann', 'notes', undefined)).rejects.toMatchObject({
      code: 'INVALID_PREFERENCE_VALUE',
    });
    await expect(
      service.setMany('ann', { good: 1, 'Bad Key': 2 }),
    ).rejects.toMatchObject({ code: 'INVALID_PREFERENCE_KEY' });
    await expect(service.list('ann')).resolves.toEqual({});
  });

  it('serves only the signed-in person’s own preferences over HTTP', async () => {
    let signedIn: string | null = 'ann';
    const container = new ServiceContainer();
    container.instance(authenticationToken, {
      optional: () => async (_context, next) => {
        await next();
      },
      required: () => async (context, next) => {
        if (!signedIn) return context.json({ code: 'UNAUTHORIZED' }, 401);
        context.set('auth', {
          user: { id: signedIn },
          session: { token: 'session-token' },
        } as never);
        await next();
      },
    } as Auth);
    container.instance(authorizationToken, {
      guard: () => async (_context, next) => next(),
      middleware: () => async (_context: unknown, next: () => Promise<void>) =>
        next(),
    } as never);
    container.instance(userManagementServiceToken, {} as never);
    container.instance(userPreferencesServiceToken, service);
    const router = await createPluginRouter({
      appName: 'test',
      publicBasePath: '',
      config: {} as AppPluginApplication['config'],
      paths: {} as AppPluginApplication['paths'],
      router: {} as AppPluginApplication['router'],
      container,
    });
    const send = (
      method: string,
      path: string,
      body?: unknown,
      headers: Record<string, string> = {},
    ) =>
      router.request(`/users/me/preferences${path}`, {
        method,
        headers: { 'content-type': 'application/json', ...headers },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });

    // A session whose token is what a header carries came from an API key, whichever header the application reads.
    const asKey = await send('GET', '', undefined, {
      'x-custom-key': 'session-token',
    });
    expect(asKey.status).toBe(403);
    expect(await asKey.json()).toMatchObject({
      error: { reason: 'API_KEY_SESSION_FORBIDDEN' },
    });

    expect((await send('PUT', '/theme.mode', { value: 'dark' })).status).toBe(
      200,
    );
    expect(
      (
        await send('PATCH', '', {
          'i18n.locale': 'zh-CN',
          'inbox.chime': false,
        })
      ).status,
    ).toBe(200);
    expect(await (await send('GET', '')).json()).toEqual({
      data: {
        'inbox.chime': false,
        'i18n.locale': 'zh-CN',
        'theme.mode': 'dark',
      },
    });
    expect(
      (
        await send(
          'PATCH',
          '',
          Object.fromEntries(
            Array.from({ length: 201 }, (_, i) => ['key' + i, i]),
          ),
        )
      ).status,
    ).toBe(400);
    expect((await send('PUT', '/Bad', { value: 1 })).status).toBe(400);
    expect((await send('PUT', '/theme.mode', {})).status).toBe(400);

    signedIn = 'bob';
    const stale = await send('PUT', '/i18n.locale', {
      value: 'en-US',
      expectedUserId: 'ann',
    });
    expect(stale.status).toBe(409);
    expect((await send('GET', '?expectedUserId=ann')).status).toBe(409);
    await expect(stale.json()).resolves.toMatchObject({
      error: { reason: 'USER_PREFERENCE_IDENTITY_CHANGED' },
    });
    expect(await (await send('GET', '')).json()).toEqual({ data: {} });
    signedIn = 'ann';
    expect((await send('DELETE', '/i18n.locale')).status).toBe(204);
    await expect(service.list('ann')).resolves.toEqual({
      'inbox.chime': false,
      'theme.mode': 'dark',
    });

    signedIn = null;
    expect((await send('GET', '')).status).toBe(401);
  });
});
