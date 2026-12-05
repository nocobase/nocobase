import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { createAppTest, createTestApp } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { afterEach, describe, expect } from 'vitest';

import {
  authLdapServiceToken,
  ldapDirectoryFactoryToken,
  type LdapConfig,
} from '../../server/index.js';
import {
  createLdapTestServer,
  ldapSignIn,
  ORIGIN,
  sessionCookie,
} from '../helpers/app.js';
import { FakeDirectory, type FakeEntry } from '../helpers/fake-directory.js';

const SECRET = 'service-account-secret-never-returned';

/** Every setting a test changes, at the value the others expect. */
const BASE: LdapConfig = {
  enabled: true,
  url: ['ldaps://dc1.example.test', 'ldaps://dc2.example.test'],
  bindDn: 'CN=svc-nocobase,CN=Users,DC=example,DC=test',
  bindPassword: SECRET,
  userSearch: { base: 'DC=example,DC=test' },
  users: {
    autoCreate: true,
    linkExistingBy: [],
    updateOnSignIn: true,
    defaultPermissionSets: [],
  },
  groups: { mappings: [] },
};

const directory = new FakeDirectory();
let sequence = 0;

/** A directory user no other test uses. */
function person(change: Partial<FakeEntry> = {}): FakeEntry {
  sequence += 1;
  const username = `person${sequence}`;
  const entry: FakeEntry = {
    dn: `CN=Person ${sequence},OU=Staff,DC=example,DC=test`,
    id: `00000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`,
    username,
    email: `${username}@example.test`,
    name: `Person ${sequence}`,
    groups: [],
    password: `Pass-${sequence}-word`,
    ...change,
  };
  directory.add(entry);
  return entry;
}

const test = createAppTest({
  createServer: createLdapTestServer((app) => {
    app.container.instance(ldapDirectoryFactoryToken, directory.factory);
    app.config.mergeDefaults({ ldap: BASE });
  }),
});

type App = Parameters<typeof findUndeclaredApiRoutes>[0];

function configure(app: App, change: LdapConfig): void {
  app.config.mergeDefaults({ ldap: change as Record<string, never> });
}

afterEach(() => {
  directory.down = false;
});

