// @vitest-environment node

import type { BetterAuthPlugin } from 'better-auth';
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
  sessionMiddleware,
} from 'better-auth/api';
import { z } from 'zod';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../auth.js';
import { createAuthFixture, testSecret } from './support.js';

/** A credential plugin shaped like Better Auth's API key plugin: the `x-test-key` header names the user it acts for. */
const keyCredential: BetterAuthPlugin = {
  id: 'test-key',
  hooks: {
    before: [
      {
        matcher: (ctx) => Boolean(ctx.headers?.get('x-test-key')),
        handler: createAuthMiddleware(async (ctx) => {
          const userId = ctx.headers!.get('x-test-key')!;
          const user = await ctx.context.internalAdapter.findUserById(userId);
          if (!user)
            throw APIError.from('UNAUTHORIZED', {
              code: 'INVALID_KEY',
              message: 'Invalid key.',
            });
          const now = new Date();
          const session = {
            user,
            session: {
              id: 'key',
              token: 'key',
              userId,
              createdAt: now,
              updatedAt: now,
              expiresAt: new Date(now.getTime() + 60_000),
              ipAddress: null,
              userAgent: null,
            },
          };
          ctx.context.session = session;
          // Like the API key plugin, `/get-session` is answered here, before any later hook.
          if (ctx.path === '/get-session') return session;
          return { context: ctx };
        }),
      },
    ],
  },
};

const cookiesOf = (response: Response): string =>
  response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ');

const post = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    ...headers,
  },
  body: JSON.stringify(body),
});

