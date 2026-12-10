import { fileURLToPath } from 'node:url';

import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

describeMigration('202612090001_config_store', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-config',
      directory: fileURLToPath(
        new URL('../../database/migrations', import.meta.url),
      ),
    },
  ],
  async up({ connection, expectCollection }) {
    await expectCollection('configEntries').toHaveField('path', {
      type: 'string',
      nullable: false,
      length: 300,
    });
    await expectCollection('configEntries').toHaveField('sealedValue', {
      type: 'text',
    });
    await expectCollection('configMeta').toHaveField('revision', {
      type: 'integer',
      nullable: false,
    });
    await expect(
      connection.query
        .selectFrom('configMeta')
        .select(['id', 'revision'])
        .execute(),
    ).resolves.toEqual([{ id: 'store', revision: 0 }]);
  },
  async down({ expectCollection }) {
    await expectCollection('configEntries').not.toExist();
    await expectCollection('configMeta').not.toExist();
  },
});

describeMigration('202612100001_config_nodes', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-config',
      directory: fileURLToPath(
        new URL('../../database/migrations', import.meta.url),
      ),
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('configNodes').toHaveField('nodeId', {
      type: 'string',
      nullable: false,
      length: 100,
    });
    // Instants, so instances in different time zones agree on who is online and which rows are stale.
    for (const field of ['startedAt', 'reconciledAt', 'heartbeatAt'])
      await expectCollection('configNodes').toHaveField(field, {
        type: 'datetimeTz',
        nullable: false,
      });
  },
  async down({ expectCollection }) {
    await expectCollection('configNodes').not.toExist();
    await expectCollection('configEntries').toExist();
  },
});
