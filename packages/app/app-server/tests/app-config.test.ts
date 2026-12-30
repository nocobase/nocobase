import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { objectProvider } from '@nocobase/config/providers/object';
import {
  environmentProvider,
  envInteger,
} from '@nocobase/config/providers/env';
import {
  applyConfigStoreChanges,
  ConfigRevisionConflictError,
  type ConfigStore,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import { ServiceProvider } from '@nocobase/service-provider';
import { mailSenderFactoryToken } from '../src/mailers/index.js';
import { defineDriveConfig, registerDriveConfig } from '../src/drive/config.js';
import {
  defineMailersConfig,
  mailerEnvironment,
} from '../src/mailers/config.js';
import { Application } from '../src/application/index.js';
import {
  AppConfig,
  configNodeStatusReaderToken,
  configStoreRegistryToken,
  createAppPaths,
  createConfigStoreRegistry,
  defineAppConfig,
  defineConfigVariant,
  namedEntryConfig,
  planLeafPatch,
  commitNamedEntryChanges,
  unredactedDeploymentLayer,
  envString,
  redactConnection,
} from '../src/config/index.js';

const directories: string[] = [];
function directory(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'app-config-'));
  directories.push(root);
  return root;
}
afterEach(() =>
  directories
    .splice(0)
    .forEach((root) => rmSync(root, { recursive: true, force: true })),
);

