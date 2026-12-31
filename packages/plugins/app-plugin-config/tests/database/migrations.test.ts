import { createRequire } from 'node:module';
import path from 'node:path';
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

describeMigration('202612300001_config_appearance_assets', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-config',
      directory: fileURLToPath(
        new URL('../../database/migrations', import.meta.url),
      ),
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('configAppearanceAssets').toHaveField('disk', {
      type: 'string',
      nullable: false,
      length: 100,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('configAppearanceAssets').not.toExist();
    await expectCollection('configNodes').toExist();
  },
});

const REVISION = 'before-upgrade';
const kept = {
  resource: { type: 'resource', id: 'notification' },
  actions: [{ action: 'read' }],
};
const removed = [
  {
    resource: { type: 'resource', id: 'config.application' },
    actions: [{ action: 'read' }, { action: 'manage' }],
  },
  {
    resource: { type: 'page', id: 'settings.config' },
    actions: [{ action: 'access' }],
  },
];

describeMigration('202612150001_config_access_grants', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-authorization',
      directory: path.join(
        path.dirname(
          createRequire(import.meta.url).resolve(
            '@nocobase/app-plugin-authorization/package.json',
          ),
        ),
        'database/migrations',
      ),
    },
    {
      packageName: '@nocobase/app-plugin-config',
      directory: fileURLToPath(
        new URL('../../database/migrations', import.meta.url),
      ),
    },
  ],
  async before({ connection }) {
    const now = new Date();
    for (const [key, grants] of [
      ['operators', [removed[0], kept, removed[1]]],
      ['notifiers', [kept]],
    ] as const)
      await connection.query
        .insertInto('authorizationPermissionSets')
        .values({
          id: key,
          key,
          title: key,
          grants: JSON.stringify(grants),
          revision: REVISION,
          createdAt: now,
          updatedAt: now,
        })
        .execute();
  },
  async up({ connection }) {
    const rows = await connection.query
      .selectFrom('authorizationPermissionSets')
      .select(['key', 'grants', 'revision'])
      .orderBy('key')
      .execute();
    expect(
      rows.map(({ grants, ...row }) => ({
        ...row,
        grants: typeof grants === 'string' ? JSON.parse(grants) : grants,
      })),
    ).toEqual([
      { key: 'notifiers', grants: [kept], revision: REVISION },
      {
        key: 'operators',
        grants: [kept],
        revision: expect.not.stringMatching(REVISION),
      },
    ]);
  },
});