describe('Auth', () => {
  const fixtures: Awaited<ReturnType<typeof createAuthFixture>>[] = [];
  const setup = async () => {
    const fixture = await createAuthFixture();
    fixtures.push(fixture);
    return fixture;
  };
  afterEach(async () => {
    await Promise.all(fixtures.splice(0).map((fixture) => fixture.dispose()));
  });

  it('checks existing credentials independently of the new password limit', async () => {
    const { auth, settings, router, signUp } = await setup();
    const password = 'a'.repeat(19);
    const email = 'alice@example.com';
    const { response } = await signUp({ password });
    const cookie = cookiesOf(response);
    auth.reconfigure({
      ...settings,
      emailAndPassword: { enabled: true, maxPasswordLength: 16 },
    });
    const login = (value: string) =>
      router.request(
        '/api/auth/sign-in/email',
        post({ email, password: value }),
      );
    const change = (currentPassword: string, newPassword: string) =>
      router.request(
        '/api/auth/change-password',
        post({ currentPassword, newPassword }, { cookie }),
      );
    const next = 'b'.repeat(10);
    expect((await login(password)).status).toBe(200);
    expect(
      (
        await router.request(
          '/api/auth/sign-in/username',
          post({ username: 'Alice.Admin', password }),
        )
      ).status,
    ).toBe(200);
    expect(await (await login('c'.repeat(19))).json()).toEqual(
      await (await login(next)).json(),
    );
    expect(await (await login('c'.repeat(257))).json()).toMatchObject({
      code: 'PASSWORD_TOO_LONG',
    });
    for (const length of [4, 19, 257]) {
      expect(
        await (await change('c'.repeat(length), next)).json(),
      ).toMatchObject({ code: 'INVALID_PASSWORD' });
    }
    expect(await (await change(password, 'b'.repeat(17))).json()).toMatchObject(
      { code: 'PASSWORD_TOO_LONG' },
    );
    expect(await (await change(password, 'b'.repeat(7))).json()).toMatchObject({
      code: 'PASSWORD_TOO_SHORT',
    });
    expect((await change(password, next)).status).toBe(200);
    expect((await login(next)).status).toBe(200);
    expect((await login(password)).ok).toBe(false);
    const register = (length: number) =>
      signUp({
        email: 'bob@example.com',
        username: 'bob',
        password: 'd'.repeat(length),
      });
    expect(await (await register(17)).response.json()).toMatchObject({
      code: 'PASSWORD_TOO_LONG',
    });
    expect((await register(16)).response.status).toBe(200);
  });

  it('requires a secret', async () => {
    const { connection } = await setup();
    expect(() => new Auth({ connection })).toThrow(
      'Authentication secret is required',
    );
  });

  it('reports password reset only when password authentication and its sender are configured', async () => {
    const disabled = await createAuthFixture({
      emailAndPassword: { enabled: false, sendResetPassword: vi.fn() },
    });
    const missingSender = await createAuthFixture({
      emailAndPassword: { enabled: true },
    });
    const configured = await createAuthFixture({
      emailAndPassword: { enabled: true, sendResetPassword: vi.fn() },
    });
    fixtures.push(disabled, missingSender, configured);
    expect(disabled.auth.passwordResetAvailable()).toBe(false);
    expect(missingSender.auth.passwordResetAvailable()).toBe(false);
    expect(configured.auth.passwordResetAvailable()).toBe(true);
  });

  it('signs up and exposes its session to a protected route', async () => {
    const { router, signUp, connection } = await setup();
    const { response, cookie } = await signUp();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      user: { email: 'alice@example.com', username: 'alice.admin' },
    });
    expect(cookie).toContain('session_token');
    const account = await connection.query
      .selectFrom('account')
      .select(['providerId', 'accountId', 'userId'])
      .executeTakeFirst();
    expect(account).toMatchObject({
      providerId: 'credential',
      accountId: account?.userId,
    });
    const protectedResponse = await router.request('/private', {
      headers: { cookie },
    });
    expect(protectedResponse.status).toBe(200);
    expect(await protectedResponse.json()).toMatchObject({
      auth: {
        user: { email: 'alice@example.com' },
        session: { userId: account?.userId },
      },
    });
  });

  it('normalizes username and email for login and rejects a wrong password', async () => {
    const { router, signUp } = await setup();
    await signUp();
    for (const [path, credentials] of [
      [
        '/api/auth/sign-in/username',
        { username: 'ALICE.ADMIN', password: 'correct horse battery staple' },
      ],
      [
        '/api/auth/sign-in/email',
        {
          email: 'ALICE@EXAMPLE.COM',
          password: 'correct horse battery staple',
        },
      ],
    ] as const) {
      const response = await router.request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      expect(response.status).toBe(200);
    }
    const invalid = await router.request('/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'alice@example.com',
        password: 'wrong-password',
      }),
    });
    expect(invalid.status).toBe(401);
    expect(await invalid.json()).toMatchObject({
      code: 'INVALID_EMAIL_OR_PASSWORD',
    });
  });

  it('rejects disabled accounts and stops resolving their existing sessions', async () => {
    const { router, signUp, connection, auth } = await setup();
    const { cookie } = await signUp();
    await connection.query
      .updateTable('user')
      .set({ disabledAt: new Date() })
      .where('email', '=', 'alice@example.com')
      .execute();
    await expect(auth.getSession(new Headers({ cookie }))).resolves.toBeNull();
    const response = await router.request('/api/auth/sign-in/username', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'alice.admin',
        password: 'correct horse battery staple',
      }),
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'ACCOUNT_DISABLED' });
  });

  it('runs configured session creation hooks alongside the disabled-account check', async () => {
    const before = vi.fn(async () => undefined);
    const after = vi.fn(async () => undefined);
    const fixture = await createAuthFixture({
      databaseHooks: { session: { create: { before, after } } },
    });
    fixtures.push(fixture);
    const { response } = await fixture.signUp();
    expect(response.status).toBe(200);
    expect(before).toHaveBeenCalledOnce();
    expect(after).toHaveBeenCalledOnce();
  });

  it.each(['disabledAt', 'deletedAt'] as const)(
    'refuses an account whose %s is set on every Better Auth endpoint, whatever credential it presents',
    async (field) => {
      const fixture = await createAuthFixture({ plugins: [keyCredential] });
      fixtures.push(fixture);
      const { router, signUp, connection, auth } = fixture;
      const { response, cookie } = await signUp();
      const { user } = (await response.json()) as { user: { id: string } };
      const key = { 'x-test-key': user.id };
      expect(
        (
          await router.request(
            '/api/auth/update-user',
            post({ name: 'A' }, key),
          )
        ).status,
      ).toBe(200);
      // Neither revoked nor cleaned up: only the account's state changes.
      await connection.query
        .updateTable('user')
        .set({ [field]: new Date() })
        .where('id', '=', user.id)
        .execute();

      const update = await router.request(
        '/api/auth/update-user',
        post({ name: 'B' }, key),
      );
      expect(update.status).toBe(403);
      expect(await update.json()).toMatchObject({ code: 'ACCOUNT_DISABLED' });
      expect(
        (
          await router.request(
            '/api/auth/change-password',
            post(
              {
                currentPassword: 'correct horse battery staple',
                newPassword: 'another horse battery staple',
              },
              key,
            ),
          )
        ).status,
      ).toBe(403);
      expect(
        (await router.request('/api/auth/get-session', { headers: key }))
          .status,
      ).toBe(401);
      expect((await router.request('/private', { headers: key })).status).toBe(
        401,
      );

      const cookieUpdate = await router.request(
        '/api/auth/update-user',
        post({ name: 'C' }, { cookie }),
      );
      // The row changed behind the session cache's back: a write still reads the account itself.
      expect(cookieUpdate.status).toBe(401);
      await expect(
        auth.getSession(new Headers({ cookie })),
      ).resolves.toBeNull();
      expect(
        await connection.query
          .selectFrom('user')
          .select('name')
          .where('id', '=', user.id)
          .executeTakeFirstOrThrow(),
      ).toEqual({ name: 'A' });
    },
  );

  it('refuses a new session for a deleted account that is not marked disabled', async () => {
    const { router, signUp, connection } = await setup();
    await signUp();
    await connection.query
      .updateTable('user')
      .set({ deletedAt: new Date() })
      .where('email', '=', 'alice@example.com')
      .execute();
    const response = await router.request(
      '/api/auth/sign-in/email',
      post({
        email: 'alice@example.com',
        password: 'correct horse battery staple',
      }),
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'ACCOUNT_DISABLED' });
  });

  it.each([
    ['disabled', 'disabledAt'],
    ['deleted', 'deletedAt'],
    ['revoked', undefined],
  ] as const)(
    'does not let a cached session cookie outlive an account that is %s',
    async (_state, field) => {
      const fixture = await createAuthFixture({
        emailAndPassword: { enabled: true, disableSignUp: true },
        session: {
          storeSessionInDatabase: true,
          cookieCache: { enabled: true, maxAge: 300 },
        },
      });
      fixtures.push(fixture);
      const { router, auth, connection } = fixture;
      const context = await auth.administrationContext();
      const user = await context.internalAdapter.createUser({
        name: 'Alice',
        email: 'alice@example.com',
        emailVerified: true,
      });
      const cookie = cookiesOf(
        await auth.signInUser(
          user.id,
          new Request('http://localhost/', { method: 'POST' }),
        ),
      );
      expect(cookie).toContain('session_data=');
      const nativeSession = async () =>
        (await router
          .request('/api/auth/get-session', {
            headers: { cookie },
          })
          .then((response) => response.json())) as {
          user: { id: string };
        } | null;
      expect((await nativeSession())?.user.id).toBe(user.id);

      if (field)
        await connection.query
          .updateTable('user')
          .set({ [field]: new Date() })
          .where('id', '=', user.id)
          .execute();
      // As a password reset or an administrator's "sign out everywhere" does.
      else await context.internalAdapter.deleteUserSessions(user.id);

      await expect(
        auth.getSession(new Headers({ cookie })),
      ).resolves.toBeNull();
      expect(await nativeSession()).toBeNull();
      expect(
        (
          await router.request('/api/auth/list-sessions', {
            headers: { cookie },
          })
        ).status,
      ).toBe(401);
      expect(
        (
          await router.request(
            '/api/auth/is-username-available',
            post({ username: 'someone' }, { cookie }),
          )
        ).status,
      ).toBe(401);
      const update = await router.request(
        '/api/auth/update-user',
        post({ name: 'Mallory' }, { cookie }),
      );
      expect(update.status).toBe(401);
      // No fresh cache cookie that would carry the session on.
      expect(
        update.headers
          .getSetCookie()
          .some(
            (value) =>
              value.includes('session_data=') && !value.includes('Max-Age=0'),
          ),
      ).toBe(false);
      expect(
        await connection.query
          .selectFrom('user')
          .select('name')
          .where('id', '=', user.id)
          .executeTakeFirstOrThrow(),
      ).toEqual({ name: 'Alice' });
    },
  );

  it('rate-limits and records sign-ins by the connection peer, never by a header the client chose', async () => {
    const fixture = await createAuthFixture({ rateLimit: { enabled: true } });
    fixtures.push(fixture);
    const { auth, signUp, connection } = fixture;
    await signUp();
    const signIn = (
      peer: string | undefined,
      forwarded: string | undefined,
      password = 'wrong password',
    ) =>
      auth.handler(
        new Request(
          'http://localhost/api/auth/sign-in/email',
          post(
            { email: 'alice@example.com', password },
            forwarded ? { 'x-forwarded-for': forwarded } : {},
          ),
        ),
        { clientAddress: peer },
      );
    // A new forwarded address on every attempt is still the same client.
    for (let i = 0; i < 3; i++)
      expect((await signIn('198.51.100.1', `203.0.113.${i + 1}`)).status).toBe(
        401,
      );
    expect((await signIn('198.51.100.1', '203.0.113.99')).status).toBe(429);
    // Another direct client keeps its own budget instead of sharing one with everybody.
    expect((await signIn('198.51.100.2', undefined)).status).toBe(401);

    const accepted = await signIn(
      '198.51.100.3',
      '203.0.113.50',
      'correct horse battery staple',
    );
    expect(accepted.status).toBe(200);
    const sessions = await connection.query
      .selectFrom('session')
      .select('ipAddress')
      .execute();
    expect(sessions.map((session) => session.ipAddress)).toContain(
      '198.51.100.3',
    );
    expect(sessions.map((session) => session.ipAddress)).not.toContain(
      '203.0.113.50',
    );
  });

  it('accepts a forwarded address only behind a configured proxy', async () => {
    const fixture = await createAuthFixture({
      advanced: { ipAddress: { trustedProxies: ['10.0.0.0/8'] } },
    });
    fixtures.push(fixture);
    const { auth, signUp, connection } = fixture;
    await signUp();
    const signIn = async (peer: string, forwarded: string) => {
      const response = await auth.handler(
        new Request(
          'http://localhost/api/auth/sign-in/email',
          post(
            {
              email: 'alice@example.com',
              password: 'correct horse battery staple',
            },
            { 'x-forwarded-for': forwarded },
          ),
        ),
        { clientAddress: peer },
      );
      expect(response.status).toBe(200);
      const { token } = (await response.json()) as { token: string };
      return (
        await connection.query
          .selectFrom('session')
          .select('ipAddress')
          .where('token', '=', token)
          .executeTakeFirstOrThrow()
      ).ipAddress;
    };
    expect(await signIn('10.0.0.5', '203.0.113.7')).toBe('203.0.113.7');
    // A direct client naming a trusted proxy as the last hop is still the direct client.
    expect(await signIn('198.51.100.9', '203.0.113.7, 10.0.0.5')).toBe(
      '198.51.100.9',
    );
  });

  it('refuses trusted proxies that are not an address or a range', async () => {
    const { connection } = await setup();
    expect(
      () =>
        new Auth({
          connection,
          secret: testSecret,
          advanced: { ipAddress: { trustedProxies: ['10.0.0.0/8', 'proxy'] } },
        }),
    ).toThrow(
      'trustedProxies accepts only IP addresses and CIDR ranges: proxy',
    );
  });

  it('answers username availability only to signed-in people while sign-up is closed', async () => {
    const fixture = await createAuthFixture({
      emailAndPassword: { enabled: true, disableSignUp: true },
    });
    fixtures.push(fixture);
    const { auth, router } = fixture;
    const context = await auth.administrationContext();
    const user = await context.internalAdapter.createUser({
      name: 'Alice',
      email: 'alice@example.com',
      emailVerified: true,
    });
    const check = (headers: Record<string, string> = {}) =>
      router.request(
        '/api/auth/is-username-available',
        post({ username: 'someone' }, headers),
      );
    expect((await check()).status).toBe(401);
    const signedIn = await auth.signInUser(
      user.id,
      new Request('http://localhost/', { method: 'POST' }),
    );
    expect((await check({ cookie: cookiesOf(signedIn) })).status).toBe(200);
  });

  it('encrypts stored OAuth tokens unless the application opts out', async () => {
    const { auth } = await setup();
    expect(
      (await auth.administrationContext()).options.account?.encryptOAuthTokens,
    ).toBe(true);
    const optOut = await createAuthFixture({
      account: { encryptOAuthTokens: false },
    });
    fixtures.push(optOut);
    expect(
      (await optOut.auth.administrationContext()).options.account
        ?.encryptOAuthTokens,
    ).toBe(false);
  });

  it('tells the audit which API key a request created or deleted, never the key itself', async () => {
    const keys: BetterAuthPlugin = {
      id: 'test-api-keys',
      endpoints: {
        createKey: createAuthEndpoint(
          '/api-key/create',
          { method: 'POST', use: [sessionMiddleware] },
          async (ctx) => ctx.json({ id: 'key-1', key: 'plaintext-key' }),
        ),
        deleteKey: createAuthEndpoint(
          '/api-key/delete',
          {
            method: 'POST',
            use: [sessionMiddleware],
            body: z.object({ keyId: z.string() }),
          },
          async (ctx) => ctx.json({ success: true }),
        ),
      },
    };
    const fixture = await createAuthFixture({ plugins: [keys] });
    fixtures.push(fixture);
    const { cookie } = await fixture.signUp();
    for (const [path, body, apiKeyId] of [
      ['/api-key/create', {}, 'key-1'],
      ['/api-key/delete', { keyId: 'key-2' }, 'key-2'],
    ] as const) {
      const onIdentity = vi.fn();
      const response = await fixture.auth.handler(
        new Request(`http://localhost/api/auth${path}`, post(body, { cookie })),
        { onIdentity },
      );
      expect(response.status).toBe(200);
      expect(onIdentity).toHaveBeenCalledWith(
        expect.objectContaining({ apiKeyId }),
      );
      expect(JSON.stringify(onIdentity.mock.calls)).not.toContain(
        'plaintext-key',
      );
    }
  });
});