describe('signing in with a directory account', () => {
  test('creates the user on first sign-in, links it by the directory identifier and starts a Better Auth session', async ({
    app,
    request,
  }) => {
    const entry = person();
    const response = await ldapSignIn(
      { request },
      { username: entry.username, password: entry.password },
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      user: { id: string; email: string; name: string; username: string };
    };
    expect(body.user).toMatchObject({
      email: entry.email,
      name: entry.name,
      username: entry.username,
    });
    const session = await request('/auth/get-session', {
      headers: { cookie: sessionCookie(response) },
    });
    expect(await session.json()).toMatchObject({
      user: { id: body.user.id },
    });
    const accounts = await app.container
      .resolve(databaseManagerToken)
      .connection()
      .query.selectFrom('account')
      .select(['providerId', 'accountId', 'password'])
      .where('userId', '=', body.user.id)
      .execute();
    expect(accounts).toEqual([
      { providerId: 'ldap', accountId: entry.id, password: null },
    ]);
  });

  test('reuses the linked user and copies the directory name and email at the next sign-in', async ({
    request,
  }) => {
    const entry = person();
    const first = (await (
      await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      )
    ).json()) as { user: { id: string } };
    directory.update(entry.username, {
      name: 'Renamed Person',
      email: `renamed.${entry.email}`,
    });
    const second = await ldapSignIn(
      { request },
      { username: entry.username.toUpperCase(), password: entry.password },
    );
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({
      user: {
        id: first.user.id,
        name: 'Renamed Person',
        email: `renamed.${entry.email}`,
      },
    });
  });

  test('keeps the stored profile when updateOnSignIn is off', async ({
    app,
    request,
  }) => {
    const entry = person();
    await ldapSignIn(
      { request },
      { username: entry.username, password: entry.password },
    );
    directory.update(entry.username, { name: 'Not Copied' });
    configure(app, { users: { updateOnSignIn: false } });
    try {
      const response = await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      );
      expect(await response.json()).toMatchObject({
        user: { name: entry.name },
      });
    } finally {
      configure(app, BASE);
    }
  });

  test('gives every refusal by the directory the same answer and no session: wrong or empty password, unknown or disabled user', async ({
    request,
  }) => {
    const entry = person();
    const disabled = person({ disabled: true });
    for (const body of [
      { username: entry.username, password: `${entry.password}x` },
      { username: entry.username, password: '' },
      { username: 'nobody-here', password: 'whatever' },
      { username: disabled.username, password: disabled.password },
    ]) {
      const response = await ldapSignIn({ request }, body);
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({
        code: 'INVALID_USERNAME_OR_PASSWORD',
      });
      expect(response.headers.getSetCookie()).toEqual([]);
    }
  });

  test('answers 503 LDAP_UNAVAILABLE when the directory cannot be reached', async ({
    request,
  }) => {
    const entry = person();
    directory.down = true;
    const response = await ldapSignIn(
      { request },
      { username: entry.username, password: entry.password },
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      code: 'LDAP_UNAVAILABLE',
    });
  });

  test('answers 404 while LDAP sign-in is off, without asking the directory', async ({
    app,
    request,
  }) => {
    const entry = person();
    configure(app, { enabled: false });
    const calls = directory.calls.length;
    try {
      const response = await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      );
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        code: 'LDAP_SIGN_IN_DISABLED',
      });
      expect(directory.calls.length).toBe(calls);
    } finally {
      configure(app, BASE);
    }
  });

  test('refuses a directory user without a linked user while autoCreate is off, and links an existing user by username when allowed', async ({
    app,
    request,
  }) => {
    const entry = person();
    configure(app, { users: { autoCreate: false } });
    try {
      const refused = await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      );
      expect(refused.status).toBe(403);
      expect(await refused.json()).toMatchObject({
        code: 'LDAP_USER_NOT_PROVISIONED',
      });

      const local = await app.container
        .resolve(userAdministrationServiceToken)
        .create({
          username: entry.username,
          email: `local.${entry.email}`,
          name: 'Local Name',
          password: 'local-only-password-123',
        });
      configure(app, { users: { linkExistingBy: ['username'] } });
      const linked = await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      );
      expect(linked.status).toBe(200);
      expect(await linked.json()).toMatchObject({
        user: { id: local.id, name: entry.name },
      });
    } finally {
      configure(app, BASE);
    }
  });

  test('refuses to create a user whose email belongs to an unlinked local user', async ({
    app,
    request,
  }) => {
    const entry = person();
    await app.container.resolve(userAdministrationServiceToken).create({
      username: `local${sequence}`,
      email: entry.email!,
      name: 'Local Owner',
      password: 'local-only-password-123',
    });
    const response = await ldapSignIn(
      { request },
      { username: entry.username, password: entry.password },
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: 'LDAP_ACCOUNT_CONFLICT',
    });
  });

  test('gives a directory user without an email a reserved placeholder address', async ({
    request,
  }) => {
    const entry = person({ email: undefined, username: 'J.Doe-Sales' });
    const response = await ldapSignIn(
      { request },
      { username: entry.username, password: entry.password },
    );
    expect(response.status).toBe(200);
    const { user } = (await response.json()) as {
      user: { email: string; username: string | null };
    };
    expect(user.email).toMatch(/^j\.doe-sales\.[0-9a-f]{10}@ldap\.invalid$/u);
    // `-` is not allowed in NocoBase usernames, so the user gets none.
    expect(user.username).toBeNull();
  });

  test('refuses a user disabled in NocoBase even though the directory accepts the password', async ({
    app,
    request,
  }) => {
    const entry = person();
    const first = (await (
      await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      )
    ).json()) as { user: { id: string } };
    await app.container
      .resolve(userAdministrationServiceToken)
      .disable(first.user.id);
    const response = await ldapSignIn(
      { request },
      { username: entry.username, password: entry.password },
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: 'ACCOUNT_DISABLED',
    });
  });

  test('creates one user when the first two sign-ins of a directory user arrive together', async ({
    app,
    request,
  }) => {
    const entry = person();
    const responses = await Promise.all(
      [0, 1].map(() =>
        ldapSignIn(
          { request },
          { username: entry.username, password: entry.password },
        ),
      ),
    );
    const ids = await Promise.all(
      responses.map(
        async (response) =>
          ((await response.json()) as { user?: { id: string } }).user?.id,
      ),
    );
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(ids[0]).toBeDefined();
    expect(ids[1]).toBe(ids[0]);
    const links = await app.container
      .resolve(databaseManagerToken)
      .connection()
      .query.selectFrom('account')
      .select('userId')
      .where('providerId', '=', 'ldap')
      .where('accountId', '=', entry.id)
      .execute();
    expect(links).toHaveLength(1);
  });
});

