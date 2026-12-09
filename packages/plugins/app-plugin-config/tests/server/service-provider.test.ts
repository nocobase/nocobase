import { randomBytes } from 'node:crypto';
import path from 'node:path';

import { configStoreToken } from '@nocobase/app-server/config';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import { createTestApp } from '@nocobase/app-testing/server';
import { expect, it } from 'vitest';

import qualitySeed from '../fixtures/quality-seed.json';
import { start } from '../helpers/app.js';

const entryPath = qualitySeed.entities.configEntries[0].id;
const secret = 'test-fixture-value';

it('keeps the store off when an operator turns it off', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'none',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    expect(config.status!()).toMatchObject({
      store: { name: 'none' },
      warnings: [],
    });
    await expect(
      config.update!([{ op: 'set', path: entryPath, value: 'stored' }], {
        expectedRevision: config.status!().revision,
      }),
    ).rejects.toMatchObject({
      code: 'CONFIG_STORE_DISABLED',
      details: [{ path: entryPath, reason: 'storeDisabled' }],
    });
    expect(config.get('feature.label')).toBe('deployment');
    expect(config.provenance!('feature.label')).toEqual({ source: 'defaults' });
    await expect(
      fixture.connection.query
        .selectFrom('configMeta')
        .select(['id'])
        .execute(),
    ).resolves.toEqual(qualitySeed.entities.configMeta);
    await expect(
      fixture.connection.query
        .selectFrom('configEntries')
        .select(['path'])
        .execute(),
    ).resolves.toEqual([]);
  } finally {
    await fixture.close();
  }
});

it('persists a revisioned batch and seals secrets across application restarts', async () => {
  // The database store is the default.
  const env = { SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}` };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    const store = fixture.application.container.resolve(configStoreToken);
    const { revision } = config.status!();
    const result = await config.update!(
      [
        { op: 'set', path: entryPath, value: 'stored' },
        { op: 'set', path: 'feature.key', value: secret },
      ],
      { expectedRevision: revision, actor: 'operator' },
    );
    expect(result).toMatchObject({
      revision: '1',
      pendingRestart: ['feature.key', 'feature.label'],
    });
    expect(config.get('feature.label')).toBe('deployment');
    await expect(
      fixture.connection.query
        .selectFrom('configMeta')
        .select(['id'])
        .execute(),
    ).resolves.toEqual(qualitySeed.entities.configMeta);
    expect(config.desired!()).toMatchObject({ feature: { key: '[redacted]' } });
    const entry = await fixture.connection.query
      .selectFrom('configEntries')
      .select(['value', 'sealedValue', 'updatedBy'])
      .where('path', '=', 'feature.key')
      .executeTakeFirst();
    expect(entry).toMatchObject({
      value: null,
      sealedValue: expect.any(String),
      updatedBy: 'operator',
    });
    expect(JSON.stringify(entry)).not.toContain(secret);
    expect(
      fixture.application.container
        .resolve(secretsServiceToken)
        .stores()
        .map(({ name }) => name),
    ).toContain('@nocobase/app-plugin-config');

    const write = (label: string) =>
      store.write([{ op: 'set', path: 'feature.label', value: label }], {
        expectedRevision: result.revision,
      });
    const race = await Promise.allSettled([write('first'), write('second')]);
    expect(race.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    expect(race.find(({ status }) => status === 'rejected')).toMatchObject({
      reason: { code: 'CONFIG_REVISION_CONFLICT' },
    });
    const saved = await store.read();
    await expect(
      store.write(
        [{ op: 'set', path: 'feature.label', value: 'a'.repeat(65537) }],
        {
          expectedRevision: saved.revision,
        },
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_VALUE_TOO_LARGE' });
    await expect(
      store.write(
        Array.from({ length: 2001 }, (_, index) => ({
          op: 'set',
          path: `feature.values.${index}`,
          value: index,
        })),
        { expectedRevision: saved.revision },
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_STORE_FULL' });
    await expect(
      store.write(
        [
          {
            op: 'set',
            path: Array.from({ length: 17 }, () => 'part').join('.'),
            value: true,
          },
        ],
        { expectedRevision: saved.revision },
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_PATH_INVALID' });
    await expect(store.read()).resolves.toEqual(saved);

    await fixture.server.close();
    const restarted = await start({
      configPath: fixture.config.path,
      env: {
        ...env,
        APP_STORAGE_DIR: path.join(fixture.config.directory, 'storage'),
      },
      viteDevUrl: false,
    });
    try {
      expect(restarted.application.config.get('feature.label')).toBe(
        saved.entries['feature.label'],
      );
      expect(restarted.application.config.get('feature.key')).toBe(secret);
      expect(restarted.application.config.status!().pendingRestart).toEqual([]);
    } finally {
      await restarted.close();
    }
  } finally {
    await fixture.close();
  }
});
