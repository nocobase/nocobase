import { fileURLToPath } from 'node:url';

import { validateMigrations } from '@nocobase/db';
import { describeMigration } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

const migrationsDirectory = fileURLToPath(
  new URL('../../database/migrations', import.meta.url),
);
const migrations = [
  {
    packageName: '@nocobase/app-plugin-integrations',
    directory: migrationsDirectory,
  },
];

describe('@nocobase/app-plugin-integrations migrations', () => {
  it('loads its migrations', async () => {
    await expect(validateMigrations(migrationsDirectory)).resolves.toHaveLength(
      2,
    );
  });
});

describeMigration('202612010001_connections_create_tables', {
  sources: migrations,
  up: async ({ expectCollection }) => {
    await expectCollection('connections').toHaveField('platform', {
      type: 'string',
      nullable: false,
      length: 64,
    });
    await expectCollection('connections').toHaveField('secrets', {
      type: 'text',
      nullable: true,
    });
    await expectCollection('connections').toHaveField('failures', {
      type: 'integer',
      nullable: false,
    });
    await expectCollection('connectionRuns').toHaveField('counts', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('connectionWebhookEvents').toHaveField(
      'externalId',
      { type: 'string', nullable: true, length: 255 },
    );
    await expectCollection('connectionWebhookEvents').toHaveField(
      'claimedUntil',
      { type: 'datetimeTz', nullable: true },
    );
  },
  down: async ({ expectCollection }) => {
    await expectCollection('connections').not.toExist();
    await expectCollection('connectionRuns').not.toExist();
    await expectCollection('connectionWebhookEvents').not.toExist();
  },
});

describeMigration('202612070001_connections_add_capabilities', {
  sources: migrations,
  up: async ({ expectCollection }) => {
    await expectCollection('connections').toHaveField('capabilities', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('connections').toHaveField('capabilityChecks', {
      type: 'json',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('connections').not.toHaveField('capabilities');
    await expectCollection('connections').not.toHaveField('capabilityChecks');
  },
});
