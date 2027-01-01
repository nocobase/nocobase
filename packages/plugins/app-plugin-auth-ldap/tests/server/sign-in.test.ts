import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import {
  authenticationToken,
  signInMethodsToken,
  userAdministrationServiceToken,
} from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { cachingToken } from '@nocobase/app-server/caching';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
  inspectApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import {
  createAppTest,
  createTestApp,
  type TestApp,
} from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { afterEach, describe, expect, vi } from 'vitest';

import metadata from '../../package.json' with { type: 'json' };
import type { Client, ClientOptions } from 'ldapts';

import authLdap, {
  authLdapServiceToken,
  DirectoryUnavailableError,
  ldap,
  LdapDirectory,
  ldapDirectoryFactoryToken,
  LDAP_DIRECTORY_SETTINGS,
  LDAP_TEST_CONNECTION_ACTION,
  type LdapConfig,
} from '../../server/index.js';
import {
  auditEvents,
  createLdapTestServer,
  ldapSignIn,
  ORIGIN,
  sessionCookie,
  setLdapConfig,
  withLdapConfig,
  type LdapTestAppOptions,
} from '../helpers/app.js';
import { FakeDirectory, type FakeEntry } from '../helpers/fake-directory.js';

const SECRET = 'service-account-secret-never-returned';

/** A client certificate with an encrypted key, given inline, whose key and passphrase must never come back. */
const CLIENT_FIXTURES = path.resolve(
  import.meta.dirname,
  '../fixtures/client-certificate',
);
const CLIENT_KEY = readFileSync(
  path.join(CLIENT_FIXTURES, 'client-encrypted.key'),
  'utf8',
);
const KEY_PASSPHRASE = 'Client-Key-Passphrase-Never-Returned';
/** A line of the key's body, recognizable wherever the key would leak. */
const KEY_MARKER = CLIENT_KEY.split('\n')[1]!;
const SECRETS = [SECRET, KEY_MARKER, KEY_PASSPHRASE];

