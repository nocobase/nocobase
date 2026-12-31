// @vitest-environment node

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Auth, type AuthEnv } from '@nocobase/app-plugin-authentication/server';
import { createMigrator, type DatabaseManager } from '@nocobase/db';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { APIError } from 'better-auth/api';
import { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { notificationServiceToken } from '@nocobase/notification';
import { createTestNotificationRuntime } from '@nocobase/notification/testing';
import { ServiceContainer } from '@nocobase/service-provider';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { ApiKeysProvider } from '../server/providers/index.js';
import { scopedApiKeysToken, idleApiKeysToken } from '../server/tokens.js';
import { apiKey } from '../server/api-keys.js';

const require = createRequire(import.meta.url);
const BASE_URL = 'http://localhost/api/auth';
const OWNER = {
  name: 'Ada',
  email: 'ada@example.com',
  password: 'password-at-least-8',
};

function authenticationMigrations(): string {
  return path.join(
    path.dirname(
      require.resolve('@nocobase/app-plugin-authentication/package.json'),
    ),
    'database/migrations',
  );
}

describe('API keys', () => {
  let testDatabase: TestDatabase;
  let database: DatabaseManager;
  let auth: Auth;
  let cookie = '';

  const call = (
    path: string,
    init: { headers?: Record<string, string>; body?: unknown } = {},
  ): Promise<Response> =>
    auth.handler(
      new Request(`${BASE_URL}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...init.headers },
        body: JSON.stringify(init.body ?? {}),
      }),
    );

  beforeAll(async () => {
    testDatabase = await createTestDatabase();
    database = testDatabase.database;
    for (const [packageName, directory] of [
      ['@nocobase/app-plugin-authentication', authenticationMigrations()],
      [
        '@nocobase/app-plugin-api-keys',
        fileURLToPath(new URL('../database/migrations', import.meta.url)),
      ],
    ] as const) {
      await createMigrator({ database, packageName, directory }).latest();
    }

    auth = new Auth({
      connection: database.connection(),
      baseURL: BASE_URL,
      secret: 'development-secret-at-least-32-characters',
      appName: 'NocoBase3',
      plugins: [apiKey()],
      emailAndPassword: { enabled: true, autoSignIn: true },
      session: { storeSessionInDatabase: true },
    });

    const signUp = await call('/sign-up/email', { body: OWNER });
    if (signUp.status !== 200) {
      throw new Error(`Sign-up failed: ${await signUp.text()}`);
    }
    cookie = signUp.headers
      .getSetCookie()
      .map((header) => header.split(';')[0])
      .join('; ');
    if (!cookie) throw new Error('Sign-up set no session cookie.');
  });

  afterAll(async () => {
    await testDatabase.destroy();
  });

  it('runs the daily idle sweep without the Scheduler plugin', async () => {
    const { service, cleanup } = createTestJobExecutorService();
    const result = { reminded: 1, disabled: 2, expiring: 3, notices: 4 };
    const services = new Map<unknown, unknown>([
      [jobExecutorServiceToken, service],
      [databaseManagerToken, database],
      [authenticationToken, auth],
      [scopedApiKeysToken, {}],
      [idleApiKeysToken, { sweep: async () => result }],
    ]);
    const provider = new ApiKeysProvider({
      container: {
        has: (token: unknown) => services.has(token),
        resolve: (token: unknown) => services.get(token),
      },
    } as unknown as AppPluginApplication);
    try {
      await provider.boot();
      const executor = service.findScheduleExecutor(
        '@nocobase/app-plugin-api-keys',
      )!;
      await provider.start();
      expect(await executor.getJob('idle')).toMatchObject({
        options: { cron: '0 3 * * *', tz: 'UTC' },
      });
      const completed = new Promise((resolve, reject) => {
        executor.subscribe(async (event) => {
          if (event.name === 'ScheduleEnd') resolve(event.result);
          if (event.name === 'ScheduleError') reject(event.error);
        });
      });
      await executor.triggerNow('idle');
      await expect(completed).resolves.toEqual(result);
    } finally {
      await provider.shutdown();
      await cleanup();
    }
  });

  it('skips delivery without a notification host', async () => {
    await issueKey('offline');
    await database
      .connection()
      .query.updateTable('apikey')
      .set({ metadata: JSON.stringify({ idleDisableDays: 30 }) })
      .where('name', '=', 'offline')
      .execute();
    const container = new ServiceContainer();
    container.instance(authenticationToken, auth);
    container.instance(databaseManagerToken, database);
    const provider = new ApiKeysProvider({
      container,
      config: { get: () => undefined },
    } as unknown as AppPluginApplication);
    provider.register();
    await provider.boot();
    try {
      expect(
        await container
          .resolve(idleApiKeysToken)
          .sweep(new Date(Date.now() + 25 * 86400000)),
      ).toMatchObject({ reminded: 1 });
    } finally {
      await provider.shutdown();
    }
  });

  it('reminds each person of an idle key in the language they chose', async () => {
    await issueKey('idle');
    const db = database.connection();
    await db.query
      .updateTable('apikey')
      .set({ metadata: JSON.stringify({ idleDisableDays: 30 }) })
      .where('name', '=', 'idle')
      .execute();
    const owner = await db
      .repository('user')
      .findOne({ filter: { email: OWNER.email } });
    const runtime = createTestNotificationRuntime({
      preset: 'default',
      users: { [String(owner!.id)]: { locale: 'ja-JP' } },
    });
    const container = new ServiceContainer();
    container.instance(authenticationToken, auth);
    container.instance(databaseManagerToken, database);
    container.instance(notificationServiceToken, runtime);
    const provider = new ApiKeysProvider({
      container,
      config: { get: () => undefined },
    } as unknown as AppPluginApplication);
    provider.register();
    await provider.boot();
    for (const id of ['apiKeys.idle', 'apiKeys.expiring'])
      expect(runtime.templates.kind(id)?.policies).toEqual([
        { type: 'in-app', policy: 'required', adjustable: false },
      ]);
    for (const id of ['apiKeys.idle', 'apiKeys.expiring']) {
      const view = runtime.templates.get(id)!;
      for (const label of [
        view.category,
        view.name,
        view.trigger,
        view.recipients,
        view.businessRule,
        view.languagePolicy,
        ...view.variables.map((v) => v.description),
      ])
        expect(label).toMatchObject({
          ns: '@nocobase/app-plugin-api-keys',
          key: expect.any(String),
          defaultValue: expect.any(String),
        });
    }
    await container
      .resolve(idleApiKeysToken)
      .sweep(new Date(Date.now() + 25 * 86400000));
    expect(runtime.sent).toHaveLength(1);
    const { title, body } = runtime.sent[0]!.content;
    await provider.shutdown();
    expect(title).toBe('API キー「idle」はまもなく無効になります');
    // The date is written the way the language writes it, not as the ISO day.
    expect(body).toMatch(/「idle」.*\d{4}年\d{1,2}月\d{1,2}日/u);
  });

  async function issueKey(name: string): Promise<string> {
    const response = await call('/api-key/create', {
      headers: { cookie },
      body: { name },
    });
    expect(response.status).toBe(200);
    const created = (await response.json()) as { key: string };
    expect(created.key).toEqual(expect.any(String));
    return created.key;
  }

  it('resolves a key to a session for the user who owns it', async () => {
    const key = await issueKey('integration');

    const session = await auth.getSession(new Headers({ 'x-api-key': key }));

    expect(session?.user.email).toBe(OWNER.email);
  });

  it('stops honouring a key once it is revoked', async () => {
    const key = await issueKey('revoked');
    const listed = await auth.handler(
      new Request(`${BASE_URL}/api-key/list`, { headers: { cookie } }),
    );
    const listing = (await listed.json()) as {
      apiKeys: readonly { id: string; name: string | null; key?: string }[];
    };
    const target = listing.apiKeys.find((entry) => entry.name === 'revoked');

    expect(target).toBeDefined();
    expect(target).not.toHaveProperty('key');

    const revoked = await call('/api-key/delete', {
      headers: { cookie },
      body: { keyId: target!.id },
    });
    expect(revoked.status).toBe(200);

    await expect(
      auth.getSession(new Headers({ 'x-api-key': key })),
    ).rejects.toBeInstanceOf(APIError);

    // A guarded route tells the caller why, in Better Auth's own words.
    const router = new Hono<AuthEnv>();
    router.get('/orders', auth.required(), (context) =>
      context.json({ ok: true }),
    );
    const response = await router.request('/orders', {
      headers: { 'x-api-key': key },
    });
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      error: {
        status: 'UNAUTHENTICATED',
        reason: expect.stringMatching(/^(INVALID_API_KEY|KEY_NOT_FOUND)$/),
      },
    });
  });

  it('reports an unknown key as Better Auth does', async () => {
    await expect(
      auth.getSession(
        new Headers({ 'x-api-key': 'not-a-key-that-was-issued' }),
      ),
    ).rejects.toBeInstanceOf(APIError);
  });

  it('does not cap a key at the Better Auth default of ten requests a day', async () => {
    const key = await issueKey('unthrottled');
    const headers = new Headers({ 'x-api-key': key });

    for (let attempt = 0; attempt < 12; attempt += 1) {
      await expect(auth.getSession(headers)).resolves.not.toBeNull();
    }
  });

  it.each(['disabledAt', 'deletedAt'] as const)(
    'refuses the keys of an account whose %s is set on Better Auth’s own endpoints',
    async (field) => {
      const owner = { ...OWNER, email: `${field.toLowerCase()}@example.com` };
      const signUp = await call('/sign-up/email', { body: owner });
      const ownerCookie = signUp.headers
        .getSetCookie()
        .map((header) => header.split(';')[0])
        .join('; ');
      const { user } = (await signUp.json()) as { user: { id: string } };
      const created = await call('/api-key/create', {
        headers: { cookie: ownerCookie },
        body: { name: field },
      });
      const { key } = (await created.json()) as { key: string };
      const headers = { 'x-api-key': key };
      const active = await auth.handler(
        new Request(`${BASE_URL}/get-session`, { headers }),
      );
      expect(active.status).toBe(200);
      expect(await active.json()).toMatchObject({ user: { id: user.id } });

      await database
        .connection()
        .query.updateTable('user')
        .set({ [field]: new Date() })
        .where('id', '=', user.id)
        .execute();

      for (const [path, body] of [
        ['/update-user', { name: 'After' }],
        [
          '/change-password',
          { currentPassword: owner.password, newPassword: 'another-password' },
        ],
      ] as const) {
        const response = await call(path, { headers, body });
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({
          code: 'SCOPED_KEY_FORBIDDEN',
        });
      }
      const session = await auth.handler(
        new Request(`${BASE_URL}/get-session`, { headers }),
      );
      expect(session.status).toBe(401);
      await expect(
        auth.getSession(new Headers(headers)),
      ).rejects.toBeInstanceOf(APIError);
    },
  );
});
