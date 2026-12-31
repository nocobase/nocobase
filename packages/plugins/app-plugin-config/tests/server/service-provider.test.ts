import { randomBytes } from 'node:crypto';
import path from 'node:path';

import {
  defineServerPlugin,
  defineServerPlugins,
} from '@nocobase/app-server/plugins';
import {
  defineAppConfig,
  defineConfigVariant,
  configStoreToken,
} from '@nocobase/app-server/config';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import { createTestApp } from '@nocobase/app-testing/server';
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it, vi } from 'vitest';

import {
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '../../server/index.js';
import qualitySeed from '../fixtures/quality-seed.json';
import renamingPlugin from '../fixtures/renaming-plugin/plugin.js';
import { defineTestRuntime, start } from '../helpers/app.js';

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

/** Starts again on the first fixture's database with other environment variables, and optionally other plugins. */
const restart = (
  fixture: Awaited<ReturnType<typeof createTestApp>>,
  env: Record<string, string>,
  appRuntime?: Parameters<typeof start>[3],
) =>
  start(
    {
      configPath: fixture.config.path,
      env: {
        ...env,
        APP_STORAGE_DIR: path.join(fixture.config.directory, 'storage'),
      },
      viteDevUrl: false,
    },
    [],
    undefined,
    appRuntime,
  );

it('seals a connection string with a credential at an ordinary path and reads it back', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    const url = `redis://:${secret}@cache.test:6379`;
    await config.update!([{ op: 'set', path: 'feature.label', value: url }], {
      expectedRevision: config.status!().revision,
    });
    const entry = await fixture.connection.query
      .selectFrom('configEntries')
      .select(['value', 'sealedValue'])
      .where('path', '=', 'feature.label')
      .executeTakeFirst();
    expect(entry).toMatchObject({
      value: null,
      sealedValue: expect.any(String),
    });
    expect(JSON.stringify(entry)).not.toContain(secret);
    // Reading applies the same judgment, so the sealed value opens instead of falling back as misplaced plain text.
    const snapshot = await fixture.application.container
      .resolve(configStoreToken)
      .read();
    expect(snapshot.entries['feature.label']).toBe(url);
    expect(snapshot.unsealable).toBeUndefined();
  } finally {
    await fixture.close();
  }
});

it('starts with the default for a sealed value the current keys cannot open, until it is set again or unset', async () => {
  const sealedWith = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({
    createServer: start,
    server: { env: sealedWith },
  });
  try {
    const { config } = fixture.application;
    await config.update!(
      [
        { op: 'set', path: 'feature.label', value: 'stored' },
        { op: 'set', path: 'feature.key', value: secret },
      ],
      { expectedRevision: config.status!().revision },
    );
    await fixture.server.close();

    // Another key, as after restoring the database into an environment with its own keys.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const other = {
      SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
      APP_CONFIG_STORE: 'database',
    };
    const moved = await restart(fixture, other);
    try {
      const movedConfig = moved.application.config;
      expect(movedConfig.get('feature.label')).toBe('stored');
      expect(movedConfig.get('feature.key')).toBeNull();
      const warnings = movedConfig.status!().warnings;
      expect(warnings).toEqual([
        expect.objectContaining({
          code: 'CONFIG_STORE_UNSEALABLE',
          path: 'feature.key',
          message: expect.stringContaining('another secrets key'),
        }),
      ]);
      const logged = JSON.stringify([warnings, warn.mock.calls]);
      expect(logged).not.toContain(secret);
      const sealed = await fixture.connection.query
        .selectFrom('configEntries')
        .select(['sealedValue'])
        .where('path', '=', 'feature.key')
        .executeTakeFirst<{ sealedValue: string }>();
      expect(logged).not.toContain(sealed!.sealedValue);

      // Writing a new value replaces the entry without opening the old one.
      await movedConfig.update!(
        [{ op: 'set', path: 'feature.key', value: 'replacement' }],
        { expectedRevision: movedConfig.status!().revision },
      );
      expect(movedConfig.status!().warnings).toEqual([]);
      expect(movedConfig.desired!()).toMatchObject({
        feature: { key: '[redacted]' },
      });
    } finally {
      await moved.close();
      warn.mockRestore();
    }

    // Damaged sealed data is reported too, and unset removes it, returning to the default.
    await fixture.connection.query
      .updateTable('configEntries')
      .set({ sealedValue: 'damaged' })
      .where('path', '=', 'feature.key')
      .execute();
    const damaged = await restart(fixture, other);
    try {
      const damagedConfig = damaged.application.config;
      expect(damagedConfig.status!().warnings).toEqual([
        expect.objectContaining({
          code: 'CONFIG_STORE_UNSEALABLE',
          path: 'feature.key',
          message: expect.stringContaining('damaged sealed data'),
        }),
      ]);
      const result = await damagedConfig.update!(
        [{ op: 'unset', path: 'feature.key' }],
        { expectedRevision: damagedConfig.status!().revision },
      );
      expect(result.changed).toEqual(['feature.key']);
      expect(damagedConfig.status!().warnings).toEqual([]);
      expect(damagedConfig.get('feature.label')).toBe('stored');
      await expect(
        fixture.connection.query
          .selectFrom('configEntries')
          .select(['path'])
          .execute(),
      ).resolves.toEqual([{ path: 'feature.label' }]);
    } finally {
      await damaged.close();
    }
  } finally {
    await fixture.close();
  }
});