/** The code defaults every test starts from; a test changes them through the configuration file and a reload. */
const BASE: LdapConfig = {
  enabled: true,
  url: ['ldaps://DC1.example.test', 'ldaps://dc2.example.test:636/'],
  bindDn: 'CN=svc-nocobase,CN=Users,DC=example,DC=test',
  bindPassword: SECRET,
  userSearch: { base: 'DC=example,DC=test' },
  tls: {
    cert: readFileSync(path.join(CLIENT_FIXTURES, 'client.pem'), 'utf8'),
    key: CLIENT_KEY,
    passphrase: KEY_PASSPHRASE,
  },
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

const configureApp = (
  app: Parameters<NonNullable<Parameters<typeof createLdapTestServer>[0]>>[0],
): void => {
  app.container.instance(ldapDirectoryFactoryToken, directory.factory);
  app.config.mergeDefaults({ ldap: BASE as Record<string, never> });
};

const test = createAppTest({
  createServer: createLdapTestServer(configureApp),
});

type App = TestApp['application'];

const signInAs = (
  request: TestApp['request'],
  entry: Pick<FakeEntry, 'username' | 'password'>,
  extra: Record<string, unknown> = {},
) =>
  ldapSignIn(
    { request },
    { username: entry.username, password: entry.password, ...extra },
  );

const userOf = async (response: Response) =>
  (
    (await response.json()) as {
      user: { id: string; name: string; email: string };
    }
  ).user;

const accountsOf = (app: App, userId: string) =>
  app.container
    .resolve(databaseManagerToken)
    .connection()
    .query.selectFrom('account')
    .select(['providerId', 'accountId'])
    .where('userId', '=', userId)
    .where('providerId', '=', 'ldap')
    .execute();

const userByEmail = (app: App, email: string) =>
  app.container
    .resolve(databaseManagerToken)
    .connection()
    .query.selectFrom('user')
    .select(['id', 'name', 'email'])
    .where('email', '=', email)
    .executeTakeFirst();

const setsOf = async (app: App, userId: string) =>
  (
    await app.container
      .resolve(authorizationToken)
      .permissionSets.listAssignments()
  )
    .filter(
      (assignment) =>
        assignment.subject.type === 'user' && assignment.subject.id === userId,
    )
    .map((assignment) => assignment.permissionSet)
    .sort();

async function ensureSets(app: App, keys: readonly string[]): Promise<void> {
  const sets = app.container.resolve(authorizationToken).permissionSets;
  for (const key of keys)
    if (!(await sets.get(key))) await sets.create({ key, grants: [] });
}

afterEach(() => {
  directory.down = false;
  directory.delegate = undefined;
  directory.failWith = undefined;
});

describe('signing in with a directory account', () => {
  test('creates the user, links it by the directory identifier and sets the session cookie without returning its token', async ({
    app,
    request,
  }) => {
    const entry = person();
    const response = await signInAs(request, entry);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    const text = await response.text();
    const body = JSON.parse(text) as Record<string, unknown> & {
      user: { id: string };
    };
    expect(body).not.toHaveProperty('token');
    expect(body.user).toMatchObject({
      email: entry.email,
      name: entry.name,
      username: entry.username,
    });
    const cookie = sessionCookie(response);
    const token = decodeURIComponent(
      cookie
        .split('; ')
        .find((part) => part.includes('session_token='))!
        .split('=')[1]!,
    ).split('.')[0]!;
    expect(token.length).toBeGreaterThan(10);
    expect(text).not.toContain(token);
    expect(text).not.toContain(entry.password);

    const session = await request('/auth/get-session', { headers: { cookie } });
    expect(await session.json()).toMatchObject({ user: { id: body.user.id } });
    expect(await accountsOf(app, body.user.id)).toEqual([
      { providerId: 'ldap', accountId: entry.id },
    ]);

    const signOut = await request('/auth/sign-out', {
      method: 'POST',
      headers: { cookie, origin: ORIGIN },
    });
    expect(signOut.status).toBe(200);
    const after = await request('/auth/get-session', { headers: { cookie } });
    expect(await after.json()).toBeNull();
  });

  test('keeps the session cookie for the browser session only when rememberMe is false', async ({
    request,
  }) => {
    const entry = person();
    const sessionCookieOf = (response: Response) =>
      response.headers
        .getSetCookie()
        .find((header) => header.includes('session_token='))!;
    const remembered = await signInAs(request, entry);
    expect(sessionCookieOf(remembered)).toMatch(/Max-Age=\d+/iu);
    const forgotten = await signInAs(request, entry, { rememberMe: false });
    expect(forgotten.status).toBe(200);
    expect(sessionCookieOf(forgotten)).not.toMatch(/Max-Age/iu);
  });

  test('updates the name at the next sign-in, and the email only with users.syncEmail', async ({
    app,
    request,
    testApp,
  }) => {
    const entry = person();
    const first = await userOf(await signInAs(request, entry));
    directory.update(entry.username, {
      name: 'Renamed Person',
      email: `renamed.${entry.email}`,
    });
    expect(
      await userOf(
        await ldapSignIn(
          { request },
          { username: entry.username.toUpperCase(), password: entry.password },
        ),
      ),
    ).toMatchObject({
      id: first.id,
      name: 'Renamed Person',
      email: entry.email,
    });
    await withLdapConfig(testApp, { users: { syncEmail: true } }, async () => {
      expect(await userOf(await signInAs(request, entry))).toMatchObject({
        email: `renamed.${entry.email}`,
      });
    });
    directory.update(entry.username, { name: 'Not Copied' });
    await withLdapConfig(testApp, { users: { syncName: false } }, async () => {
      expect(await userOf(await signInAs(request, entry))).toMatchObject({
        name: 'Renamed Person',
      });
    });
    expect((await userByEmail(app, `renamed.${entry.email}`))?.id).toBe(
      first.id,
    );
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
    const response = await signInAs(request, entry);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: 'LDAP_UNAVAILABLE' });
  });

  test('puts neither an exception message nor a crafted user name into the response or the log', async ({
    app,
    request,
  }) => {
    const logger = app.container.resolve(authLdapServiceToken).logger;
    const logged = [
      vi.spyOn(logger, 'info'),
      vi.spyOn(logger, 'warn'),
      vi.spyOn(logger, 'error'),
    ];
    try {
      directory.failWith = new Error(
        'connect ldaps://admin:Leaked-Url-Password@dc1 failed: Leaked-Diagnostic',
      );
      const crafted = `line\u2028${'x'.repeat(200)}\nforged log line`;
      const response = await ldapSignIn(
        { request },
        { username: crafted, password: 'Typed-Password-1' },
      );
      expect(response.status).toBe(503);
      const text = await response.text();
      const lines = JSON.stringify(logged.map((spy) => spy.mock.calls));
      for (const leaked of [
        'Leaked-Url-Password',
        'Leaked-Diagnostic',
        'Typed-Password-1',
        'forged log line',
        ...SECRETS,
      ]) {
        expect(text).not.toContain(leaked);
        expect(lines).not.toContain(leaked);
      }
      expect(lines).toContain('"code":"UNKNOWN"');
      // Control characters replaced, and cut to 128 characters.
      expect(lines).toContain(`"username":"line?${'x'.repeat(123)}…"`);
    } finally {
      for (const spy of logged) spy.mockRestore();
    }
  });

  test('publishes only the method name and the directory type to the browser, and names the sign-in entry on the settings page with it', async ({
    testApp,
  }) => {
    const published = () =>
      (
        testApp.application.config as unknown as {
          publicValues(): Record<string, unknown>;
        }
      ).publicValues().ldap;
    // The code defaults hold the servers, the service account and its password, and the search base.
    expect(published()).toEqual({ enabled: true });
    const describeLdap = () =>
      testApp.application.container
        .resolve(signInMethodsToken)
        .list()
        .find((method) => method.id === 'ldap')
        ?.describe();
    expect(describeLdap()).toEqual({
      status: 'enabled',
      configPath: 'ldap.enabled',
    });
    // Without a configured name, the settings page names the entry as the tab does.
    expect(
      testApp.application.container
        .resolve(signInMethodsToken)
        .list()
        .find((method) => method.id === 'ldap')?.entryTitle,
    ).toEqual({
      key: 'login.label',
      ns: '@nocobase/app-plugin-auth-ldap',
      defaultValue: 'LDAP',
    });
    await withLdapConfig(
      testApp,
      {
        directoryType: 'activeDirectory',
        label: 'Contoso',
        labels: { 'zh-CN': 'Contoso AD 登录', 'en-US': 'Contoso AD' },
        providerId: 'ldap-contoso',
        tls: { ca: '-----BEGIN CERTIFICATE-----\nnot read\n' },
        groups: {
          mappings: [
            {
              group: 'CN=Staff,OU=Groups,DC=example,DC=test',
              permissionSets: ['member'],
            },
          ],
        },
      },
      async () => {
        expect(published()).toEqual({
          enabled: true,
          directoryType: 'activeDirectory',
          label: 'Contoso',
          labels: { 'zh-CN': 'Contoso AD 登录', 'en-US': 'Contoso AD' },
        });
        expect(describeLdap()).toEqual({
          status: 'enabled',
          configPath: 'ldap.enabled',
          entryLabel: {
            label: 'Contoso',
            labels: { 'zh-CN': 'Contoso AD 登录', 'en-US': 'Contoso AD' },
          },
        });
      },
    );
    await withLdapConfig(testApp, { directoryType: 'openldap' }, async () => {
      expect(published()).toEqual({ enabled: true, directoryType: 'openldap' });
    });
  });

  test('answers 404 while LDAP sign-in is off, without asking the directory, and applies a reloaded configuration at once', async ({
    request,
    testApp,
  }) => {
    const entry = person();
    const calls = directory.calls.length;
    await withLdapConfig(testApp, { enabled: false }, async () => {
      const response = await signInAs(request, entry);
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        code: 'LDAP_SIGN_IN_DISABLED',
      });
      expect(directory.calls.length).toBe(calls);
    });
    expect((await signInAs(request, entry)).status).toBe(200);
  });

  test('refuses a directory user without a linked user while autoCreate is off, and links an existing user by the username the directory returns', async ({
    app,
    request,
    testApp,
  }) => {
    const entry = person();
    const typedOnly = person({ directoryUsername: null });
    const users = app.container.resolve(userAdministrationServiceToken);
    const local = await users.create({
      username: entry.username,
      email: `local.${entry.email}`,
      name: 'Local Name',
      password: 'local-only-password-123',
    });
    const localTyped = await users.create({
      username: typedOnly.username,
      email: `local.${typedOnly.email}`,
      name: 'Local Typed',
      password: 'local-only-password-123',
    });
    await withLdapConfig(
      testApp,
      { users: { autoCreate: false } },
      async () => {
        const refused = await signInAs(request, entry);
        expect(refused.status).toBe(403);
        expect(await refused.json()).toMatchObject({
          code: 'LDAP_USER_NOT_PROVISIONED',
        });
      },
    );
    await withLdapConfig(
      testApp,
      { users: { autoCreate: false, linkExistingBy: ['username'] } },
      async () => {
        const linked = await signInAs(request, entry);
        expect(linked.status).toBe(200);
        expect(await userOf(linked)).toMatchObject({
          id: local.id,
          name: entry.name,
          // An existing account keeps its own recovery email.
          email: `local.${entry.email}`,
        });
        // The typed name is not evidence: without a username from the directory nothing is linked.
        const typed = await signInAs(request, typedOnly);
        expect(typed.status).toBe(403);
        expect(await accountsOf(app, localTyped.id)).toEqual([]);
      },
    );
  });

  test('refuses to link when the configured matchers name different users, and changes nothing', async ({
    app,
    request,
    testApp,
  }) => {
    const entry = person();
    const users = app.container.resolve(userAdministrationServiceToken);
    const byName = await users.create({
      username: entry.username,
      email: `other.${entry.email}`,
      name: 'By Name',
      password: 'local-only-password-123',
    });
    const byEmail = await users.create({
      username: `mail${sequence}`,
      email: entry.email!,
      name: 'By Email',
      password: 'local-only-password-123',
    });
    await withLdapConfig(
      testApp,
      { users: { linkExistingBy: ['username', 'email'] } },
      async () => {
        const response = await signInAs(request, entry);
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({
          code: 'LDAP_ACCOUNT_CONFLICT',
        });
      },
    );
    expect(await accountsOf(app, byName.id)).toEqual([]);
    expect(await accountsOf(app, byEmail.id)).toEqual([]);
    expect(await userByEmail(app, entry.email!)).toMatchObject({
      name: 'By Email',
    });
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
    const response = await signInAs(request, entry);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: 'LDAP_ACCOUNT_CONFLICT',
    });
  });

  test('gives a directory user without an email a reserved placeholder address', async ({
    request,
  }) => {
    const entry = person({ email: undefined, username: 'J.Doe-Sales' });
    const response = await signInAs(request, entry);
    expect(response.status).toBe(200);
    const { user } = (await response.json()) as {
      user: { email: string; username: string | null };
    };
    expect(user.email).toMatch(/^j\.doe-sales\.[0-9a-f]{10}@ldap\.invalid$/u);
    // `-` is not allowed in NocoBase usernames, so the user gets none.
    expect(user.username).toBeNull();
  });

  test('refuses a user disabled in NocoBase before changing their profile or permission sets', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_disabled_group']);
    const group = 'CN=Disabled Check,OU=Groups,DC=example,DC=test';
    const entry = person();
    const first = await userOf(await signInAs(request, entry));
    await app.container
      .resolve(userAdministrationServiceToken)
      .disable(first.id);
    directory.update(entry.username, {
      name: 'Changed While Disabled',
      groups: [group],
    });
    await withLdapConfig(
      testApp,
      {
        groups: {
          mappings: [{ group, permissionSets: ['ldap_disabled_group'] }],
        },
      },
      async () => {
        const response = await signInAs(request, entry);
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({
          code: 'ACCOUNT_DISABLED',
        });
      },
    );
    expect(await userByEmail(app, entry.email!)).toMatchObject({
      name: entry.name,
    });
    expect(await setsOf(app, first.id)).toEqual(['member']);
  });

  test('refuses to link a disabled local user and links nothing', async ({
    app,
    request,
    testApp,
  }) => {
    const entry = person();
    const users = app.container.resolve(userAdministrationServiceToken);
    const local = await users.create({
      username: entry.username,
      email: `local.${entry.email}`,
      name: 'Local Disabled',
      password: 'local-only-password-123',
    });
    await users.disable(local.id);
    await withLdapConfig(
      testApp,
      { users: { linkExistingBy: ['username'] } },
      async () => {
        expect((await signInAs(request, entry)).status).toBe(403);
      },
    );
    expect(await accountsOf(app, local.id)).toEqual([]);
  });

  test('creates one user when the first two sign-ins of a directory user arrive together', async ({
    app,
    request,
  }) => {
    const entry = person();
    directory.holdTogether(2);
    const responses = await Promise.all(
      [0, 1].map(() => signInAs(request, entry)),
    );
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    const ids = await Promise.all(
      responses.map(async (response) => (await userOf(response)).id),
    );
    expect(ids[1]).toBe(ids[0]);
    expect(await accountsOf(app, ids[0]!)).toHaveLength(1);
  });

  test('links exactly one of two directory users who link one local user at the same time, and gives the other no session', async ({
    app,
    request,
    testApp,
  }) => {
    const shared = `shared${sequence}@example.test`;
    const first = person({ email: shared });
    const second = person({ email: shared });
    const local = await app.container
      .resolve(userAdministrationServiceToken)
      .create({
        username: `shared${sequence}`,
        email: shared,
        name: 'Shared Local',
        password: 'local-only-password-123',
      });
    // Both sign-ins have decided to link and wait for each other right before writing.
    const waiting: (() => void)[] = [];
    const service = app.container.resolve(authLdapServiceToken);
    const stop = service.onBeforeSignIn(async (decision) => {
      if (decision.action !== 'link' || waiting.length >= 2) return;
      await new Promise<void>((resolve) => {
        waiting.push(resolve);
        if (waiting.length === 2) for (const release of waiting) release();
      });
    });
    try {
      await withLdapConfig(
        testApp,
        { users: { linkExistingBy: ['email'] } },
        async () => {
          const responses = await Promise.all([
            signInAs(request, first),
            signInAs(request, second),
          ]);
          expect(waiting).toHaveLength(2);
          const statuses = responses.map((response) => response.status).sort();
          expect(statuses).toEqual([200, 403]);
          const loser = responses.find((response) => response.status === 403)!;
          expect(await loser.json()).toMatchObject({
            code: 'LDAP_ACCOUNT_CONFLICT',
          });
          expect(loser.headers.getSetCookie()).toEqual([]);
          const links = await accountsOf(app, local.id);
          expect(links).toHaveLength(1);
          const owner = links[0]!.accountId === first.id ? first : second;
          const other = owner === first ? second : first;
          expect((await signInAs(request, owner)).status).toBe(200);
          expect((await signInAs(request, other)).status).toBe(403);
          expect(await accountsOf(app, local.id)).toEqual(links);
        },
      );
    } finally {
      stop();
    }
  });
});