describe('permission sets and the sign-in event', () => {
  test('gives new users the default sets and every user exactly the sets of their mapped groups', async ({
    app,
    request,
  }) => {
    const authz = app.container.resolve(authorizationToken);
    for (const key of ['ldap_staff', 'ldap_admins', 'kept_by_hand'])
      await authz.permissionSets.create({ key, grants: [] });
    configure(app, {
      users: { defaultPermissionSets: ['ldap_staff'] },
      groups: {
        mappings: [
          {
            group: 'CN=NocoBase Admins,OU=Groups,DC=example,DC=test',
            permissionSets: ['ldap_admins'],
          },
        ],
      },
    });
    try {
      const entry = person({
        groups: ['cn=nocobase admins, ou=Groups, dc=example, dc=test'],
      });
      const setsOf = async (id: string) =>
        (await authz.permissionSets.listAssignments())
          .filter(
            (assignment) =>
              assignment.subject.type === 'user' &&
              assignment.subject.id === id,
          )
          .map((assignment) => assignment.permissionSet)
          .sort();
      const first = (await (
        await ldapSignIn(
          { request },
          { username: entry.username, password: entry.password },
        )
      ).json()) as { user: { id: string } };
      expect(await setsOf(first.user.id)).toEqual([
        'ldap_admins',
        'ldap_staff',
        'member',
      ]);

      await authz.permissionSets.assign({
        subject: { type: 'user', id: first.user.id },
        permissionSet: 'kept_by_hand',
      });
      directory.update(entry.username, { groups: [] });
      await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      );
      expect(await setsOf(first.user.id)).toEqual([
        'kept_by_hand',
        'ldap_staff',
        'member',
      ]);
    } finally {
      configure(app, BASE);
    }
  });

  test('refuses the sign-in rather than keep permission sets it cannot apply', async ({
    app,
    request,
  }) => {
    configure(app, {
      groups: {
        mappings: [{ group: 'Ghosts', permissionSets: ['no_such_set'] }],
      },
    });
    try {
      const entry = person({ groups: ['CN=Ghosts,DC=example,DC=test'] });
      const response = await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      );
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({
        code: 'LDAP_SIGN_IN_REFUSED',
      });
      expect(response.headers.getSetCookie()).toEqual([]);
    } finally {
      configure(app, BASE);
    }
  });

  test('maps a group by name as well as by DN', async ({ app, request }) => {
    const authz = app.container.resolve(authorizationToken);
    await authz.permissionSets.create({ key: 'ldap_sales', grants: [] });
    configure(app, {
      groups: {
        mappings: [{ group: 'Sales', permissionSets: ['ldap_sales'] }],
      },
    });
    try {
      const entry = person({
        groups: ['CN=Sales,OU=Groups,DC=example,DC=test'],
      });
      const { user } = (await (
        await ldapSignIn(
          { request },
          { username: entry.username, password: entry.password },
        )
      ).json()) as { user: { id: string } };
      const sets = (await authz.permissionSets.listAssignments())
        .filter((assignment) => assignment.subject.id === user.id)
        .map((assignment) => assignment.permissionSet);
      expect(sets).toContain('ldap_sales');
    } finally {
      configure(app, BASE);
    }
  });

  test('tells listeners about the directory user and its groups, and a throwing listener refuses the sign-in', async ({
    app,
    request,
  }) => {
    const service = app.container.resolve(authLdapServiceToken);
    const entry = person({
      groups: ['CN=Plant A,OU=Groups,DC=example,DC=test'],
    });
    const events: unknown[] = [];
    const stop = service.onSignIn((event) => {
      events.push({
        created: event.created,
        groups: event.directoryUser.groups,
        userId: event.user.id,
      });
    });
    let refuse = service.onSignIn(() => undefined);
    try {
      const response = await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      );
      const { user } = (await response.json()) as { user: { id: string } };
      expect(events).toEqual([
        { created: true, groups: entry.groups, userId: user.id },
      ]);

      refuse();
      refuse = service.onSignIn(() => {
        throw new Error('Not in a plant this application serves.');
      });
      const refused = await ldapSignIn(
        { request },
        { username: entry.username, password: entry.password },
      );
      expect(refused.status).toBe(403);
      expect(await refused.json()).toMatchObject({
        code: 'LDAP_SIGN_IN_REFUSED',
      });
      expect(refused.headers.getSetCookie()).toEqual([]);
    } finally {
      stop();
      refuse();
    }
  });
});

