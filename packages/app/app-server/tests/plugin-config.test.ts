import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { ConfigStoreError } from '@nocobase/config';
import {
  AppConfig,
  defaultAppConfigs,
  defineAppConfig,
  sectionSettings,
  type AppConfigStore,
  type AppConfigStoreSnapshot,
} from '../src/config/index.js';
import {
  defineServerPlugin,
  defineServerPlugins,
} from '../src/plugins/index.js';
import {
  defineAppRuntime,
  resolveAppRuntime,
  type AppRuntimeContext,
} from '../src/runtime/definition.js';

const tempDirs: string[] = [];

afterEach(() => {
  for (const directory of tempDirs.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createPackageDir(packageName: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'nocobase-plugin-config-'));
  tempDirs.push(dir);
  writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: packageName, version: '0.0.0' }),
  );
  return dir;
}

function createMemoryStore(
  initial: Record<string, string> = {},
): AppConfigStore {
  let version = 1;
  let snapshot: AppConfigStoreSnapshot = {
    revision: String(version),
    entries: { ...initial },
  };
  return {
    name: 'memory',
    shared: false,
    read: async () => snapshot,
    write: async (changes, options) => {
      if (
        options.expectedRevision !== undefined &&
        options.expectedRevision !== snapshot.revision
      ) {
        throw new ConfigStoreError(
          'CONFIG_CONFLICT',
          'Configuration revision mismatch.',
        );
      }
      const entries = { ...snapshot.entries };
      for (const change of changes) {
        if (change.op === 'unset') {
          delete entries[change.path];
        } else {
          entries[change.path] = change.value as string;
        }
      }
      version += 1;
      snapshot = { revision: String(version), entries };
      return snapshot;
    },
  };
}

function createRuntime(options: {
  readonly plugins?: ReturnType<typeof defineServerPlugins>;
  readonly defaultConfigs?: ReturnType<typeof defaultAppConfigs>;
  readonly fileOverrides?: Record<string, unknown>;
  readonly env?: Record<string, string>;
}): Promise<AppRuntimeContext> {
  const rootDir = createPackageDir('@example/test-app');
  return resolveAppRuntime(
    defineAppRuntime({
      createAppConfig: () => {
        const config = new AppConfig();
        if (options.fileOverrides) {
          config.load({
            name: 'test-file',
            read: async () => ({ kind: 'map', value: options.fileOverrides! }),
          });
        }
        return config;
      },
      defaultConfigs: options.defaultConfigs,
      plugins: options.plugins ?? defineServerPlugins([]),
      serviceProviders: [],
      routes: [],
    }),
    {
      id: 'test-app',
      appName: 'test-app',
      basePath: '/',
      mode: 'standalone',
      paths: { rootDir, serverDir: path.join(rootDir, 'server') },
      env: options.env ?? {},
      registerDisposer(): void {},
    },
    { prepareDatabaseDrivers: false },
  );
}