describe('permission sets and the sign-in events', () => {
  test('keeps one account and one member assignment when member is also an LDAP default', async ({
    app,
    request,
    testApp,
  }) => {
    const entry = person();
    await withLdapConfig(
      testApp,
      { users: { defaultPermissionSets: ['member'] } },
      async () => {
        const first = await userOf(await signInAs(request, entry));
        expect((await userOf(await signInAs(request, entry))).id).toBe(
          first.id,
        );
        expect(await accountsOf(app, first.id)).toEqual([
          { providerId: 'ldap', accountId: entry.id },
        ]);
        expect(await setsOf(app, first.id)).toEqual(['member']);
      },
    );
  });

  test('gives new users the default sets and every user exactly the sets of their groups, matched as DNs', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_staff', 'ldap_admins', 'kept_by_hand']);
    const authz = app.container.resolve(authorizationToken);
    await withLdapConfig(
      testApp,
      {
        users: { defaultPermissionSets: ['member', 'ldap_staff'] },
        groups: {
          mappings: [
            {
              group: 'CN=NocoBase Admins,OU=Groups,DC=example,DC=test',
              permissionSets: ['ldap_admins'],
            },
          ],
        },
      },
      async () => {
        const entry = person({
          groups: ['cn=nocobase admins, ou=Groups,dc=EXAMPLE, dc=test'],
        });
        // The same name in another organizational unit grants nothing.
        const lookalike = person({
          groups: ['CN=NocoBase Admins,OU=Contractors,DC=example,DC=test'],
        });
        const first = await userOf(await signInAs(request, entry));
        expect(await setsOf(app, first.id)).toEqual([
          'ldap_admins',
          'ldap_staff',
          'member',
        ]);
        const other = await userOf(await signInAs(request, lookalike));
        expect(await setsOf(app, other.id)).toEqual(['ldap_staff', 'member']);

        await authz.permissionSets.assign({
          subject: { type: 'user', id: first.id },
          permissionSet: 'kept_by_hand',
        });
        directory.update(entry.username, { groups: [] });
        await signInAs(request, entry);
        expect(await setsOf(app, first.id)).toEqual([
          'kept_by_hand',
          'ldap_staff',
          'member',
        ]);
      },
    );
  });

  test('refuses only the members of a group mapped to a missing permission set, and reports the set', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_present']);
    const entry = person({ groups: ['CN=Ghosts,DC=example,DC=test'] });
    const bystander = person({ groups: ['CN=Present,DC=example,DC=test'] });
    await withLdapConfig(
      testApp,
      {
        groups: {
          mappings: [
            {
              group: 'CN=Ghosts,DC=example,DC=test',
              permissionSets: ['no_such_set'],
            },
            {
              group: 'CN=Present,DC=example,DC=test',
              permissionSets: ['ldap_present'],
            },
          ],
        },
      },
      async () => {
        const response = await signInAs(request, entry);
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({
          code: 'LDAP_SIGN_IN_REFUSED',
        });
        expect(response.headers.getSetCookie()).toEqual([]);
        // Somebody whose groups name no missing set still signs in, and gets the set that exists.
        const other = await userOf(await signInAs(request, bystander));
        expect(await setsOf(app, other.id)).toEqual(['ldap_present', 'member']);

        const view = await app.container.resolve(authLdapServiceToken).view();
        expect(view.permissionSets).toContainEqual({
          key: 'no_such_set',
          title: null,
          exists: false,
        });
        expect(view.issues).toContainEqual(
          expect.objectContaining({
            level: 'error',
            path: 'groups.mappings',
            code: 'PERMISSION_SET_MISSING',
            params: { keys: 'no_such_set' },
          }),
        );
        const tested = await app.container
          .resolve(authLdapServiceToken)
          .testConnection();
        expect(tested.ok).toBe(false);
        expect(tested.stages.at(-1)).toMatchObject({
          stage: 'config',
          status: 'failed',
          code: 'PERMISSION_SET_MISSING',
        });
      },
    );
    expect(await userByEmail(app, entry.email!)).toBeUndefined();
  });

  test('maps groups by name only with groups.matchByName, and refuses a name that matches two of the user’s groups', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_sales']);
    const mappings = [{ group: 'Sales', permissionSets: ['ldap_sales'] }];
    await expect(
      setLdapConfig(testApp, { groups: { mappings } }),
    ).rejects.toThrow(/groups\.matchByName/u);
    await setLdapConfig(testApp, undefined);
    await withLdapConfig(
      testApp,
      { groups: { matchByName: true, mappings } },
      async () => {
        const entry = person({
          groups: ['CN=Sales,OU=Groups,DC=example,DC=test'],
        });
        const user = await userOf(await signInAs(request, entry));
        expect(await setsOf(app, user.id)).toContain('ldap_sales');
        const twice = person({
          groups: [
            'CN=Sales,OU=Groups,DC=example,DC=test',
            'CN=Sales,OU=Partners,DC=example,DC=test',
          ],
        });
        const refused = await signInAs(request, twice);
        expect(refused.status).toBe(403);
        expect(await userByEmail(app, twice.email!)).toBeUndefined();
      },
    );
  });

  test('lets the application refuse a sign-in before anything is written, and tells it about completed ones', async ({
    app,
    request,
  }) => {
    const service = app.container.resolve(authLdapServiceToken);
    const entry = person({
      groups: ['CN=Plant A,OU=Groups,DC=example,DC=test'],
    });
    const decisions: unknown[] = [];
    const events: unknown[] = [];
    let refuse = false;
    const stopBefore = service.onBeforeSignIn((decision) => {
      decisions.push({
        action: decision.action,
        user: decision.user?.id ?? null,
      });
      if (refuse) throw new Error('Not in a plant this application serves.');
    });
    const stopAfter = service.onSignIn((event) => {
      events.push({
        created: event.created,
        groups: event.directoryUser.groups,
        userId: event.user.id,
      });
    });
    const failing = service.onSignIn(() => {
      throw new Error('A listener that fails after the sign-in.');
    });
    try {
      refuse = true;
      const refused = await signInAs(request, entry);
      expect(refused.status).toBe(403);
      expect(await refused.json()).toMatchObject({
        code: 'LDAP_SIGN_IN_REFUSED',
      });
      expect(refused.headers.getSetCookie()).toEqual([]);
      expect(await userByEmail(app, entry.email!)).toBeUndefined();
      expect(events).toEqual([]);

      refuse = false;
      const response = await signInAs(request, entry);
      expect(response.status).toBe(200);
      const user = await userOf(response);
      expect(decisions).toEqual([
        { action: 'create', user: null },
        { action: 'create', user: null },
      ]);
      expect(events).toEqual([
        { created: true, groups: entry.groups, userId: user.id },
      ]);

      directory.update(entry.username, { name: 'Refused Rename' });
      refuse = true;
      expect((await signInAs(request, entry)).status).toBe(403);
      expect(await userByEmail(app, entry.email!)).toMatchObject({
        name: entry.name,
      });
    } finally {
      stopBefore();
      stopAfter();
      failing();
    }
  });
});

