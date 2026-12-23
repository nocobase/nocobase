import { setTimeout as sleep } from 'node:timers/promises';

import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';

import {
  assertDefaultSessionStore,
  createSessionManager,
  createSessionMiddleware,
  parseSessionDuration,
  type AppSessionConfig,
  type NocoBaseSessionManager,
  type SessionData,
  type SessionEnv,
} from '../src/index.js';

type TestSessionData = SessionData & {
  userId?: number;
  count?: number;
};

describe('createSessionManager', () => {
  it('persists session data across Hono requests', async () => {
    const router = createTestRouter();

    const login = await router.request('http://localhost/login');
    const cookie = firstCookie(login);
    expect(cookie).toContain('nocobase_session=');

    const me = await router.request('http://localhost/me', {
      headers: {
        cookie,
      },
    });

    await expect(me.json()).resolves.toEqual({
      userId: 1,
      count: 1,
    });
  });

  it('updates and destroys an existing session', async () => {
    const router = createTestRouter();
    const login = await router.request('http://localhost/login');
    const cookie = firstCookie(login);

    const bump = await router.request('http://localhost/bump', {
      headers: {
        cookie,
      },
    });
    const updatedCookie = firstCookie(bump);

    const me = await router.request('http://localhost/me', {
      headers: {
        cookie: updatedCookie,
      },
    });
    await expect(me.json()).resolves.toEqual({
      userId: 1,
      count: 2,
    });

    const logout = await router.request('http://localhost/logout', {
      headers: {
        cookie: updatedCookie,
      },
    });

    expect(logout.headers.get('set-cookie')).toContain('Max-Age=0');

    const afterLogout = await router.request('http://localhost/me', {
      headers: {
        cookie: updatedCookie,
      },
    });
    await expect(afterLogout.json()).resolves.toBeNull();
  });

  it('sweeps expired stored sessions', async () => {
    const manager = createSessionManager<TestSessionData>(createConfig());
    const now = Date.now();

    await manager.store.set('expired', {
      data: {
        userId: 1,
      },
      createdAt: now - 2000,
      updatedAt: now - 2000,
      expiresAt: now - 1000,
    });
    await manager.store.set('active', {
      data: {
        userId: 2,
      },
      createdAt: now,
      updatedAt: now,
      expiresAt: now + 1000,
    });

    await expect(manager.sweepExpiredSessions(now)).resolves.toBe(1);
    await expect(manager.store.get('expired')).resolves.toBeNull();
    await expect(manager.store.get('active')).resolves.toEqual({
      data: {
        userId: 2,
      },
      createdAt: now,
      updatedAt: now,
      expiresAt: now + 1000,
    });

    await manager.dispose();
  });

  it('throws when the default store is missing', () => {
    expect(() =>
      assertDefaultSessionStore({
        ...createConfig(),
        default: 'missing',
      }),
    ).toThrow('Default session store "missing" is not configured.');
  });

  it('parses session durations', () => {
    expect(parseSessionDuration('2h', 'Test')).toBe(2 * 60 * 60 * 1000);
    expect(parseSessionDuration('30 minutes', 'Test')).toBe(30 * 60 * 1000);
    expect(parseSessionDuration(5000, 'Test')).toBe(5000);
    expect(() => parseSessionDuration('soon', 'Test')).toThrow(
      'Test session duration "soon" is invalid.',
    );
  });

  it('expires idle sessions on read', async () => {
    const router = createTestRouter({
      lifetime: {
        absolute: '1h',
        inactivity: '20ms',
        rolling: true,
      },
    });

    const login = await router.request('http://localhost/login');
    const cookie = firstCookie(login);
    await sleep(40);

    const me = await router.request('http://localhost/me', {
      headers: {
        cookie,
      },
    });

    await expect(me.json()).resolves.toBeNull();
    expect(me.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  it.each([
    ['rolling is off', false, HOUR - 1],
    ['the renewal window has not begun', true, HOUR / 2],
  ])('leaves a session it only read alone when %s', async (_, rolling, at) => {
    const manager = createIdleManager(rolling);
    const cookieValue = await signIn(manager, 0);
    const set = vi.spyOn(manager.store, 'set');

    const read = manager.createRequestSession({ cookieValue, now: at });
    await expect(read.get()).resolves.toEqual({ userId: 1 });
    await expect(read.persist()).resolves.toEqual({ action: 'none' });
    expect(set).not.toHaveBeenCalled();

    // The read did not postpone the idle expiry either.
    const late = manager.createRequestSession({ cookieValue, now: HOUR });
    await expect(late.get()).resolves.toBeNull();
  });

  it('renews a rolling session once half its idle time has passed, by the request’s clock', async () => {
    const manager = createIdleManager(true);
    const cookieValue = await signIn(manager, 0);
    const now = HOUR / 2 + 1;

    const read = manager.createRequestSession({ cookieValue, now });
    await read.get();
    await expect(read.persist()).resolves.toMatchObject({
      action: 'set-cookie',
      maxAge: 3600,
    });
    await expect(manager.store.get(read.id!)).resolves.toEqual({
      data: { userId: 1 },
      createdAt: 0,
      updatedAt: now,
      expiresAt: 24 * HOUR,
      idleExpiresAt: now + HOUR,
    });
  });

  it('does not bring back a session signed out while another request was reading it', async () => {
    const manager = createIdleManager(false);
    const cookieValue = await signIn(manager, 0);
    const reading = manager.createRequestSession({ cookieValue, now: 1 });
    await reading.get();
    const leaving = manager.createRequestSession({ cookieValue, now: 1 });
    await leaving.destroy();
    await expect(leaving.persist()).resolves.toEqual({
      action: 'delete-cookie',
    });

    await reading.persist();
    const after = manager.createRequestSession({ cookieValue, now: 2 });
    await expect(after.get()).resolves.toBeNull();
  });

  it.each([
    ['an invalid cookie', () => Promise.resolve('not-a-session'), 0],
    [
      'the cookie of an expired session',
      (manager: Manager) => signIn(manager, 0),
      HOUR,
    ],
  ])('signs in again over %s', async (_, cookie, now) => {
    const manager = createIdleManager(true);
    const cookieValue = await cookie(manager);

    for (const regenerate of [false, true]) {
      const session = manager.createRequestSession({ cookieValue, now });
      await expect(session.get()).resolves.toBeNull();
      if (regenerate) await session.regenerate();
      await session.update({ userId: 2 });
      const persisted = await session.persist();
      expect(persisted.action).toBe('set-cookie');
      const next = manager.createRequestSession({
        cookieValue: persisted.cookieValue,
        now,
      });
      await expect(next.get()).resolves.toEqual({ userId: 2 });
    }

    // With nothing signed in, the useless cookie still goes.
    const empty = manager.createRequestSession({ cookieValue, now });
    await empty.regenerate();
    await expect(empty.persist()).resolves.toEqual({ action: 'delete-cookie' });
  });

  it('keeps a session started after signing out in the same request', async () => {
    const manager = createIdleManager(true);
    const cookieValue = await signIn(manager, 0);
    const session = manager.createRequestSession({ cookieValue, now: 1 });
    await session.destroy();
    await session.regenerate();
    await session.update({ userId: 2 });
    const persisted = await session.persist();
    expect(persisted.action).toBe('set-cookie');

    const old = manager.createRequestSession({ cookieValue, now: 2 });
    await expect(old.get()).resolves.toBeNull();
    const next = manager.createRequestSession({
      cookieValue: persisted.cookieValue,
      now: 2,
    });
    await expect(next.get()).resolves.toEqual({ userId: 2 });
  });
});

const HOUR = 60 * 60 * 1000;

type Manager = NocoBaseSessionManager<TestSessionData>;

/** Sessions that last a day, or an hour unused. */
function createIdleManager(rolling: boolean): Manager {
  return createSessionManager<TestSessionData>({
    ...createConfig(),
    lifetime: { absolute: '24h', inactivity: '1h', rolling },
  });
}

/** Starts a session at `now` and returns its cookie. */
async function signIn(manager: Manager, now: number): Promise<string> {
  const session = manager.createRequestSession({ now });
  await session.update({ userId: 1 });
  return (await session.persist()).cookieValue!;
}

function createTestRouter(
  config: Partial<AppSessionConfig> = {},
): Hono<SessionEnv<TestSessionData>> {
  const manager = createSessionManager<TestSessionData>({
    ...createConfig(),
    ...config,
  });
  const router = new Hono<SessionEnv<TestSessionData>>();

  router.use('*', createSessionMiddleware(manager));

  router.get('/login', async (context) => {
    await context.var.session.update({
      userId: 1,
      count: 1,
    });

    return context.json({
      ok: true,
      id: context.var.session.id,
    });
  });

  router.get('/bump', async (context) => {
    await context.var.session.update((previous) => ({
      userId: previous?.userId,
      count: Number(previous?.count ?? 0) + 1,
    }));

    return context.json(await context.var.session.get());
  });

  router.get('/me', async (context) => {
    return context.json(await context.var.session.get());
  });

  router.get('/logout', async (context) => {
    await context.var.session.destroy();
    return context.json({
      ok: true,
    });
  });

  return router;
}

function createConfig(): AppSessionConfig {
  return {
    enabled: true,
    default: 'memory',
    stores: {
      memory: {
        driver: 'memory',
        base: 'tests:session:',
      },
      null: {
        driver: 'null',
      },
    },
    cookie: {
      name: 'nocobase_session',
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
    },
    lifetime: {
      absolute: '2h',
      rolling: true,
    },
    secret: 'test-session-secret',
    gcLottery: [0, 100],
  };
}

function firstCookie(response: Response): string {
  const setCookie = response.headers.get('set-cookie');
  expect(setCookie).toBeTruthy();
  return setCookie?.split(';')[0] ?? '';
}

it('defers lottery cleanup, coalesces draws and resumes after a bounded batch', async () => {
  const manager = createSessionManager({
    ...createConfig(),
    gcLottery: [1, 1],
  });
  const app = new Hono()
    .use(createSessionMiddleware(manager))
    .get('/', (c) => c.text('ok'));
  for (let i = 0; i < 101; i++) {
    await manager.store.set(String(i), {
      data: {},
      createdAt: 1,
      updatedAt: 1,
      expiresAt: Date.now() + 60000,
      idleExpiresAt: i === 100 ? 2 : undefined,
    });
  }
  const read = vi.spyOn(manager.store, 'get');
  const keys = vi.spyOn(manager.store, 'keys');
  await Promise.all([app.request('/'), app.request('/')]);
  expect(read).not.toHaveBeenCalled();
  await new Promise<void>((resolve) => setImmediate(resolve));
  expect(read).toHaveBeenCalledTimes(100);
  await app.request('/');
  await new Promise<void>((resolve) => setImmediate(resolve));
  expect(keys).not.toHaveBeenCalled();
  expect(read).toHaveBeenCalledTimes(101);
  await expect(manager.store.get('100')).resolves.toBeNull();
  await expect(manager.store.get('0')).resolves.toBeTruthy();
  await manager.dispose();
});