describe('defineServerPlugin({ config })', () => {
  const baseDir = import.meta.dirname;

  it('validates section names, factory entries, bootstrap exclusions, and replaces', () => {
    expect(() =>
      defineServerPlugin({
        packageName: '@example/empty',
        baseDir,
        config: {},
      }),
    ).toThrow(/at least one section/u);

    expect(() =>
      defineServerPlugin({
        packageName: '@example/bad-name',
        baseDir,
        config: {
          'not-camel': defineAppConfig({ defaults: {} }),
        },
      }),
    ).toThrow(/camelCase/u);

    for (const reserved of [
      'config',
      'database',
      'secrets',
      'server',
      'snowflake',
    ]) {
      expect(() =>
        defineServerPlugin({
          packageName: '@example/reserved',
          baseDir,
          config: {
            [reserved]: defineAppConfig({ defaults: {} }),
          },
        }),
      ).toThrow(/reserved bootstrap configuration section/u);
    }

    expect(() =>
      defineServerPlugin({
        packageName: '@example/bare-object',
        baseDir,
        config: {
          example: { enabled: true } as never,
        },
      }),
    ).toThrow(/AppConfigFactory/u);

    expect(() =>
      defineServerPlugin({
        packageName: '@example/self',
        baseDir,
        config: {
          example: {
            factory: defineAppConfig({ defaults: {} }),
            replaces: '@example/self',
          },
        },
      }),
    ).toThrow(/cannot replace itself/u);

    expect(() =>
      defineServerPlugin({
        packageName: '@example/unscoped',
        baseDir,
        config: {
          example: {
            factory: defineAppConfig({ defaults: {} }),
            replaces: 'plain-name',
          },
        },
      }),
    ).toThrow(/scoped package name/u);
  });

  it('registers plugin section defaults, rules, public paths, env mappings, and manifest without host templates', async () => {
    const plugin = defineServerPlugin({
      packageName: '@example/plugin-example',
      baseDir: createPackageDir('@example/plugin-example'),
      config: {
        example: defineAppConfig({
          fields: {
            enabled: {
              type: 'boolean',
              default: true,
              writable: true,
              apply: 'live',
              public: true,
              env: 'EXAMPLE_ENABLED',
            },
            pageSize: {
              type: 'number',
              default: 20,
              writable: true,
              apply: 'live',
              env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
            },
            apiSecret: {
              type: 'string',
              secret: true,
              writable: true,
              env: 'EXAMPLE_API_SECRET',
            },
          },
        }),
      },
    });

    const runtime = await createRuntime({
      plugins: defineServerPlugins([plugin]),
      env: {
        EXAMPLE_PAGE_SIZE: '35',
        EXAMPLE_API_SECRET: 'top-secret',
      },
    });

    expect(runtime.config.get('example.enabled')).toBe(true);
    expect(runtime.config.get('example.pageSize')).toBe(35);
    expect(runtime.config.get('example.apiSecret')).toBe('top-secret');
    expect(runtime.config.publicValues()).toEqual({
      example: { enabled: true },
    });
    expect(runtime.config.environmentVariableMappings()).toMatchObject({
      EXAMPLE_ENABLED: { path: 'example.enabled', type: 'boolean' },
      EXAMPLE_PAGE_SIZE: { path: 'example.pageSize', type: 'integer' },
      EXAMPLE_API_SECRET: {
        path: 'example.apiSecret',
        type: 'string',
        secret: true,
      },
    });
    expect(runtime.config.sectionRules().has('example')).toBe(true);
    expect(runtime.config.manifest().sections).toHaveProperty('example');
    expect(await runtime.config.validate()).toEqual([]);
  });

  it('supports dual-mode host overrides: full replacement with rules vs lightweight defaults merge', async () => {
    const pluginValidate = vi.fn(
      (_value: { readonly pageSize: number }, ctx) => {
        ctx.warning('pageSize', 'from plugin validator');
      },
    );
    const pluginDefaults = vi.fn(() => ({ enabled: true, pageSize: 20 }));
    const pluginConfig = defineAppConfig({
      defaults: pluginDefaults,
      fields: {
        enabled: { type: 'boolean', public: true, writable: true },
        pageSize: { type: 'number', writable: true },
      },
      validate: pluginValidate,
    });
    const plugin = defineServerPlugin({
      packageName: '@example/plugin-example',
      baseDir: createPackageDir('@example/plugin-example'),
      config: { example: pluginConfig },
    });

    // Mode B: lightweight host default override (no .rules) keeps plugin rules and deep-merges defaults.
    const lightRuntime = await createRuntime({
      plugins: defineServerPlugins([plugin]),
      defaultConfigs: defaultAppConfigs({
        example: defineAppConfig(() => ({ pageSize: 50 })),
      }),
    });
    expect(pluginDefaults).toHaveBeenCalledTimes(1);
    expect(lightRuntime.config.get('example')).toEqual({
      enabled: true,
      pageSize: 50,
    });
    expect(lightRuntime.config.publicValues()).toEqual({
      example: { enabled: true },
    });
    expect(await lightRuntime.config.validate()).toContainEqual(
      expect.objectContaining({
        path: 'example.pageSize',
        message: 'from plugin validator',
      }),
    );

    // Mode A: full host defineAppConfig with .rules skips plugin factory and validator completely.
    pluginDefaults.mockClear();
    pluginValidate.mockClear();
    const hostValidate = vi.fn();
    const fullRuntime = await createRuntime({
      plugins: defineServerPlugins([plugin]),
      defaultConfigs: defaultAppConfigs({
        example: defineAppConfig({
          defaults: { enabled: false, pageSize: 100 },
          validate: hostValidate,
        }),
      }),
    });
    expect(pluginDefaults).not.toHaveBeenCalled();
    expect(fullRuntime.config.get('example')).toEqual({
      enabled: false,
      pageSize: 100,
    });
    expect(fullRuntime.config.publicValues()).toEqual({});
    expect(await fullRuntime.config.validate()).toEqual([]);
    expect(pluginValidate).not.toHaveBeenCalled();
    expect(hostValidate).toHaveBeenCalledTimes(1);
  });

  it('resolves replaces regardless of registration order and rejects conflicts, forks, and cycles', async () => {
    const base = defineServerPlugin({
      packageName: '@example/plugin-base',
      baseDir: createPackageDir('@example/plugin-base'),
      config: {
        example: defineAppConfig({
          fields: { mode: { type: 'string', default: 'base', public: true } },
        }),
      },
    });
    const override = defineServerPlugin({
      packageName: '@example/plugin-override',
      baseDir: createPackageDir('@example/plugin-override'),
      config: {
        example: {
          factory: defineAppConfig({
            fields: {
              mode: { type: 'string', default: 'override', public: true },
            },
          }),
          replaces: '@example/plugin-base',
        },
      },
    });

    for (const order of [
      [base, override],
      [override, base],
    ]) {
      const runtime = await createRuntime({
        plugins: defineServerPlugins(order),
      });
      expect(runtime.config.get('example.mode')).toBe('override');
      expect(runtime.config.publicValues()).toEqual({
        example: { mode: 'override' },
      });
    }

    const other = defineServerPlugin({
      packageName: '@example/plugin-other',
      baseDir: createPackageDir('@example/plugin-other'),
      config: { example: defineAppConfig({ defaults: { mode: 'other' } }) },
    });
    await expect(
      createRuntime({ plugins: defineServerPlugins([base, other]) }),
    ).rejects.toThrow(/declared by multiple plugins/u);

    const override2 = defineServerPlugin({
      packageName: '@example/plugin-override-2',
      baseDir: createPackageDir('@example/plugin-override-2'),
      config: {
        example: {
          factory: defineAppConfig({ defaults: { mode: 'override-2' } }),
          replaces: '@example/plugin-base',
        },
      },
    });
    await expect(
      createRuntime({
        plugins: defineServerPlugins([base, override, override2]),
      }),
    ).rejects.toThrow(/multiple plugins replacing/u);

    const cycle1 = defineServerPlugin({
      packageName: '@example/cycle-1',
      baseDir: createPackageDir('@example/cycle-1'),
      config: {
        example: {
          factory: defineAppConfig({ defaults: {} }),
          replaces: '@example/cycle-2',
        },
      },
    });
    const cycle2 = defineServerPlugin({
      packageName: '@example/cycle-2',
      baseDir: createPackageDir('@example/cycle-2'),
      config: {
        example: {
          factory: defineAppConfig({ defaults: {} }),
          replaces: '@example/cycle-1',
        },
      },
    });
    await expect(
      createRuntime({ plugins: defineServerPlugins([cycle1, cycle2]) }),
    ).rejects.toThrow(/circular replaces/u);
  });
});