describe('AppConfig', () => {
  it('builds the sender factory with the stored default at application startup', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({
      app: { name: 'stored-sender' },
      config: { store: { type: 'memory' } },
      mailers: {},
    });
    config.defineSections(new Map([['mailers', defineMailersConfig().rules!]]));
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: directory() }),
    });
    app.addServiceProvider(
      storeRegistrar('memory', () =>
        memoryStore({
          initial: {
            'mailers.default': 'stored',
            'mailers.stored.provider': 'smtp',
            'mailers.stored.port': 25,
            'mailers.stored.host': 'example.org',
          },
        }),
      ),
    );
    try {
      await app.start();
      expect(app.container.resolve(mailSenderFactoryToken).defaultMailer).toBe(
        'stored',
      );
      expect(config.status().warnings).toEqual([]);
    } finally {
      await app.shutdown();
    }
  });
  it('replaces named variants across restarts and restores deployment and environment values on reset', async () => {
    // SYSTEM_HOST sets a field of the file's SMTP entry that a Resend replacement does not accept.
    const file = path.join(directory(), 'config.yml');
    writeFileSync(
      file,
      'mailers:\n  system: { provider: smtp, host: base, port: 25 }\n',
    );
    const store = memoryStore();
    const start = async () => {
      const config = new AppConfig().loadFile(file);
      await config.loadAll();
      const factory = defineMailersConfig({
        defaults: {},
        env: mailerEnvironment('system', 'SYSTEM'),
      });
      config.defineSections(new Map([['mailers', factory.rules!]]));
      await config.loadSectionEnvironment({
        SYSTEM_FROM: 'ops@example.org',
        SYSTEM_HOST: 'env-host',
      });
      await config.attachStore(store);
      return config;
    };
    const config = await start();
    // An unset default selects a mailer, so it is never shown as a secret.
    expect(
      config.items().find((item) => item.path === 'mailers.default'),
    ).toMatchObject({ value: null, secret: false });
    // A missing field is reported on the field itself, so an editor can mark its input.
    await expect(
      config.update(
        [
          {
            op: 'set',
            path: 'mailers.ops',
            value: { provider: 'resend', from: 'ops@example.org' },
          },
        ],
        { expectedRevision: '0', dryRun: true },
      ),
    ).rejects.toMatchObject({
      code: 'CONFIG_INVALID',
      issues: [
        {
          level: 'error',
          path: 'mailers.ops.apiKey',
          message: 'Resend API key is required.',
        },
      ],
    });
    expect(config.manifest()).toMatchObject({
      schemaVersion: 1,
      sections: {
        mailers: { dynamicEntries: { '*': { reserved: ['default'] } } },
      },
    });
    const pathName = 'mailers.system';
    await config.update(
      [
        { op: 'set', path: pathName + '.host', value: 'override' },
        { op: 'set', path: 'mailers.default', value: 'system' },
      ],
      { expectedRevision: '0' },
    );
    await expect(
      config.update(
        [{ op: 'set', path: pathName + '.enabled', value: false }],
        { expectedRevision: '1' },
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_INVALID' });
    const change = await config.update(
      [
        {
          op: 'set',
          path: pathName,
          value: {
            provider: 'resend',
            from: 'store@example.org',
            apiKey: 'synthetic',
          },
        },
      ],
      { expectedRevision: '1' },
    );
    expect(change.pendingRestartAll).toEqual([]);
    const restarted = await start();
    expect(restarted.get(pathName)).toEqual({
      provider: 'resend',
      from: 'ops@example.org',
      apiKey: 'synthetic',
    });
    await restarted.update([{ op: 'unset', path: pathName }], {
      expectedRevision: '2',
    });
    expect((await start()).get(pathName)).toEqual({
      provider: 'smtp',
      host: 'env-host',
      port: 25,
      from: 'ops@example.org',
    });
    expect((await store.read()).entries).toEqual({
      'mailers.default': 'system',
    });
  });

  it('keeps the variant the environment selects after a whole entry write', async () => {
    // The file names only the provider; the environment supplies the rest and later selects another provider.
    const file = path.join(directory(), 'config.yml');
    writeFileSync(file, 'mailers:\n  system: { provider: smtp }\n');
    const store = memoryStore();
    const start = async (environment: Record<string, string>) => {
      const config = new AppConfig().loadFile(file);
      await config.loadAll();
      const factory = defineMailersConfig({
        defaults: {},
        env: mailerEnvironment('system', 'SYSTEM'),
      });
      config.defineSections(new Map([['mailers', factory.rules!]]));
      await config.loadSectionEnvironment(environment);
      await config.attachStore(store);
      return config;
    };
    const smtp = await start({
      SYSTEM_HOST: 'env-host',
      SYSTEM_PORT: '25',
      SYSTEM_USER: 'env-user',
      SYSTEM_PASSWORD: 'env-pass',
    });
    await smtp.update(
      [
        {
          op: 'set',
          path: 'mailers.system',
          value: { provider: 'smtp', enabled: true },
        },
      ],
      { expectedRevision: '0' },
    );
    const resend = await start({
      SYSTEM_PROVIDER: 'resend',
      SYSTEM_API_KEY: 'synthetic',
      SYSTEM_FROM: 'ops@example.org',
      SYSTEM_USER: 'env-user',
    });
    expect(resend.status().errors ?? []).toEqual([]);
    expect(resend.get('mailers.system')).toEqual({
      provider: 'resend',
      enabled: true,
      apiKey: 'synthetic',
      from: 'ops@example.org',
    });
  });

  it('removes the nested fields of the previous variant under a shared parent and restores them on reset', async () => {
    const file = path.join(directory(), 'config.yml');
    writeFileSync(
      file,
      [
        'drive:',
        '  disks:',
        '    files:',
        '      driver: s3',
        '      region: us-east-1',
        '      bucket: files',
        '      credentials: { accessKeyId: file-id }',
        '',
      ].join('\n'),
    );
    const store = memoryStore();
    const start = async () => {
      const config = new AppConfig().loadFile(file);
      await config.loadAll();
      const rules = defineDriveConfig({ disks: {} }).rules!;
      config.defineSections(
        new Map([
          [
            'drive',
            {
              ...rules,
              env: {
                FILES_SECRET: {
                  path: 'disks.files.credentials.secretAccessKey',
                  required: false,
                  secret: true,
                },
              },
            },
          ],
        ]),
      );
      registerDriveConfig(config);
      await config.loadSectionEnvironment({ FILES_SECRET: 'env-secret' });
      await config.attachStore(store);
      return config;
    };
    const config = await start();
    const oss = {
      driver: 'oss',
      region: 'oss-cn-hangzhou',
      bucket: 'files',
      visibility: 'private',
      credentials: { provider: 'aliyun-ecs-ram-role', roleName: 'uploader' },
    };
    await config.update(
      [{ op: 'set', path: 'drive.disks.files', value: oss }],
      {
        expectedRevision: '0',
      },
    );
    expect((await start()).get('drive.disks.files')).toEqual(oss);
    const restarted = await start();
    await restarted.update([{ op: 'unset', path: 'drive.disks.files' }], {
      expectedRevision: '1',
    });
    expect((await start()).get('drive.disks.files')).toMatchObject({
      driver: 's3',
      credentials: { accessKeyId: 'file-id', secretAccessKey: 'env-secret' },
    });
  });

  it('keeps nested locks, malformed entries and unrelated paths out of a named batch', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({ config: { locked: ['mailers.locked.host'] } });
    config.defineSections(new Map([['mailers', defineMailersConfig().rules!]]));
    const store = memoryStore();
    await config.attachStore(store);
    const value = { provider: 'smtp', host: 'test', port: 25 };
    for (const [path, input] of [
      ['mailers.locked', value],
      ['mailers.default', value],
      ['mailers.bad name', value],
      ['mailers.1bad', value],
      ['mailers.ops', { ...value, provider: 'unknown' }],
      ['mailers.ops', { ...value, apiKey: 'unused' }],
      ['mailers.ops', { ...value, 'auth.user': 'nested' }],
      ['mailers.ops', { ...value, auth: { extra: true } }],
      ['mailers.ops', { provider: 'smtp' }],
      ['audit.transports.ops.host', 'test'],
      ['jobs.backends.ops.host', 'test'],
    ] as const) {
      await expect(
        config.update([{ op: 'set', path, value: input }], {
          expectedRevision: '0',
        }),
      ).rejects.toMatchObject({ code: expect.stringMatching(/^CONFIG_/u) });
    }
    expect((await store.read()).entries).toEqual({});
  });

  it('defers load diagnostics to the configured logger without writing CLI output', async () => {
    const output = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const debug = vi.fn();
    try {
      const config = new AppConfig();
      await config.loadAll();
      expect(output).not.toHaveBeenCalled();
      config.setLogger({ debug });
      expect(debug).toHaveBeenCalledWith(
        { durationMs: expect.any(Number) },
        'App configuration loaded',
      );
      await config.reload();
      expect(debug).toHaveBeenCalledWith(
        { changedNamespaces: [], durationMs: expect.any(Number) },
        'App configuration reloaded',
      );
      expect(output).not.toHaveBeenCalled();
    } finally {
      output.mockRestore();
    }
  });
  it.each([
    ['json', '{"feature":{"label":"file"}}'],
    ['yml', 'feature:\n  label: file\n'],
    ['yaml', 'feature:\n  label: file\n'],
    ['toml', '[feature]\nlabel = "file"\n'],
  ])('loads %s files', async (extension, content) => {
    const file = path.join(directory(), `config.${extension}`);
    writeFileSync(file, content);
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    expect(config.get('feature.label')).toBe('file');
  });

  it('keeps a runtime replacement above file values, defaults and reloads', async () => {
    const file = path.join(directory(), 'config.json');
    writeFileSync(
      file,
      JSON.stringify({
        database: { filename: 'development.sqlite', host: 'db' },
      }),
    );
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    config.overrideRuntimeValues({
      database: { filename: 'temporary.sqlite' },
    });
    config.mergeDefaults({ database: { dialect: 'postgres' } });
    await config.reload();
    expect(config.get('database')).toEqual({ filename: 'temporary.sqlite' });
    expect(config.layers().overrides).toEqual({
      database: { filename: 'development.sqlite', host: 'db' },
    });
  });

  it('prefers YAML when resolving an extensionless filename', async () => {
    const file = path.join(directory(), 'config');
    writeFileSync(file + '.toml', 'label = "toml"');
    writeFileSync(file + '.yaml', 'label: yaml');
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    expect(config.get('label')).toBe('yaml');
  });

  it('supports missing optional files and rejects missing required files', async () => {
    const file = path.join(directory(), 'config.toml');
    const config = new AppConfig().loadFile(file, { optional: true });
    await config.loadAll();
    config.mergeDefaults({ feature: { enabled: true } });
    expect(config.get('feature.enabled')).toBe(true);
    await expect(new AppConfig().loadFile(file).loadAll()).rejects.toThrow();
    expect(() => new AppConfig().loadFile('config.ini')).toThrow('Unsupported');
  });

  /** The merged result cannot tell a key the application knows from one only a file ever set — the layers can. */
  it('exposes the defaults and the source values as separate read-only layers', async () => {
    const file = path.join(directory(), 'config.yml');
    writeFileSync(file, 'feature:\n  port: 2000\ndatabse:\n  typo: true\n');
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    config.mergeDefaults({ feature: { port: 1000, label: 'default' } });

    const layers = config.layers();
    expect(Object.keys(layers.defaults)).toEqual(['feature']);
    expect(Object.keys(layers.overrides).sort()).toEqual([
      'databse',
      'feature',
    ]);
    expect(layers.overrides).toMatchObject({ feature: { port: 2000 } });

    // Copies: changing one does not reach the configuration it was taken from.
    (layers.overrides.feature as { port: number }).port = 9;
    expect(config.get('feature.port')).toBe(2000);
  });

  it('merges code defaults below file and explicit environment sources and reloads them', async () => {
    const file = path.join(directory(), 'config.toml');
    writeFileSync(file, '[feature]\nport=2000\nlabel="file"');
    const env: Record<string, string | undefined> = { APP_TEST_PORT: '3000' };
    const config = new AppConfig().loadFile(file).load(
      environmentProvider(env, {
        mappings: { APP_TEST_PORT: envInteger('feature.port') },
      }),
    );
    await config.loadAll();
    const callback = vi.fn();
    config.mergeDefaults({
      feature: { port: 1000, label: 'code', callback, items: ['a'] },
    });
    config.defineSections(
      new Map([
        ['feature', defineAppConfig({ defaults: {}, apply: 'live' }).rules!],
      ]),
    );
    expect(config.get('feature.port')).toBe(3000);
    expect(config.get('feature.label')).toBe('file');
    const listener = vi.fn();
    const unsubscribe = config.subscribe('feature', listener);
    delete env.APP_TEST_PORT;
    writeFileSync(file, '[feature]\nitems=["b"]');
    expect(await config.reload()).toEqual({ changedNamespaces: ['feature'] });
    expect(config.get('feature.port')).toBe(3000);
    expect(config.desired()).toMatchObject({ feature: { port: 1000 } });
    expect(config.status().pendingRestart).toEqual(['feature.port']);
    expect(config.get('feature.label')).toBe('code');
    expect(config.get('feature.items')).toEqual(['b']);
    expect(config.get('feature.callback')).toBe(callback);
    expect(listener).toHaveBeenCalledOnce();
    expect(await config.reload()).toEqual({ changedNamespaces: [] });
    unsubscribe();
    writeFileSync(file, '[feature]\nlabel="later"');
    await config.reload();
    expect(listener).toHaveBeenCalledOnce();
  });

  it('preserves the last configuration when a reload cannot parse its source', async () => {
    const file = path.join(directory(), 'config.json');
    writeFileSync(file, '{"value":1}');
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    writeFileSync(file, '{ invalid');
    await expect(config.reload()).rejects.toThrow();
    expect(config.get('value')).toBe(1);
  });

  it('does not implicitly load process environment', async () => {
    vi.stubEnv('AUTH_SECRET', 'not-an-implicit-source');
    try {
      const config = new AppConfig();
      await config.loadAll();
      expect(config.raw()).toEqual({});
      expect(() => config.load(objectProvider({ value: 1 }))).toThrow(
        'after loading',
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe('runtime configuration', () => {
  async function fixture(baseFile?: string) {
    const root = directory();
    const deployment = path.join(root, 'config.yml');
    writeFileSync(deployment, 'feature:\n  count: 2\n  label: deployment\n');
    const config = new AppConfig();
    if (baseFile !== undefined) {
      const base = path.join(root, 'base.yml');
      writeFileSync(base, baseFile);
      config.loadFile(base);
    }
    config
      .loadFile(deployment)
      .loadDeployment(
        { kind: 'host', name: 'host settings' },
        objectProvider({ feature: { label: 'host' } }),
      )
      .load(
        environmentProvider(
          { APP_LABEL: 'environment' },
          { mappings: { APP_LABEL: { path: 'feature.env' } } },
        ),
      );
    await config.loadAll();
    const feature = defineAppConfig({
      defaults: { count: 1 },
      writable: true,
      apply: { '*': 'restart', count: 'live', cluster: 'restart-all' },
      secret: ['key'],
      validate: (value: { count: number }, context) => {
        if (value.count < 0)
          context.error('count', 'Use a nonnegative number.');
      },
      variants: { 'profiles.*': { by: 'driver', fields: { local: ['size'] } } },
    });
    config.defineSections(new Map([['feature', feature.rules!]]));
    config.mergeDefaults({
      config: { store: { type: 'database' }, locked: ['feature.locked'] },
      feature: {
        count: 1,
        label: 'code',
        env: 'code',
        cluster: false,
        key: 'private',
        locked: true,
        profiles: { main: { driver: 'local', size: 3 } },
      },
    });
    const store = memoryStore({
      name: 'plain',
      supportsSecrets: false,
    });
    return { config, store, deployment };
  }

  it('combines named sources, ignores orphaned entries and isolates subscribers', async () => {
    const { config, store } = await fixture();
    store.seed({ 'feature.count': 3, 'feature.missing': 'ignored' });
    const warn = vi.fn();
    config.setLogger({ debug: vi.fn(), warn });
    expect(config.get('feature.count')).toBe(2);
    await config.attachStore(store);
    expect(config.get('feature.count')).toBe(3);
    expect(config.layers()).toMatchObject({
      file: { feature: { label: 'deployment' } },
      deployment: [
        { name: 'config.yml', kind: 'file' },
        { name: 'host settings', kind: 'host' },
      ],
      store: { feature: { count: 3 } },
      env: { feature: { env: 'environment' } },
    });
    expect(config.provenance()).toMatchObject({
      'feature.count': { source: 'store' },
      'feature.label': { source: 'deployment', sourceName: 'host settings' },
      'feature.env': { source: 'env', variable: 'APP_LABEL' },
      'feature.cluster': { source: 'defaults' },
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('CONFIG_READ_BEFORE_STORE'),
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('CONFIG_STORE_ORPHAN'),
    );
    config.subscribe('feature', () => {
      throw new Error('private');
    });
    const observer = vi.fn();
    config.subscribe('feature', observer);
    const { revision } = config.status();
    const changes = [
      { op: 'set', path: 'feature.count', value: 4 },
      { op: 'set', path: 'feature.label', value: 'saved' },
      { op: 'set', path: 'feature.cluster', value: true },
    ] as const;
    const preview = await config.update(changes, {
      expectedRevision: revision,
      dryRun: true,
    });
    expect(preview).toMatchObject({
      applied: ['feature.count'],
      pendingRestart: ['feature.label'],
      pendingRestartAll: ['feature.cluster'],
    });
    expect(config.status().revision).toBe(revision);
    expect(config.get('feature.count')).toBe(3);
    const update = await config.update(changes, { expectedRevision: revision });
    expect(update).toMatchObject({
      applied: ['feature.count'],
      pendingRestart: ['feature.label'],
      pendingRestartAll: ['feature.cluster'],
    });
    expect(observer).toHaveBeenCalledWith(
      expect.objectContaining({
        current: expect.objectContaining({ count: 4, label: 'host' }),
      }),
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('CONFIG_SUBSCRIBER_FAILED'),
    );
    expect(warn.mock.calls.flat().join(' ')).not.toContain('private');
    expect(config.desired()).toMatchObject({
      feature: { label: 'saved', key: '[redacted]' },
    });

    await config.update([{ op: 'unset', path: 'feature.count' }], {
      expectedRevision: update.revision,
    });
    expect(config.get('feature.count')).toBe(2);
    expect(config.provenance('feature.count')).toEqual({
      source: 'deployment',
      sourceName: 'config.yml',
    });
  });

  describe('before a change', () => {
    const later = () => new Promise((resolve) => setTimeout(resolve, 5));
    const set = (value: number, path = 'feature.count') =>
      [{ op: 'set', path, value }] as const;
    const attached = async () => {
      const made = await fixture();
      await made.config.attachStore(made.store);
      const write = vi.spyOn(made.store, 'write');
      return { ...made, write };
    };

    it('waits for the listener before it saves, and says afterwards that it did', async () => {
      const { config, store, write } = await attached();
      const events: string[] = [];
      write.mockImplementation(async (changes, { expectedRevision }) => {
        events.push('write');
        store.seed({ 'feature.count': 3 });
        expect([changes, expectedRevision]).toEqual([set(3), '0']);
        return store.read();
      });
      config.subscribe('feature', () => void events.push('changed'));
      config.beforeChange(async (change) => {
        events.push('asked');
        await later();
        expect(change).toMatchObject({
          kind: 'update',
          revision: '0',
          namespaces: ['feature'],
        });
        expect([
          change.previous.get('feature.count'),
          change.next.get('feature.count'),
          config.get('feature.count'),
        ]).toEqual([2, 3, 2]);
        events.push('prepared');
        return async (outcome) => {
          await later();
          events.push(`${outcome} with ${config.get<number>('feature.count')}`);
        };
      });
      await config.update(set(3), { expectedRevision: '0' });
      expect(events).toEqual([
        'asked',
        'prepared',
        'write',
        'changed',
        'committed with 3',
      ]);
    });

    it('asks only about what changes the running configuration', async () => {
      const { config } = await attached();
      const listener = vi.fn();
      const stop = config.beforeChange(listener);
      const options = { expectedRevision: '0' };
      await config.update(set(3), { ...options, dryRun: true });
      await expect(config.update(set(-1), options)).rejects.toThrow();
      await config.reload();
      // Waits for a restart.
      await config.update(
        [{ op: 'set', path: 'feature.label', value: 'saved' }],
        options,
      );
      expect(listener).not.toHaveBeenCalled();
      stop();
      await config.update(set(3), { expectedRevision: '1' });
      expect(listener).not.toHaveBeenCalled();
    });

    it('refuses an update that a listener cannot prepare for', async () => {
      const { config, write } = await attached();
      const warn = vi.fn();
      config.setLogger({ debug: vi.fn(), warn });
      const settled = vi.fn();
      const observer = vi.fn();
      config.subscribe('feature', observer);
      config.beforeChange(() => settled);
      const stop = config.beforeChange(async () => {
        await later();
        throw new Error('private');
      });
      const refused = await config
        .update(set(3), { expectedRevision: '0' })
        .catch((error: unknown) => error);
      expect(refused).toMatchObject({ code: 'CONFIG_CHANGE_REFUSED' });
      expect(String(refused)).not.toContain('private');
      expect(settled.mock.calls).toEqual([['rolledBack']]);
      expect(write).not.toHaveBeenCalled();
      expect(observer).not.toHaveBeenCalled();
      expect(config.get('feature.count')).toBe(2);
      expect(config.status().revision).toBe('0');
      stop();
      await config.update(set(3), { expectedRevision: '0' });
      expect(settled.mock.calls).toEqual([['rolledBack'], ['committed']]);
    });

    it('applies nothing of a reload that a listener cannot prepare for, and tries again later', async () => {
      const { config, store, deployment } = await attached();
      const settled = vi.fn();
      config.beforeChange(() => settled);
      const asked = vi.fn(() => {
        throw new Error('stopped');
      });
      const stop = config.beforeChange(asked);
      store.seed({ 'feature.count': 5, 'feature.cluster': true });
      writeFileSync(
        deployment,
        'feature:\n  count: 4\n  profiles:\n    main:\n      size: 9\n',
      );
      await expect(config.reload()).rejects.toMatchObject({
        code: 'CONFIG_CHANGE_REFUSED',
      });
      expect(asked).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'reload', revision: '1' }),
      );
      expect(config.get('feature.count')).toBe(2);
      // The old revision is still reported, so that the poll of the store notices the new one again.
      expect(config.status()).toMatchObject({
        revision: '0',
        pendingRestart: [],
        pendingRestartAll: [],
      });
      expect(settled.mock.calls).toEqual([['rolledBack']]);
      stop();
      await config.reload();
      expect(config.get('feature.count')).toBe(5);
      expect(config.status()).toMatchObject({
        revision: '1',
        pendingRestartAll: ['feature.cluster'],
      });
      expect(settled.mock.calls).toEqual([['rolledBack'], ['committed']]);
    });

    it('asks once when an update also applies a file that was changed', async () => {
      const { config, deployment } = await attached();
      const listener = vi.fn();
      config.beforeChange(listener);
      writeFileSync(deployment, 'feature:\n  count: 4\n');
      await config.update(
        [{ op: 'set', path: 'feature.label', value: 'saved' }],
        { expectedRevision: '0' },
      );
      expect(config.get('feature.count')).toBe(4);
      expect(listener.mock.calls).toMatchObject([[{ kind: 'update' }]]);
    });

    it.each<[string, (store: TestMemoryStore) => Promise<never>, string]>([
      [
        'nothing was saved',
        () => Promise.reject(new Error('stopped')),
        'rolledBack',
      ],
      [
        'somebody else was faster',
        (store) => {
          store.seed({ 'feature.count': 8 });
          return Promise.reject(new ConfigRevisionConflictError());
        },
        'rolledBack',
      ],
      [
        'the answer to a write got lost',
        (store) => {
          store.seed({ 'feature.count': 3 });
          return Promise.reject(new Error('stopped'));
        },
        'unknown',
      ],
      [
        'the store cannot be asked any more',
        (store) => {
          vi.spyOn(store, 'read').mockRejectedValue(new Error('stopped'));
          return Promise.reject(new Error('stopped'));
        },
        'unknown',
      ],
    ])(
      'tells what is known after a write failed: %s',
      async (reason, fail, outcome) => {
        const { config, store, write } = await attached();
        const plain = vi.fn();
        write.mockImplementation(() => fail(store));
        const options = { expectedRevision: '0' };
        const settled = vi.fn();
        config.beforeChange(() => settled);
        await config.update(set(3), options).catch(plain);
        expect(settled.mock.calls).toEqual([[outcome]]);
        expect(plain).toHaveBeenCalledWith(
          expect.objectContaining({
            code:
              reason === 'somebody else was faster'
                ? 'CONFIG_REVISION_CONFLICT'
                : 'CONFIG_STORE_UNAVAILABLE',
          }),
        );
        expect(config.get('feature.count')).toBe(2);
      },
    );

    it('neither loses an update nor waits forever because of what a listener does', async () => {
      const { config } = await attached();
      const warn = vi.fn();
      config.setLogger({ debug: vi.fn(), warn });
      const reentry = vi.fn(() => config.reload());
      config.beforeChange(() => async () => {
        await reentry();
      });
      await expect(
        config.update(set(3), { expectedRevision: '0' }),
      ).resolves.toMatchObject({
        revision: '1',
        warnings: [{ code: 'CONFIG_SUBSCRIBER_FAILED' }],
      });
      await expect(reentry.mock.results[0].value).rejects.toThrow(
        'cannot reload, update or attach',
      );
      expect(config.get('feature.count')).toBe(3);
    });
  });

  it('previews a replacement deployment file with how each change would apply, without applying it', async () => {
    const { config, store, deployment } = await fixture();
    store.seed({ 'feature.cluster': true });
    await config.attachStore(store);
    const candidate = path.join(path.dirname(deployment), 'candidate.yml');
    writeFileSync(
      candidate,
      'feature:\n  count: 5\n  cluster: false\n  env: file\n  profiles:\n    main:\n      size: 4\n',
    );
    const preview = await config.preview(candidate);
    expect(preview).toMatchObject({
      applied: ['feature.count'],
      pendingRestart: ['feature.profiles.main.size'],
      pendingRestartAll: [],
    });
    expect(preview.issues.filter((issue) => issue.level === 'error')).toEqual(
      [],
    );
    expect(preview.shadowed).toEqual(
      expect.arrayContaining([
        { path: 'feature.cluster', by: 'store' },
        { path: 'feature.env', by: 'env', variable: 'APP_LABEL' },
      ]),
    );
    expect(config.get('feature.count')).toBe(2);
    writeFileSync(candidate, 'feature:\n  count: -1\n');
    expect((await config.preview(candidate)).issues).toContainEqual(
      expect.objectContaining({ path: 'feature.count', level: 'error' }),
    );
    expect(config.get('feature.count')).toBe(2);
  });

  it('validates proposed text when a deployment file is named by a relative path', async () => {
    const { config, deployment } = await fixture('feature:\n  count: 1\n');
    const relativePath = path.relative(process.cwd(), deployment);
    const preview = await config.preview(
      relativePath,
      'feature:\n  count: -1\n',
    );

    expect(preview.issues).toContainEqual(
      expect.objectContaining({ path: 'feature.count', level: 'error' }),
    );
    expect(config.get('feature.count')).toBe(2);
  });

  it('redacts secret-looking mapping keys in preview shadowed paths', async () => {
    const dir = directory();
    const deployment = path.join(dir, 'config.yml');
    writeFileSync(
      deployment,
      'feature:\n  apiKeys:\n    sk-marker-secret: true\n',
    );
    const config = new AppConfig().loadFile(deployment);
    await config.loadAll();
    const feature = defineAppConfig({
      defaults: { apiKeys: { 'sk-marker-secret': false } },
      writable: true,
    });
    config.defineSections(new Map([['feature', feature.rules!]]));
    config.mergeDefaults({
      feature: { apiKeys: { 'sk-marker-secret': false } },
    });
    const store = memoryStore({
      initial: { 'feature.apiKeys.sk-marker-secret': true },
    });
    await config.attachStore(store);
    const candidate = path.join(dir, 'candidate.yml');
    writeFileSync(
      candidate,
      'feature:\n  apiKeys:\n    sk-marker-secret: false\n',
    );
    const preview = await config.preview(candidate);
    expect(JSON.stringify(preview.shadowed)).not.toContain('sk-marker-secret');
    expect(preview.shadowed).toContainEqual({
      path: 'feature.apiKeys',
      by: 'store',
    });
  });

  it('names keys below a secret-looking mapping by their parent in diffs, status, results, audits and issues', async () => {
    // The key comes from a deployment, as a credential would, not from the code defaults.
    const config = new AppConfig().loadDeployment(
      { kind: 'host', name: 'host settings' },
      objectProvider({
        provider: {
          apiKeys: {
            'sk-live-marker': null,
            // Keys grouped by tenant fold to the same public root.
            'tenant-marker': { 'sk-nested-marker': null },
          },
        },
      }),
    );
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'provider',
          defineAppConfig({
            defaults: {},
            writable: true,
            validate: (
              value: { apiKeys: Record<string, unknown> },
              context,
            ) => {
              const check = (key: string, enabled: unknown): void => {
                if (enabled === false)
                  context.error(`apiKeys.${key}`, `Key ${key} is turned off.`, {
                    fix: `Set apiKeys.${key} to true.`,
                  });
                else if (enabled && typeof enabled === 'object')
                  for (const [inner, flag] of Object.entries(enabled))
                    check(`${key}.${inner}`, flag);
              };
              for (const [key, enabled] of Object.entries(value.apiKeys))
                check(key, enabled);
            },
          }).rules!,
        ],
      ]),
    );
    const audit = vi.fn();
    config.setRuntimeHooks({ audit });
    await config.attachStore(memoryStore());
    const write = await config.update(
      [
        { op: 'set', path: 'provider.apiKeys.sk-live-marker', value: true },
        {
          op: 'set',
          path: 'provider.apiKeys.tenant-marker.sk-nested-marker',
          value: true,
        },
      ],
      { expectedRevision: config.status().revision },
    );
    expect(write).toMatchObject({
      changed: ['provider.apiKeys'],
      pendingRestart: ['provider.apiKeys'],
      takesEffect: 'restart',
    });
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({
        paths: ['provider.apiKeys'],
        metadata: expect.objectContaining({
          ops: { 'provider.apiKeys': 'set' },
        }),
      }),
    );
    expect(config.status().pendingRestart).toEqual(['provider.apiKeys']);
    expect(Object.keys(config.provenance())).toContain('provider.apiKeys');
    // The validator quotes the key in its message and fix, so both are masked too, even for a boolean value.
    const rejected = await config
      .update(
        [
          { op: 'set', path: 'provider.apiKeys.sk-live-marker', value: false },
          {
            op: 'set',
            path: 'provider.apiKeys.tenant-marker.sk-nested-marker',
            value: false,
          },
        ],
        { expectedRevision: write.revision },
      )
      .catch((error: unknown) => error);
    expect(rejected).toMatchObject({
      issues: [
        expect.objectContaining({ path: 'provider.apiKeys' }),
        expect.objectContaining({ path: 'provider.apiKeys' }),
      ],
    });
    const shown = JSON.stringify([
      (rejected as { issues: unknown }).issues,
      write,
      audit.mock.calls,
      config.status(),
      config.provenance(),
    ]);
    expect(shown).not.toContain('sk-live-marker');
    expect(shown).not.toContain('sk-nested-marker');
  });

  it('masks keys of and inside list items below a secret name but keeps declared item fields in issues', async () => {
    const config = new AppConfig().loadDeployment(
      { kind: 'host', name: 'host settings' },
      objectProvider({
        provider: {
          accounts: [{ label: 'main', apiKeys: { 'sk-listed-marker': false } }],
          // A list item below a secret-looking name whose own key is a credential.
          tokens: [{ label: 'ci', version: 3, 'sk-direct-marker': false }],
        },
      }),
    );
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'provider',
          defineAppConfig({
            defaults: {},
            public: ['tokens.*.label'],
            validate: (
              value: {
                accounts: { label: string; apiKeys: Record<string, unknown> }[];
                tokens: Record<string, unknown>[];
              },
              context,
            ) => {
              value.accounts.forEach((account, index) => {
                for (const [key, enabled] of Object.entries(account.apiKeys))
                  if (enabled === false)
                    context.error(
                      `accounts.${index}.apiKeys.${key}`,
                      `Key ${key} of label ${account.label} is turned off.`,
                      { fix: `Set apiKeys.${key} to true.` },
                    );
              });
              value.tokens.forEach((token, index) => {
                for (const [key, enabled] of Object.entries(token))
                  if (enabled === false)
                    context.error(
                      `tokens.${index}.${key}`,
                      `Token ${key} of label ${String(token.label)} at version ${String(token.version)} is turned off.`,
                      { fix: `Remove ${key} from tokens.${index}.` },
                    );
              });
            },
          }).rules!,
        ],
      ]),
    );
    expect(await config.validate()).toEqual([
      {
        level: 'error',
        path: 'provider.accounts.0.apiKeys',
        message: 'Key [redacted] of label main is turned off.',
        fix: 'Set apiKeys.[redacted] to true.',
      },
      {
        level: 'error',
        path: 'provider.tokens',
        message: 'Token [redacted] of label ci at version 3 is turned off.',
        fix: 'Remove [redacted] from tokens.0.',
      },
    ]);
  });

  it('seals credential connection strings and masks them and their copies in every layer', async () => {
    const { config, store, storePath, deployment } = await fixture();
    writeFileSync(
      deployment,
      'feature:\n  count: 2\n  url: redis://:pw-marker-redis@cache.test:6379\n  copy: pw-marker-redis\n' +
        '  dsn: host=db password="pw-marker-quoted value"\n  quoted: pw-marker-quoted value\n' +
        // libpq keeps the double quotes and drops the backslash, so the password is `"pw-marker-libpq copy;end"`.
        '  libpq: \'password="pw-marker-libpq\\ copy;end"\'\n  libpqCopy: \'"pw-marker-libpq copy;end"\'\n' +
        // libpq ends the password at the first unescaped space, so it is `"pw-marker-split`, followed by `dbname`.
        "  split: 'password=\"pw-marker-split dbname=demo\"'\n  splitCopy: '\"pw-marker-split'\n" +
        // A single `;`-separated property may omit the `;`, so the ADO password is `pw-marker-ado dbname=beta`.
        '  ado: Password=pw-marker-ado dbname=beta\n  adoCopy: pw-marker-ado dbname=beta\n',
    );
    await config.reload();
    await config.attachStore(store);
    // The store seals what carries a credential, even below an ordinary name; a store with supportsSecrets: false cannot, so it refuses.
    expect(
      config.requiresSealing('feature.url', 'redis://:secret@host:6379'),
    ).toBe(true);
    expect(config.requiresSealing('feature.label', 'redis://host:6379')).toBe(
      false,
    );
    // A libpq password may contain `;`, so a trailing one does not hide the assignment before it.
    expect(
      config.requiresSealing('feature.label', 'host=db password=sample;'),
    ).toBe(true);
    await expect(
      config.update(
        [
          {
            op: 'set',
            path: 'feature.url',
            value: 'redis://:pw-marker-next@cache.test:6379',
          },
        ],
        { expectedRevision: config.status().revision },
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_SECRET_REQUIRES_SEALED_STORE' });
    expect(
      existsSync(storePath) ? readFileSync(storePath, 'utf8') : '',
    ).not.toContain('pw-marker');
    expect(JSON.stringify([config.desired(), config.layers()])).not.toContain(
      'pw-marker',
    );
    expect(config.desired()).toMatchObject({
      feature: {
        url: '[redacted]',
        copy: '[redacted]',
        quoted: '[redacted]',
        libpqCopy: '[redacted]',
        splitCopy: '[redacted]',
        ado: 'Password=[redacted]',
        adoCopy: '[redacted]',
      },
    });
  });

  it('runs afterReload after reload without failing the reload when the hook throws', async () => {
    const { config, store, deployment } = await fixture();
    await config.attachStore(store);
    const afterReload = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('hook boom'));
    config.setRuntimeHooks({ afterReload });

    writeFileSync(deployment, 'feature:\n  count: 6\n');
    await expect(config.reload()).resolves.toMatchObject({
      changedNamespaces: ['feature'],
    });
    expect(afterReload).toHaveBeenCalledTimes(1);

    writeFileSync(deployment, 'feature:\n  count: 7\n');
    await expect(config.reload()).resolves.toMatchObject({
      changedNamespaces: ['feature'],
    });
    expect(afterReload).toHaveBeenCalledTimes(2);
    expect(config.get('feature.count')).toBe(7);
  });

  it('keeps runtime replacements above stored values and reports writes they shadow', async () => {
    const { config, store } = await fixture();
    store.seed({ 'feature.count': 3 });
    config.overrideRuntimeValues({ 'feature.count': 7 });
    await config.attachStore(store);
    expect(config.get('feature.count')).toBe(7);
    expect(config.layers().store).toEqual({ feature: { count: 3 } });
    expect(config.provenance('feature.count')).toEqual({ source: 'runtime' });

    const update = await config.update(
      [{ op: 'set', path: 'feature.count', value: 4 }],
      { expectedRevision: config.status().revision },
    );
    expect(update).toMatchObject({
      changed: ['feature.count'],
      applied: [],
      shadowed: [{ path: 'feature.count', variable: 'runtimeOverride' }],
    });
    expect(config.layers().store).toEqual({ feature: { count: 4 } });
    expect(config.get('feature.count')).toBe(7);
    await config.reload();
    expect(config.get('feature.count')).toBe(7);
    expect(() => config.overrideRuntimeValues({ 'feature.count': 8 })).toThrow(
      'before the application starts',
    );
  });

  it.each(['x9z', 456, 7, 0])(
    'hides the short value %s below a declared secret object but keeps messages below secret-looking names',
    async (code) => {
      const config = new AppConfig();
      await config.loadAll();
      config.defineSections(
        new Map([
          [
            'feature',
            defineAppConfig({
              defaults: {},
              secret: ['credentials'],
              validate: (
                value: {
                  credentials: { code: string | number; version: number };
                  emailAndPassword: { disableSignUp: unknown };
                },
                context,
              ) => {
                const { code } = value.credentials;
                context.error('credentials.code', `code ${code} is rejected.`, {
                  fix: `Replace ${code}.`,
                });
                context.warning(
                  '',
                  `ref-${code}! looks reused at version ${value.credentials.version}.`,
                  { fix: `Rotate key${code}.` },
                );
                if (typeof value.emailAndPassword.disableSignUp !== 'boolean')
                  context.error(
                    'emailAndPassword.disableSignUp',
                    'must be true or false.',
                  );
              },
            }).rules!,
          ],
        ]),
      );
      config.mergeDefaults({
        feature: {
          credentials: { code, version: 2 },
          emailAndPassword: { disableSignUp: 'yes' },
        },
      });
      const issues = await config.validate();
      expect(JSON.stringify(issues)).not.toContain(String(code));
      // Paths below a secret parent are named by that parent, as the items name them.
      expect(issues).toEqual([
        {
          level: 'error',
          path: 'feature.credentials',
          message: 'has an invalid value.',
        },
        {
          level: 'warning',
          path: 'feature',
          message: 'ref-[redacted]! looks reused at version 2.',
          fix: 'Rotate key[redacted].',
        },
        {
          level: 'error',
          path: 'feature.emailAndPassword',
          message: 'must be true or false.',
        },
      ]);
    },
  );

  it('omits declared child leaves when a polymorphic ancestor holds a scalar value', async () => {
    const section = defineAppConfig({
      defaults: {},
      fields: {
        'app.logo.light': { type: 'string' },
        'layout.footer.title': { type: 'string' },
      },
      writable: ['app.logo.light', 'layout.footer.title'],
      apply: 'live',
      liveMode: 'read-on-use',
    });
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(new Map([['client', section.rules!]]));
    config.mergeDefaults({
      client: {
        app: { logo: '/assets/single.svg' },
        layout: { footer: false },
      },
    });
    await config.attachStore(memoryStore());
    const paths = new Set(config.items().map(({ path }) => path));
    expect(paths.has('client.app.logo')).toBe(true);
    expect(paths.has('client.layout.footer')).toBe(true);
    expect(paths.has('client.app.logo.light')).toBe(false);
    expect(paths.has('client.layout.footer.title')).toBe(false);
    expect(config.canWriteToStore('client.app.logo.light')).toBe(false);
    expect(config.canWriteToStore('client.layout.footer.title')).toBe(false);
  });

  it('exposes declared field enums on non-secret items and omits them on secrets', async () => {
    const section = defineAppConfig({
      defaults: { secretToken: 'alpha' },
      fields: {
        'app.defaultTheme': {
          type: 'string',
          enum: ['compact', 'default', 'brand'],
        },
        secretToken: {
          type: 'string',
          enum: ['alpha', 'beta'],
        },
      },
      writable: ['app.defaultTheme'],
      apply: 'live',
      liveMode: 'read-on-use',
    });
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(new Map([['client', section.rules!]]));
    await config.attachStore(memoryStore());
    const byPath = new Map(config.items().map((item) => [item.path, item]));
    expect(byPath.get('client.app.defaultTheme')?.enum).toEqual([
      'compact',
      'default',
      'brand',
    ]);
    expect(byPath.get('client.secretToken')?.secret).toBe(true);
    expect(byPath.get('client.secretToken')?.enum).toBeUndefined();
  });

  it('does not harvest strings from runtime plugin objects into secret copies or issue redaction', async () => {
    const clientSection = defineAppConfig<{
      readonly app?: { readonly defaultTheme?: string };
    }>({
      defaults: { app: { defaultTheme: 'default' } },
      fields: {
        'app.defaultTheme': {
          type: 'string',
          enum: ['compact', 'default'],
        },
      },
      writable: ['app.defaultTheme'],
      apply: 'live',
      liveMode: 'read-on-use',
      validate({ app }, context) {
        if (
          app?.defaultTheme !== undefined &&
          !['compact', 'default'].includes(app.defaultTheme)
        )
          context.error(
            'app.defaultTheme',
            'Use one of compact, default (non-empty string).',
          );
      },
    });
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(new Map([['client', clientSection.rules!]]));
    config.mergeDefaults({
      auth: {
        plugins: [
          {
            id: 'api-key',
            endpoints: { create: () => undefined },
            schema: {
              apikey: {
                fields: {
                  configId: { type: 'string', defaultValue: 'default' },
                },
              },
            },
          },
        ],
      },
      client: { app: { defaultTheme: 'default' } },
    });
    await config.attachStore(memoryStore());
    const theme = config
      .items()
      .find((item) => item.path === 'client.app.defaultTheme');
    expect(theme?.value).toBe('default');
    expect(theme?.enum).toEqual(['compact', 'default']);
    expect(
      config
        .manifest(['client'])
        .sections.client.knownPaths.find(
          (entry) => entry.path === 'app.defaultTheme',
        )?.enum,
    ).toEqual(['compact', 'default']);
    await expect(
      config.update(
        [{ op: 'set', path: 'client.app.defaultTheme', value: 'unknown' }],
        { dryRun: true, expectedRevision: '0' },
      ),
    ).rejects.toMatchObject({
      code: 'CONFIG_INVALID',
      issues: [
        {
          path: 'client.app.defaultTheme',
          message: 'Use one of compact, default (non-empty string).',
        },
      ],
    });
  });

  it('keeps the running and pending values of non-secret scalars separate without sealing them', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'auth',
          defineAppConfig({
            defaults: {},
            fields: {
              'emailAndPassword.autoSignIn': { type: 'boolean', secret: false },
            },
            writable: ['emailAndPassword.autoSignIn'],
          }).rules!,
        ],
        [
          'ai',
          defineAppConfig({ defaults: {}, writable: ['maxOutputTokens'] })
            .rules!,
        ],
      ]),
    );
    config.mergeDefaults({
      auth: { emailAndPassword: { autoSignIn: true } },
      ai: { maxOutputTokens: 8000 },
    });
    await config.attachStore(memoryStore({ supportsSecrets: false }));
    const changes = [
      { op: 'set', path: 'ai.maxOutputTokens', value: 16000 },
      { op: 'set', path: 'auth.emailAndPassword.autoSignIn', value: false },
    ] as const;
    const paths = changes.map(({ path }) => path);
    const result = await config.update(changes, { expectedRevision: '0' });
    expect(result.changed).toEqual(paths);
    expect(result.pendingRestart).toEqual(paths);
    expect(config.status().pendingRestart).toEqual(paths);
    for (const { path, value } of changes) {
      const running = path === 'ai.maxOutputTokens' ? 8000 : true;
      expect(config.requiresSealing(path, value)).toBe(false);
      expect(config.items().find((item) => item.path === path)).toMatchObject({
        secret: false,
        editable: true,
        value: running,
        baseValue: running,
        pendingValue: value,
        status: 'pendingRestart',
      });
    }
    expect(config.layers().store).toEqual({
      auth: { emailAndPassword: { autoSignIn: false } },
      ai: { maxOutputTokens: 16000 },
    });
    expect(config.publicValues()).toEqual({});
  });

  it('limits field exceptions to their exact names and keeps explicit secrets and embedded credentials protected', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({
            defaults: {},
            fields: {
              displayKey: { secret: false },
              'apiKeys.limit': { secret: false },
              'credentials.label': { secret: false },
              'emailAndPassword.url': { secret: false },
              'emailAndPassword.copy': { secret: false },
            },
            secret: ['apiKeys.*', 'credentials'],
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({
      feature: {
        displayKey: 'shown',
        apiKeys: { limit: 'private-limit' },
        credentials: { label: 'private-label' },
        emailAndPassword: {
          url: 'redis://:private-password@host',
          copy: 'private-label',
          pepper: 'hidden',
        },
      },
    });
    expect(config.desired()).toEqual({
      feature: {
        displayKey: 'shown',
        apiKeys: '[redacted]',
        credentials: '[redacted]',
        emailAndPassword: { url: '[redacted]', copy: '[redacted]' },
      },
    });
    expect(config.manifest().sections.feature.knownPaths).toContainEqual({
      path: 'displayKey',
      type: 'string',
      default: 'shown',
    });
    for (const key of [
      'feature.apiKeys.limit',
      'feature.credentials.label',
      'feature.emailAndPassword.pepper',
    ]) {
      expect(config.isSensitive(key)).toBe(true);
      expect(config.requiresSealing(key, 'private')).toBe(true);
      expect(config.publicPath(key)).toBe(key.slice(0, key.lastIndexOf('.')));
    }
    expect(
      config.requiresSealing(
        'feature.emailAndPassword.url',
        'redis://:private-password@host',
      ),
    ).toBe(true);
    expect(JSON.stringify(config.items())).not.toContain('private-');
  });

  it('shows only published leaves below a secret-looking name, even beside extra fields', async () => {
    const file = path.join(directory(), 'config.yml');
    writeFileSync(
      file,
      'auth:\n  emailAndPassword:\n    minPasswordLength: 12\n    pepper: private-pepper\n',
    );
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'auth',
          defineAppConfig({
            defaults: {},
            writable: true,
            public: [
              'emailAndPassword.enabled',
              'emailAndPassword.disableSignUp',
            ],
            secret: ['oauth'],
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({
      auth: {
        emailAndPassword: { enabled: true, disableSignUp: false, strict: true },
        apiKeys: { main: 'private-key' },
        passwords: ['private-a'],
        oauth: { enabled: true },
      },
    });
    const expected = {
      auth: {
        emailAndPassword: { enabled: true, disableSignUp: false },
        apiKeys: '[redacted]',
        passwords: '[redacted]',
        oauth: '[redacted]',
      },
    };
    expect(config.desired()).toEqual(expected);
    expect((await config.preview(file)).desired).toEqual(expected);
    expect(config.layers().file).toEqual({
      auth: { emailAndPassword: '[redacted]' },
    });
    const layers = JSON.stringify(config.layers());
    expect(layers).not.toContain('private-');
    expect(layers).not.toContain('pepper');
    expect(config.publicValues()).toEqual({
      auth: { emailAndPassword: { enabled: true, disableSignUp: false } },
    });
    expect(config.isSensitive('auth.emailAndPassword.enabled')).toBe(false);
    expect(config.isSensitive('auth.emailAndPassword.strict', true)).toBe(true);
    expect(config.isSensitive('auth.emailAndPassword.pepper', 'x')).toBe(true);
    expect(config.isSensitive('auth.emailAndPassword')).toBe(true);
    expect(config.isSensitive('auth.oauth.enabled', true)).toBe(true);
  });

  it.each(['defaults', 'file'] as const)(
    'never shows credential keys of a secret-looking map from %s',
    async (source) => {
      const credentials = { apiKeys: { 'synthetic-key-for-test': true } };
      const file = path.join(directory(), 'config.yml');
      writeFileSync(
        file,
        source === 'file'
          ? 'provider:\n  apiKeys:\n    synthetic-key-for-test: true\n'
          : 'provider: {}\n',
      );
      const config = new AppConfig().loadFile(file);
      await config.loadAll();
      config.defineSections(
        new Map([['provider', defineAppConfig({ defaults: {} }).rules!]]),
      );
      config.mergeDefaults({
        provider: source === 'defaults' ? credentials : { apiKeys: {} },
      });
      expect(config.desired()).toEqual({ provider: { apiKeys: '[redacted]' } });
      for (const view of [
        config.desired(),
        config.layers(),
        await config.preview(file),
      ])
        expect(JSON.stringify(view)).not.toContain('synthetic-key-for-test');
      expect(config.isSensitive('provider.apiKeys')).toBe(true);
      expect(
        config.isSensitive('provider.apiKeys.synthetic-key-for-test', true),
      ).toBe(true);
    },
  );

  it('keeps lists and ordinary objects under globstar secret paths visible and still hides nested credentials', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'notification',
          defineAppConfig({
            defaults: {},
            secret: [
              'channels.*.**.webhookUrl',
              'channels.*.**.secret',
              'channels.*.**.auth.pass',
            ],
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({
      notification: {
        channels: {
          'ops.cn': {
            type: 'feishu-webhook',
            webhookUrl:
              'https://open.feishu.cn/open-apis/bot/v2/hook/private-a',
            secret: 'private-b',
            recipients: ['ops@example.test'],
            templates: { notification: { subject: 'Hello' } },
          },
          mail: {
            type: 'smtp',
            smtp: { auth: { user: 'sender', pass: 'private-c' } },
          },
        },
      },
    });
    const desired = config.desired() as {
      notification: { channels: Record<string, Record<string, unknown>> };
    };
    expect(desired.notification.channels['ops.cn']).toMatchObject({
      type: 'feishu-webhook',
      recipients: ['ops@example.test'],
      templates: { notification: { subject: 'Hello' } },
    });
    expect(JSON.stringify(config.desired())).not.toContain('private-');
    expect(JSON.stringify(config.layers())).not.toContain('private-');
    expect(
      config.isSensitive('notification.channels.ops.recipients', ['a@b.test']),
    ).toBe(false);
    expect(
      config.isSensitive('notification.channels.ops.templates', {
        notification: { subject: 'Hello' },
      }),
    ).toBe(false);
    expect(
      config.isSensitive('notification.channels.mail.smtp', {
        auth: { user: 'sender', pass: 'x' },
      }),
    ).toBe(true);
    expect(
      config.isSensitive('notification.channels.ops.webhookUrl', 'x'),
    ).toBe(true);
    // A value that is not known may hold a credential below it.
    expect(config.isSensitive('notification.channels.ops.templates')).toBe(
      true,
    );
  });

  it.each([7654321, 123])(
    'never echoes the numeric secret %s in validation diagnostics',
    async (pin) => {
      const config = new AppConfig();
      await config.loadAll();
      config.defineSections(
        new Map([
          [
            'feature',
            defineAppConfig({
              defaults: { pin: 1000, version: 2 },
              writable: true,
              secret: ['pin'],
              validate: (value: { pin: number; version: number }, context) => {
                if (value.pin < 1000 || value.pin > 9999) {
                  context.error('pin', `pin ${value.pin} needs four digits.`, {
                    fix: `Replace ${value.pin}.`,
                  });
                  // Section-level text that joins the secret to other characters.
                  context.warning(
                    '',
                    `PIN${value.pin} is unusual after version ${value.version}.`,
                    { fix: `Review code-${value.pin}x.` },
                  );
                }
              },
            }).rules!,
          ],
        ]),
      );
      config.mergeDefaults({ feature: { pin: 1000, version: 2 } });
      await config.attachStore(memoryStore());
      const failure = await config
        .update([{ op: 'set', path: 'feature.pin', value: pin }], {
          expectedRevision: '0',
        })
        .catch((error: unknown) => error);
      expect(failure).toMatchObject({ code: 'CONFIG_INVALID' });
      const { issues } = failure as {
        issues: { level: string; message: string; fix?: string }[];
      };
      expect(issues.map(({ level }) => level).sort()).toEqual([
        'error',
        'warning',
      ]);
      expect(issues.find(({ level }) => level === 'warning')).toEqual(
        expect.objectContaining({
          message: 'PIN[redacted] is unusual after version 2.',
          fix: 'Review code-[redacted]x.',
        }),
      );
      const output = JSON.stringify({
        message: (failure as Error).message,
        ...(failure as object),
      });
      expect(output).not.toContain(String(pin));
    },
  );

  it('lets a subscriber that waits for a reload fail without blocking updates', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({
            defaults: { count: 1 },
            writable: true,
            apply: 'live',
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({ feature: { count: 1 } });
    const warn = vi.fn();
    config.setLogger({ debug: vi.fn(), warn });
    await config.attachStore(memoryStore());
    const reentry = vi.fn(() => config.reload());
    config.subscribe('feature', reentry);
    const first = await config.update(
      [{ op: 'set', path: 'feature.count', value: 2 }],
      { expectedRevision: '0' },
    );
    expect(first).toMatchObject({ revision: '1', applied: ['feature.count'] });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('CONFIG_SUBSCRIBER_FAILED'),
    );
    await expect(reentry.mock.results[0]!.value).rejects.toThrow(
      'cannot reload, update or attach',
    );
    await expect(
      config.update([{ op: 'set', path: 'feature.count', value: 3 }], {
        expectedRevision: '1',
      }),
    ).resolves.toMatchObject({ revision: '2' });
    expect(config.get('feature.count')).toBe(3);
  });

  it('refuses a subscriber that waits for a reload already queued from outside', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({
            defaults: { count: 1 },
            writable: true,
            apply: 'live',
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({ feature: { count: 1 } });
    config.setLogger({ debug: vi.fn(), warn: vi.fn() });
    await config.attachStore(memoryStore());
    const reentry = vi.fn(() => config.reload());
    const unsubscribe = config.subscribe('feature', reentry);
    const update = config.update(
      [{ op: 'set', path: 'feature.count', value: 2 }],
      { expectedRevision: '0' },
    );
    const outside = config.reload();
    await expect(update).resolves.toMatchObject({ revision: '1' });
    await expect(outside).resolves.toEqual({ changedNamespaces: [] });
    await expect(reentry.mock.results[0]!.value).rejects.toThrow(
      'cannot reload, update or attach',
    );
    unsubscribe();
    // The refusal is not cached: independent reloads and updates still run.
    await expect(config.reload()).resolves.toEqual({ changedNamespaces: [] });
    await expect(
      config.update([{ op: 'set', path: 'feature.count', value: 3 }], {
        expectedRevision: '1',
      }),
    ).resolves.toMatchObject({ revision: '2', applied: ['feature.count'] });
  });

  it('lets a stored value satisfy a read-only section that validates it', async () => {
    const root = directory();
    writeFileSync(path.join(root, 'config.yml'), 'feature:\n  count: 20\n');
    const config = new AppConfig().loadFile(path.join(root, 'config.yml'));
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({ defaults: { count: 1 }, writable: true }).rules!,
        ],
        [
          'limits',
          defineAppConfig({
            defaults: { max: 10 },
            validate: (value: { max: number }, context) => {
              if ((context.get('feature.count') as number) > value.max)
                context.error('max', 'is below feature.count.');
            },
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({
      app: { name: 'layered' },
      config: { store: { type: 'memory' } },
      feature: { count: 1 },
      limits: { max: 10 },
    });
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
    });
    app.addServiceProvider(
      storeRegistrar('memory', () =>
        memoryStore({ name: 'memory', initial: { 'feature.count': 7 } }),
      ),
    );
    try {
      await app.start();
      expect(config.get('feature.count')).toBe(7);
    } finally {
      await app.shutdown();
    }
  });

  it('starts with a valid stored value above an invalid deployment value', async () => {
    const root = directory();
    writeFileSync(path.join(root, 'config.yml'), 'feature:\n  count: -1\n');
    const config = new AppConfig().loadFile(path.join(root, 'config.yml'));
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({
            defaults: { count: 1 },
            writable: true,
            validate: (value: { count: number }, context) => {
              if (value.count < 0)
                context.error('count', 'Use a nonnegative number.');
            },
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({
      app: { name: 'layered' },
      config: { store: { type: 'memory' } },
      feature: { count: 1 },
    });
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
    });
    app.addServiceProvider(
      storeRegistrar('memory', () =>
        memoryStore({ name: 'memory', initial: { 'feature.count': 7 } }),
      ),
    );
    try {
      await app.start();
      expect(config.get('feature.count')).toBe(7);
    } finally {
      await app.shutdown();
    }
    // Without the stored value the deployment value still stops startup, after the store is read.
    const invalid = new AppConfig().loadFile(path.join(root, 'config.yml'));
    await invalid.loadAll();
    invalid.defineSections(config.sectionRules());
    invalid.mergeDefaults({
      app: { name: 'layered' },
      config: { store: { type: 'memory' } },
      feature: { count: 1 },
    });
    const failing = new Application({
      config: invalid,
      paths: createAppPaths({ rootDir: root }),
    });
    failing.addServiceProvider(
      storeRegistrar('memory', () => memoryStore({ name: 'memory' })),
    );
    try {
      await expect(failing.start()).rejects.toMatchObject({
        code: 'CONFIG_INVALID',
      });
    } finally {
      await failing.shutdown();
    }
  });

  it('gives validators the deployment value under a stored one', async () => {
    const file = path.join(directory(), 'config.yml');
    writeFileSync(file, 'feature:\n  count: 3\n');
    const seen: unknown[] = [];
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({
            defaults: { count: 1, limit: 5 },
            writable: true,
            validate: (value: { count: number }, context) => {
              seen.push([
                value.count,
                context.deployed?.('count'),
                context.deployed?.('limit'),
              ]);
            },
          }).rules!,
        ],
      ]),
    );
    await config.attachStore(memoryStore({ initial: { 'feature.count': 7 } }));
    // The stored 7 wins, while the deployment's own 3 stays visible and a code default is not the deployment's.
    expect(config.get('feature.count')).toBe(7);
    expect(seen.at(-1)).toEqual([7, 3, undefined]);
  });

  it('lets a field that declares several scalar types change type in the store, and only that field', async () => {
    const { config, store, deployment } = await fixture();
    for (const legacy of [true, false]) {
      writeFileSync(
        deployment,
        `feature:\n  count: 2\nbrand:\n  mark: ${legacy}\n  flag: ${legacy}\n`,
      );
      await config.reload();
      const brand = defineAppConfig({
        defaults: {},
        writable: ['mark', 'flag'],
        fields: {
          mark: { type: 'string', types: ['string', 'boolean'] },
          flag: { type: 'boolean' },
        },
        apply: 'live',
        liveMode: 'read-on-use',
      });
      config.defineSections(new Map([['brand', brand.rules!]]));
      await config.attachStore(store);
      // config.yml's switch becomes an image address, then empty, and each is read back after a reload.
      for (const value of ['/api/config/appearance/assets/w.png', '']) {
        await config.update([{ op: 'set', path: 'brand.mark', value }], {
          expectedRevision: config.status().revision,
        });
        await config.reload();
        expect(config.get('brand.mark')).toBe(value);
      }
      // And back to a switch.
      await config.update([{ op: 'set', path: 'brand.mark', value: !legacy }], {
        expectedRevision: config.status().revision,
      });
      await config.reload();
      expect(config.get('brand.mark')).toBe(!legacy);
      // A field without `types` keeps the type its current value has.
      await expect(
        config.update([{ op: 'set', path: 'brand.flag', value: 'on' }], {
          expectedRevision: config.status().revision,
        }),
      ).rejects.toMatchObject({ code: 'CONFIG_TYPE_MISMATCH' });
    }
  });

  it('discovers optional fixed leaves, reloads overrides and resets to absence', async () => {
    const { config, store } = await fixture();
    const options = defineAppConfig({
      defaults: {},
      writable: [
        'nested.flag',
        'blocked',
        'entries.*',
        'profiles.main.remote',
        'profiles.new.size',
      ],
      readonly: ['blocked'],
      fields: { 'nested.flag': { type: 'boolean' }, hint: { type: 'string' } },
      apply: 'live',
      liveMode: 'read-on-use',
      variants: { 'profiles.*': { by: 'driver', fields: { local: ['size'] } } },
    });
    config.defineSections(new Map([['options', options.rules!]]));
    config.mergeDefaults({
      options: { profiles: { main: { driver: 'local' } } },
    });
    await config.attachStore(store);
    const item = () =>
      config.items().find(({ path }) => path === 'options.nested.flag');
    expect(item()).toMatchObject({
      type: 'boolean',
      value: null,
      editable: true,
    });
    expect(config.items()).toContainEqual(
      expect.objectContaining({
        path: 'options.hint',
        editable: false,
        value: null,
      }),
    );
    for (const path of [
      'blocked',
      'entries.new',
      'profiles.main.remote',
      'profiles.new.size',
    ])
      expect(config.canWriteToStore(`options.${path}`)).toBe(false);
    const path = 'options.nested.flag';
    const write = await config.update([{ op: 'set', path, value: false }], {
      expectedRevision: config.status().revision,
    });
    expect(write.takesEffect).toBe('now');
    await config.reload();
    expect(config.get(path)).toBe(false);
    expect(item()).toMatchObject({ stored: true, value: false });
    await config.update([{ op: 'unset', path }], {
      expectedRevision: write.revision,
    });
    expect(config.get(path)).toBeUndefined();
    expect(item()).toMatchObject({
      stored: false,
      value: null,
      editable: true,
    });
  });

  it('rejects forbidden changes before writing and keeps the running snapshot on invalid reload', async () => {
    const { config, store, deployment } = await fixture();
    const { revision } = await store.read();
    await config.attachStore(store);
    const update = (key: string, value: string | number | object) =>
      config.update([{ op: 'set', path: key, value }], {
        expectedRevision: revision,
      });
    await expect(update('feature.locked', 'wrong')).rejects.toMatchObject({
      code: 'CONFIG_PATH_NOT_WRITABLE',
      details: [{ reason: 'locked' }],
    });
    await expect(
      update('feature.profiles.main.driver', 'remote'),
    ).rejects.toMatchObject({
      code: 'CONFIG_PATH_NOT_WRITABLE',
      details: [{ reason: 'variantKey' }],
    });
    await expect(update('feature.absent', 5)).rejects.toMatchObject({
      code: 'CONFIG_PATH_NOT_WRITABLE',
      details: [{ reason: 'unknownPath' }],
    });
    // An environment variable hides a stored value without refusing it.
    await expect(
      config.update([{ op: 'set', path: 'feature.env', value: 'override' }], {
        expectedRevision: revision,
        dryRun: true,
      }),
    ).resolves.toMatchObject({
      dryRun: true,
      takesEffect: 'shadowed',
      shadowed: [{ path: 'feature.env', variable: 'APP_LABEL' }],
      hint: expect.stringContaining('APP_LABEL'),
    });
    await expect(update('feature.count', {})).rejects.toMatchObject({
      code: 'CONFIG_VALUE_NOT_LEAF',
    });
    await expect(
      update('feature.count', 'different type'),
    ).rejects.toMatchObject({ code: 'CONFIG_TYPE_MISMATCH' });
    await expect(
      update('feature.key', 'different secret'),
    ).rejects.toMatchObject({ code: 'CONFIG_SECRET_REQUIRES_SEALED_STORE' });
    await expect(update('feature.count', -1)).rejects.toMatchObject({
      code: 'CONFIG_INVALID',
    });
    await expect(update('feature.key', '[redacted]')).resolves.toMatchObject({
      changed: [],
      revision,
    });
    expect(await store.read()).toEqual({ revision, entries: {} });
    writeFileSync(deployment, 'feature:\n  count: -1\n');
    await expect(config.reload()).rejects.toMatchObject({
      code: 'CONFIG_INVALID',
    });
    expect(config.status().errors).toEqual([
      {
        level: 'error',
        path: 'feature.count',
        message: 'Use a nonnegative number.',
      },
    ]);
    expect(config.get('feature.count')).toBe(2);
  });

  it('keeps the accepted store snapshot after a refused reload and lets a write repair it', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'sample',
          defineAppConfig({
            defaults: { count: 0 },
            writable: true,
            apply: 'live',
            validate: (value: { count: number }, context) => {
              if (value.count < 0)
                context.error('count', 'Use a nonnegative number.');
            },
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({ sample: { count: 0 } });
    config.setLogger({ debug: vi.fn(), warn: vi.fn() });
    const store = memoryStore();
    await config.attachStore(store);
    await config.update([{ op: 'set', path: 'sample.count', value: 1 }], {
      expectedRevision: '0',
    });
    // Another writer stores a value the validator refuses.
    await store.write([{ op: 'set', path: 'sample.count', value: -1 }], {
      expectedRevision: '1',
    });
    await expect(config.reload()).rejects.toMatchObject({
      code: 'CONFIG_INVALID',
    });
    expect(config.status()).toMatchObject({
      revision: '2',
      errors: [expect.objectContaining({ path: 'sample.count' })],
    });
    expect(config.get('sample.count')).toBe(1);
    expect(config.desired()).toMatchObject({ sample: { count: 1 } });
    // Merging another section's defaults rebuilds from the accepted snapshot, not the refused one.
    config.mergeDefaults({ other: { enabled: true } });
    expect(config.desired()).toMatchObject({ sample: { count: 1 } });
    expect(config.layers().store).toEqual({ sample: { count: 1 } });
    // The reported revision is the store's, so a correction passes the revision check and a stale one does not.
    await expect(
      config.update([{ op: 'set', path: 'sample.count', value: 3 }], {
        expectedRevision: '1',
      }),
    ).rejects.toMatchObject({ code: 'CONFIG_REVISION_CONFLICT' });
    await expect(
      config.update([{ op: 'set', path: 'sample.count', value: 3 }], {
        expectedRevision: config.status().revision,
      }),
    ).resolves.toMatchObject({ revision: '3', applied: ['sample.count'] });
    expect(config.get('sample.count')).toBe(3);
    expect(config.status()).toMatchObject({ revision: '3', errors: [] });
  });

  it('runs a single trailing reconcile for concurrent reload requests', async () => {
    const started = Promise.withResolvers<void>();
    const gate = Promise.withResolvers<void>();
    let reads = 0;
    const config = new AppConfig().load({
      name: 'controlled deployment',
      async read() {
        reads++;
        if (reads === 2) {
          started.resolve();
          await gate.promise;
        }
        return { kind: 'map', value: { feature: { count: reads } } };
      },
    });
    await config.loadAll();
    config.defineSections(
      new Map([
        ['feature', defineAppConfig({ defaults: {}, apply: 'live' }).rules!],
      ]),
    );
    const first = config.reload();
    await started.promise;
    const second = config.reload();
    expect(config.reload()).toBe(second);
    gate.resolve();
    await Promise.all([first, second]);
    expect(reads).toBe(3);
    expect(config.get('feature.count')).toBe(3);
  });

  it('reports disabled writes when a database store is absent', async () => {
    const { config } = await fixture();
    await config.attachStore();
    await expect(
      config.update([{ op: 'set', path: 'feature.count', value: 3 }], {
        expectedRevision: '0',
      }),
    ).rejects.toMatchObject({
      code: 'CONFIG_STORE_DISABLED',
      details: [{ reason: 'storeDisabled' }],
    });
    // The selection comes from code defaults, where database is the default store: nothing to warn about.
    expect(config.status().warnings).toEqual([]);
  });

  it('describes each item with its default, status and the effect of a write', async () => {
    const { config, store } = await fixture();
    await config.attachStore(store);
    const item = (key: string) =>
      config.items().find(({ path }) => path === key);
    expect(item('feature.count')).toMatchObject({
      value: 2,
      source: 'deployment',
      sourceName: 'config.yml',
      baseValue: 2,
      baseSource: { source: 'deployment', sourceName: 'config.yml' },
      status: 'default',
      editable: true,
      apply: 'live',
    });
    expect(item('feature.key')).toMatchObject({
      value: '[redacted]',
      baseValue: '[redacted]',
      secret: true,
    });
    expect(item('feature.locked')).toMatchObject({
      status: 'readonly',
      readonlyReason: 'locked',
      editable: false,
    });
    const before = config.revisions();

    const write = await config.update(
      [
        { op: 'set', path: 'feature.count', value: 4 },
        { op: 'set', path: 'feature.env', value: 'stored' },
      ],
      { expectedRevision: config.status().revision },
    );
    expect(write).toMatchObject({
      changed: ['feature.count', 'feature.env'],
      applied: ['feature.count'],
      takesEffect: 'shadowed',
      shadowed: [{ path: 'feature.env', variable: 'APP_LABEL' }],
    });
    expect(config.get('feature.env')).toBe('environment');
    expect(item('feature.count')).toMatchObject({
      value: 4,
      source: 'store',
      baseValue: 2,
      status: 'customized',
    });
    expect(item('feature.env')).toMatchObject({
      value: 'environment',
      source: 'env',
      variable: 'APP_LABEL',
      storeValue: 'stored',
      shadowedBy: 'APP_LABEL',
      status: 'lockedByEnv',
      readonlyReason: 'shadowedByEnv',
      editable: false,
      storeWritable: true,
    });
    expect(config.revisions()).toEqual({
      ...before,
      store: write.revision,
    });

    // Writing the stored value again changes nothing; writing the default keeps the entry and warns.
    const again = await config.update(
      [{ op: 'set', path: 'feature.count', value: 4 }],
      { expectedRevision: write.revision },
    );
    expect(again).toMatchObject({
      changed: [],
      revision: write.revision,
      takesEffect: 'now',
    });
    const equal = await config.update(
      [{ op: 'set', path: 'feature.count', value: 2 }],
      { expectedRevision: write.revision },
    );
    expect(equal.warnings).toContainEqual(
      expect.objectContaining({
        code: 'CONFIG_STORE_EQUALS_BASE',
        path: 'feature.count',
      }),
    );
    expect(item('feature.count')).toMatchObject({ status: 'customized' });
    const reset = await config.update(
      [{ op: 'unset', path: 'feature.count' }],
      { expectedRevision: equal.revision },
    );
    expect(reset.changed).toEqual(['feature.count']);
    expect(item('feature.count')).toMatchObject({
      status: 'default',
      value: 2,
    });
    const restart = await config.update(
      [{ op: 'set', path: 'feature.label', value: 'next' }],
      { expectedRevision: reset.revision, dryRun: true },
    );
    expect(restart).toMatchObject({
      takesEffect: 'restart',
      hint: expect.stringContaining('feature.label'),
    });
  });

  it('keeps credential keys and values out of items and exports, and shows running values until a restart', async () => {
    const { config, store, deployment } = await fixture();
    writeFileSync(
      deployment,
      [
        'feature:',
        '  count: 2',
        '  label: deployment',
        '  apiKeys:',
        '    sk-marker-key-name: true',
        '  url: postgres://reader:pw-marker-url@db.example.test/app',
        '  endpoint: https://api.example.test/v1?token=tk-marker-query&region=eu',
        '  copy: pw-marker-url',
        '  targets:',
        '    - name: primary',
        '      url: mysql://writer:pw-marker-list@db.example.test/app',
        '',
      ].join('\n'),
    );
    await config.reload();
    await config.attachStore(store);
    const items = config.items();
    expect(JSON.stringify(items)).not.toMatch(/marker/u);
    // An object inside a list keeps its ordinary fields but loses the credential in its connection string.
    expect(items.find(({ path }) => path === 'feature.targets')).toMatchObject({
      value: [{ name: 'primary', url: '[redacted]' }],
    });
    expect(items.find(({ path }) => path === 'feature.apiKeys')).toMatchObject({
      type: 'object',
      value: '[redacted]',
      secret: true,
    });
    expect(items.find(({ path }) => path === 'feature.endpoint')).toMatchObject(
      {
        value: 'https://api.example.test/v1?token=[redacted]&region=eu',
      },
    );
    // Store exports share the judgment: a credential in an ordinary field or a copy of one is concealed.
    expect(config.conceals('feature.url', config.get('feature.url'))).toBe(
      true,
    );
    expect(config.conceals('feature.copy', 'pw-marker-url')).toBe(true);
    expect(
      config.conceals('feature.endpoint', config.get('feature.endpoint')),
    ).toBe(true);
    expect(config.conceals('feature.label', 'deployment')).toBe(false);

    const afterUpdate = vi.fn();
    config.setRuntimeHooks({ afterUpdate });
    const revision = config.status().revision;
    const write = await config.update(
      [{ op: 'set', path: 'feature.label', value: 'next' }],
      { expectedRevision: revision },
    );
    expect(afterUpdate).toHaveBeenLastCalledWith({
      revision: write.revision,
      changed: ['feature.label'],
    });
    // The running instance keeps its value until it restarts; the value after the restart is reported apart.
    expect(config.get('feature.label')).toBe('host');
    expect(
      config.items().find(({ path }) => path === 'feature.label'),
    ).toMatchObject({
      value: 'host',
      pendingValue: 'next',
      source: 'store',
      status: 'pendingRestart',
    });
    await config.update([{ op: 'set', path: 'feature.label', value: 'next' }], {
      expectedRevision: write.revision,
    });
    expect(afterUpdate).toHaveBeenLastCalledWith({
      revision: write.revision,
      changed: [],
    });
    // A stale condition fails before a preview, and the conflict carries the revision the store holds.
    await expect(
      config.update([{ op: 'set', path: 'feature.count', value: 5 }], {
        expectedRevision: revision,
        dryRun: true,
      }),
    ).rejects.toMatchObject({
      code: 'CONFIG_REVISION_CONFLICT',
      current: write.revision,
    });
    expect(afterUpdate).toHaveBeenCalledTimes(2);
  });

  it('resolves custom stores through configStoreRegistryToken, pairs node readers, and shuts them down', async () => {
    const registry = createConfigStoreRegistry();
    expect(() => registry.register('none', () => memoryStore())).toThrow(
      'reserved',
    );
    registry.register('nacos', () => memoryStore({ name: 'nacos' }));
    expect(() =>
      registry.register('nacos', () => memoryStore({ name: 'nacos' })),
    ).toThrow('already registered');
    expect(registry.list()).toEqual(['nacos']);

    const root = directory();
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({
            defaults: { count: 1 },
            writable: true,
            apply: 'live',
          }).rules!,
        ],
      ]),
    );
    config.mergeDefaults({
      app: { name: 'custom-store' },
      config: { store: { type: 'nacos', namespace: 'prod' } },
      feature: { count: 1 },
    });
    const shutdown = vi.fn(async () => {});
    const receivedNamespaces: unknown[] = [];
    const nacosReader = {
      storeRevision: async () => '9',
      nodes: async () => [],
    };
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
    });
    app.addServiceProvider(
      storeRegistrar(
        'nacos',
        (context) => {
          receivedNamespaces.push(context.settings.store?.namespace);
          return memoryStore({
            name: 'nacos',
            shared: true,
            initial: { 'feature.count': 5 },
            shutdown,
          });
        },
        { createNodeStatusReader: () => nacosReader },
      ),
    );
    try {
      await app.start();
      expect(receivedNamespaces).toEqual(['prod']);
      expect(config.get('feature.count')).toBe(5);
      expect(config.status().store).toEqual({ name: 'nacos', shared: true });
      expect(app.container.resolve(configNodeStatusReaderToken)).toBe(
        nacosReader,
      );
      const result = await config.update(
        [{ op: 'set', path: 'feature.count', value: 8 }],
        { expectedRevision: config.status().revision },
      );
      expect(result.applied).toEqual(['feature.count']);
      expect(config.get('feature.count')).toBe(8);
    } finally {
      await app.shutdown();
    }
    expect(shutdown).toHaveBeenCalledTimes(1);
  });

  it('caches the selected store and reader when attachConfigStore() is called more than once', async () => {
    const root = directory();
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({
      app: { name: 'idempotent-store' },
      config: { store: { type: 'cached' } },
      feature: { count: 1 },
    });
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({
            defaults: { count: 1 },
            writable: true,
            apply: 'live',
          }).rules!,
        ],
      ]),
    );
    const shutdown = vi.fn(async () => undefined);
    const createStore = vi.fn(() =>
      memoryStore({ name: 'cached', shared: true, shutdown }),
    );
    const reader = {
      storeRevision: async () => '0',
      nodes: async () => [],
    };
    const createReader = vi.fn(() => reader);
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
    });
    app.addServiceProvider(
      storeRegistrar('cached', createStore, {
        createNodeStatusReader: createReader,
      }),
    );
    app.registerProviders();
    try {
      await app.attachConfigStore();
      await app.attachConfigStore();
      expect(createStore).toHaveBeenCalledTimes(1);
      expect(createReader).toHaveBeenCalledTimes(1);
      expect(app.container.resolve(configNodeStatusReaderToken)).toBe(reader);
    } finally {
      await app.shutdown();
      await app.shutdown();
    }
    expect(shutdown).toHaveBeenCalledTimes(1);
  });

  it('recovers cleanly when createNodeStatusReader fails on the first attachConfigStore() attempt', async () => {
    const root = directory();
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({
      app: { name: 'retry-reader' },
      config: { store: { type: 'flaky-reader' } },
      feature: { count: 1 },
    });
    config.defineSections(
      new Map([
        [
          'feature',
          defineAppConfig({
            defaults: { count: 1 },
            writable: true,
            apply: 'live',
          }).rules!,
        ],
      ]),
    );
    const shutdown = vi.fn(async () => undefined);
    const createStore = vi.fn(() =>
      memoryStore({ name: 'flaky-reader', shared: true, shutdown }),
    );
    const reader = {
      storeRevision: async () => '0',
      nodes: async () => [],
    };
    let attempts = 0;
    const createReader = vi.fn(() => {
      attempts += 1;
      if (attempts === 1) throw new Error('reader temporarily unavailable');
      return reader;
    });
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
    });
    app.addServiceProvider(
      storeRegistrar('flaky-reader', createStore, {
        createNodeStatusReader: createReader,
      }),
    );
    app.registerProviders();
    try {
      await expect(app.attachConfigStore()).rejects.toThrow(
        'reader temporarily unavailable',
      );
      expect(app.container.has(configNodeStatusReaderToken)).toBe(false);
      await app.attachConfigStore();
      expect(createStore).toHaveBeenCalledTimes(1);
      expect(createReader).toHaveBeenCalledTimes(2);
      expect(app.container.resolve(configNodeStatusReaderToken)).toBe(reader);
      expect(config.status().store).toEqual({
        name: 'flaky-reader',
        shared: true,
      });
    } finally {
      await app.shutdown();
    }
    expect(shutdown).toHaveBeenCalledTimes(1);
  });

  it('degrades to none with CONFIG_STORE_DISABLED warning when config.store.type is unregistered', async () => {
    const root = directory();
    const config = new AppConfig().loadDeployment(
      { kind: 'file', name: 'config.yml' },
      objectProvider({ config: { store: { type: 'nacos' } } }),
    );
    await config.loadAll();
    config.mergeDefaults({
      app: { name: 'missing-store' },
    });
    const warn = vi.fn();
    config.setLogger({ debug: vi.fn(), warn });
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
    });
    app.addServiceProvider(
      storeRegistrar('database', () => memoryStore({ name: 'database' })),
    );
    try {
      await app.start();
      expect(config.status().store).toEqual({ name: 'none', shared: false });
      expect(config.status().warnings).toContainEqual(
        expect.objectContaining({
          code: 'CONFIG_STORE_DISABLED',
          path: 'config.store.type',
          message: expect.stringContaining('nacos'),
        }),
      );
      expect(config.status().warnings[0]?.message).toContain(
        'registered: database',
      );
      expect(app.container.has(configNodeStatusReaderToken)).toBe(false);
    } finally {
      await app.shutdown();
    }
  });

  it('reports the revision a store holds when it refuses a write it detected as stale', async () => {
    const { config, store } = await fixture();
    await config.attachStore(store);
    const { revision } = config.status();
    // Simulate another writer winning the race between this write's check and its commit.
    store.seed({ 'feature.count': 9 });
    const holds = (await store.read()).revision;
    store.failNextWriteWithConflict();
    await expect(
      config.update([{ op: 'set', path: 'feature.count', value: 4 }], {
        expectedRevision: holds,
      }),
    ).rejects.toMatchObject({
      code: 'CONFIG_REVISION_CONFLICT',
      current: holds,
    });
    expect(holds).not.toBe(revision);
  });
});

