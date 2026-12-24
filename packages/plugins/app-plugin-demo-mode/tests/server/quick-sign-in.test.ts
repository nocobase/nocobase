import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  Auth,
  authenticationToken,
  createUserAdministrationService,
} from '@nocobase/app-plugin-authentication/server';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { DemoAccountSummary } from '../../shared/data.js';
import { DEMO_VISITOR_SESSION } from '../../shared/accounts.js';
import { demoSessionHooks } from '../../server/management.js';
import listAccounts from '../../server/routes/accounts/list.js';
import signInDefault from '../../server/routes/accounts/sign-in-default.js';
import signInAccount from '../../server/routes/accounts/sign-in.js';
import { demoDataToken, demoModeServiceToken } from '../../server/tokens.js';

const require = createRequire(import.meta.url);
const ORIGIN = 'http://localhost';

const listed: DemoAccountSummary[] = [
  { username: 'ann', name: 'Ann', role: 'Admin', password: 'ann-password' },
  { username: 'bob', name: 'Bob', role: 'Reviewer', password: 'bob-password' },
  // Created by the dataset, then disabled.
  { username: 'cat', name: 'Cat', role: 'Analyst', password: 'cat-password' },
  // Never created.
  { username: 'dan', name: 'Dan', role: 'Guest', password: 'dan-password' },
  // An account the dataset does not own.
  { username: 'eve', name: 'Eve', role: 'Owner', password: 'eve-password' },
];

let testDatabase: TestDatabase;
let auth: Auth;
let ordinaryAuth: Auth;
let enabled: boolean;
let quickSignIn: boolean;
let accounts: DemoAccountSummary[];
let ids: Record<string, string>;
let administratorIds: string[];
let authorizationEnabled: boolean;
let datasetUnavailable: boolean;
let roleSets: { key: string; title?: string }[];
let roleAssignments: {
  subject: { type: string; id: string };
  permissionSet: string;
}[];

async function routes(): Promise<Hono> {
  const services = new Map<unknown, unknown>([
    [authenticationToken, auth],
    [
      authorizationToken,
      {
        permissionSets: {
          list: async () => [
            { key: 'administrators', title: 'System administrator' },
            ...roleSets,
          ],
          protection: (key: string) => ({
            unrestricted: key === 'administrators',
            hidden: key === 'internal',
          }),
          listAssignments: async () => [
            ...administratorIds.map((id) => ({
              subject: { type: 'user', id },
              permissionSet: 'administrators',
            })),
            ...roleAssignments,
          ],
        },
      },
    ],
    [databaseManagerToken, testDatabase.database],
    [
      demoModeServiceToken,
      {
        get enabled() {
          return enabled;
        },
        allowCollections: [],
      },
    ],
    [
      demoDataToken,
      {
        status: async () => {
          if (datasetUnavailable)
            throw new Error('Dataset labels unavailable.');
          return { datasetId: 'demo', accounts };
        },
      },
    ],
  ]);
  if (!authorizationEnabled) services.delete(authorizationToken);
  const app = {
    container: {
      has: (token: unknown) => services.has(token),
      resolve: (token: unknown) => services.get(token),
    },
    config: {
      get: (key: string) => (key === 'demoMode' ? { quickSignIn } : undefined),
    },
  };
  const api = new Hono();
  api.on(['GET', 'POST'], '/auth/*', (context) =>
    auth.handler(context.req.raw),
  );
  for (const route of [listAccounts, signInDefault, signInAccount])
    api.route('/', await route.createRouter(app as never));
  return new Hono().route('/api', api);
}

function cookieOf(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((header) => header.split(';')[0])
    .join('; ');
}

async function call(
  method: 'GET' | 'POST',
  route: string,
  headers: Record<string, string> = {},
): Promise<Response> {
  return (await routes()).fetch(
    new Request(`${ORIGIN}/api${route}`, {
      method,
      headers: method === 'POST' ? { origin: ORIGIN, ...headers } : headers,
    }),
  );
}

async function signedInUser(cookie: string): Promise<string | null> {
  const response = await call('GET', '/auth/get-session', { cookie });
  const body = (await response.json()) as { user?: { id: string } } | null;
  return body?.user?.id ?? null;
}

