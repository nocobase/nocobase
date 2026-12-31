// @vitest-environment node

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Auth } from '@nocobase/app-plugin-authentication/server';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { createMigrator } from '@nocobase/db';
import {
  createAuthEndpoint,
  sensitiveSessionMiddleware,
} from 'better-auth/api';
import { bearer } from 'better-auth/plugins';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { apiKey } from '../server/api-keys.js';

const require = createRequire(import.meta.url);
const BASE_URL = 'http://localhost/api/auth';
const PASSWORD = 'password-at-least-8';

/** Stands in for `passkey()` of `@nocobase/app-plugin-auth-passkey`, whose package this plugin does not install. */
const passkeyProbe = {
  id: 'passkey',
  endpoints: {
    verifyRegistration: createAuthEndpoint(
      '/passkey/verify-registration',
      { method: 'POST', use: [sensitiveSessionMiddleware] },
      (context) => Promise.resolve(context.json({ added: true })),
    ),
  },
};

describe('unscoped API key endpoint reachability', () => {
  let testDatabase: TestDatabase;
  let auth: Auth;
  let sequence = 0;
  let ownerId: string;
  let cookie: string;
  let key: string;
  let keyId: string;

  const request = (
    endpoint: string,
    method: string,
    headers: Record<string, string>,
    body?: unknown,
  ) =>
    auth.handler(
      new Request(`${BASE_URL}${endpoint}`, {
        method,
        headers: {
          ...headers,
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );

  // No cookie, bearer token or Origin accompanies any request made with a key.
  const withKey = (endpoint: string, method = 'GET', body?: unknown) =>
    request(endpoint, method, { 'x-api-key': key }, body);

  beforeAll(async () => {
    testDatabase = await createTestDatabase();
    for (const [packageName, directory] of [
      [
        '@nocobase/app-plugin-authentication',
        path.join(
          path.dirname(
            require.resolve('@nocobase/app-plugin-authentication/package.json'),
          ),
          'database/migrations',
        ),
      ],
      [
        '@nocobase/app-plugin-api-keys',
        fileURLToPath(new URL('../database/migrations', import.meta.url)),
      ],
    ] as const) {
      await createMigrator({
        database: testDatabase.database,
        packageName,
        directory,
      }).latest();
    }
    auth = new Auth({
      connection: testDatabase.database.connection(),
      baseURL: BASE_URL,
      secret: 'development-secret-at-least-32-characters',
      // Both application templates enable `bearer()` for CLI device sign-in; keep the
      // same plugin set so the suite pins what a key reaches in a default App.
      plugins: [
        apiKey([
          {
            configId: 'integration',
            apiKeyHeaders: 'x-integration-key',
            enableSessionForAPIKeys: false,
          },
          { configId: 'default' },
        ]),
        bearer(),
        passkeyProbe,
      ],
      emailAndPassword: { enabled: true, autoSignIn: true },
      session: { storeSessionInDatabase: true },
      user: {
        deleteUser: { enabled: true },
        changeEmail: { enabled: true, updateEmailWithoutVerification: true },
      },
    });
  });

  async function createOwner() {
    // Each case owns its user, session and key, including destructive endpoints.
    const signUp = await request(
      '/sign-up/email',
      'POST',
      {},
      {
        name: 'Owner',
        email: `owner-${++sequence}@example.com`,
        password: PASSWORD,
      },
    );
    expect(signUp.status).toBe(200);
    ownerId = ((await signUp.json()) as { user: { id: string } }).user.id;
    cookie = signUp.headers
      .getSetCookie()
      .map((header) => header.split(';')[0])
      .join('; ');
    expect(cookie).not.toBe('');

    const created = await request(
      '/api-key/create',
      'POST',
      { cookie },
      {
        name: 'unscoped',
      },
    );
    expect(created.status).toBe(200);
    const issued = (await created.json()) as { id: string; key: string };
    key = issued.key;
    keyId = issued.id;
    expect(key).toEqual(expect.any(String));
    expect(keyId).toEqual(expect.any(String));
    await expect(
      auth.getSession(new Headers({ 'x-api-key': key })),
    ).resolves.toMatchObject({ user: { id: ownerId } });
  }

  beforeEach(createOwner);

  afterAll(async () => {
    await testDatabase.destroy();
  });

  it('adds no passkey, which would outlive the key', async () => {
    const response = await withKey('/passkey/verify-registration', 'POST', {});
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: 'API_KEY_SESSION_FORBIDDEN',
    });
    expect(
      (
        await request(
          '/passkey/verify-registration',
          'POST',
          { cookie, origin: 'http://localhost' },
          {},
        )
      ).status,
    ).toBe(200);
  });

  it.each([
    ['POST', '/api-key/create'],
    ['GET', '/api-key/list'],
    ['GET', '/api-key/get'],
    ['POST', '/api-key/update'],
    ['POST', '/api-key/delete'],
  ])(
    'refuses %s %s with the plugin’s sign-in-only guard',
    async (method, endpoint) => {
      const body =
        endpoint === '/api-key/create'
          ? { name: 'successor' }
          : { keyId, name: 'renamed' };
      const response = await withKey(
        endpoint === '/api-key/get' ? `${endpoint}?id=${keyId}` : endpoint,
        method,
        method === 'GET' ? undefined : body,
      );
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({
        code: 'API_KEY_SESSION_FORBIDDEN',
      });
      // A refused management request neither revokes the key nor its sign-in.
      await expect(
        auth.getSession(new Headers({ 'x-api-key': key })),
      ).resolves.toMatchObject({ user: { id: ownerId } });
      const listed = await request('/api-key/list', 'GET', { cookie });
      expect(listed.status).toBe(200);
      expect(await listed.json()).toMatchObject({
        apiKeys: [expect.objectContaining({ id: keyId, name: 'unscoped' })],
      });
    },
  );

  it('checks the session key even when an earlier header is present', async () => {
    const headers = { 'x-integration-key': 'unused', 'x-api-key': key };
    expect((await request('/get-session', 'GET', headers)).status).toBe(200);
    expect((await request('/list-sessions', 'GET', headers)).status).toBe(403);
  });

  it('only answers get-session for an unscoped key', async () => {
    expect((await withKey('/get-session')).status).toBe(200);
    expect((await withKey('/list-sessions')).status).toBe(403);
    expect(
      (await withKey('/update-user', 'POST', { name: 'Renamed' })).status,
    ).toBe(403);
    expect((await withKey('/sign-out', 'POST', {})).status).toBe(403);
  });

  it('refuses password changes before validating the form', async () => {
    const response = await withKey('/change-password', 'POST', {
      newPassword: 'new-password-at-least-8',
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: 'SCOPED_KEY_FORBIDDEN',
    });
  });
});