it('starts and unsets an entry whose sealed value is empty or whose plain value is damaged', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    await config.update!(
      [
        { op: 'set', path: 'feature.label', value: 'stored' },
        { op: 'set', path: 'feature.key', value: secret },
      ],
      { expectedRevision: config.status!().revision },
    );
    await fixture.server.close();
    await fixture.connection.query
      .updateTable('configEntries')
      .set({ sealedValue: '' })
      .where('path', '=', 'feature.key')
      .execute();
    // A plain row edited by hand into something the store cannot hold falls back alone too.
    await fixture.connection.query
      .insertInto('configEntries')
      .values({
        path: 'feature.level',
        value: { nested: true },
        sealedValue: null,
        updatedAt: new Date(),
      })
      .execute();
    const restarted = await restart(fixture, env);
    try {
      const restartedConfig = restarted.application.config;
      expect(restartedConfig.get('feature.key')).toBeNull();
      expect(restartedConfig.get('feature.label')).toBe('stored');
      expect(restartedConfig.get('feature.level')).toBe('info');
      expect(restartedConfig.status!().warnings).toEqual([
        expect.objectContaining({
          code: 'CONFIG_STORE_UNSEALABLE',
          path: 'feature.key',
          message: expect.stringContaining('damaged sealed data'),
        }),
        expect.objectContaining({
          code: 'CONFIG_STORE_UNSEALABLE',
          path: 'feature.level',
        }),
      ]);
      // The runtime can reset an unusable stored value.
      expect(
        restartedConfig.items!()
          .filter(({ path }) => path === 'feature.key')
          .map(({ stored }) => stored),
      ).toEqual([true]);
      await restartedConfig.update!(
        [
          { op: 'unset', path: 'feature.key' },
          { op: 'unset', path: 'feature.level' },
        ],
        { expectedRevision: restartedConfig.status!().revision },
      );
      expect(restartedConfig.status!().warnings).toEqual([]);
      await expect(
        fixture.connection.query
          .selectFrom('configEntries')
          .select(['path'])
          .execute(),
      ).resolves.toEqual([{ path: 'feature.label' }]);
    } finally {
      await restarted.close();
    }
  } finally {
    await fixture.close();
  }
});

it('counts entries it cannot decrypt toward the store limit', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    const store = fixture.application.container.resolve(configStoreToken);
    const updatedAt = new Date().toISOString();
    // A full store: 1999 readable entries and one sealed entry that cannot be opened.
    const rows = [
      ...Array.from({ length: 1999 }, (_, index) => ({
        path: `feature.values.${index}`,
        value: index,
        sealedValue: null as string | null,
        updatedAt,
      })),
      { path: 'feature.key', value: null, sealedValue: 'damaged', updatedAt },
    ];
    // SQLite caps the rows of one insert statement.
    for (let offset = 0; offset < rows.length; offset += 100)
      await fixture.connection.query
        .insertInto('configEntries')
        .values(rows.slice(offset, offset + 100))
        .execute();
    const full = await store.read();
    expect(Object.keys(full.entries)).toHaveLength(1999);
    expect(full.unsealable).toEqual([
      { path: 'feature.key', reason: 'corrupted' },
    ]);
    await expect(
      store.write([{ op: 'set', path: 'feature.label', value: 'one more' }], {
        expectedRevision: full.revision,
      }),
    ).rejects.toMatchObject({ code: 'CONFIG_STORE_FULL' });
    // Replacing the damaged entry keeps the row count, and the store stays readable.
    const replaced = await store.write(
      [{ op: 'set', path: 'feature.key', value: secret }],
      { expectedRevision: full.revision },
    );
    expect(replaced.unsealable).toBeUndefined();
    await expect(store.read()).resolves.toMatchObject({
      revision: replaced.revision,
      entries: { 'feature.key': secret },
    });
    expect(config.status!().store.name).toBe('database');
  } finally {
    await fixture.close();
  }
});