beforeAll(async () => {
  testDatabase = await createTestDatabase({
    template: true,
    migrations: [
      {
        packageName: '@nocobase/app-plugin-authentication',
        directory: path.join(
          path.dirname(
            require.resolve('@nocobase/app-plugin-authentication/package.json'),
          ),
          'database/migrations',
        ),
      },
      {
        packageName: '@nocobase/app-plugin-demo-mode',
        directory: fileURLToPath(
          new URL('../../database/migrations', import.meta.url),
        ),
      },
    ],
  });
  const database = testDatabase.database;
  auth = new Auth({
    connection: database.connection(),
    baseURL: `${ORIGIN}/api/auth`,
    secret: 'development-secret-at-least-32-characters',
    emailAndPassword: { enabled: true },
    session: { storeSessionInDatabase: true },
    databaseHooks: demoSessionHooks(undefined),
  });
  ordinaryAuth = auth;
  const users = createUserAdministrationService({
    auth,
    connection: database.connection(),
  });
  ids = {};
  for (const account of listed.filter((a) => a.username !== 'dan')) {
    const { id } = await users.create({
      name: account.name,
      email: `${account.username}@example.com`,
      password: account.password,
    });
    ids[account.username] = id;
    await database
      .query()
      .updateTable('user')
      .set({ username: account.username })
      .where('id', '=', id)
      .execute();
    if (account.username !== 'eve')
      await database
        .query()
        .insertInto('demoModeAccounts')
        .values({ userId: id, datasetId: 'demo', passwordHash: 'fixture' })
        .execute();
  }
  await users.disable(ids.cat!);
  ids.owner = (
    await users.create({
      name: 'Super Admin',
      username: 'owner',
      email: 'owner@example.com',
      password: 'private-admin-password',
    })
  ).id;
  ids.robot = (await users.createServiceAccount({ name: 'Robot' })).id;
});
afterAll(() => testDatabase.destroy());
beforeEach(() => {
  auth = ordinaryAuth;
  enabled = true;
  quickSignIn = true;
  accounts = listed;
  administratorIds = [ids.owner!];
  authorizationEnabled = true;
  datasetUnavailable = false;
  roleSets = [];
  roleAssignments = [];
});

