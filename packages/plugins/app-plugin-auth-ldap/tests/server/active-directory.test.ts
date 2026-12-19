// Integration suite against a real Active Directory domain controller: the Samba AD DC `pnpm test:integration` starts,
// or an existing domain controller (such as Windows Server) the LDAP_TEST_AD_* variables name. Without them the suite is
// skipped, so `pnpm test` needs no Docker.
import { createServer, type Server, type Socket } from 'node:net';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { LdapConfig } from '../../server/index.js';
import { formatObjectGuid } from '../../server/directory/attributes.js';
import {
  createLdapTestServer,
  ldapSignIn,
  ORIGIN,
  sessionCookie,
  setLdapConfig,
  withLdapConfig,
} from '../helpers/app.js';
import {
  activeDirectoryEnvironment,
  seedActiveDirectory,
  type AdFixture,
} from '../helpers/directories.js';

const env = activeDirectoryEnvironment();

describe.skipIf(!env)('Active Directory', () => {
  let testApp: TestApp;
  let app: Application;
  let ad: AdFixture;
  let base: LdapConfig;
  const servers: Server[] = [];
  const sockets: Socket[] = [];

  const withConfig = (change: LdapConfig, work: () => Promise<void>) =>
    withLdapConfig(testApp, change, work);
  const signInAs = (username: string, password: string) =>
    ldapSignIn(testApp, { username, password });
  const userOf = async (response: Response) =>
    (
      (await response.json()) as {
        user: { id: string; name: string; email: string };
      }
    ).user;
  const setsOf = async (userId: string) =>
    (
      await app.container
        .resolve(authorizationToken)
        .permissionSets.listAssignments()
    )
      .filter((assignment) => assignment.subject.id === userId)
      .map((assignment) => assignment.permissionSet)
      .sort();
  const testConnection = async (username?: string) => {
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    const response = await admin.fetch('/authLdap/connection/test', {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify(username ? { username } : {}),
    });
    return { status: response.status, text: await response.text() };
  };

  beforeAll(async () => {
    ad = await seedActiveDirectory(env!);
    base = {
      enabled: true,
      directoryType: 'activeDirectory',
      url: env!.ldapsUrl,
      startTls: false,
      tls: { ca: env!.caFile, rejectUnauthorized: true, serverName: '' },
      connectTimeout: 2000,
      timeout: 5000,
      bindDn: ad.serviceAccount.dn,
      bindPassword: ad.serviceAccount.password,
      userSearch: { base: ad.ou },
      users: {
        autoCreate: true,
        linkExistingBy: [],
        syncName: true,
        defaultPermissionSets: [],
      },
      groups: {
        mode: 'memberOf',
        nested: false,
        searchBase: ad.ou,
        mappings: [],
      },
    };
    testApp = await createTestApp({
      createServer: createLdapTestServer((application) => {
        application.config.mergeDefaults({
          ldap: base as Record<string, never>,
        });
      }),
    });
    app = testApp.application;
    const authz = app.container.resolve(authorizationToken);
    for (const key of ['ad_admins', 'ad_staff'])
      await authz.permissionSets.create({ key, grants: [] });
  }, 120_000);

  afterAll(async () => {
    try {
      for (const socket of sockets.splice(0)) socket.destroy();
      for (const server of servers.splice(0))
        await new Promise<void>((resolve) => server.close(() => resolve()));
      await testApp?.close();
    } finally {
      // Also after a failed test or shutdown: an external domain controller keeps no account of the run.
      await ad?.remove();
    }
  });

  it('never removes an organizational unit it did not create, when its run id meets an existing one', async () => {
    await expect(seedActiveDirectory(env!, { run: ad.run })).rejects.toThrow();
    // The existing run's entries are untouched.
    expect(
      (await signInAs(ad.alice.sAMAccountName, ad.alice.password)).status,
    ).toBe(200);
  });

  it('signs in by sAMAccountName over LDAPS, links the user by objectGUID and starts a session', async () => {
    const response = await signInAs(ad.alice.sAMAccountName, ad.alice.password);
    expect(response.status).toBe(200);
    const user = await userOf(response);
    expect(user).toMatchObject({
      name: ad.alice.displayName,
      email: ad.alice.mail,
    });
    const session = await testApp.request('/auth/get-session', {
      headers: { cookie: sessionCookie(response) },
    });
    expect(await session.json()).toMatchObject({ user: { id: user.id } });
    const [account] = await app.container
      .resolve(databaseManagerToken)
      .connection()
      .query.selectFrom('account')
      .select(['providerId', 'accountId'])
      .where('userId', '=', user.id)
      .execute();
    expect(account).toEqual({
      providerId: 'ldap',
      accountId: formatObjectGuid(await ad.objectGuid(ad.alice.dn)),
    });
  });

  it.each([
    ['the user principal name', () => ad.alice.upn],
    ['the down-level logon name', () => `CORP\\${ad.alice.sAMAccountName}`],
    ['another letter case', () => ad.alice.sAMAccountName.toUpperCase()],
  ])('signs the same user in by %s', async (_case, username) => {
    const first = await userOf(
      await signInAs(ad.alice.sAMAccountName, ad.alice.password),
    );
    const response = await signInAs(username(), ad.alice.password);
    expect(response.status).toBe(200);
    expect((await userOf(response)).id).toBe(first.id);
  });

  it.each([
    ['a wrong password', () => [ad.alice.sAMAccountName, 'Wrong-Passw0rd!']],
    ['an unknown user', () => ['nobody-here', 'Whatever-1!']],
    [
      'a disabled account (userAccountControl)',
      () => [ad.bob.sAMAccountName, ad.bob.password],
    ],
    ['an empty password', () => [ad.alice.sAMAccountName, '']],
    ['a wildcard user name', () => ['*', ad.alice.password]],
    [
      'a prefix wildcard',
      () => [`${ad.alice.sAMAccountName.slice(0, 3)}*`, ad.alice.password],
    ],
    [
      'a filter injection',
      () => [`*)(sAMAccountName=${ad.alice.sAMAccountName}`, ad.alice.password],
    ],
    [
      'an injection that would match everyone',
      () => [`${ad.alice.sAMAccountName})(|(objectClass=*`, ad.alice.password],
    ],
  ])('refuses %s with the generic answer', async (_case, credentials) => {
    const [username, password] = credentials();
    const response = await signInAs(username!, password!);
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      code: 'INVALID_USERNAME_OR_PASSWORD',
    });
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('updates the name from the directory at the next sign-in', async () => {
    const before = await userOf(
      await signInAs(ad.dave.sAMAccountName, ad.dave.password),
    );
    await ad.replace(ad.dave.dn, 'displayName', 'David Renamed');
    const after = await userOf(
      await signInAs(ad.dave.sAMAccountName, ad.dave.password),
    );
    expect(after).toMatchObject({ id: before.id, name: 'David Renamed' });
  });

  it('refuses a directory user without a linked user while autoCreate is off, and keeps linked users working', async () => {
    await signInAs(ad.alice.sAMAccountName, ad.alice.password);
    await withConfig({ users: { autoCreate: false } }, async () => {
      const refused = await signInAs(
        ad.carol.sAMAccountName,
        ad.carol.password,
      );
      expect(refused.status).toBe(403);
      expect(await refused.json()).toMatchObject({
        code: 'LDAP_USER_NOT_PROVISIONED',
      });
      expect(
        (await signInAs(ad.alice.sAMAccountName, ad.alice.password)).status,
      ).toBe(200);
    });
  });

  it('creates a user without a mail attribute with a placeholder address', async () => {
    const user = await userOf(
      await signInAs(ad.carol.sAMAccountName, ad.carol.password),
    );
    expect(user.email).toMatch(/@ldap\.invalid$/u);
  });

  it('gives permission sets from direct memberOf groups', async () => {
    await withConfig(
      {
        groups: {
          mappings: [
            { group: ad.groups.admins, permissionSets: ['ad_admins'] },
          ],
        },
      },
      async () => {
        const alice = await userOf(
          await signInAs(ad.alice.sAMAccountName, ad.alice.password),
        );
        expect(await setsOf(alice.id)).toContain('ad_admins');
        const dave = await userOf(
          await signInAs(ad.dave.sAMAccountName, ad.dave.password),
        );
        expect(await setsOf(dave.id)).not.toContain('ad_admins');
      },
    );
  });

  it('gives permission sets from nested groups only with LDAP_MATCHING_RULE_IN_CHAIN', async () => {
    const mappings = [{ group: ad.groups.staff, permissionSets: ['ad_staff'] }];
    await withConfig({ groups: { mappings, nested: false } }, async () => {
      const dave = await userOf(
        await signInAs(ad.dave.sAMAccountName, ad.dave.password),
      );
      expect(await setsOf(dave.id)).not.toContain('ad_staff');
    });
    await withConfig({ groups: { mappings, nested: true } }, async () => {
      const dave = await userOf(
        await signInAs(ad.dave.sAMAccountName, ad.dave.password),
      );
      expect(await setsOf(dave.id)).toContain('ad_staff');
    });
  });

  it('checks the server certificate against the configured CA', async () => {
    await withConfig({ tls: { ca: '' } }, async () => {
      const response = await signInAs(
        ad.alice.sAMAccountName,
        ad.alice.password,
      );
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({ code: 'LDAP_UNAVAILABLE' });
      const { text } = await testConnection();
      expect(JSON.parse(text)).toMatchObject({
        data: {
          ok: false,
          stages: expect.arrayContaining([
            expect.objectContaining({ stage: 'tls', status: 'failed' }),
          ]),
        },
      });
    });
    await withConfig(
      {
        tls: { ca: '', rejectUnauthorized: false },
        allowInsecureTransport: true,
      },
      async () => {
        expect(
          (await signInAs(ad.alice.sAMAccountName, ad.alice.password)).status,
        ).toBe(200);
      },
    );
    await withConfig({ tls: { serverName: 'dc1.other.test' } }, async () => {
      expect(
        (await signInAs(ad.alice.sAMAccountName, ad.alice.password)).status,
      ).toBe(503);
    });
  });

  it('signs in with StartTLS on port 389, checking the certificate against the host name', async () => {
    await withConfig({ url: env!.ldapUrl, startTls: true }, async () => {
      expect(
        (await signInAs(ad.alice.sAMAccountName, ad.alice.password)).status,
      ).toBe(200);
    });
    await withConfig(
      {
        url: env!.ldapUrl,
        startTls: true,
        tls: { serverName: 'dc1.other.test' },
      },
      async () => {
        expect(
          (await signInAs(ad.alice.sAMAccountName, ad.alice.password)).status,
        ).toBe(503);
      },
    );
  });

  // Samba, and Windows domain controllers that require LDAP signing (LDAPServerIntegrity=2, the default of new Windows
  // Server 2025 domains), refuse a simple bind over unencrypted LDAP; Windows Server 2019/2022 accept it by default.
  // LDAP_TEST_AD_PLAIN_BIND=accepted runs the suite against such a server.
  const plainBindAccepted = process.env.LDAP_TEST_AD_PLAIN_BIND === 'accepted';
  if (
    !['accepted', 'refused', undefined].includes(
      process.env.LDAP_TEST_AD_PLAIN_BIND,
    )
  )
    throw new Error('LDAP_TEST_AD_PLAIN_BIND must be accepted or refused.');

  it('refuses unencrypted LDAP unless allowed, and reports whether the directory refuses a simple bind over it', async () => {
    await expect(
      setLdapConfig(testApp, { url: env!.ldapUrl, startTls: false }),
    ).rejects.toThrow(/allowInsecureTransport/u);
    await setLdapConfig(testApp, undefined);
    await withConfig(
      { url: env!.ldapUrl, startTls: false, allowInsecureTransport: true },
      async () => {
        expect(
          (await signInAs(ad.alice.sAMAccountName, ad.alice.password)).status,
        ).toBe(plainBindAccepted ? 200 : 503);
        const { text } = await testConnection();
        expect(JSON.parse(text)).toMatchObject({
          data: plainBindAccepted
            ? { ok: true }
            : {
                ok: false,
                stages: expect.arrayContaining([
                  expect.objectContaining({
                    stage: 'bind',
                    status: 'failed',
                    code: 'STRONGER_AUTH_REQUIRED',
                  }),
                ]),
              },
        });
      },
    );
  });

  it('moves on to the next server when one refuses the connection, and gives up on a silent one', async () => {
    const closed = createServer();
    await new Promise<void>((resolve) =>
      closed.listen(0, '127.0.0.1', resolve),
    );
    const closedPort = (closed.address() as { port: number }).port;
    await new Promise<void>((resolve) => closed.close(() => resolve()));
    const silent = createServer((socket) => sockets.push(socket));
    servers.push(silent);
    await new Promise<void>((resolve) =>
      silent.listen(0, '127.0.0.1', resolve),
    );
    const silentPort = (silent.address() as { port: number }).port;

    await withConfig(
      { url: [`ldaps://127.0.0.1:${closedPort}`, env!.ldapsUrl] },
      async () => {
        expect(
          (await signInAs(ad.alice.sAMAccountName, ad.alice.password)).status,
        ).toBe(200);
      },
    );
    await withConfig(
      { url: `ldaps://127.0.0.1:${silentPort}`, connectTimeout: 500 },
      async () => {
        const started = Date.now();
        const response = await signInAs(
          ad.alice.sAMAccountName,
          ad.alice.password,
        );
        expect(response.status).toBe(503);
        expect(Date.now() - started).toBeLessThan(5000);
      },
    );
  });

  it('reports each step of the connection test without the bind password', async () => {
    const ok = await testConnection(ad.alice.sAMAccountName);
    expect(ok.status).toBe(200);
    expect(ok.text).not.toContain(ad.serviceAccount.password);
    expect(JSON.parse(ok.text)).toMatchObject({
      data: {
        ok: true,
        url: env!.ldapsUrl,
        stages: [
          { stage: 'dns', status: 'ok' },
          { stage: 'connect', status: 'ok' },
          { stage: 'bind', status: 'ok' },
          { stage: 'search', status: 'ok', message: `Found ${ad.alice.dn}.` },
          { stage: 'groups', status: 'ok', message: '1 group(s).' },
        ],
      },
    });

    await withConfig({ bindPassword: 'Not-The-Passw0rd' }, async () => {
      const refused = await testConnection();
      expect(refused.text).not.toContain('Not-The-Passw0rd');
      expect(JSON.parse(refused.text)).toMatchObject({
        data: {
          ok: false,
          stages: expect.arrayContaining([
            expect.objectContaining({
              stage: 'bind',
              status: 'failed',
              code: 'SERVICE_BIND_REFUSED',
            }),
          ]),
        },
      });
    });
    await withConfig(
      { userSearch: { base: `OU=missing,${env!.baseDn}` } },
      async () => {
        expect(JSON.parse((await testConnection()).text)).toMatchObject({
          data: {
            ok: false,
            stages: expect.arrayContaining([
              expect.objectContaining({
                stage: 'search',
                status: 'failed',
                code: 'SEARCH_BASE_MISSING',
              }),
            ]),
          },
        });
      },
    );

    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    const settings = await (await admin.fetch('/authLdap/settings')).text();
    expect(settings).not.toContain(ad.serviceAccount.password);
    expect(JSON.parse(settings)).toMatchObject({
      data: { bindPasswordConfigured: true, tls: { caConfigured: true } },
    });
  });
});