describe('writing a sign-in', () => {
  test('refuses a link when the local user stops matching while the sign-in waits for the lock', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_stale']);
    const group = 'CN=Stale,OU=Groups,DC=example,DC=test';
    const entry = person({ groups: [group] });
    const users = app.container.resolve(userAdministrationServiceToken);
    const local = await users.create({
      username: `stale${sequence}`,
      email: entry.email!,
      name: 'Stale Local',
      password: 'local-only-password-123',
    });
    const service = app.container.resolve(authLdapServiceToken);
    // Between matching and writing, an administrator corrects the local user's email.
    const stop = service.onBeforeSignIn(async (decision) => {
      if (decision.action === 'link' && decision.user?.id === local.id)
        await users.update(local.id, { email: `corrected.${entry.email}` });
    });
    try {
      await withLdapConfig(
        testApp,
        {
          users: { linkExistingBy: ['email'], autoCreate: false },
          groups: { mappings: [{ group, permissionSets: ['ldap_stale'] }] },
        },
        async () => {
          const response = await signInAs(request, entry);
          expect(response.status).toBe(403);
          expect(await response.json()).toMatchObject({
            code: 'LDAP_ACCOUNT_CONFLICT',
          });
          expect(response.headers.getSetCookie()).toEqual([]);
        },
      );
    } finally {
      stop();
    }
    expect(await accountsOf(app, local.id)).toEqual([]);
    expect(await setsOf(app, local.id)).toEqual(['member']);
    expect(await userByEmail(app, `corrected.${entry.email}`)).toMatchObject({
      name: 'Stale Local',
    });
  });

  /**
   * Binds the permission-set service of every sign-in transaction so that `key` is deleted, in that transaction, before
   * the sign-in makes its first call to it: after the check before writing found the set, and before anything in the
   * transaction could look it up. Records what each replacement was asked to assign.
   */
  function deleteOnFirstUse(app: App, key: string) {
    const sets = app.container.resolve(authorizationToken).permissionSets;
    const withTransaction = sets.withTransaction.bind(sets);
    const replacements: string[][] = [];
    const spy = vi
      .spyOn(sets, 'withTransaction')
      .mockImplementation((transaction) => {
        const bound = withTransaction(transaction);
        let deleted: Promise<void> | undefined;
        const deleteFirst = () =>
          (deleted ??= (async () => {
            if (await bound.get(key)) await bound.delete(key);
          })());
        return new Proxy(bound, {
          get(target, property, receiver) {
            const value: unknown = Reflect.get(target, property, receiver);
            if (typeof value !== 'function') return value;
            return async (...args: unknown[]) => {
              await deleteFirst();
              if (property === 'replaceSubjectAssignments')
                replacements.push([
                  ...(args[0] as { permissionSets: string[] }).permissionSets,
                ]);
              return (value as (...input: unknown[]) => unknown).apply(
                target,
                args,
              );
            };
          },
        });
      });
    return { replacements, restore: () => spy.mockRestore() };
  }

  test('rolls the link or the new user back when a set the user would get disappears before it is assigned', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_vanishing']);
    const group = 'CN=Vanishing,OU=Groups,DC=example,DC=test';
    const linking = person({ groups: [group] });
    const creating = person({ groups: [group] });
    const local = await app.container
      .resolve(userAdministrationServiceToken)
      .create({
        username: linking.username,
        email: `local.${linking.email}`,
        name: 'Local Vanishing',
        password: 'local-only-password-123',
      });
    const injected = deleteOnFirstUse(app, 'ldap_vanishing');
    try {
      await withLdapConfig(
        testApp,
        {
          users: { linkExistingBy: ['username'] },
          groups: { mappings: [{ group, permissionSets: ['ldap_vanishing'] }] },
        },
        async () => {
          for (const entry of [linking, creating]) {
            const response = await signInAs(request, entry);
            expect(response.status).toBe(403);
            expect(await response.json()).toMatchObject({
              code: 'LDAP_SIGN_IN_REFUSED',
            });
            expect(response.headers.getSetCookie()).toEqual([]);
          }
        },
      );
    } finally {
      injected.restore();
    }
    // The vanished set was still asked for, so the authorization service refused it rather than the sign-in
    // dropping it.
    expect(injected.replacements).toEqual([
      ['ldap_vanishing'],
      ['ldap_vanishing'],
    ]);
    expect(await accountsOf(app, local.id)).toEqual([]);
    expect(await setsOf(app, local.id)).toEqual(['member']);
    expect(await userByEmail(app, creating.email!)).toBeUndefined();
    // The deletion was part of the rolled-back transaction.
    expect(
      await app.container
        .resolve(authorizationToken)
        .permissionSets.get('ldap_vanishing'),
    ).toBeDefined();
  });

  test('refuses a new user, and leaves nothing behind, when a default set disappears before it is assigned', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_default_vanishing']);
    const entry = person();
    const injected = deleteOnFirstUse(app, 'ldap_default_vanishing');
    try {
      await withLdapConfig(
        testApp,
        {
          users: {
            defaultPermissionSets: ['member', 'ldap_default_vanishing'],
          },
        },
        async () => {
          const response = await signInAs(request, entry);
          expect(response.status).toBe(403);
          expect(await response.json()).toMatchObject({
            code: 'LDAP_SIGN_IN_REFUSED',
          });
          expect(response.headers.getSetCookie()).toEqual([]);
        },
      );
    } finally {
      injected.restore();
    }
    expect(await userByEmail(app, entry.email!)).toBeUndefined();
    expect(
      await app.container
        .resolve(authorizationToken)
        .permissionSets.get('ldap_default_vanishing'),
    ).toBeDefined();
  });

  test('creates no user, link, permission set or session when an account hook declines the first link', async () => {
    const entry = person();
    const testApp = await createTestApp({
      createServer: createLdapTestServer(configureApp, {
        refuseAccount: (providerId) => providerId === 'ldap',
      }),
    });
    try {
      const response = await signInAs(testApp.request, entry);
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({
        code: 'LDAP_SIGN_IN_REFUSED',
      });
      expect(response.headers.getSetCookie()).toEqual([]);
      expect(
        await userByEmail(testApp.application, entry.email!),
      ).toBeUndefined();
      const links = await testApp.application.container
        .resolve(databaseManagerToken)
        .connection()
        .query.selectFrom('account')
        .select('id')
        .where('accountId', '=', entry.id)
        .execute();
      expect(links).toEqual([]);
    } finally {
      await testApp.close();
    }
  });

  test('rolls a new user back entirely when its initialization fails after a default permission set', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_default_first', 'ldap_init_group']);
    const group = 'CN=Init,OU=Groups,DC=example,DC=test';
    const entry = person({ groups: [group] });
    const sets = app.container.resolve(authorizationToken).permissionSets;
    const withTransaction = sets.withTransaction.bind(sets);
    const assigned: string[] = [];
    const spy = vi
      .spyOn(sets, 'withTransaction')
      .mockImplementation((transaction) => {
        const bound = withTransaction(transaction);
        return Object.assign(Object.create(bound) as typeof bound, {
          assign: async (input: Parameters<typeof bound.assign>[0]) => {
            const result = await bound.assign(input);
            assigned.push(input.permissionSet);
            return result;
          },
          replaceSubjectAssignments: () =>
            Promise.reject(new Error('injected')),
        });
      });
    try {
      await withLdapConfig(
        testApp,
        {
          users: { defaultPermissionSets: ['member', 'ldap_default_first'] },
          groups: {
            mappings: [{ group, permissionSets: ['ldap_init_group'] }],
          },
        },
        async () => {
          const response = await signInAs(request, entry);
          expect(response.status).toBe(500);
          expect(response.headers.getSetCookie()).toEqual([]);
        },
      );
    } finally {
      spy.mockRestore();
    }
    expect(assigned).toContain('ldap_default_first');
    expect(await userByEmail(app, entry.email!)).toBeUndefined();
    const assignments = (
      await app.container
        .resolve(authorizationToken)
        .permissionSets.listAssignments()
    ).filter((assignment) => assignment.permissionSet === 'ldap_default_first');
    expect(assignments).toEqual([]);
  });

  test('reads a ranged membership with the real directory client before assigning permission sets', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_ranged']);
    const group = 'CN=G2,OU=Groups,DC=example,DC=test';
    const entry = person();
    const guid = Buffer.from(entry.id.replace(/-/gu, ''), 'hex');
    // objectGUID stores its first three groups little-endian.
    for (const [start, length] of [
      [0, 4],
      [4, 2],
      [6, 2],
    ] as const)
      guid.subarray(start, start + length).reverse();
    let rangeSecond: Record<string, unknown> = {
      dn: entry.dn,
      'memberOf;range=2-*': [group],
    };
    const client = (options: ClientOptions): Client =>
      ({
        options,
        startTLS: async () => undefined,
        bind: async () => undefined,
        unbind: async () => undefined,
        search: async (
          _base: string,
          search: { attributes?: readonly string[] },
        ) =>
          search.attributes?.some((name) => name.includes(';range='))
            ? { searchEntries: [rangeSecond], searchReferences: [] }
            : {
                searchEntries: [
                  {
                    dn: entry.dn,
                    objectGUID: guid,
                    sAMAccountName: entry.username,
                    mail: entry.email,
                    displayName: entry.name,
                    userAccountControl: '512',
                    'memberOf;range=0-1': [
                      'CN=G0,OU=Groups,DC=example,DC=test',
                      'CN=G1,OU=Groups,DC=example,DC=test',
                    ],
                  },
                ],
                searchReferences: [],
              },
      }) as unknown as Client;
    directory.delegate = (settings, certificateAuthority) =>
      new LdapDirectory(settings, {
        createClient: client,
        certificateAuthority,
      });
    await withLdapConfig(
      testApp,
      { groups: { mappings: [{ group, permissionSets: ['ldap_ranged'] }] } },
      async () => {
        const user = await userOf(await signInAs(request, entry));
        expect(await setsOf(app, user.id)).toEqual(['ldap_ranged', 'member']);
        // A next range that skips values: incomplete, and the set stays.
        rangeSecond = { dn: entry.dn, 'memberOf;range=3-*': [] };
        const response = await signInAs(request, entry);
        expect(response.status).toBe(503);
        expect(await setsOf(app, user.id)).toEqual(['ldap_ranged', 'member']);
      },
    );
  });

  /** A local user, linked by username, and a mapped group whose set the sign-in would assign. */
  async function linkable(app: App) {
    await ensureSets(app, ['ldap_atomic']);
    const group = 'CN=Atomic,OU=Groups,DC=example,DC=test';
    const entry = person({ groups: [group] });
    const local = await app.container
      .resolve(userAdministrationServiceToken)
      .create({
        username: entry.username,
        email: `local.${entry.email}`,
        name: 'Local Name',
        password: 'local-only-password-123',
      });
    return {
      entry,
      local,
      config: {
        users: { linkExistingBy: ['username'] },
        groups: { mappings: [{ group, permissionSets: ['ldap_atomic'] }] },
      } satisfies LdapConfig,
    };
  }

  test('rolls the link back when assigning the permission sets fails', async ({
    app,
    request,
    testApp,
  }) => {
    const { entry, local, config } = await linkable(app);
    const sets = app.container.resolve(authorizationToken).permissionSets;
    const withTransaction = sets.withTransaction.bind(sets);
    const spy = vi
      .spyOn(sets, 'withTransaction')
      .mockImplementation((transaction) => {
        const bound = withTransaction(transaction);
        return Object.assign(Object.create(bound) as typeof bound, {
          replaceSubjectAssignments: () =>
            Promise.reject(new Error('injected')),
        });
      });
    try {
      await withLdapConfig(testApp, config, async () => {
        const response = await signInAs(request, entry);
        expect(response.status).toBe(500);
        expect(response.headers.getSetCookie()).toEqual([]);
      });
    } finally {
      spy.mockRestore();
    }
    expect(await accountsOf(app, local.id)).toEqual([]);
    expect(await setsOf(app, local.id)).toEqual(['member']);
    expect(await userByEmail(app, `local.${entry.email}`)).toMatchObject({
      name: 'Local Name',
    });
  });

  test('rolls the link and the permission sets back when the profile update fails', async ({
    app,
    request,
    testApp,
  }) => {
    const { entry, local, config } = await linkable(app);
    const auth = app.container.resolve(authenticationToken);
    const withTransaction = auth.withTransaction.bind(auth);
    const spy = vi
      .spyOn(auth, 'withTransaction')
      .mockImplementation((transaction, work) =>
        withTransaction(transaction, (operations) =>
          work({
            ...operations,
            updateUser: () => Promise.reject(new Error('injected')),
          }),
        ),
      );
    try {
      await withLdapConfig(testApp, config, async () => {
        expect((await signInAs(request, entry)).status).toBe(500);
      });
    } finally {
      spy.mockRestore();
    }
    expect(await accountsOf(app, local.id)).toEqual([]);
    expect(await setsOf(app, local.id)).toEqual(['member']);
  });

  test('refuses the sign-in and rolls the link back when a user hook declines the profile update', async () => {
    let declinedName: unknown;
    const testApp = await createTestApp({
      createServer: createLdapTestServer(configureApp, {
        refuseUser: (user, operation) =>
          operation === 'update' &&
          declinedName !== undefined &&
          user.name === declinedName,
      }),
    });
    try {
      const app = testApp.application;
      const { entry, local, config } = await linkable(app);
      declinedName = entry.name;
      await withLdapConfig(testApp, config, async () => {
        const response = await signInAs(testApp.request, entry);
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({
          code: 'LDAP_SIGN_IN_REFUSED',
        });
        expect(response.headers.getSetCookie()).toEqual([]);
      });
      expect(await accountsOf(app, local.id)).toEqual([]);
      expect(await setsOf(app, local.id)).toEqual(['member']);
      expect(await userByEmail(app, `local.${entry.email}`)).toMatchObject({
        name: 'Local Name',
      });
    } finally {
      await testApp.close();
    }
  });

  for (const [name, verdict] of [
    ['declines', true],
    ['fails on', 'throw'],
  ] as const)
    test(`creates no user, link or session when a user hook ${name} the new user`, async () => {
      const entry = person();
      const testApp = await createTestApp({
        createServer: createLdapTestServer(configureApp, {
          refuseUser: (user, operation) =>
            operation === 'create' && user.email === entry.email
              ? verdict
              : false,
        }),
      });
      try {
        const response = await signInAs(testApp.request, entry);
        expect(response.status).toBeGreaterThanOrEqual(400);
        expect(response.headers.getSetCookie()).toEqual([]);
        expect(
          await userByEmail(testApp.application, entry.email!),
        ).toBeUndefined();
        expect(
          await testApp.application.container
            .resolve(databaseManagerToken)
            .connection()
            .query.selectFrom('account')
            .select('id')
            .where('accountId', '=', entry.id)
            .execute(),
        ).toEqual([]);
      } finally {
        await testApp.close();
      }
    });

  test('keeps a committed user and link when the session hook then refuses, and sets no cookie', async () => {
    const entry = person();
    const testApp = await createTestApp({
      createServer: createLdapTestServer(configureApp, {
        refuseSession: () => true,
      }),
    });
    try {
      const response = await signInAs(testApp.request, entry);
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.headers.getSetCookie()).toEqual([]);
      const user = await userByEmail(testApp.application, entry.email!);
      expect(user).toBeDefined();
      expect(await accountsOf(testApp.application, user!.id)).toEqual([
        { providerId: 'ldap', accountId: entry.id },
      ]);
    } finally {
      await testApp.close();
    }
  });

  test('changes no permission set when the directory returns an incomplete membership', async ({
    app,
    request,
    testApp,
  }) => {
    await ensureSets(app, ['ldap_partial']);
    const group = 'CN=Partial,OU=Groups,DC=example,DC=test';
    const entry = person({ groups: [group] });
    await withLdapConfig(
      testApp,
      { groups: { mappings: [{ group, permissionSets: ['ldap_partial'] }] } },
      async () => {
        const user = await userOf(await signInAs(request, entry));
        expect(await setsOf(app, user.id)).toEqual(['ldap_partial', 'member']);
        directory.failWith = new DirectoryUnavailableError(
          'groups',
          'GROUPS_INCOMPLETE',
        );
        const response = await signInAs(request, entry);
        expect(response.status).toBe(503);
        expect(await setsOf(app, user.id)).toEqual(['ldap_partial', 'member']);
      },
    );
  });
});