describe('demo quick sign-in', () => {
  it('lists system accounts together, including accounts outside the dataset', async () => {
    const response = await call('GET', '/demoMode/accounts');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        { username: 'ann', name: 'Ann', role: 'Admin', current: false },
        { username: 'bob', name: 'Bob', role: 'Reviewer', current: false },
        { username: 'eve', name: 'Eve', role: 'Owner', current: false },
        {
          username: 'owner',
          name: 'Super Admin',
          role: 'System administrator',
          roleTitles: ['System administrator'],
          current: false,
        },
      ],
      meta: { total: 4 },
    });
  });

  it('uses visible direct permission set names when dataset labels are absent', async () => {
    accounts = [listed[0]!, { ...listed[1]!, role: '' }];
    roleSets = [
      { key: 'sales', title: 'Sales manager' },
      { key: 'audit', title: 'Auditor' },
      { key: 'untitled' },
      { key: 'member', title: 'Member' },
      { key: 'internal', title: 'Internal permissions' },
    ];
    roleAssignments = [
      { subject: { type: 'user', id: ids.ann! }, permissionSet: 'sales' },
      { subject: { type: 'user', id: ids.bob! }, permissionSet: 'sales' },
      { subject: { type: 'user', id: ids.bob! }, permissionSet: 'sales' },
      { subject: { type: 'user', id: ids.bob! }, permissionSet: 'audit' },
      { subject: { type: 'user', id: ids.bob! }, permissionSet: 'untitled' },
      { subject: { type: 'user', id: ids.bob! }, permissionSet: 'internal' },
      { subject: { type: 'team', id: ids.eve! }, permissionSet: 'sales' },
      { subject: { type: 'user', id: ids.owner! }, permissionSet: 'member' },
    ];
    const response = await call('GET', '/demoMode/accounts');
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data).toMatchObject([
      { username: 'ann', role: 'Admin' },
      { username: 'bob', role: 'Sales manager, Auditor, untitled' },
      { username: 'eve', role: '' },
      { username: 'owner', role: 'System administrator' },
    ]);
    expect(data[0]).not.toHaveProperty('roleTitles');
    expect(data[1].roleTitles).toEqual([
      'Sales manager',
      'Auditor',
      'untitled',
    ]);
    expect(data[2]).not.toHaveProperty('roleTitles');
    expect(data[3].roleTitles).toEqual(['System administrator']);
  });

  it('keeps unlabeled accounts available without Authorization', async () => {
    authorizationEnabled = false;
    accounts = [];
    const response = await call('GET', '/demoMode/accounts');
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject([
      { username: 'ann', role: '' },
      { username: 'bob', role: '' },
      { username: 'eve', role: '' },
      { username: 'owner', role: '' },
    ]);
  });

  it('signs in with an ordinary session and marks the current account', async () => {
    const response = await call('POST', '/demoMode/accounts/ann/signIn');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { username: 'ann', name: 'Ann', role: 'Admin', current: true },
    });
    expect(
      response.headers
        .getSetCookie()
        .some((cookie) => /Max-Age=0/i.test(cookie)),
    ).toBe(false);
    const cookie = cookieOf(response);
    expect(await signedInUser(cookie)).toBe(ids.ann);
    const list = (await (
      await call('GET', '/demoMode/accounts', { cookie })
    ).json()) as { data: { username: string; current: boolean }[] };
    expect(list.data.map((a) => [a.username, a.current])).toEqual([
      ['ann', true],
      ['bob', false],
      ['eve', false],
      ['owner', false],
    ]);
  });

  it('marks quick sign-in sessions, but not password sign-ins, as a visitor’s', async () => {
    const token = async (response: Response) => {
      const read = await call('GET', '/auth/get-session', {
        cookie: cookieOf(response),
      });
      return ((await read.json()) as { session: { token: string } }).session
        .token;
    };
    for (const route of ['ann/signIn', 'signInDefault'])
      expect(
        await token(await call('POST', `/demoMode/accounts/${route}`)),
      ).toMatch(new RegExp(`^${DEMO_VISITOR_SESSION}`, 'u'));
    const password = await auth.handler(
      new Request(`${ORIGIN}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: { origin: ORIGIN, 'content-type': 'application/json' },
        body: JSON.stringify({
          email: 'owner@example.com',
          password: 'private-admin-password',
        }),
      }),
    );
    expect(await token(password)).toMatch(/^demo-password_/u);
  });

  it('ends the previous session when a visitor switches accounts', async () => {
    const first = cookieOf(await call('POST', '/demoMode/accounts/ann/signIn'));
    const switched = await call('POST', '/demoMode/accounts/bob/signIn', {
      cookie: first,
    });
    expect(switched.status).toBe(200);
    expect(await signedInUser(cookieOf(switched))).toBe(ids.bob);
    expect(await signedInUser(first)).toBeNull();
  });

  it('refuses accounts the list does not offer', async () => {
    for (const username of ['cat', 'dan', 'nobody', ids.robot!]) {
      const response = await call(
        'POST',
        `/demoMode/accounts/${username}/signIn`,
      );
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        error: { reason: 'DEMO_ACCOUNT_NOT_FOUND', domain: 'demoMode' },
      });
      expect(response.headers.getSetCookie()).toEqual([]);
    }
  });

  it('signs in existing accounts without dataset metadata or known passwords', async () => {
    accounts = [];
    const response = await call('POST', '/demoMode/accounts/owner/signIn');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: { username: 'owner', role: 'System administrator' },
    });
    expect(await signedInUser(cookieOf(response))).toBe(ids.owner);
    expect(
      (await (await call('GET', '/demoMode/accounts')).json()).data,
    ).toHaveLength(4);
  });

  it('enters the existing Super Admin by permission and retains signed-in visitors', async () => {
    accounts = [];
    const response = await call('POST', '/demoMode/accounts/signInDefault');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { signedIn: true } });
    expect(await signedInUser(cookieOf(response))).toBe(ids.owner);
    const cookie = cookieOf(
      await call('POST', '/demoMode/accounts/bob/signIn'),
    );
    const returning = await call('POST', '/demoMode/accounts/signInDefault', {
      cookie,
    });
    expect(await returning.json()).toEqual({ data: { signedIn: false } });
    expect(await signedInUser(cookie)).toBe(ids.bob);
  });

  it.each(['expired', 'revoked'])(
    'enters Super Admin when the previous session is %s',
    async (state) => {
      const cookie = cookieOf(
        await call('POST', '/demoMode/accounts/bob/signIn'),
      );
      const session = await auth.getSession(new Headers({ cookie }));
      expect(session?.user.id).toBe(ids.bob);
      const query = testDatabase.database.query();
      if (state === 'expired')
        await query
          .updateTable('session')
          .set({ expiresAt: new Date(0) })
          .where('id', '=', session!.session.id)
          .execute();
      else
        await query
          .deleteFrom('session')
          .where('id', '=', session!.session.id)
          .execute();
      const response = await call('POST', '/demoMode/accounts/signInDefault', {
        cookie,
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ data: { signedIn: true } });
      expect(await signedInUser(cookieOf(response))).toBe(ids.owner);
    },
  );

  it('leaves normal entry available when no enabled Super Admin exists', async () => {
    for (const candidates of [[], [ids.cat!], [ids.robot!]]) {
      administratorIds = candidates;
      const response = await call('POST', '/demoMode/accounts/signInDefault');
      expect(await response.json()).toEqual({ data: { signedIn: false } });
    }
  });

  it('enters an administrator without depending on dataset role labels', async () => {
    datasetUnavailable = true;
    const response = await call('POST', '/demoMode/accounts/signInDefault');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { signedIn: true } });
    expect(await signedInUser(cookieOf(response))).toBe(ids.owner);
  });

  it('offers nothing outside demo mode or when switched off', async () => {
    for (const setup of [
      () => (enabled = false),
      () => (quickSignIn = false),
    ]) {
      enabled = true;
      quickSignIn = true;
      setup();
      expect(await (await call('GET', '/demoMode/accounts')).json()).toEqual({
        data: [],
        meta: { total: 0 },
      });
      expect(
        await (await call('POST', '/demoMode/accounts/signInDefault')).json(),
      ).toEqual({ data: { signedIn: false } });
      expect((await call('POST', '/demoMode/accounts/ann/signIn')).status).toBe(
        404,
      );
    }
  });

  it('refuses a cookie-carrying sign-in from another origin', async () => {
    const cookie = cookieOf(
      await call('POST', '/demoMode/accounts/ann/signIn'),
    );
    const response = await call('POST', '/demoMode/accounts/bob/signIn', {
      cookie,
      origin: 'https://attacker.example',
    });
    expect(response.status).toBe(403);
    expect(await signedInUser(cookie)).toBe(ids.ann);
  });
});

describe('partitioned demo sign-in cookies', () => {
  it.each([
    { route: '/demoMode/accounts/signInDefault', username: 'owner' },
    { route: '/demoMode/accounts/bob/signIn', username: 'bob' },
  ])(
    'removes conflicting ordinary cookies when entering through $route',
    async ({ route, username }) => {
      auth = new Auth({
        connection: testDatabase.database.connection(),
        baseURL: `${ORIGIN}/api/auth`,
        secret: 'development-secret-at-least-32-characters',
        emailAndPassword: { enabled: true },
        session: { storeSessionInDatabase: true },
        advanced: {
          cookiePrefix: 'demo-custom',
          useSecureCookies: true,
          defaultCookieAttributes: {
            domain: 'localhost',
            path: '/api',
            secure: true,
            sameSite: 'none',
            partitioned: true,
          },
        },
      });
      const stale =
        '__Secure-demo-custom.session_token=expired-before-partitioning';
      const response = await call('POST', route, {
        cookie: `${stale}; unrelated=keep`,
      });
      expect(response.status).toBe(200);
      const cookies = response.headers.getSetCookie();
      const issued = cookies.filter((cookie) =>
        /; Partitioned(?:;|$)/i.test(cookie),
      );
      expect(
        issued.some((cookie) =>
          cookie.startsWith('__Secure-demo-custom.session_token='),
        ),
      ).toBe(true);
      for (const cookie of issued) {
        const name = cookie.slice(0, cookie.indexOf('='));
        const expired = cookies.find((header) =>
          header.startsWith(`${name}=;`),
        );
        expect(expired).toContain('Max-Age=0');
        expect(expired).toContain('Domain=localhost');
        expect(expired).toContain('Path=/api');
        expect(expired).toContain('; Secure');
        expect(expired).not.toMatch(/; Partitioned(?:;|$)/i);
      }
      expect(cookies.every((cookie) => !cookie.startsWith('unrelated='))).toBe(
        true,
      );
      const cookie = issued.map((header) => header.split(';')[0]).join('; ');
      expect(await signedInUser(cookie)).toBe(ids[username]);
      const returning = await call('POST', '/demoMode/accounts/signInDefault', {
        cookie,
      });
      expect(await returning.json()).toEqual({ data: { signedIn: false } });
      expect(returning.headers.getSetCookie()).toEqual([]);
    },
  );
});
