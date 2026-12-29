// LDAP authenticators in a running application: added and changed through the Authentication settings' own API, each
// connected to a directory of its own.
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { signInMethodsToken } from '@nocobase/app-plugin-authentication/server';
import type { Application } from '@nocobase/app-server/application';
import { configStoreRegistryToken } from '@nocobase/app-server/config';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
  ldapDirectoryFactoryToken,
  type LdapConfig,
} from '../../server/index.js';
import {
  createLdapTestServer,
  ORIGIN,
  sessionCookie,
  setLdapConfig,
} from '../helpers/app.js';
import { FakeDirectory, type FakeEntry } from '../helpers/fake-directory.js';

const SETTINGS = '/authentication/settings/authenticators';
const HEAD_OFFICE = 'ldaps://ad.example.test';
const FACTORY = 'ldap://ldap.factory.test';
const SECRET = 'service-account-secret-never-returned';

/** The directories the application can reach, by the address of their first server. */
const directories = new Map([
  [HEAD_OFFICE, new FakeDirectory()],
  [FACTORY, new FakeDirectory()],
]);

const person = (
  server: string,
  username: string,
  change: Partial<FakeEntry> = {},
): FakeEntry => {
  const entry: FakeEntry = {
    dn: `CN=${username},DC=example,DC=test`,
    id: '00000000-0000-4000-8000-000000000001',
    username,
    email: `${username}@example.test`,
    name: username,
    groups: [],
    password: `${username}-password`,
    ...change,
  };
  directories.get(server)!.add(entry);
  return entry;
};

type Snapshot = {
  readonly revision: string;
  readonly entries: Record<string, unknown>;
};

/** Stands in for the store an application saves its settings in. */
class MemoryStoreProvider extends ServiceProvider<Application> {
  public readonly name = 'memory-config-store';

  public override register(): void {
    let snapshot: Snapshot = { revision: '1', entries: {} };
    this.app.container.resolve(configStoreRegistryToken).register(
      'memory',
      () =>
        ({
          name: 'memory',
          shared: true,
          supportsSecrets: true,
          read: () => Promise.resolve(snapshot),
          write: (
            changes: readonly { op: string; path: string; value?: unknown }[],
          ) => {
            const entries = { ...snapshot.entries };
            for (const { op, path, value } of changes)
              if (op === 'set') entries[path] = value;
              else delete entries[path];
            snapshot = {
              revision: String(Number(snapshot.revision) + 1),
              entries,
            };
            return Promise.resolve(snapshot);
          },
        }) as never,
    );
  }
}

const LEGACY: LdapConfig = {
  enabled: true,
  url: [HEAD_OFFICE],
  bindDn: 'CN=svc,DC=example,DC=test',
  bindPassword: SECRET,
  userSearch: { base: 'DC=example,DC=test' },
};

const headOffice = {
  label: 'Head office',
  directoryType: 'activeDirectory',
  url: [HEAD_OFFICE],
  bindDn: 'CN=svc,DC=example,DC=test',
  bindPassword: SECRET,
  userSearch: { base: 'DC=example,DC=test' },
  attributes: { id: 'objectGUID' },
};
const factory = {
  directoryType: 'openldap',
  url: [FACTORY],
  userSearch: { base: 'ou=people,dc=factory,dc=test' },
  attributes: { id: 'entryUUID' },
};