describe('how the application composes ldap()', () => {
  const options = (extra: LdapTestAppOptions) => ({
    createServer: createLdapTestServer(configureApp, extra),
  });

  test('refuses to start with LDAP enabled but no ldap(), or with two', async () => {
    await expect(
      createTestApp(options({ authPlugins: () => [] })),
    ).rejects.toThrow(/auth\.plugins has no ldap\(runtime\)/u);
    await expect(
      createTestApp(
        options({ authPlugins: (runtime) => [ldap(runtime), ldap(runtime)] }),
      ),
    ).rejects.toThrow(/more than one ldap\(runtime\)/u);
  });

  test('reports the method as not configured and serves no endpoint when the application leaves ldap() out', async () => {
    const testApp = await createTestApp({
      createServer: createLdapTestServer(
        (app) => {
          configureApp(app);
          app.config.mergeDefaults({ ldap: { enabled: false } });
        },
        { authPlugins: () => [] },
      ),
    });
    try {
      const entry = person();
      expect((await signInAs(testApp.request, entry)).status).toBe(404);
      const methods = testApp.application.container
        .resolve(signInMethodsToken)
        .list();
      expect(
        methods.find((method) => method.id === 'ldap')?.describe(),
      ).toEqual({
        status: 'notConfigured',
      });
      expect(
        (
          await testApp.application.container
            .resolve(authLdapServiceToken)
            .view()
        ).endpointInstalled,
      ).toBe(false);
    } finally {
      await testApp.close();
    }
  });

  test('refuses to start when auth.plugins is left out, or holds a plugin that only borrows the id', async () => {
    await expect(
      createTestApp(options({ authPlugins: () => undefined })),
    ).rejects.toThrow(/auth\.plugins has no ldap\(runtime\)/u);
    await expect(
      createTestApp(options({ authPlugins: () => [{ id: 'ldap' }] })),
    ).rejects.toThrow(/auth\.plugins has no ldap\(runtime\)/u);
  });

  test('refuses, at startup and on every reload, permission sets the application has no authorization plugin to assign', async () => {
    const withSets: LdapConfig = {
      users: { defaultPermissionSets: ['ldap_staff'] },
    };
    await expect(
      createTestApp({
        createServer: createLdapTestServer(
          (app) => {
            configureApp(app);
            app.config.mergeDefaults({
              ldap: withSets as Record<string, never>,
            });
          },
          { withoutAuthorization: true },
        ),
      }),
    ).rejects.toThrow(/needs the authorization plugin/u);
    const testApp = await createTestApp(
      options({ withoutAuthorization: true }),
    );
    try {
      const service =
        testApp.application.container.resolve(authLdapServiceToken);
      for (const change of [
        withSets,
        {
          groups: {
            mappings: [
              {
                group: 'CN=Staff,OU=Groups,DC=example,DC=test',
                permissionSets: ['ldap_staff'],
              },
            ],
          },
        },
      ])
        await expect(setLdapConfig(testApp, change)).rejects.toThrow(
          /needs the authorization plugin/u,
        );
      expect(service.settings().users.defaultPermissionSets).toEqual([]);
      expect(service.settings().groups.mappings).toEqual([]);
      // What needs nothing more still applies.
      await setLdapConfig(testApp, { label: 'Contoso AD' });
      expect(service.settings().label).toBe('Contoso AD');
      expect((await signInAs(testApp.request, person())).status).toBe(200);
    } finally {
      await testApp.close();
    }
  });

  test('refuses a malformed reload with its own issue and keeps the running settings', async ({
    app,
    testApp,
  }) => {
    const service = app.container.resolve(authLdapServiceToken);
    const before = service.settings();
    try {
      const error = await setLdapConfig(testApp, {
        groups: { mappings: 'CN=Staff,DC=example,DC=test' as never },
      }).then(
        () => undefined,
        (reason: unknown) => reason,
      );
      // Right after the refusal, before anything restores the file, the running settings are the previous ones.
      expect(service.settings()).toEqual(before);
      expect(String(error)).toMatch(
        /must be a list of \{ group, permissionSets \}/u,
      );
      expect(String(error)).not.toMatch(/is not a function|Cannot read/u);
    } finally {
      await setLdapConfig(testApp, undefined);
    }
  });

  test('refuses a provider id that password sign-in already uses for its accounts', async () => {
    const testApp = await createTestApp(options({}));
    try {
      await expect(
        setLdapConfig(testApp, { providerId: 'credential' }),
      ).rejects.toThrow(/already the account provider id/u);
      expect(
        testApp.application.container.resolve(authLdapServiceToken).settings()
          .providerId,
      ).toBe('ldap');
    } finally {
      await testApp.close();
    }
  });

  test('refuses to turn LDAP on by a reload while the application serves no ldap()', async () => {
    const testApp = await createTestApp({
      createServer: createLdapTestServer(
        (app) => {
          configureApp(app);
          app.config.mergeDefaults({ ldap: { enabled: false } });
        },
        { authPlugins: () => undefined },
      ),
    });
    try {
      await expect(setLdapConfig(testApp, { enabled: true })).rejects.toThrow(
        /auth\.plugins has no ldap\(runtime\)/u,
      );
      expect(
        testApp.application.container.resolve(authLdapServiceToken).settings()
          .enabled,
      ).toBe(false);
      expect((await signInAs(testApp.request, person())).status).toBe(404);
    } finally {
      await testApp.close();
    }
  });

  /** Server options for an application with LDAP off and the given composition. */
  const disabled = (extra: LdapTestAppOptions) => ({
    createServer: createLdapTestServer((app) => {
      configureApp(app);
      app.config.mergeDefaults({ ldap: { enabled: false } });
    }, extra),
  });

  test('refuses an ldap() made without a runtime, even with LDAP off, and checks every plugin with the id, whichever comes first', async () => {
    for (const server of [
      options({ authPlugins: () => [ldap({})] }),
      disabled({ authPlugins: () => [ldap({})] }),
      disabled({ authPlugins: (runtime) => [ldap(runtime), ldap({})] }),
      disabled({ authPlugins: (runtime) => [ldap({}), ldap(runtime)] }),
    ])
      await expect(createTestApp(server)).rejects.toThrow(
        /not made with this application’s runtime/u,
      );
  });

  test('refuses an ldap() made for another application, even with LDAP off', async () => {
    let shared: ReturnType<typeof ldap> | undefined;
    const sharing = {
      authPlugins: (runtime: Parameters<typeof ldap>[0]) => [
        (shared ??= ldap(runtime)),
      ],
    };
    const first = await createTestApp(options(sharing));
    try {
      const entry = person();
      expect((await signInAs(first.request, entry)).status).toBe(200);
      expect(
        (await first.application.container.resolve(authLdapServiceToken).view())
          .endpointInstalled,
      ).toBe(true);
      const calls = directory.calls.length;
      // Enabled or not, the second application does not start with the first one's endpoint, so it can neither
      // answer an LDAP sign-in with the first one's service nor be switched on by a reload.
      await expect(createTestApp(options(sharing))).rejects.toThrow(
        /not made with this application’s runtime/u,
      );
      await expect(createTestApp(disabled(sharing))).rejects.toThrow(
        /not made with this application’s runtime/u,
      );
      expect(directory.calls.length).toBe(calls);
    } finally {
      await first.close();
    }
  });

  test('keeps two applications in one process apart', async () => {
    const other = await createTestApp({
      createServer: createLdapTestServer((app) => {
        configureApp(app);
        app.config.mergeDefaults({ ldap: { providerId: 'ldap-b' } });
      }),
    });
    const first = await createTestApp(options({}));
    try {
      const entry = person();
      const inFirst = await userOf(await signInAs(first.request, entry));
      const inOther = await userOf(await signInAs(other.request, entry));
      expect(await accountsOf(first.application, inFirst.id)).toEqual([
        { providerId: 'ldap', accountId: entry.id },
      ]);
      const otherLinks = await other.application.container
        .resolve(databaseManagerToken)
        .connection()
        .query.selectFrom('account')
        .select(['providerId'])
        .where('userId', '=', inOther.id)
        .execute();
      expect(otherLinks).toEqual([{ providerId: 'ldap-b' }]);
      await setLdapConfig(other, { enabled: false });
      expect((await signInAs(other.request, entry)).status).toBe(404);
      expect((await signInAs(first.request, entry)).status).toBe(200);
    } finally {
      await first.close();
      await other.close();
    }
  });

  for (const [setting, withoutPublicOrigin] of [
    ['with publicOrigin', false],
    ['without publicOrigin', true],
  ] as const)
    test(`never serves an ldap() made for another application from an application without the LDAP server plugin (${setting})`, async () => {
      let shared: ReturnType<typeof ldap> | undefined;
      const sharing = (runtime: Parameters<typeof ldap>[0]) => [
        (shared ??= ldap(runtime)),
      ];
      const owner = await createTestApp(
        options({ authPlugins: sharing, withoutPublicOrigin }),
      );
      try {
        const entry = person();
        const calls = directory.calls.length;
        // It starts, and the foreign endpoint refuses before anything reaches the directory or the database; the
        // rest of its authentication keeps working.
        const receiving = await createTestApp(
          options({
            authPlugins: sharing,
            withoutPublicOrigin,
            withoutLdapServerPlugin: true,
          }),
        );
        try {
          const response = await signInAs(receiving.request, entry);
          expect(response.status).toBe(404);
          expect(await response.json()).toMatchObject({
            code: 'LDAP_SIGN_IN_DISABLED',
          });
          expect((await receiving.request('/auth/get-session')).status).toBe(
            200,
          );
          expect(response.headers.getSetCookie()).toEqual([]);
          expect(
            await userByEmail(receiving.application, entry.email!),
          ).toBeUndefined();
          const accounts = await receiving.application.container
            .resolve(databaseManagerToken)
            .connection()
            .query.selectFrom('account')
            .select('id')
            .where('providerId', '=', 'ldap')
            .execute();
          expect(accounts).toEqual([]);
        } finally {
          await receiving.close();
        }
        expect(directory.calls.length).toBe(calls);
        // The owner keeps working.
        expect((await signInAs(owner.request, entry)).status).toBe(200);
      } finally {
        await owner.close();
      }
    });

  test('signs in end to end when Better Auth derives its base URL from each request, as an application without publicOrigin does', async () => {
    const testApp = await createTestApp(options({ withoutPublicOrigin: true }));
    try {
      // The fixture really leaves the origin out, so Better Auth has no fixed base URL (it keeps an empty one).
      expect(
        testApp.application.config.get<{ publicOrigin?: string }>('app'),
      ).not.toHaveProperty('publicOrigin');
      const context = (await testApp.application.container
        .resolve(authenticationToken)
        .administrationContext()) as { options: { baseURL?: unknown } };
      expect(context.options.baseURL).toBeFalsy();
      const entry = person();
      const response = await signInAs(testApp.request, entry);
      expect(response.status).toBe(200);
      const cookie = sessionCookie(response);
      const session = await testApp.request('/auth/get-session', {
        headers: { cookie },
      });
      expect(await session.json()).toMatchObject({
        user: { email: entry.email },
      });
      const wrong = await signInAs(testApp.request, {
        ...entry,
        password: 'Wrong-Password-1',
      });
      expect(wrong.status).toBe(401);
    } finally {
      await testApp.close();
    }
  });

  test('works whichever order the server plugins are listed in', async () => {
    const testApp = await createTestApp(options({ ldapFirst: true }));
    try {
      expect((await signInAs(testApp.request, person())).status).toBe(200);
    } finally {
      await testApp.close();
    }
  });
});