interface TestMemoryStore extends ConfigStore {
  seed(entries: ConfigStoreSnapshot['entries']): void;
  failNextWriteWithConflict(): void;
}

function memoryStore(
  options: {
    readonly name?: string;
    readonly shared?: boolean;
    readonly supportsSecrets?: boolean;
    readonly initial?: ConfigStoreSnapshot['entries'];
    readonly shutdown?: () => Promise<void>;
  } = {},
): TestMemoryStore {
  let snapshot: ConfigStoreSnapshot = {
    revision: '0',
    entries: { ...options.initial },
  };
  let conflictNext = false;
  return {
    name: options.name ?? 'memory',
    shared: options.shared ?? false,
    ...(options.supportsSecrets !== undefined
      ? { supportsSecrets: options.supportsSecrets }
      : {}),
    seed(entries) {
      snapshot = {
        revision: String(Number(snapshot.revision) + 1),
        entries: { ...entries },
      };
    },
    failNextWriteWithConflict() {
      conflictNext = true;
    },
    read: async () => snapshot,
    write: async (changes, writeOptions) => {
      if (conflictNext || writeOptions.expectedRevision !== snapshot.revision) {
        conflictNext = false;
        throw new ConfigRevisionConflictError();
      }
      snapshot = {
        revision: String(Number(snapshot.revision) + 1),
        entries: applyConfigStoreChanges(snapshot.entries, changes),
      };
      return snapshot;
    },
    shutdown: options.shutdown,
  };
}