it('works in an application without the ldap section, which then lists no method for it', async () => {
  const app = await createTestApp({
    createServer: createLdapTestServer(
      (application) => {
        application.container.instance(
          ldapDirectoryFactoryToken,
          directories.get(FACTORY)!.factory,
        );
        application.config.mergeDefaults({
          auth: { authenticators: { factory: { type: 'ldap', ...factory } } },
        });
      },
      { authPlugins: () => [] },
    ),
  });
  try {
    expect(
      app.application.container
        .resolve(signInMethodsToken)
        .list()
        .map(({ id }) => id),
    ).not.toContain('ldap');
    const { username, password } = person(FACTORY, 'first');
    const response = await app.request('/auth/sign-in/ldap/factory', {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    expect(response.status).toBe(200);
  } finally {
    await app.close();
  }
});

describe('LDAP authenticators', () => {
  let app: TestApp;
  let admin: Awaited<ReturnType<typeof signIn>>;

  const send = async (method: string, path: string, body?: object) => {
    const response = await admin.fetch(path, {
      method,
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const text = await response.text();
    return {
      status: response.status,
      text,
      body: (text ? JSON.parse(text) : undefined) as {
        data: Record<string, unknown>;
        error: { reason: string; metadata: Record<string, unknown> };
      },
    };
  };
  const revision = () =>
    (
      app.application.config as unknown as {
        revisions(): { store: string };
      }
    ).revisions().store;
  const add = (name: string, values: object, extra: object = {}) =>
    send('POST', SETTINGS, {
      revision: revision(),
      name,
      type: 'ldap',
      values,
      ...extra,
    });
  const change = (name: string, values: object, extra: object = {}) =>
    send('PATCH', `${SETTINGS}/${name}`, {
      revision: revision(),
      values,
      ...extra,
    });
  const remove = (name: string) =>
    send('DELETE', `${SETTINGS}/${name}?revision=${revision()}`);
  const directorySignIn = (
    path: string,
    { username, password }: Pick<FakeEntry, 'username' | 'password'>,
  ) =>
    app.request(`/auth/sign-in/ldap${path}`, {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  const userIdOf = async (response: Response) => {
    expect(response.status).toBe(200);
    return ((await response.json()) as { user: { id: string } }).user.id;
  };
  const accountsOf = async (userId: string) =>
    (
      await app.application.container
        .resolve(databaseManagerToken)
        .connection()
        .query.selectFrom('account')
        .select(['providerId', 'accountId'])
        .where('userId', '=', userId)
        .execute()
    ).map(({ providerId, accountId }) => [providerId, accountId]);

  beforeAll(async () => {
    app = await createTestApp({
      createServer: createLdapTestServer((application) => {
        application.container.instance(
          ldapDirectoryFactoryToken,
          (settings, ...rest) =>
            directories.get(settings.urls[0]!)!.factory(settings, ...rest),
        );
        application.addServiceProvider(MemoryStoreProvider);
        application.config.mergeDefaults({
          config: { store: { type: 'memory' } },
          auth: {
            authenticators: {
              plant: {
                ...headOffice,
                type: 'ldap',
                deadline: 7_000,
                userDnTemplate: '{{username}}@example.test',
              },
            },
          },
          ldap: LEGACY as Record<string, never>,
        });
      }),
    });
    admin = await signIn(app, DEFAULT_ADMIN_CREDENTIALS);
  }, 60_000);
  afterAll(() => app?.close());
  afterEach(() => {
    for (const directory of directories.values()) directory.down = false;
  });

  it('signs people in with two directories at once, each linking its own accounts', async () => {
    expect(await add('corp', headOffice)).toMatchObject({
      status: 201,
      body: { data: { status: 'active' } },
    });
    expect(await add('factory', factory)).toMatchObject({
      status: 201,
      body: { data: { status: 'active' } },
    });
    const entries = (
      (await (await app.request('/authentication/signIn')).json()) as {
        data: { name: string }[];
      }
    ).data;
    expect(entries.filter(({ name }) => /corp|factory/u.test(name))).toEqual([
      expect.objectContaining({
        name: 'corp',
        type: 'ldap',
        mode: 'form',
        label: 'Head office',
      }),
      expect.objectContaining({
        name: 'factory',
        type: 'ldap',
        mode: 'form',
        label: 'factory',
      }),
    ]);

    // The same external id in two directories is two people.
    const ada = person(HEAD_OFFICE, 'ada');
    const bob = person(FACTORY, 'bob');
    const adaId = await userIdOf(await directorySignIn('/corp', ada));
    const bobId = await userIdOf(await directorySignIn('/factory', bob));
    expect(bobId).not.toBe(adaId);
    expect(await accountsOf(adaId)).toEqual([['corp', ada.id]]);
    expect(await accountsOf(bobId)).toEqual([['factory', bob.id]]);
    expect((await directorySignIn('/factory', ada)).status).toBe(401);
    expect(await userIdOf(await directorySignIn('/corp', ada))).toBe(adaId);

    // An ldap:// server uses StartTLS without a setting.
    expect(directories.get(FACTORY)!.calls.at(-1)).toMatchObject({
      startTls: true,
      allowInsecureTransport: false,
      providerId: 'factory',
    });

    // One directory that is down, or turned off, leaves the other as it is.
    directories.get(FACTORY)!.down = true;
    expect((await directorySignIn('/factory', bob)).status).toBe(503);
    expect((await directorySignIn('/corp', ada)).status).toBe(200);
    expect((await change('factory', {}, { enabled: false })).status).toBe(200);
    expect((await directorySignIn('/factory', bob)).status).toBe(404);
    expect((await directorySignIn('/corp', ada)).status).toBe(200);
  });

  it('signs the users of the ldap section in through an authenticator named after its providerId', async () => {
    const grace = person(HEAD_OFFICE, 'grace', {
      id: '00000000-0000-4000-8000-000000000002',
    });
    const before = await userIdOf(await directorySignIn('', grace));
    expect(await accountsOf(before)).toEqual([['ldap', grace.id]]);
    // Beside the section, which keeps working, then in its place.
    expect(await add('ldap', headOffice)).toMatchObject({
      status: 201,
      body: { data: { status: 'active' } },
    });
    expect(await userIdOf(await directorySignIn('/ldap', grace))).toBe(before);
    expect(await userIdOf(await directorySignIn('', grace))).toBe(before);
    await setLdapConfig(app, { enabled: false });
    try {
      expect((await directorySignIn('', grace)).status).toBe(404);
      const after = await directorySignIn('/ldap', grace);
      expect(sessionCookie(after)).toContain('session_token=');
      expect(await userIdOf(after)).toBe(before);
      expect(await accountsOf(before)).toEqual([['ldap', grace.id]]);
    } finally {
      await setLdapConfig(app, undefined);
    }
    expect((await remove('ldap')).status).toBe(200);
  });

  it('asks again for the password of the service account when a server is added, and never returns it', async () => {
    const { text, body } = await send('GET', SETTINGS);
    expect(text).not.toContain(SECRET);
    expect(
      (body.data as unknown as { name: string }[]).find(
        ({ name }) => name === 'corp',
      ),
    ).toMatchObject({ secrets: { bindPassword: true } });
    const url = [HEAD_OFFICE, 'ldaps://elsewhere.example.net'];
    expect(await change('corp', { url })).toMatchObject({
      status: 400,
      body: {
        error: {
          reason: 'AUTHENTICATION_AUTHENTICATOR_SECRET_REQUIRED',
          metadata: { fields: ['bindPassword'] },
        },
      },
    });
    expect((await change('corp', { url, bindPassword: SECRET })).status).toBe(
      200,
    );
    // Taking a server away reaches no new one.
    expect((await change('corp', { url: [HEAD_OFFICE] })).status).toBe(200);
  });

  it('asks before the attribute people are recognized by changes, but not for the directory type alone', async () => {
    expect((await change('corp', { directoryType: 'openldap' })).status).toBe(
      200,
    );
    const attributes = { id: 'entryUUID' };
    expect(await change('corp', { attributes })).toMatchObject({
      status: 400,
      body: {
        error: {
          reason: 'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED',
          metadata: { linkedAccountCount: 1, fields: ['attributes.id'] },
        },
      },
    });
    expect(
      (
        await change(
          'corp',
          { directoryType: 'activeDirectory', attributes },
          { confirmIdentityChange: true },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await change(
          'corp',
          { attributes: { id: 'objectGUID' } },
          { confirmIdentityChange: true },
        )
      ).status,
    ).toBe(200);
  });

  it.each([
    ['a server that is no LDAP address', { url: ['https://ad.example.test'] }],
    ['servers written as one text', { url: `${HEAD_OFFICE},${FACTORY}` }],
    ['no external ID attribute', { attributes: {} }],
    ['another external ID attribute', { attributes: { id: 'objectSid' } }],
    ['no user search base', { userSearch: {} }],
    ['a service account without a password', { bindPassword: undefined }],
    [
      'a filter that matches everybody',
      {
        userSearch: { base: 'DC=example', filter: '(objectClass=person)' },
      },
    ],
    ['the path of a CA file', { tls: { ca: '/etc/passwd' } }],
    [
      'the mask of a permission set the settings hide',
      { users: { defaultPermissionSets: ['[redacted]', 'staff'] } },
    ],
  ])('refuses %s', async (_case, values) => {
    const answer = await add('refused', { ...headOffice, ...values });
    expect(answer.status).toBe(400);
    expect(answer.text).not.toContain(SECRET);
    expect(JSON.stringify((await send('GET', SETTINGS)).body)).not.toContain(
      'refused',
    );
  });

  it('refuses the provider id of another sign-in method as a name', async () => {
    expect(
      (
        await send('POST', SETTINGS, {
          revision: revision(),
          name: 'code-host',
          type: 'social',
          values: {
            provider: 'github',
            clientId: 'github-id',
            clientSecret: 'github-secret',
          },
        })
      ).status,
    ).toBe(201);
    const refused = await add('github', headOffice);
    expect(refused.status).toBe(400);
    expect(refused.text).toContain('authenticators.code-host');
  });

  it('keeps what only the deployment sets when the rest is changed, and refuses to change it', async () => {
    expect((await change('plant', { label: 'Plant' })).status).toBe(200);
    const eve = person(HEAD_OFFICE, 'eve', {
      id: '00000000-0000-4000-8000-000000000003',
    });
    expect((await directorySignIn('/plant', eve)).status).toBe(200);
    expect(directories.get(HEAD_OFFICE)!.calls.at(-1)).toMatchObject({
      label: 'Plant',
      deadline: 7_000,
      userDnTemplate: '{{username}}@example.test',
    });
    expect(
      (await change('plant', { allowInsecureTransport: true })).body.error
        .reason,
    ).toBe('CONFIG_PATH_NOT_WRITABLE');
  });

  it('says in the language of the request why a connection test failed, a few times a minute', async () => {
    const test = (values: object = {}) =>
      send('POST', `${SETTINGS}/corp/test`, { type: 'ldap', values });
    expect((await test()).body.data).toEqual({ ok: true });
    directories.get(HEAD_OFFICE)!.down = true;
    expect((await test()).body.data).toEqual({
      ok: false,
      code: 'CONNECTION_REFUSED',
      message: 'The server refused the connection.',
    });
    directories.get(HEAD_OFFICE)!.down = false;
    expect(
      (await test({ users: { defaultPermissionSets: ['gone'] } })).body.data,
    ).toMatchObject({ ok: false, code: 'PERMISSION_SET_MISSING' });
    const answers = [];
    for (let index = 0; index < 4; index += 1)
      answers.push((await test()).body.data);
    expect(answers).toEqual([
      { ok: true },
      { ok: true },
      { ok: true },
      expect.objectContaining({ ok: false, code: 'RATE_LIMITED' }),
    ]);
  });
});