describe('the administrator routes', () => {
  test('declares every route for the API document, including the Better Auth sign-in endpoint', async ({
    app,
  }) => {
    expect(findUndeclaredApiRoutes(app)).toEqual([]);
    const document = await generateApiDocument(app, {
      info: { title: 'LDAP', version: 'test' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(document.paths?.['/api/authLdap/settings']?.get).toMatchObject({
      operationId: 'authLdapGetSettings',
    });
    expect(
      document.paths?.['/api/authLdap/connection/test']?.post,
    ).toMatchObject({ operationId: 'authLdapTestConnection' });
  });

  test('shows the settings and runs the connection test for an administrator, never with the bind password', async ({
    testApp,
  }) => {
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    const settings = await admin.fetch('/authLdap/settings');
    expect(settings.status).toBe(200);
    const text = await settings.text();
    expect(text).not.toContain(SECRET);
    expect(JSON.parse(text)).toMatchObject({
      data: {
        enabled: true,
        directoryType: 'activeDirectory',
        bindDn: BASE.bindDn,
        bindPasswordConfigured: true,
        userSearch: {
          filter:
            '(&(objectCategory=person)(objectClass=user)(|(sAMAccountName={{username}})(userPrincipalName={{username}})))',
        },
        attributes: { id: 'objectGUID', username: 'sAMAccountName' },
        issues: [],
      },
    });

    const tested = await admin.fetch('/authLdap/connection/test', {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'person1' }),
    });
    const result = await tested.text();
    expect(tested.status).toBe(200);
    expect(result).not.toContain(SECRET);
    expect(JSON.parse(result)).toMatchObject({
      data: { ok: true, url: 'ldaps://dc1.example.test' },
    });
  });

  test('lists LDAP on the Authentication settings page with a link to its details', async ({
    testApp,
  }) => {
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    const response = await admin.fetch('/authentication/settings');
    const { data } = (await response.json()) as {
      data: { methods: { id: string; status: string; detailsPath?: string }[] };
    };
    expect(data.methods.find((method) => method.id === 'ldap')).toMatchObject({
      status: 'enabled',
      detailsPath: '/settings/authentication/ldap',
    });
  });

  test('refuses the routes to anonymous callers and to people without the settings permission', async ({
    request,
  }) => {
    expect((await request('/authLdap/settings')).status).toBe(401);
    const entry = person();
    const member = await ldapSignIn(
      { request },
      { username: entry.username, password: entry.password },
    );
    const cookie = sessionCookie(member);
    expect(
      (await request('/authLdap/settings', { headers: { cookie } })).status,
    ).toBe(403);
    expect(
      (
        await request('/authLdap/connection/test', {
          method: 'POST',
          headers: {
            cookie,
            origin: ORIGIN,
            'content-type': 'application/json',
          },
          body: '{}',
        })
      ).status,
    ).toBe(403);
  });
});

describe('rate limiting', () => {
  test('limits LDAP sign-in attempts like password sign-in', async () => {
    const app = await createTestApp({
      createServer: createLdapTestServer((application) => {
        application.container.instance(
          ldapDirectoryFactoryToken,
          directory.factory,
        );
        application.config.mergeDefaults({ ldap: BASE });
      }),
      config: { auth: { rateLimit: { enabled: true, storage: 'memory' } } },
    });
    try {
      const attempt = (path: string, body: unknown) =>
        app.request(path, {
          method: 'POST',
          headers: { origin: ORIGIN, 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
      const statuses = async (path: string, body: unknown) => {
        const result: number[] = [];
        for (let index = 0; index < 4; index += 1)
          result.push((await attempt(path, body)).status);
        return result;
      };
      // Better Auth allows three sign-in attempts per ten seconds for every /sign-in/* path.
      expect(
        await statuses('/auth/sign-in/username', {
          username: 'nobody',
          password: 'wrong-password',
        }),
      ).toEqual([401, 401, 401, 429]);
      expect(
        await statuses('/auth/sign-in/ldap', {
          username: 'nobody',
          password: 'wrong-password',
        }),
      ).toEqual([401, 401, 401, 429]);
    } finally {
      await app.close();
    }
  });
});