function storeRegistrar(
  type: string,
  factory: Parameters<
    ReturnType<typeof createConfigStoreRegistry>['register']
  >[1],
  options?: Parameters<
    ReturnType<typeof createConfigStoreRegistry>['register']
  >[2],
) {
  return class TestStoreRegistrar extends ServiceProvider<Application> {
    public readonly name = `test-store-${type}`;
    public override register(): void {
      this.app.container
        .resolve(configStoreRegistryToken)
        .register(type, factory, options);
    }
  };
}

describe('connection credentials', () => {
  it.each([
    {
      value: "host=localhost user=app password=my'secret",
      masked: 'host=localhost user=app password=[redacted]',
      secret: "my'secret",
    },
    {
      value: 'application_name="my app" password=supersecret',
      masked: 'application_name="my app" password=[redacted]',
      secret: 'supersecret',
    },
    {
      value: 'Server=host;Password=secret;Extra/Flag=1',
      masked: 'Server=host;Password=[redacted];Extra/Flag=1',
      secret: 'secret',
    },
    // libpq reads `;` as part of an unquoted value, so the password runs to the next unescaped whitespace.
    {
      value: 'host=localhost password=sample;',
      masked: 'host=localhost password=[redacted]',
      secret: 'sample',
    },
    {
      value: 'host=localhost password=sample;port=5432',
      masked: 'host=localhost password=[redacted]',
      secret: 'sample;port=5432',
    },
    {
      value: 'host=localhost password=sample\\ phrase;',
      masked: 'host=localhost password=[redacted]',
      secret: 'sample phrase',
    },
    {
      value: 'host=localhost password=sample\\ phrase;suffix=tail',
      masked: 'host=localhost password=[redacted]',
      secret: 'sample phrase;suffix=tail',
    },
    {
      value: 'password=sample;suffix=tail',
      masked: 'password=[redacted]',
      secret: 'sample;suffix=tail',
    },
    // A double quote is an ordinary libpq character, so libpq's password is the whole `"sample";suffix=tail`, while a
    // `;`-separated reading gives `"sample"` or `sample`. Every reading is remembered.
    {
      value: 'password="sample";suffix=tail',
      masked: 'password=[redacted]',
      secret: ['"sample";suffix=tail', '"sample"', 'sample'],
    },
    {
      value: 'host=db password="sample phrase";suffix=tail',
      masked: 'host=db password=[redacted];suffix=tail',
      secret: ['"sample phrase"', 'sample phrase', '"sample'],
    },
    {
      value: 'password="sample\\ phrase;end"',
      masked: 'password=[redacted]',
      secret: ['"sample phrase;end"', 'sample phrase;end'],
    },
    // libpq ends an unquoted value at the first unescaped space, so its password is `"sample` and `dbname` is an option.
    {
      value: 'password="sample dbname=demo"',
      masked: 'password=[redacted]',
      secret: ['"sample', '"sample dbname=demo"', 'sample dbname=demo'],
    },
    {
      value: 'Server=host;password="sample phrase"',
      masked: 'Server=host;password=[redacted]',
      secret: ['"sample', 'sample phrase'],
    },
    {
      value: 'host=db password="sample""phrase"',
      masked: 'host=db password=[redacted]',
      secret: ['"sample""phrase"', 'sample"phrase'],
    },
    {
      value: "host=db;password='it\\'s sample'",
      masked: 'host=db;password=[redacted]',
      secret: ["it's sample"],
    },
    {
      value: 'Server=host;Password="sample "" phrase";Database=app',
      masked: 'Server=host;Password=[redacted];Database=app',
      secret: ['sample " phrase'],
    },
    {
      value: "password='sample phrase';suffix=tail",
      masked: 'password=[redacted];suffix=tail',
      secret: ["'sample phrase'", 'sample phrase'],
    },
    {
      value: "password=it\\'s;suffix=tail",
      masked: 'password=[redacted]',
      secret: ["it's;suffix=tail", "it\\'s"],
    },
    {
      value: 'dbname=app;password=sample;suffix=tail',
      masked: 'dbname=app;password=[redacted]',
      secret: 'sample;suffix=tail',
    },
    // A single `;`-separated property may omit the `;`, so ADO's password is all of `alpha dbname=beta`.
    {
      value: 'Password=alpha dbname=beta',
      masked: 'Password=[redacted]',
      secret: ['alpha dbname=beta', 'alpha'],
    },
    {
      value: 'Password=alpha dbname=beta;',
      masked: 'Password=[redacted];',
      secret: ['alpha dbname=beta', 'alpha'],
    },
    // The `;`-separated form reads this as one `host` value, but the visible assignment still loses its credential.
    {
      value: 'host=db Password=alpha beta',
      masked: 'host=db Password=[redacted] beta',
      secret: 'alpha',
    },
    {
      value: 'Server=.\\SQL;Password=secret;Database=app',
      masked: 'Server=.\\SQL;Password=[redacted];Database=app',
      secret: 'secret',
    },
    {
      value: 'Server=host; User ID=sa; Password=secret; Database=app',
      masked: 'Server=host; User ID=sa; Password=[redacted]; Database=app',
      secret: 'secret',
    },
    {
      value: 'host=localhost password="sample phrase"',
      masked: 'host=localhost password=[redacted]',
      secret: 'sample phrase',
    },
    {
      value: 'jdbc:postgresql://user:secret@host:5432/db',
      masked: '[redacted]',
      secret: 'secret',
    },
    {
      value: 'jdbc:sqlserver://host:1433;databaseName=app;password=secret',
      masked: 'jdbc:sqlserver://host:1433;databaseName=app;password=[redacted]',
      secret: 'secret',
    },
    {
      value: 'jdbc:mysql://host/app?user=app&password=secret',
      masked: 'jdbc:mysql://host/app?user=app&password=[redacted]',
      secret: 'secret',
    },
  ])('masks the credential in $value', ({ value, masked, secret }) => {
    const remembered: string[] = [];
    expect(redactConnection(value, (entry) => remembered.push(entry))).toBe(
      masked,
    );
    for (const copy of [secret].flat()) expect(remembered).toContain(copy);
  });

  it.each([
    'host=localhost port=5432',
    'sqlserver://host:1433;databaseName=app',
  ])('keeps %s without credentials unchanged', (value) => {
    expect(redactConnection(value)).toBe(value);
  });
});

