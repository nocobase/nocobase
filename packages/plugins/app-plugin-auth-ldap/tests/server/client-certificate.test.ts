// Integration suite against an OpenLDAP server that demands a client certificate (TLSVerifyClient demand), the way
// Google Workspace Secure LDAP does. `pnpm test:integration` starts the server and sets the LDAP_TEST_MTLS_* variables;
// without them the suite is skipped, so `pnpm test` needs no Docker.
import type { Application } from '@nocobase/app-server/application';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { authLdapServiceToken, type LdapConfig } from '../../server/index.js';
import {
  createLdapTestServer,
  ldapSignIn,
  withLdapConfig,
} from '../helpers/app.js';
import {
  clientCertificateEnvironment,
  seedOpenLdap,
  type OpenLdapFixture,
} from '../helpers/directories.js';

const env = clientCertificateEnvironment();

describe.skipIf(!env)('a directory that demands a client certificate', () => {
  let testApp: TestApp;
  let app: Application;
  let ldap: OpenLdapFixture;

  const transports: readonly [string, LdapConfig][] = [
    ['StartTLS', { url: env?.url, startTls: true }],
    ['LDAPS', { url: env?.ldapsUrl, startTls: false }],
  ];
  const signInAlice = () =>
    ldapSignIn(testApp, {
      username: ldap.alice.uid,
      password: ldap.alice.password,
    });
  const tlsStage = async () =>
    (
      await app.container.resolve(authLdapServiceToken).testConnection()
    ).stages.find((stage) => stage.stage === 'tls');

  beforeAll(async () => {
    ldap = await seedOpenLdap(env!);
    const base: LdapConfig = {
      enabled: true,
      directoryType: 'openldap',
      url: env!.url,
      startTls: true,
      tls: {
        ca: env!.caFile,
        cert: env!.client.certFile,
        key: env!.client.keyFile,
      },
      connectTimeout: 2000,
      timeout: 5000,
      bindDn: env!.adminDn,
      bindPassword: env!.adminPassword,
      userSearch: { base: ldap.people },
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
  }, 120_000);

  afterAll(async () => {
    try {
      await testApp?.close();
    } finally {
      await ldap?.remove();
    }
  });

  it.each(transports)(
    'signs in with the client certificate over %s',
    async (_transport, change) => {
      await withLdapConfig(testApp, change, async () => {
        expect((await signInAlice()).status).toBe(200);
        const result = await app.container
          .resolve(authLdapServiceToken)
          .testConnection(ldap.alice.uid);
        expect(result.ok).toBe(true);
      });
    },
  );

  it.each(transports)(
    'cannot sign in without one over %s, and the connection test says the server may demand one',
    async (_transport, change) => {
      await withLdapConfig(
        testApp,
        // Blank values leave the code defaults' certificate out.
        { ...change, tls: { ca: env!.caFile, cert: '', key: '' } },
        async () => {
          const response = await signInAlice();
          expect(response.status).toBe(503);
          expect(await response.json()).toMatchObject({
            code: 'LDAP_UNAVAILABLE',
          });
          expect(await tlsStage()).toMatchObject({
            status: 'failed',
            code: 'CLIENT_CERT_REQUIRED',
          });
        },
      );
    },
  );

  it.each(transports)(
    'cannot sign in with a certificate from a CA the server does not trust over %s, and the test says it may have been refused',
    async (_transport, change) => {
      await withLdapConfig(
        testApp,
        {
          ...change,
          tls: {
            ca: env!.caFile,
            cert: env!.rogue.certFile,
            key: env!.rogue.keyFile,
          },
        },
        async () => {
          expect((await signInAlice()).status).toBe(503);
          expect(await tlsStage()).toMatchObject({
            status: 'failed',
            // slapd closes the connection without an alert the client sees, so the refusal is only suspected.
            code: 'CLIENT_CERT_MAYBE_REJECTED',
          });
        },
      );
    },
  );
});