describe('sectionSettings()', () => {
  const fields = ['enabled', 'pageSize', 'rateLimit.max', 'apiSecret'] as const;

  async function setupSection(options?: {
    readonly attachStore?: boolean;
    readonly fileOverrides?: Record<string, unknown>;
  }) {
    const plugin = defineServerPlugin({
      packageName: '@example/plugin-example',
      baseDir: createPackageDir('@example/plugin-example'),
      config: {
        example: defineAppConfig({
          fields: {
            enabled: {
              type: 'boolean',
              default: true,
              writable: true,
              apply: 'live',
              public: true,
            },
            pageSize: {
              type: 'number',
              default: 20,
              writable: true,
              apply: 'live',
            },
            'rateLimit.max': {
              type: 'number',
              default: 100,
              writable: true,
              apply: 'live',
            },
            apiSecret: {
              type: 'string',
              default: 'initial-secret',
              secret: true,
              writable: true,
              apply: 'live',
            },
            internalOnly: {
              type: 'string',
              default: 'untouched',
              writable: true,
              apply: 'live',
            },
          },
        }),
      },
    });

    const runtime = await createRuntime({
      plugins: defineServerPlugins([plugin]),
      fileOverrides: options?.fileOverrides,
    });
    if (options?.attachStore !== false) {
      await runtime.config.attachStore(createMemoryStore());
    }
    return runtime.config;
  }

  it('reads redacted flat and dotted fields and falls back safely when store is disabled', async () => {
    const disabledConfig = await setupSection({ attachStore: false });
    const disabledSettings = sectionSettings(disabledConfig, 'example', {
      fields,
    });
    const disabledView = disabledSettings.read();
    expect(disabledView.storeEnabled).toBe(false);
    expect(disabledView.editable).toBe(false);
    expect(disabledView.values).toEqual({
      enabled: true,
      pageSize: 20,
      'rateLimit.max': 100,
      apiSecret: '[redacted]',
    });
    expect(disabledView.items.pageSize.actions).toEqual([]);
    await expect(
      disabledSettings.update({ pageSize: 40 }, { expectedRevision: '0' }),
    ).rejects.toMatchObject({ code: 'CONFIG_STORE_DISABLED' });

    const config = await setupSection({ attachStore: true });
    const settings = sectionSettings(config, 'example', { fields });
    const view = settings.read();
    expect(view.storeEnabled).toBe(true);
    expect(view.editable).toBe(true);
    expect(view.revision).toBe('1');
    expect(view.values).toEqual({
      enabled: true,
      pageSize: 20,
      'rateLimit.max': 100,
      apiSecret: '[redacted]',
    });
    expect(view.items.pageSize.actions).toEqual(['set']);

    const readonlyView = settings.read({ canUpdate: false });
    expect(readonlyView.editable).toBe(false);
    expect(readonlyView.items.pageSize.actions).toEqual([]);
  });

  it('whitelists fields, skips undefined and [redacted], updates dotted fields, and unsets on null or baseline', async () => {
    const config = await setupSection({ attachStore: true });
    const settings = sectionSettings(config, 'example', { fields });

    const initialRevision = settings.read().revision;
    const updated = await settings.update(
      {
        enabled: undefined,
        pageSize: 45,
        'rateLimit.max': 250,
        apiSecret: '[redacted]',
        ...({ internalOnly: 'should-be-ignored' } as Record<string, unknown>),
      },
      { expectedRevision: initialRevision },
    );

    expect(updated.revision).toBe('2');
    expect(config.get('example.pageSize')).toBe(45);
    expect(config.get('example.rateLimit.max')).toBe(250);
    expect(config.get('example.apiSecret')).toBe('initial-secret');
    expect(config.get('example.internalOnly')).toBe('untouched');

    // Update secret and reset dotted field to null + scalar field back to baseline.
    const next = await settings.update(
      {
        pageSize: 20,
        'rateLimit.max': null,
        apiSecret: 'rotated-secret',
      },
      { expectedRevision: updated.revision },
    );
    expect(next.revision).toBe('3');
    expect(config.get('example.pageSize')).toBe(20);
    expect(config.isStored('example.pageSize')).toBe(false);
    expect(config.get('example.rateLimit.max')).toBe(100);
    expect(config.isStored('example.rateLimit.max')).toBe(false);
    expect(config.get('example.apiSecret')).toBe('rotated-secret');
    expect(settings.read().values.apiSecret).toBe('[redacted]');

    // Optimistic concurrency conflict surfaces ConfigRevisionConflictError (and maps via toApiError when wired).
    await expect(
      settings.update({ pageSize: 60 }, { expectedRevision: 'stale' }),
    ).rejects.toMatchObject({ code: 'CONFIG_REVISION_CONFLICT' });

    const mappedError = Object.assign(new Error('mapped'), { status: 409 });
    const withMapper = Object.assign(Object.create(config) as typeof config, {
      toApiError: vi.fn(async () => mappedError),
    });
    await expect(
      sectionSettings(withMapper, 'example', { fields }).update(
        { pageSize: 60 },
        { expectedRevision: 'stale' },
      ),
    ).rejects.toBe(mappedError);
  });

  it('throws CONFIG_STORE_DISABLED when config.update is unavailable', async () => {
    const minimalConfig = {
      get: () => undefined,
    } as never;
    const settings = sectionSettings(minimalConfig, 'example', { fields });
    expect(settings.read().storeEnabled).toBe(false);
    await expect(
      settings.update({ pageSize: 10 }, { expectedRevision: '0' }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ConfigStoreError &&
        error.code === 'CONFIG_STORE_DISABLED',
    );
  });

  it.each(['', 'nested..label', '__proto__.polluted', 'a.constructor'])(
    'refuses the field path %j when the facade is created',
    (field) => {
      expect(() =>
        sectionSettings({ get: () => undefined } as never, 'example', {
          fields: ['enabled', field],
        }),
      ).toThrow(
        expect.objectContaining({
          name: 'ConfigStoreError',
          code: 'CONFIG_PATH_INVALID',
        }) as Error,
      );
    },
  );

  it('hides secret-looking fields of an accessor that has neither items nor isSensitive', () => {
    const values: Record<string, unknown> = {
      'example.apiSecret': 'plain-secret',
      'example.pageSize': 20,
    };
    const accessor = { get: (path: string) => values[path] };
    const options = { fields: ['apiSecret', 'pageSize'] } as const;
    expect(
      sectionSettings(accessor as never, 'example', options).read().values,
    ).toEqual({ apiSecret: undefined, pageSize: 20 });
    // An accessor that judges the path itself keeps the last word.
    expect(
      sectionSettings(
        { ...accessor, isSensitive: () => false } as never,
        'example',
        options,
      ).read().values,
    ).toEqual({ apiSecret: 'plain-secret', pageSize: 20 });
  });
});
