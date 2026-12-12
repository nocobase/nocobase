// Integration suite against a real OpenLDAP server. `pnpm test:integration` starts the server and sets the
// LDAP_TEST_OPENLDAP_* variables; without them the suite is skipped, so `pnpm test` needs no Docker.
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
import {
  createLdapTestServer,
  ldapSignIn,
  ORIGIN,
  withLdapConfig,
} from '../helpers/app.js';
import {
  openLdapEnvironment,
  seedOpenLdap,
  type OpenLdapFixture,
} from '../helpers/directories.js';

const env = openLdapEnvironment();

describe.skipIf(!env)('OpenLDAP', () => {
  let testApp: TestApp;
  let app: Application;
  let ldap: OpenLdapFixture;
  let base: LdapConfig;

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

  beforeAll(async () => {
    ldap = await seedOpenLdap(env!);
    base = {
      enabled: true,
      directoryType: 'openldap',
      url: env!.url,
      startTls: true,
      tls: { ca: env!.caFile, rejectUnauthorized: true },
      connectTimeout: 2000,
      timeout: 5000,
      bindDn: env!.adminDn,
      bindPassword: env!.adminPassword,
      userSearch: { base: ldap.people },
      userDnTemplate: '',
      groups: { mode: 'search', searchBase: ldap.groupsBase, mappings: [] },
    };
    testApp = await createTestApp({
      createServer: createLdapTestServer((application) => {
        application.config.mergeDefaults({
          ldap: base as Record<string, never>,
        });
      }),
    });
    app = testApp.application;
    await app.container
      .resolve(authorizationToken)
      .permissionSets.create({ key: 'developers', grants: [] });
  }, 120_000);

  afterAll(async () => {
    try {
      await testApp?.close();
    } finally {
      await ldap?.remove();
    }
  });

  it('never removes an organizational unit it did not create, when its run id meets an existing one', async () => {
    await expect(seedOpenLdap(env!, { run: ldap.run })).rejects.toThrow();
    expect((await signInAs(ldap.alice.uid, ldap.alice.password)).status).toBe(
      200,
    );
  });

  it('signs in by uid with StartTLS and links the user by entryUUID', async () => {
    const response = await signInAs(ldap.alice.uid, ldap.alice.password);
    expect(response.status).toBe(200);
    const user = await userOf(response);
    expect(user).toMatchObject({ name: ldap.alice.cn, email: ldap.alice.mail });
    const [account] = await app.container
      .resolve(databaseManagerToken)
      .connection()
      .query.selectFrom('account')
      .select(['providerId', 'accountId'])
      .where('userId', '=', user.id)
      .execute();
    expect(account?.providerId).toBe('ldap');
    expect(account?.accountId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u,
    );
  });

  it.each([
    ['a wrong password', () => [ldap.alice.uid, 'wrong-password']],
    ['an empty password', () => [ldap.alice.uid, '']],
    ['an unknown user', () => ['nobody', 'whatever']],
    ['a wildcard', () => ['*', ldap.alice.password]],
    [
      'a filter injection',
      () => [`*)(uid=${ldap.alice.uid}`, ldap.alice.password],
    ],
  ])('refuses %s with the generic answer', async (_case, credentials) => {
    const [username, password] = credentials();
    const response = await signInAs(username!, password!);
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      code: 'INVALID_USERNAME_OR_PASSWORD',
    });
  });

  it('reads groups with a group search and gives their permission sets', async () => {
    await withConfig(
      {
        groups: {
          mappings: [
            // Written another way than the server spells it: compared as a DN.
            {
              group: ldap.developers.toUpperCase().replace(/,/gu, ', '),
              permissionSets: ['developers'],
            },
          ],
        },
      },
      async () => {
        const user = await userOf(
          await signInAs(ldap.alice.uid, ldap.alice.password),
        );
        const sets = (
          await app.container
            .resolve(authorizationToken)
            .permissionSets.listAssignments()
        )
          .filter((assignment) => assignment.subject.id === user.id)
          .map((assignment) => assignment.permissionSet);
        expect(sets).toContain('developers');
      },
    );
  });

  it('updates the name at the next sign-in', async () => {
    const before = await userOf(
      await signInAs(ldap.alice.uid, ldap.alice.password),
    );
    await ldap.replace(ldap.alice.dn, 'cn', 'Alice Renamed');
    const after = await userOf(
      await signInAs(ldap.alice.uid, ldap.alice.password),
    );
    expect(after).toMatchObject({ id: before.id, name: 'Alice Renamed' });
  });

  it('binds directly with an escaped DN template when there is no service account', async () => {
    await withConfig(
      {
        bindDn: '',
        bindPassword: '',
        userDnTemplate: `uid={{username}},${ldap.people}`,
        // This server lets a user read only their own entry, so groups cannot be read without a service account.
        groups: { mode: 'none' },
      },
      async () => {
        const response = await signInAs(ldap.smith.uid, ldap.smith.password);
        expect(response.status).toBe(200);
        expect(await userOf(response)).toMatchObject({ name: ldap.smith.cn });
        // Without escaping, this would bind as another entry's DN.
        const injected = await signInAs(
          `x,${ldap.alice.dn.split(',')[0]!}`,
          ldap.alice.password,
        );
        expect(injected.status).toBe(401);
      },
    );
  });

  it('refuses a certificate the configured CA does not vouch for, or one for another host name, on StartTLS', async () => {
    await withConfig({ tls: { ca: '' } }, async () => {
      const response = await signInAs(ldap.alice.uid, ldap.alice.password);
      expect(response.status).toBe(503);
    });
    await withConfig(
      { tls: { serverName: 'wrong.example.test' } },
      async () => {
        const response = await signInAs(ldap.alice.uid, ldap.alice.password);
        expect(response.status).toBe(503);
        expect(await response.json()).toMatchObject({
          code: 'LDAP_UNAVAILABLE',
        });
      },
    );
  });

  it('reports each step of the connection test without the bind password', async () => {
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    const response = await admin.fetch('/authLdap/connection/test', {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ username: ldap.alice.uid }),
    });
    const text = await response.text();
    expect(text).not.toContain(env!.adminPassword);
    expect(JSON.parse(text)).toMatchObject({
      data: {
        ok: true,
        stages: [
          { stage: 'dns', status: 'ok' },
          {
            stage: 'connect',
            status: 'ok',
            message: expect.stringContaining('started TLS'),
          },
          { stage: 'bind', status: 'ok' },
          { stage: 'search', status: 'ok', message: `Found ${ldap.alice.dn}.` },
          { stage: 'groups', status: 'ok', message: '1 group(s).' },
        ],
      },
    });
  });
});