describe('the administrator routes', () => {
  test('publishes one independently guarded endpoint for each ejectable operation', async ({
    app,
  }) => {
    expect(
      await validateEjectableManifest(
        path.resolve(import.meta.dirname, '../..'),
      ),
    ).toEqual([]);
    for (const [operationId, file] of Object.entries(
      metadata.nocobase.ejectable.server,
    )) {
      const { default: contribution } = (await import(`../../${file}`)) as {
        default: AppApiRouteContribution<AppPluginApplication>;
      };
      expect(authLdap.routes).toContain(contribution);
      const router = await contribution.createRouter(
        app as AppPluginApplication,
      );
      const declarations = inspectApiRoutes(router, '');
      expect(declarations).toEqual([expect.objectContaining({ operationId })]);
      const { method, path: routePath } = declarations[0]!;
      const response = await router.request(routePath, { method });
      expect({ operationId, status: response.status }).toEqual({
        operationId,
        status: 401,
      });
    }
  });

  test('declares every route for the API document, and the sign-in endpoint as a public POST', async ({
    app,
    testApp,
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
    ).toMatchObject({
      operationId: 'authLdapTestConnection',
    });
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    const swagger = (await (await admin.fetch('/swagger')).json()) as {
      paths: Record<
        string,
        Record<string, { security?: unknown[]; requestBody?: unknown }>
      >;
    };
    const [signInPath] = Object.keys(swagger.paths).filter((key) =>
      key.endsWith('/api/auth/sign-in/ldap'),
    );
    expect(Object.keys(swagger.paths[signInPath!]!)).toEqual(['post']);
    expect(swagger.paths[signInPath!]!.post).toMatchObject({
      security: [],
      requestBody: expect.anything(),
    });
  });

  test('shows the settings with sanitized servers and runs the connection test, never with the bind password', async ({
    testApp,
  }) => {
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    const settings = await admin.fetch('/authLdap/settings');
    expect(settings.status).toBe(200);
    const text = await settings.text();
    for (const secret of SECRETS) expect(text).not.toContain(secret);
    expect(JSON.parse(text)).toMatchObject({
      data: {
        enabled: true,
        endpointInstalled: true,
        urls: ['ldaps://dc1.example.test', 'ldaps://dc2.example.test:636'],
        bindDn: BASE.bindDn,
        bindPasswordConfigured: true,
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
    expect(tested.headers.get('cache-control') ?? '').not.toContain('public');
    for (const secret of SECRETS) expect(result).not.toContain(secret);
    // Nor in what the browser may read, nor in the API document.
    const published = JSON.stringify(
      (
        testApp.application.config as unknown as {
          publicValues(): Record<string, unknown>;
        }
      ).publicValues(),
    );
    const swagger = await (await admin.fetch('/swagger')).text();
    for (const secret of SECRETS) {
      expect(published).not.toContain(secret);
      expect(swagger).not.toContain(secret);
    }
    // A reload the key cannot be read with is refused with a message that quotes neither.
    const refused = await setLdapConfig(testApp, {
      tls: { passphrase: 'Wrong-Passphrase-Never-Returned' },
    }).then(
      () => undefined,
      (reason: unknown) => reason,
    );
    await setLdapConfig(testApp, undefined);
    const serialized = `${String(refused)} ${JSON.stringify(refused)}`;
    expect(serialized).toMatch(/tls\.key/u);
    for (const secret of [...SECRETS, 'Wrong-Passphrase-Never-Returned'])
      expect(serialized).not.toContain(secret);
    expect(JSON.parse(result)).toMatchObject({
      data: {
        ok: true,
        url: 'ldaps://DC1.example.test',
        stages: [
          { stage: 'connect', status: 'ok', code: 'CONNECTED' },
          expect.anything(),
        ],
      },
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

  test('refuses the routes to anonymous callers and to people without the permissions; reading the settings does not allow a test', async ({
    app,
    request,
  }) => {
    expect((await request('/authLdap/settings')).status).toBe(401);
    const cookie = sessionCookie(await signInAs(request, person()));
    const testConnection = (headers: Record<string, string>) =>
      request('/authLdap/connection/test', {
        method: 'POST',
        headers: {
          ...headers,
          origin: ORIGIN,
          'content-type': 'application/json',
        },
        body: '{}',
      });
    expect(
      (await request('/authLdap/settings', { headers: { cookie } })).status,
    ).toBe(403);
    expect((await testConnection({ cookie })).status).toBe(403);

    const reader = person();
    const readerResponse = await signInAs(request, reader);
    const readerId = (await userOf(readerResponse.clone())).id;
    const authz = app.container.resolve(authorizationToken);
    if (!(await authz.permissionSets.get('ldap_settings_readers')))
      await authz.permissionSets.create({
        key: 'ldap_settings_readers',
        grants: [authz.settings.grant('authentication.settings', ['read'])],
      });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: readerId },
      permissionSet: 'ldap_settings_readers',
    });
    const readerCookie = sessionCookie(readerResponse);
    expect(
      (
        await request('/authLdap/settings', {
          headers: { cookie: readerCookie },
        })
      ).status,
    ).toBe(200);
    expect((await testConnection({ cookie: readerCookie })).status).toBe(403);
  });

  test('counts connection tests per person in the application caching service, in a one-minute window', async ({
    app,
    request,
  }) => {
    // A counter store standing in for a shared one such as Redis, with a clock of its own.
    let now = 0;
    const store = new Map<string, { count: number; expires: number }>();
    const increments: unknown[][] = [];
    let failing = false;
    const caching = app.container.resolve(cachingToken);
    const getCounter = caching.getCounter.bind(caching);
    const spy = vi.spyOn(caching, 'getCounter').mockImplementation((options) =>
      options.namespace === 'auth-ldap-connection-tests'
        ? ({
            ...getCounter(options),
            increment: async (key: string, amount = 1, ttl?: number) => {
              increments.push([options.namespace, key, amount, ttl]);
              if (failing) throw new Error('the counter store is down');
              const entry = store.get(key);
              if (entry && entry.expires > now) {
                entry.count += amount;
                return entry.count;
              }
              store.set(key, { count: amount, expires: now + ttl! });
              return amount;
            },
          } as ReturnType<typeof getCounter>)
        : getCounter(options),
    );
    const authz = app.container.resolve(authorizationToken);
    const key = `ldap_counted_${sequence}`;
    await authz.permissionSets.create({
      key,
      grants: [
        authz.settings.grant(LDAP_DIRECTORY_SETTINGS, [
          LDAP_TEST_CONNECTION_ACTION,
        ]),
      ],
    });
    const tester = async () => {
      const response = await signInAs(request, person());
      const { id } = await userOf(response.clone());
      await authz.permissionSets.assign({
        subject: { type: 'user', id },
        permissionSet: key,
      });
      return { id, cookie: sessionCookie(response) };
    };
    const test = (cookie: string) =>
      request('/authLdap/connection/test', {
        method: 'POST',
        headers: { cookie, origin: ORIGIN, 'content-type': 'application/json' },
        body: '{}',
      });
    try {
      const [first, second] = [await tester(), await tester()];
      for (let attempt = 0; attempt < 6; attempt += 1)
        expect((await test(first.cookie)).status).toBe(200);
      const refused = await test(first.cookie);
      expect(refused.status).toBe(429);
      expect(refused.headers.get('retry-after')).toBe('60');
      // Every person has a limit of their own.
      expect((await test(second.cookie)).status).toBe(200);
      expect(increments.at(0)).toEqual([
        'auth-ldap-connection-tests',
        first.id,
        1,
        60_000,
      ]);
      expect(increments.at(-1)?.[1]).toBe(second.id);
      // The window ends a minute after the first test.
      now = 60_000;
      expect((await test(first.cookie)).status).toBe(200);
      // A counter that cannot count refuses the test before the directory is asked.
      failing = true;
      const calls = directory.calls.length;
      expect((await test(second.cookie)).status).toBe(500);
      expect(directory.calls.length).toBe(calls);
    } finally {
      spy.mockRestore();
    }
  });

  test('limits connection tests per person and records them in the audit log without the user name or the result', async ({
    app,
    request,
  }) => {
    const tester = person();
    const response = await signInAs(request, tester);
    const testerId = (await userOf(response.clone())).id;
    const authz = app.container.resolve(authorizationToken);
    await authz.permissionSets.create({
      key: `ldap_testers_${sequence}`,
      grants: [
        authz.settings.grant(LDAP_DIRECTORY_SETTINGS, [
          LDAP_TEST_CONNECTION_ACTION,
        ]),
      ],
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: testerId },
      permissionSet: `ldap_testers_${sequence}`,
    });
    const cookie = sessionCookie(response);
    const before = auditEvents.length;
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 7; attempt += 1)
      statuses.push(
        (
          await request('/authLdap/connection/test', {
            method: 'POST',
            headers: {
              cookie,
              origin: ORIGIN,
              'content-type': 'application/json',
            },
            body: JSON.stringify({ username: 'looked-up-name' }),
          })
        ).status,
      );
    expect(statuses).toEqual([200, 200, 200, 200, 200, 200, 429]);
    await vi.waitFor(() =>
      expect(
        auditEvents
          .slice(before)
          .filter((event) => event.action === 'authLdap:testConnection'),
      ).toHaveLength(7),
    );
    const recorded = JSON.stringify(auditEvents.slice(before));
    expect(recorded).not.toContain('looked-up-name');
    expect(recorded).not.toContain('Secret Person');
    for (const secret of SECRETS) expect(recorded).not.toContain(secret);
  });

  test('records successful and refused LDAP sign-ins in the audit log without the password', async ({
    request,
  }) => {
    const entry = person();
    const before = auditEvents.length;
    expect((await signInAs(request, entry)).status).toBe(200);
    expect(
      (await signInAs(request, { ...entry, password: 'Wrong-Password-1' }))
        .status,
    ).toBe(401);
    await vi.waitFor(() =>
      expect(
        auditEvents
          .slice(before)
          .filter((event) => event.action === 'auth:signIn'),
      ).toHaveLength(2),
    );
    const events = auditEvents
      .slice(before)
      .filter((event) => event.action === 'auth:signIn');
    expect(events.map((event) => event.outcome)).toEqual([
      'success',
      'failure',
    ]);
    const recorded = JSON.stringify(events);
    expect(recorded).not.toContain(entry.password);
    expect(recorded).not.toContain('Wrong-Password-1');
  });
});

describe('rate limiting', () => {
  test('limits LDAP sign-in attempts like password sign-in', async () => {
    const app = await createTestApp({
      createServer: createLdapTestServer(configureApp),
      config: { auth: { rateLimit: { enabled: true, storage: 'memory' } } },
    });
    try {
      const attempt = (route: string, body: unknown) =>
        app.request(route, {
          method: 'POST',
          headers: { origin: ORIGIN, 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
      const statuses = async (route: string, body: unknown) => {
        const result: number[] = [];
        for (let index = 0; index < 4; index += 1)
          result.push((await attempt(route, body)).status);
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
