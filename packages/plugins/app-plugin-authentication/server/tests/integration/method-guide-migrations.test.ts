// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import type { BetterAuthPlugin } from 'better-auth';
import { createAuthEndpoint } from 'better-auth/api';
import { mergeSchema } from 'better-auth/db';
import { afterEach, describe, expect, it } from 'vitest';

import { createAuthFixture } from './support.js';

const directory = new URL(
  './fixtures/method-guide-migrations/',
  import.meta.url,
);
const guideMigrations = [
  {
    packageName: 'method-guide-test',
    directory: fileURLToPath(directory),
  },
];
const file = '202612010002_create_passkey.ts';
/** The longest credential ID WebAuthn allows: 1023 bytes, as base64url. */
const LONGEST_CREDENTIAL_ID = Buffer.alloc(1023, 0xfb).toString('base64url');

/** The plugin Skill reference the guide's prompt points a development agent to. */
const skillReference = new URL(
  '../../../skills/nocobase-app-plugin-authentication/references/better-auth-plugins.md',
  import.meta.url,
);

/**
 * Stands in for `passkey()`, whose package the authentication plugin does not install: its model as
 * `@better-auth/passkey` 1.7.21 declares it, merged with the field mapping the guide's snippet passes as `schema`, and
 * an endpoint that stores and finds a credential the way the plugin does, by `credentialID`.
 */
const passkeySchemaProbe = {
  id: 'test-passkey-schema',
  schema: mergeSchema(
    {
      passkey: {
        fields: {
          name: { type: 'string', required: false },
          publicKey: { type: 'string', required: true },
          userId: {
            type: 'string',
            references: { model: 'user', field: 'id' },
            required: true,
            index: true,
          },
          credentialID: { type: 'string', required: true, index: true },
          counter: { type: 'number', required: true },
          deviceType: { type: 'string', required: true },
          backedUp: { type: 'boolean', required: true },
          transports: { type: 'string', required: false },
          createdAt: { type: 'date', required: false },
          aaguid: { type: 'string', required: false },
        },
      },
    },
    { passkey: { fields: { credentialID: 'credentialId' } } },
  ),
  endpoints: {
    testPasskey: createAuthEndpoint(
      '/test/passkey',
      { method: 'POST' },
      async (context) => {
        const adapter = context.context.adapter;
        await adapter.create({
          model: 'passkey',
          data: {
            name: 'Laptop',
            publicKey: 'p'.repeat(400),
            userId: 'user-1',
            credentialID: LONGEST_CREDENTIAL_ID,
            counter: 0,
            deviceType: 'multiDevice',
            backedUp: true,
            transports: 'internal,hybrid',
            createdAt: new Date(),
            aaguid: '08987058-cadc-4b81-b6e1-30de50dcbe96',
          },
        });
        return context.json(
          await adapter.findOne({
            model: 'passkey',
            where: [{ field: 'credentialID', value: LONGEST_CREDENTIAL_ID }],
          }),
        );
      },
    ),
  },
} satisfies BetterAuthPlugin;

describe('the passkey migration in the plugin Skill', () => {
  const fixtures: Awaited<ReturnType<typeof createAuthFixture>>[] = [];
  afterEach(async () => {
    await Promise.all(fixtures.splice(0).map((fixture) => fixture.dispose()));
  });

  it('is the one the plugin Skill gives, so a development agent copies a migration this test runs', () => {
    const reference = readFileSync(skillReference, 'utf8');
    expect(reference).toContain(
      `\`\`\`ts\n${readFileSync(new URL(file, directory), 'utf8')}\`\`\``,
    );
  });

  it('gives passkey() a table it reads and writes through Better Auth with the guide’s field mapping, for the longest credential ID', async () => {
    const fixture = await createAuthFixture(
      { plugins: [passkeySchemaProbe] },
      undefined,
      guideMigrations,
    );
    fixtures.push(fixture);
    const response = await fixture.router.request('/api/auth/test/passkey', {
      method: 'POST',
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      credentialID: LONGEST_CREDENTIAL_ID,
      publicKey: 'p'.repeat(400),
      counter: 0,
      backedUp: true,
    });
    expect(
      await fixture.connection.query
        .selectFrom('passkey')
        .select(['credentialId'])
        .execute(),
    ).toEqual([{ credentialId: LONGEST_CREDENTIAL_ID }]);
    expect(LONGEST_CREDENTIAL_ID).toHaveLength(1364);
  });
});