it('moves stored values to renamed paths in a plugin migration', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    const store = fixture.application.container.resolve(configStoreToken);
    // The values were saved under the fields' old names, which the running version no longer declares.
    const saved = await store.write(
      [
        { op: 'set', path: 'feature.oldKey', value: secret },
        { op: 'set', path: 'feature.oldLabel', value: 'old label' },
        { op: 'set', path: 'feature.label', value: 'current label' },
        { op: 'set', path: 'feature.oldLevel', value: 'debug' },
      ],
      { expectedRevision: config.status!().revision },
    );
    const oldKey = await fixture.connection.query
      .selectFrom('configEntries')
      .select(['value', 'sealedValue'])
      .where('path', '=', 'feature.oldKey')
      .executeTakeFirst<{ value: unknown; sealedValue: string | null }>();
    expect(oldKey).toMatchObject({
      value: null,
      sealedValue: expect.any(String),
    });
    await fixture.server.close();

    const migrated = await restart(
      fixture,
      env,
      defineTestRuntime([renamingPlugin]),
    );
    try {
      const migratedConfig = migrated.application.config;
      expect(migratedConfig.get('feature.key')).toBe(secret);
      expect(migratedConfig.get('feature.level')).toBe('debug');
      // The value already stored at the new path is kept.
      expect(migratedConfig.get('feature.label')).toBe('current label');
      expect(migratedConfig.status!()).toMatchObject({
        revision: String(Number(saved.revision) + 3),
        warnings: [],
      });
      await expect(
        fixture.connection.query
          .selectFrom('configEntries')
          .select(['path'])
          .orderBy('path')
          .execute(),
      ).resolves.toEqual([
        { path: 'feature.key' },
        { path: 'feature.label' },
        { path: 'feature.level' },
      ]);
    } finally {
      await migrated.close();
    }
  } finally {
    await fixture.close();
  }
});

it('starts with the value below the store when a migration moved plain text to a secret path', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    const store = fixture.application.container.resolve(configStoreToken);
    // `feature.mode` is not secret, so it is stored in plain text; the next version renames it to the secret `key`.
    await store.write(
      [
        { op: 'set', path: 'feature.mode', value: 'plain value' },
        { op: 'set', path: 'feature.label', value: 'stored' },
      ],
      { expectedRevision: config.status!().revision },
    );
    await fixture.server.close();
    // The helper cannot tell that the new path is secret, so it moves the plain text as it is.
    await expect(
      renameConfigStoreEntry(
        {
          builder: fixture.connection.builder,
          query: fixture.connection.query,
          container: new ServiceContainer(),
        },
        'feature.mode',
        'feature.key',
      ),
    ).resolves.toBe('renamed');

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const migrated = await restart(fixture, env);
    try {
      const migratedConfig = migrated.application.config;
      expect(migratedConfig.get('feature.key')).toBeNull();
      expect(migratedConfig.get('feature.label')).toBe('stored');
      const { warnings } = migratedConfig.status!();
      expect(warnings).toEqual([
        expect.objectContaining({
          code: 'CONFIG_STORE_UNSEALABLE',
          path: 'feature.key',
          message: expect.stringContaining('kept unencrypted'),
        }),
      ]);
      expect(JSON.stringify([warnings, warn.mock.calls])).not.toContain(
        'plain value',
      );

      // Setting the path again seals the new value over the plain text.
      await migratedConfig.update!(
        [{ op: 'set', path: 'feature.key', value: secret }],
        { expectedRevision: migratedConfig.status!().revision },
      );
      expect(migratedConfig.status!().warnings).toEqual([]);
      await expect(
        fixture.connection.query
          .selectFrom('configEntries')
          .select(['value', 'sealedValue'])
          .where('path', '=', 'feature.key')
          .executeTakeFirst(),
      ).resolves.toMatchObject({
        value: null,
        sealedValue: expect.any(String),
      });
    } finally {
      await migrated.close();
      warn.mockRestore();
    }
  } finally {
    await fixture.close();
  }
});