describe('named entry configuration operations', () => {
  const group = 'delivery.providers';
  async function setup(withStore = true, supportsSecrets = true) {
    const file = path.join(directory(), 'config.yml');
    writeFileSync(
      file,
      [
        'config:',
        '  locked: ["delivery.providers.*.server.port", "delivery.providers.locked"]',
        'delivery:',
        '  label: base',
        '  providers:',
        '    builtin: { type: alpha }',
        '    locked: { type: alpha }',
        '    work: { type: alpha, server: { pin: deployed } }',
      ].join('\n'),
    );
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    config.mergeDefaults({ delivery: { count: 0, limit: 2 } });
    config.defineSections(
      new Map([
        [
          'delivery',
          defineAppConfig({
            defaults: {},
            writable: ['providers.*.type', 'label', 'limit', 'count'],
            readonly: ['providers.fixed.server.pin'],
            variants: { 'providers.*': { by: 'type', fields: {} } },
            dynamicEntries: {
              'providers.*': { keyPattern: '^[a-z]+$', protected: ['builtin'] },
            },
            env: { LABEL: envString('label'), LIMIT: envInteger('limit') },
          }).rules!,
        ],
      ]),
    );
    config.registerConfigVariants([
      defineConfigVariant({
        section: 'delivery',
        group: 'providers.*',
        variant: 'alpha',
        aliases: { code: 'server.pin', port: 'server.port' },
        fields: {
          'server.port': { writable: true, type: 'number' },
          'server.pin': { secret: true, writable: true },
          label: { writable: true },
        },
      }),
    ]);
    await config.loadSectionEnvironment({ LABEL: 'env', LIMIT: '5' });
    const store = memoryStore({
      supportsSecrets,
      initial: {
        'delivery.limit': 3,
        'delivery.providers.work.server.pin': 'saved',
        'delivery.providers.new.type': 'alpha',
        'delivery.providers.new.label': 'old',
      },
    });
    await config.attachStore(withStore ? store : undefined);
    return { config, store, ops: namedEntryConfig(config, group) };
  }
  it('saves aliased secrets as leaves and whole entries with the canonical sealing policy', async () => {
    const { config, store } = await setup();
    const path = group + '.new.code';
    for (const value of ['initial-pin', 'changed-pin']) {
      await config.update([{ op: 'set', path, value }], {
        expectedRevision: config.revisions().store,
      });
      expect((await store.read()).entries[path]).toBe(value);
      expect(config.requiresSealing(path, value, await store.read())).toBe(
        true,
      );
      expect(config.desired()).toMatchObject({
        delivery: { providers: { new: { code: '[redacted]' } } },
      });
    }
    const { config: unsealed } = await setup(true, false);
    await expect(
      unsealed.update(
        [
          {
            op: 'set',
            path: group + '.other',
            value: { type: 'alpha', code: 'private-pin' },
          },
        ],
        { expectedRevision: '0' },
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_SECRET_REQUIRES_SEALED_STORE' });
  });

  it('enforces canonical locks and readonly rules on aliased leaves and replacements', async () => {
    const { config, store } = await setup();
    for (const [path, value, reason] of [
      ['new.port', 123, 'locked'],
      ['fresh', { type: 'alpha', port: 123 }, 'locked'],
      ['fixed', { type: 'alpha', code: 'private-pin' }, 'notWritable'],
    ] as const) {
      await expect(
        config.update([{ op: 'set', path: group + '.' + path, value }], {
          expectedRevision: '0',
        }),
      ).rejects.toMatchObject({
        code: 'CONFIG_PATH_NOT_WRITABLE',
        details: [{ reason }],
      });
    }
    expect((await store.read()).revision).toBe('0');
  });

  it('inspects inherited entries and locks even on absent fields and only deletes runtime entries', async () => {
    const { ops, store } = await setup();
    expect(ops.inspectOne('work')).toMatchObject({
      editable: true,
      deletable: false,
      readonlyFields: ['server.port'],
      inDeployment: true,
      stored: true,
    });
    expect(ops.inspectOne('locked')).toMatchObject({
      editable: false,
      readonlyReason: 'locked',
    });
    expect(ops.inspectOne('new')).toMatchObject({
      inDeployment: false,
      stored: true,
      deletable: true,
    });
    expect(ops.planDelete('work')).toEqual({
      ok: false,
      reason: 'inDeployment',
    });
    expect(ops.planDelete('builtin')).toEqual({
      ok: false,
      reason: 'protected',
    });
    expect(ops.planDelete('unknown')).toEqual({
      ok: false,
      reason: 'notFound',
    });
    const remove = ops.planDelete('new');
    expect(remove.ok).toBe(true);
    if (remove.ok) await ops.commit(remove, { expectedRevision: '0' });
    expect(Object.keys((await store.read()).entries)).not.toContain(
      'delivery.providers.new.type',
    );
  });
  it.each(['token', 'key', 'password', 'secret', 'credentials', 'cookie'])(
    'treats an entry named %s like any other and hides only its secret fields',
    async (name) => {
      const { config, ops, store } = await setup();
      const pin = 'a-private-pin';
      await ops.commit(
        ops.planCreate(name, {
          type: 'alpha',
          // Also the label of the entry `new`, which must stay readable.
          label: 'old',
          server: { pin },
        }),
        { expectedRevision: '0' },
      );
      const path = `${group}.${name}`;
      const values = () =>
        Object.fromEntries(
          config
            .items()
            .map((item) => [item.path, item.pendingValue ?? item.value]),
        );
      expect(ops.inspectOne(name)).toMatchObject({
        variant: 'alpha',
        editable: true,
        deletable: true,
      });
      expect(ops.inspectOne('new')).toMatchObject({ deletable: true });
      expect(values()).toMatchObject({
        [`${path}.type`]: 'alpha',
        [`${path}.label`]: 'old',
        [`${path}.server.pin`]: '[redacted]',
        [`${group}.new.type`]: 'alpha',
        [`${group}.new.label`]: 'old',
      });
      expect(JSON.stringify([config.items(), config.desired()])).not.toContain(
        pin,
      );
      expect(config.publicPath(`${path}.label`)).toBe(`${path}.label`);
      const { entries } = await store.read();
      expect(
        config.requiresSealing(`${path}.server.pin`, pin, { entries }),
      ).toBe(true);
      expect(config.requiresSealing(`${path}.label`, 'old', { entries })).toBe(
        false,
      );
      // A bare value in the place of an entry may be a credential.
      expect(config.isSensitive(path, 'sk-pasted-by-mistake')).toBe(true);

      const remove = ops.planDelete(name);
      expect(remove.ok).toBe(true);
      if (remove.ok) await ops.commit(remove, { expectedRevision: '1' });
      expect(ops.inspectOne(name)).toBeUndefined();
    },
  );
  it('deletes a stored notification channel despite its derived provider alias', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.defineSections(
      new Map([
        [
          'notification',
          defineAppConfig({
            defaults: {},
            writable: ['channels.*.type', 'channels.*.host'],
            variants: {
              'channels.*': { by: 'type', fields: { smtp: ['host'] } },
            },
            dynamicEntries: { 'channels.*': { keyPattern: '^[a-z]+$' } },
          }).rules!,
        ],
      ]),
    );
    await config.attachStore(
      memoryStore({
        initial: {
          'notification.channels.ops.type': 'smtp',
          'notification.channels.ops.host': 'smtp.example.test',
        },
      }),
    );
    const ops = namedEntryConfig(config, 'notification.channels');
    expect(ops.inspectOne('ops')).toMatchObject({
      inDeployment: false,
      deletable: true,
    });
    expect(ops.planDelete('ops').ok).toBe(true);
  });
  it('omits empty branches on create and compares patches against the raw baseline', async () => {
    const { ops, config } = await setup();
    const create = ops.planCreate('example', {
      type: 'alpha',
      empty: { x: null, y: undefined },
      server: { pin: 'short', port: null },
    });
    expect(create).toEqual({
      changes: [
        {
          op: 'set',
          path: group + '.example',
          value: { type: 'alpha', server: { pin: 'short' } },
        },
      ],
      shadowed: [],
    });
    expect(() => ops.planCreate('work', { type: 'alpha' })).not.toThrow();
    expect(() => ops.planPatch('a.b', { label: 'new' })).toThrow();
    expect(unredactedDeploymentLayer(config)).toMatchObject({
      delivery: {
        label: 'base',
        limit: 2,
        providers: { work: { server: { pin: 'deployed' } } },
      },
    });
    for (const pin of [null, 'deployed'])
      expect(ops.planPatch('work', { server: { pin } }).changes).toEqual([
        { op: 'unset', path: group + '.work.server.pin' },
      ]);
    for (const pin of ['[redacted]', undefined, 'saved'])
      expect(ops.planPatch('work', { server: { pin } }).changes).toEqual([]);
    expect(
      ops.planPatch('work', { server: { pin: 'changed' } }).changes,
    ).toEqual([
      { op: 'set', path: group + '.work.server.pin', value: 'changed' },
    ]);
    await ops.commit(create, { expectedRevision: '0' });
    expect(ops.inspectOne('example')?.pendingRestart).toBe(true);
  });
  it('merges saved and unsaved shadowing without copying environment values', async () => {
    const { config, store } = await setup();
    expect(
      planLeafPatch(config, 'delivery', { label: 'env', count: 0 }).changes,
    ).toEqual([]);
    const plan = planLeafPatch(config, 'delivery', { label: 'base', limit: 5 });
    expect(plan).toEqual({
      changes: [{ op: 'set', path: 'delivery.limit', value: 5 }],
      shadowed: [{ path: 'delivery.label', variable: 'LABEL' }],
    });
    const result = await commitNamedEntryChanges(config, plan, {
      expectedRevision: '0',
    });
    expect(result.takesEffect).toBe('shadowed');
    expect(result.hint).toContain('delivery.label (LABEL)');
    expect(result.hint).toContain('delivery.limit (LIMIT)');
    expect((await store.read()).entries['delivery.limit']).toBe(5);
  });
  it('checks store availability and the revision on empty patches without an audit or write', async () => {
    const { config, ops, store } = await setup();
    const audit = vi.fn();
    config.setRuntimeHooks({ audit });
    const plan = ops.planPatch('new', { label: 'old' });
    await expect(
      ops.commit(plan, { expectedRevision: 'stale' }),
    ).rejects.toMatchObject({ code: 'CONFIG_REVISION_CONFLICT' });
    expect((await ops.commit(plan, { expectedRevision: '0' })).changed).toEqual(
      [],
    );
    expect(audit).not.toHaveBeenCalled();
    expect((await store.read()).revision).toBe('0');
    const disabled = await setup(false);
    expect(disabled.ops.inspectOne('work')).toMatchObject({
      editable: false,
      readonlyReason: 'storeDisabled',
    });
    await expect(
      disabled.ops.commit(plan, { expectedRevision: '0' }),
    ).rejects.toMatchObject({ code: 'CONFIG_STORE_DISABLED' });
  });
});