it('keeps a sealed entry where it is when a migration cannot seal it for its new path', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    const store = fixture.application.container.resolve(configStoreToken);
    await store.write([{ op: 'set', path: 'feature.oldKey', value: secret }], {
      expectedRevision: config.status!().revision,
    });
    const context = {
      builder: fixture.connection.builder,
      query: fixture.connection.query,
      container: new ServiceContainer(),
    };
    await expect(
      renameConfigStoreEntry(context, 'feature.oldKey', 'feature.key'),
    ).rejects.toMatchObject({ code: 'CONFIG_SECRET_REQUIRES_SEALED_STORE' });
    await expect(
      renameConfigStoreEntry(context, 'feature.absent', 'feature.key'),
    ).resolves.toBe('missing');
    await expect(
      fixture.connection.query
        .selectFrom('configEntries')
        .select(['path'])
        .execute(),
    ).resolves.toEqual([{ path: 'feature.oldKey' }]);
  } finally {
    await fixture.close();
  }
});

it('seals seed values in the migration transaction and keeps existing secrets', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const {
      connection,
      application: { container },
    } = fixture;
    const store = container.resolve(configStoreToken);
    const before = await store.read();
    const seed = (value: string, abort = false, services = container) =>
      connection.transaction(async ({ query }) => {
        const result = await seedConfigStoreEntries(
          { builder: connection.builder, query, container: services },
          [
            { path: 'feature.label', value: 'plain' },
            { path: 'feature.key', value, secret: true },
          ],
        );
        if (abort) throw new Error('Migration aborted');
        return result;
      });
    await expect(seed(secret, true)).rejects.toThrow('Migration aborted');
    expect(await store.read()).toEqual(before);
    await expect(
      seed(secret, false, new ServiceContainer()),
    ).rejects.toMatchObject({ code: 'CONFIG_SECRET_REQUIRES_SEALED_STORE' });
    expect(await store.read()).toEqual(before);
    const seal = vi
      .spyOn(container.resolve(secretsServiceToken), 'seal')
      .mockImplementationOnce(() => {
        throw new Error(secret);
      });
    try {
      await expect(seed(secret)).rejects.toThrow(
        /^Cannot seal the configuration value at feature.key\. Check the value and application secrets keys\.$/u,
      );
    } finally {
      seal.mockRestore();
    }
    expect(await store.read()).toEqual(before);
    await expect(seed(secret)).resolves.toBe('seeded');
    await expect(seed('replacement')).resolves.toBe('skipped');
    const row = await connection.query
      .selectFrom('configEntries')
      .select(['value', 'sealedValue'])
      .where('path', '=', 'feature.key')
      .executeTakeFirstOrThrow();
    expect(row).toMatchObject({ value: null, sealedValue: expect.any(String) });
    expect(JSON.stringify(row)).not.toContain(secret);
    expect((await store.read()).entries).toMatchObject({
      'feature.key': secret,
      'feature.label': 'plain',
    });
  } finally {
    await fixture.close();
  }
});

it('seeds values a plugin migration moves into the store without replacing saved ones', async () => {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  try {
    const { config } = fixture.application;
    const store = fixture.application.container.resolve(configStoreToken);
    const saved = await store.write(
      [{ op: 'set', path: 'feature.label', value: 'saved label' }],
      { expectedRevision: config.status!().revision },
    );
    const context = {
      builder: fixture.connection.builder,
      query: fixture.connection.query,
      container: new ServiceContainer(),
    };
    const seed = (overwrite?: boolean) =>
      seedConfigStoreEntries(
        context,
        [
          { path: 'feature.label', value: 'seeded label' },
          { path: 'feature.level', value: 'debug', updatedBy: 'user-1' },
        ],
        overwrite === undefined ? undefined : { overwrite },
      );
    const entries = () =>
      fixture.connection.query
        .selectFrom('configEntries')
        .select(['path', 'value', 'updatedBy'])
        .orderBy('path')
        .execute();
    const revision = async () =>
      String(
        (
          await fixture.connection.query
            .selectFrom('configMeta')
            .select(['revision'])
            .where('id', '=', 'store')
            .executeTakeFirstOrThrow<{ revision: number }>()
        ).revision,
      );

    await expect(seed()).resolves.toBe('seeded');
    // The value saved first is kept, the missing one is written with its author, and the revision moves once.
    await expect(entries()).resolves.toEqual([
      { path: 'feature.label', value: 'saved label', updatedBy: null },
      { path: 'feature.level', value: 'debug', updatedBy: 'user-1' },
    ]);
    await expect(revision()).resolves.toBe(String(Number(saved.revision) + 1));
    await expect(seed()).resolves.toBe('skipped');
    await expect(revision()).resolves.toBe(String(Number(saved.revision) + 1));

    // A running instance picks the seeded live value up once it reloads the store.
    await config.reload();
    expect(config.get('feature.level')).toBe('debug');

    await expect(seed(true)).resolves.toBe('seeded');
    await expect(entries()).resolves.toEqual([
      { path: 'feature.label', value: 'seeded label', updatedBy: null },
      { path: 'feature.level', value: 'debug', updatedBy: 'user-1' },
    ]);
    await expect(
      seedConfigStoreEntries(context, [
        { path: 'feature.label', value: null as never },
      ]),
    ).rejects.toMatchObject({ code: 'CONFIG_PATH_INVALID' });
  } finally {
    await fixture.close();
  }
});

it('selects sealing by the stored or deployed discriminator on first startup and restart', async () => {
  const env = { SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}` };
  const host = defineTestRuntime();
  const extension = defineServerPlugin({
    packageName: renamingPlugin.packageName,
    baseDir: renamingPlugin.baseDir,
    configVariants: ['alpha', 'beta'].map((variant) =>
      defineConfigVariant({
        section: 'delivery',
        group: 'providers.*',
        variant,
        fields: {
          pin: { type: 'string', secret: variant === 'beta', writable: true },
          token: { secret: variant === 'beta', writable: true },
        },
      }),
    ),
  });
  const runtime = {
    ...host,
    plugins: defineServerPlugins([extension, ...host.plugins.plugins]),
    createAppConfig(context: Parameters<typeof host.createAppConfig>[0]) {
      const config = host.createAppConfig(context);
      config.defineSections(
        new Map([
          [
            'delivery',
            defineAppConfig({
              defaults: {},
              variants: { 'providers.*': { by: 'type', fields: {} } },
              writable: ['providers.*.type'],
              dynamicEntries: { 'providers.*': { keyPattern: '^[a-z]+$' } },
            }).rules!,
          ],
        ]),
      );
      return config;
    },
  };
  const fixture = await createTestApp({
    createServer: (options) => start(options, [], undefined, runtime),
    server: { env },
    config: {
      delivery: {
        providers: { file: { type: 'beta' }, visible: { type: 'alpha' } },
      },
    },
  });
  try {
    const { config } = fixture.application;
    const root = 'delivery.providers.';
    await config.update!(
      [
        {
          op: 'set',
          path: root + 'a',
          value: { type: 'alpha', pin: 'shown', token: 'public' },
        },
        { op: 'set', path: root + 'b', value: { type: 'beta', pin: 'hidden' } },
        { op: 'set', path: root + 'file.pin', value: 'override' },
        { op: 'set', path: root + 'visible.token', value: 'alias' },
      ],
      { expectedRevision: config.status!().revision },
    );
    const rows = await fixture.connection.query
      .selectFrom('configEntries')
      .select(['path', 'value', 'sealedValue'])
      .execute();
    expect(rows).toEqual(
      expect.arrayContaining([
        { path: root + 'a.pin', value: 'shown', sealedValue: null },
        { path: root + 'a.token', value: 'public', sealedValue: null },
        { path: root + 'b.pin', value: null, sealedValue: expect.any(String) },
        {
          path: root + 'file.pin',
          value: null,
          sealedValue: expect.any(String),
        },
        { path: root + 'visible.token', value: 'alias', sealedValue: null },
      ]),
    );
    await config.update!(
      [{ op: 'set', path: root + 'a', value: { type: 'beta', pin: 'shown' } }],
      { expectedRevision: config.status!().revision },
    );
    const resealed = await fixture.connection.query
      .selectFrom('configEntries')
      .select(['value', 'sealedValue'])
      .where('path', '=', root + 'a.pin')
      .executeTakeFirst();
    expect(resealed).toMatchObject({
      value: null,
      sealedValue: expect.any(String),
    });
    const next = await restart(fixture, env, runtime);
    try {
      const loaded = next.application.config;
      expect(loaded.status!().warnings).toEqual([]);
      expect(loaded.layers!().store).toMatchObject({
        delivery: {
          providers: {
            file: { pin: '[redacted]' },
            visible: { token: 'alias' },
          },
        },
      });
      expect(loaded.get('delivery.providers')).toMatchObject({
        a: { pin: 'shown', type: 'beta' },
        b: { pin: 'hidden' },
        file: { pin: 'override' },
        visible: { token: 'alias' },
      });
    } finally {
      await next.close();
    }
  } finally {
    await fixture.close();
  }
});
