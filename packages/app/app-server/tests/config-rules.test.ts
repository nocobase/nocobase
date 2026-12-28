// db-test-portability: sqlite-only — the application configuration under test names SQLite
import { describe, expect, it } from 'vitest';

import { Application } from '../src/application/index.js';
import {
  AppConfig,
  AppConfigInvalidError,
  createAppPaths,
  defaultAppConfigs,
  defineAppConfig,
  defineConfigVariant,
  findConfigReferences,
  scopedVariantOf,
  envString,
  isSecret,
  matchApply,
  matchesConfigPath,
  readonlyReason,
  variantOf,
  type AppConfigFactory,
} from '../src/config/index.js';
import { defineAppDatabaseConfig } from '../src/database/index.js';
import type { AppRuntimeContext } from '../src/runtime/definition.js';
import { injectSpaRuntimeHtml } from '../src/spa/index.js';

interface BillingConfig {
  readonly currency: string;
  readonly trialDays: number;
  readonly stripeSecret?: string;
}

const runtime = {} as AppRuntimeContext;

async function createConfig(
  factories: Record<string, AppConfigFactory>,
  overrides: Record<string, unknown> = {},
): Promise<AppConfig> {
  let current = overrides;
  const config = new AppConfig().load({
    name: 'test',
    read: async () => ({ kind: 'map', value: current }),
  });
  await config.loadAll();
  const defaults = defaultAppConfigs(factories);
  config.mergeDefaults(defaults(runtime));
  config.defineSections(defaults.sections!);
  Object.assign(config, {
    replaceOverrides(next: Record<string, unknown>): void {
      current = next;
    },
  });
  return config;
}

function billing(
  options: {
    readonly public?: readonly string[];
  } = {},
): AppConfigFactory<BillingConfig> {
  return defineAppConfig<BillingConfig>({
    defaults: { currency: 'USD', trialDays: 14 },
    async validate(value, context) {
      await Promise.resolve();
      if (value.trialDays < 0) {
        context.error('trialDays', 'must not be negative.', {
          fix: 'Set billing.trialDays to 0 or more.',
        });
      }
      if (!value.stripeSecret) {
        context.warning('stripeSecret', 'is not set; payments are disabled.');
      }
    },
    public: options.public ?? ['currency', 'trialDays'],
  });
}

describe('defineAppConfig', () => {
  it('keeps the function shorthand as the defaults', () => {
    const factory = defineAppConfig(() => ({ label: 'default' }));

    expect(factory(runtime)).toEqual({ label: 'default' });
    expect(factory.rules).toBeUndefined();
  });

  it('accepts defaults as an object or a function of the runtime', () => {
    const fromObject = defineAppConfig({ defaults: { label: 'object' } });
    const fromFunction = defineAppConfig({
      defaults: (context: AppRuntimeContext) => ({
        label: context === runtime ? 'function' : 'other',
      }),
    });

    expect(fromObject(runtime)).toEqual({ label: 'object' });
    expect(fromFunction(runtime)).toEqual({ label: 'function' });
  });

  it('collects each section’s rules under its section name', () => {
    const defaults = defaultAppConfigs({
      billing: billing(),
      plain: defineAppConfig(() => ({})),
    });

    expect([...defaults.sections!.keys()]).toEqual(['billing']);
    expect(defaults.sections!.get('billing')!.public).toEqual([
      'currency',
      'trialDays',
    ]);
  });
});

describe('configuration declarations', () => {
  const variants = {
    'items.*': {
      by: 'driver',
      fields: { file: ['filename'], remote: ['endpoint'] },
      aliases: { file: { location: 'filename' } },
    },
  } as const;

  it('defaults a new section to read-only and restart', async () => {
    const config = await createConfig({
      feature: defineAppConfig({ defaults: { enabled: false } }),
    });
    const rules = config.sectionRules().get('feature')!;
    expect(rules).toMatchObject({
      writable: [],
      bootstrap: false,
      liveMode: 'read-on-use',
      secret: [],
      variants: {},
    });
    expect(matchApply(rules, 'enabled')).toBe('restart');
  });

  it('matches the most specific policy first, with declaration order breaking ties', async () => {
    const config = await createConfig({
      feature: defineAppConfig({
        defaults: {},
        apply: {
          '*': 'restart-all',
          '**': 'restart',
          'items.**': 'restart-all',
          'items.*.enabled': 'restart',
          '*.main.enabled': 'restart-all',
          'items.main.enabled': 'live',
          'items.*': 'live',
        },
      }),
    });
    const rules = config.sectionRules().get('feature')!;
    expect(matchApply(rules, 'items.main.enabled')).toBe('live');
    expect(matchApply(rules, 'items.main')).toBe('live');
    expect(matchApply(rules, 'items.next.enabled')).toBe('restart');
    expect(matchApply(rules, 'items.next.flags.enabled')).toBe('restart-all');
    expect(matchApply(rules, 'other.path')).toBe('restart');
    expect(matchApply({ apply: [{ '*': 'live' }] }, 'another.deep.path')).toBe(
      'live',
    );
    expect(
      matchApply(
        { apply: [{ 'items.*.enabled': 'live', '*.main.enabled': 'restart' }] },
        'items.main.enabled',
      ),
    ).toBe('live');
  });

  it('merges rule registrations and keeps the strongest apply policy at each path', async () => {
    const first = defineAppConfig({
      defaults: { enabled: true, items: {} },
      writable: ['enabled'],
      readonly: ['items.private'],
      apply: { 'items.*': 'restart-all', '*': 'live' },
      liveMode: 'read-on-use',
      secret: ['private.**'],
      env: { FEATURE_TOKEN: envString('credentials.key', { secret: true }) },
      variants,
    });
    const second = defineAppConfig({
      defaults: {},
      writable: true,
      readonly: ['owner'],
      apply: { '*': 'restart', enabled: 'live' },
      liveMode: 'subscribe',
      variants: { 'items.*': { by: 'driver', fields: { memory: ['limit'] } } },
      secret: ['token'],
      bootstrap: true,
    });
    const config = await createConfig({ feature: first });
    config.defineSections(new Map([['feature', second.rules!]]));
    const rules = config.sectionRules().get('feature')!;
    expect(rules).toMatchObject({
      bootstrap: true,
      writable: ['enabled', '**'],
      readonly: ['items.private', 'owner'],
      secret: ['private.**', 'credentials.key', 'token'],
      liveMode: 'subscribe',
      variants: {
        'items.*': {
          fields: {
            file: ['filename'],
            remote: ['endpoint'],
            memory: ['limit'],
          },
        },
      },
    });
    expect(matchApply(rules, 'enabled')).toBe('live');
    expect(matchApply(rules, 'owner')).toBe('restart');
    expect(matchApply(rules, 'items.main')).toBe('restart-all');
    expect(isSecret(rules, 'private.inner.key')).toBe(true);
    expect(isSecret(rules, 'credentials.key.child')).toBe(true);
    expect(isSecret(rules, 'credentials.label')).toBe(false);
  });

  it('explains why a path is read-only', async () => {
    const value = {
      items: { main: { driver: 'file', filename: 'data', location: 'data' } },
      enabled: false,
      owner: 'admin',
    };
    const config = await createConfig({
      feature: defineAppConfig({
        defaults: value,
        writable: true,
        readonly: ['owner'],
        variants,
      }),
    });
    const rules = config.sectionRules().get('feature')!;
    const context = { value, environmentPaths: ['items.main.filename'] };
    expect(readonlyReason(rules, 'items.main.filename', context)).toBe(
      'shadowedByEnv',
    );
    expect(
      readonlyReason(rules, 'items.main.location', context),
    ).toBeUndefined();
    expect(readonlyReason(rules, 'items.main.driver', context)).toBe(
      'variantKey',
    );
    expect(readonlyReason(rules, 'items.main', context)).toBe('unknownPath');
    expect(readonlyReason(rules, 'absent', context)).toBe('unknownPath');
    expect(readonlyReason(rules, 'owner', context)).toBe('notWritable');
    expect(readonlyReason({ ...rules, writable: [] }, 'enabled', context)).toBe(
      'notWritable',
    );
    expect(
      readonlyReason({ ...rules, bootstrap: true }, 'enabled', context),
    ).toBe('bootstrap');
  });

  it('normalizes and validates runtime replacements while keeping section rules on reload', async () => {
    const config = await createConfig({
      notification: defineAppConfig({
        defaults: {
          channels: {
            main: { type: 'file', filename: 'source.log', endpoint: '' },
          },
        },
        writable: ['channels.*.endpoint'],
        apply: { 'channels.*.endpoint': 'restart-all' },
        secret: ['channels.*.token'],
        public: ['channels.main.type'],
        variants: {
          'channels.*': {
            by: 'type',
            fields: {
              file: ['provider', 'filename'],
              remote: ['provider', 'endpoint', 'token'],
            },
          },
        },
        validate(value, context) {
          if (
            value.channels.main.type === 'remote' &&
            !value.channels.main.endpoint
          ) {
            context.error('channels.main.endpoint', 'is required.');
          }
        },
      }),
    });
    config.overrideRuntimeValues({
      'notification.channels.main': {
        provider: 'remote',
        filename: 'unused.log',
      },
    });
    const endpoint = 'channels.main.endpoint';
    const rules = config.sectionRules().get('notification')!;
    expect(await config.validate()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          level: 'warning',
          path: 'notification.channels.main.filename',
          message: 'does not belong to type=remote.',
        }),
        expect.objectContaining({
          level: 'error',
          path: `notification.${endpoint}`,
          message: 'is required.',
        }),
      ]),
    );
    await expect(config.reload()).rejects.toThrow('is required.');

    config.overrideRuntimeValues({
      'notification.channels.main': {
        provider: 'remote',
        endpoint: 'https://example.test',
        token: 'private-value',
      },
    });
    expect(await config.reload()).toEqual({ changedNamespaces: [] });
    expect(await config.validate()).toEqual([]);
    expect(config.publicValues()).toEqual({
      notification: { channels: { main: { type: 'remote' } } },
    });
    expect(isSecret(rules, 'channels.main.token')).toBe(true);
    expect(matchApply(rules, endpoint)).toBe('restart-all');
    expect(
      readonlyReason(rules, endpoint, { value: config.get('notification') }),
    ).toBeUndefined();
    expect(config.get('notification.channels.main.provider')).toBe('remote');
    expect(config.layers().overrides).toEqual({});
  });

  it('rejects contradictory declarations even when the corresponding values are absent', async () => {
    const config = await createConfig({
      feature: defineAppConfig({
        defaults: { enabled: true, values: ['example-private-value'] },
        bootstrap: true,
        writable: true,
        public: ['credentials.key', 'values'],
        secret: ['values.*'],
        env: { FEATURE_TOKEN: envString('credentials.key', { secret: true }) },
        variants,
      }),
    });
    const second = defineAppConfig({
      defaults: {},
      variants: { 'items.*': { by: 'type', fields: { file: ['filename'] } } },
    });
    config.defineSections(new Map([['feature', second.rules!]]));
    expect(config.publicValues()).toEqual({});
    expect(await config.validate()).toEqual([
      expect.objectContaining({
        level: 'error',
        path: 'feature',
        message: expect.stringContaining('both bootstrap and writable'),
      }),
      expect.objectContaining({
        level: 'error',
        path: 'feature.credentials.key',
        message: expect.stringContaining('both public and secret'),
      }),
      expect.objectContaining({
        level: 'error',
        path: 'feature.values',
        message: expect.stringContaining('both public and secret'),
      }),
      expect.objectContaining({
        level: 'error',
        path: 'feature.items.*',
        message: expect.stringContaining('conflicting variant'),
      }),
    ]);
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: '/test/app' }),
    });
    await expect(app.start()).rejects.toThrow(
      /feature.*both bootstrap and writable/u,
    );
  });

  it('reports content diagnostics and checks whether live sections have subscribers', async () => {
    const config = await createConfig(
      {
        feature: defineAppConfig({
          defaults: {
            enabled: true,
            options: { limit: 2 },
            items: { main: { driver: 'file', filename: 'data' } },
          },
          writable: ['enabled', 'missing.**', 'options'],
          apply: 'live',
          liveMode: 'subscribe',
          variants,
        }),
        other: defineAppConfig({
          defaults: { enabled: true },
          apply: 'live',
          liveMode: 'read-on-use',
        }),
      },
      { feature: { items: { main: { endpoint: 'example-ignored-value' } } } },
    );
    expect(await config.validate()).toEqual([
      expect.objectContaining({
        level: 'warning',
        path: 'feature.missing.**',
        message: expect.stringContaining('matches no'),
      }),
      expect.objectContaining({
        level: 'warning',
        path: 'feature.options',
        message: expect.stringContaining('matches configuration objects'),
      }),
      expect.objectContaining({
        level: 'warning',
        path: 'feature.items.main.endpoint',
        message: 'does not belong to driver=file.',
      }),
    ]);
    expect(config.subscriptionIssues()).toEqual([
      expect.objectContaining({
        level: 'warning',
        path: 'feature',
        message: expect.stringContaining('no subscriber'),
      }),
    ]);
    const unsubscribe = config.subscribe('feature', () => undefined);
    expect(config.subscriptionIssues()).toEqual([]);
    unsubscribe();
    expect(config.subscriptionIssues()).toHaveLength(1);
  });
});

describe('configuration validation', () => {
  it('reports errors and warnings with full paths', async () => {
    const config = await createConfig(
      { billing: billing() },
      { billing: { trialDays: -1 } },
    );

    expect(await config.validate()).toEqual([
      {
        level: 'error',
        path: 'billing.trialDays',
        message: 'must not be negative.',
        fix: 'Set billing.trialDays to 0 or more.',
      },
      {
        level: 'warning',
        path: 'billing.stripeSecret',
        message: 'is not set; payments are disabled.',
      },
    ]);
  });

  it('runs every validator registered for a section', async () => {
    const config = await createConfig({ billing: billing() });
    config.defineSections(
      new Map([
        [
          'billing',
          {
            validators: [
              ((_value, context) => {
                context.error('', 'is rejected by the application.');
              }) as never,
            ],
            public: [],
          },
        ],
      ]),
    );

    const issues = await config.validate();
    expect(issues.map((issue) => issue.message)).toContain(
      'is rejected by the application.',
    );
  });

  it('tells a value from the configuration file from a code default', async () => {
    const seen: boolean[] = [];
    const config = await createConfig(
      {
        feature: defineAppConfig({
          defaults: { a: 1, b: 2 },
          validate(_value, context) {
            seen.push(context.isUserProvided('a'), context.isUserProvided('b'));
          },
        }),
      },
      { feature: { a: 3 } },
    );

    await config.validate();
    expect(seen).toEqual([true, false]);
  });

  it('records a validator that throws as an error on its section', async () => {
    const config = await createConfig({
      feature: defineAppConfig({
        defaults: {},
        validate() {
          throw new Error('boom');
        },
      }),
    });

    expect(await config.validate()).toEqual([
      { level: 'error', path: 'feature', message: 'validation failed: boom' },
    ]);
  });

  it('refuses to start an application whose configuration breaks a rule', async () => {
    const config = await createConfig(
      { billing: billing() },
      { billing: { trialDays: -1 } },
    );
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: '/test/app' }),
    });

    const failure = await app.start().catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(AppConfigInvalidError);
    expect((failure as Error).message).toBe(
      [
        'Application configuration is invalid:',
        '  ✖ billing.trialDays  must not be negative.',
        '      Set billing.trialDays to 0 or more.',
      ].join('\n'),
    );
  });

  it('refuses a reload that breaks a rule and keeps the running configuration', async () => {
    const config = await createConfig(
      { billing: billing() },
      { billing: { trialDays: 7 } },
    );
    (
      config as unknown as {
        replaceOverrides(next: Record<string, unknown>): void;
      }
    ).replaceOverrides({ billing: { trialDays: -1 } });

    await expect(config.reload()).rejects.toBeInstanceOf(AppConfigInvalidError);
    expect(config.get('billing.trialDays')).toBe(7);
  });
});

describe('public configuration', () => {
  it('publishes only the listed leaf paths', async () => {
    const config = await createConfig(
      { billing: billing() },
      { billing: { stripeSecret: 'sk_live' } },
    );

    expect(config.publicValues()).toEqual({
      billing: { currency: 'USD', trialDays: 14 },
    });
    expect(config.publicPaths()).toEqual([
      'billing.currency',
      'billing.trialDays',
    ]);
  });

  it('leaves out a public path with no value', async () => {
    const config = await createConfig({
      billing: billing({ public: ['currency', 'region'] }),
    });

    expect(config.publicValues()).toEqual({ billing: { currency: 'USD' } });
    expect(await config.validate()).not.toContainEqual(
      expect.objectContaining({ path: 'billing.region' }),
    );
  });

  it('refuses to publish an object, a function or the whole section', async () => {
    const config = await createConfig({
      auth: defineAppConfig({
        defaults: {
          secret: 'secret',
          emailAndPassword: { enabled: true },
          plugins: [() => undefined],
          hook: () => undefined,
        },
        public: ['emailAndPassword', 'plugins', 'hook', ''],
      }),
    });

    const issues = await config.validate();
    expect(issues.map((issue) => [issue.path, issue.message])).toEqual([
      [
        'auth.emailAndPassword',
        'cannot be published: name each field to expose instead of the whole object.',
      ],
      [
        'auth.plugins',
        'cannot be published: only plain values can reach the browser.',
      ],
      [
        'auth.hook',
        'cannot be published: only plain values can reach the browser.',
      ],
      [
        'auth',
        'cannot be published as a whole: name each field to expose instead.',
      ],
    ]);
    expect(config.publicValues()).toEqual({});
  });

  it('sends public values beside the client configuration, not inside it', () => {
    const html = injectSpaRuntimeHtml(
      '<html lang="en-US"><script type="module" src="/a.js"></script>',
      {
        clientConfig: { app: { title: 'NocoBase' } },
        publicConfig: {
          i18n: { defaultLocale: 'zh-CN' },
          auth: { emailAndPassword: { disableSignUp: true } },
        },
      },
    );
    const payload = JSON.parse(
      /<script id="nocobase-runtime-config" type="application\/json">(.*?)<\/script>/u.exec(
        html,
      )![1],
    ) as { config: unknown; public: unknown };

    expect(payload.config).toEqual({ app: { title: 'NocoBase' } });
    expect(payload.public).toEqual({
      i18n: { defaultLocale: 'zh-CN' },
      auth: { emailAndPassword: { disableSignUp: true } },
    });
    expect(html).toContain('<html lang="zh-CN">');
  });
});

describe('database section rules', () => {
  // Entries generated by Pro deployment's mainConnection, over the Default template's SQLite defaults.
  it.each([
    ['SQLite', { dialect: 'sqlite', database: 'database.sqlite' }],
    [
      'MySQL',
      {
        dialect: 'mysql',
        host: 'database.example',
        port: 3306,
        database: 'app',
        username: 'operator',
        ssl: false,
      },
    ],
  ])('accepts a connection generated for %s', async (_name, main) => {
    const config = await createConfig(
      {
        database: defineAppDatabaseConfig(() => ({
          default: 'main',
          connections: {
            main: {
              dialect: 'sqlite',
              filename: 'default.sqlite',
              schemaManagement: 'managed',
              debug: false,
            },
          },
        })),
      },
      { database: { connections: { main } } },
    );
    expect(await config.validate()).toEqual([]);
    expect(config.get('database.connections.main')).toMatchObject(main);
  });

  it('distinguishes SQLite field names and leaves undeclared dialects open', async () => {
    const config = await createConfig({
      database: defineAppDatabaseConfig(() => ({
        connections: {
          main: { dialect: 'sqlite', filename: '/example.sqlite' },
        },
      })),
    });
    const rules = config.sectionRules().get('database')!;
    const classify = (dialect: string, field: string) =>
      variantOf(
        rules,
        { connections: { main: { dialect } } },
        `connections.main.${field}`,
      );
    expect(rules.bootstrap).toBe(true);
    expect(classify('sqlite', 'filename')).toMatchObject({
      status: 'field',
      by: 'dialect',
      value: 'sqlite',
    });
    expect(classify('sqlite', 'database')).toMatchObject({
      status: 'alias',
      canonicalField: 'filename',
    });
    expect(classify('mysql', 'host')?.status).toBe('field');
    expect(classify('mysql', 'filename')?.status).toBe('residual');
    expect(classify('custom-driver', 'customOption')?.status).toBe('unknown');
    expect(classify('constructor', 'customOption')?.status).toBe('unknown');
  });

  it('checks that the default connection is configured and every connection names a dialect', async () => {
    const config = await createConfig(
      {
        database: defineAppDatabaseConfig(() => ({
          default: 'main',
          connections: {},
        })),
      },
      {
        database: {
          default: 'primary',
          connections: { main: { dialect: 'sqlite' }, reports: {} },
        },
      },
    );

    expect(await config.validate()).toEqual([
      {
        level: 'error',
        path: 'database.default',
        message:
          'names the connection "primary", which is not configured. Configured connections: main, reports.',
      },
      {
        level: 'error',
        path: 'database.connections.reports.dialect',
        message: 'is not set.',
      },
    ]);
  });
});

describe('section environment variables', () => {
  it('maps the variables a section declares, above the configuration file', async () => {
    const { envBoolean, envString } = await import('../src/config/index.js');
    const config = await createConfig(
      {
        auth: defineAppConfig({
          defaults: { emailAndPassword: { enabled: true } },
          env: {
            AUTH_SECRET: envString('secret'),
            AUTH_DISABLE_SIGN_UP: envBoolean('emailAndPassword.disableSignUp'),
          },
        }),
      },
      { auth: { secret: 'from-file' } },
    );

    await config.loadSectionEnvironment({
      AUTH_SECRET: 'from-environment',
      AUTH_DISABLE_SIGN_UP: 'true',
      UNRELATED: 'ignored',
    });

    expect(config.get('auth.secret')).toBe('from-environment');
    expect(config.get('auth.emailAndPassword')).toEqual({
      enabled: true,
      disableSignUp: true,
    });
    expect(config.sectionEnvironmentVariables()).toMatchObject({
      AUTH_SECRET: 'auth.secret',
      AUTH_DISABLE_SIGN_UP: 'auth.emailAndPassword.disableSignUp',
    });
    expect(config.environmentVariableMappings()).toMatchObject({
      AUTH_SECRET: { path: 'auth.secret', type: 'string' },
      AUTH_DISABLE_SIGN_UP: {
        path: 'auth.emailAndPassword.disableSignUp',
        type: 'boolean',
      },
    });
  });

  it('records which declared variables the environment it was loaded from set, not those of the host process', async () => {
    const { envString } = await import('../src/config/index.js');
    const config = await createConfig({
      scheduler: defineAppConfig({
        defaults: {},
        env: {
          SCHEDULER_JOBS: envString('jobs'),
          SCHEDULER_OTHER: envString('other'),
        },
      }),
    });
    const previous = process.env.SCHEDULER_OTHER;
    process.env.SCHEDULER_OTHER = 'host';
    try {
      await config.loadSectionEnvironment({ SCHEDULER_JOBS: 'redis' });
    } finally {
      if (previous === undefined) delete process.env.SCHEDULER_OTHER;
      else process.env.SCHEDULER_OTHER = previous;
    }

    expect(config.loadedEnvironmentVariables()).toEqual(['SCHEDULER_JOBS']);
  });

  it('refuses one variable declared for two different fields', async () => {
    const { envString } = await import('../src/config/index.js');
    const config = await createConfig({
      auth: defineAppConfig({
        defaults: {},
        env: { SHARED_SECRET: envString('secret') },
      }),
      session: defineAppConfig({
        defaults: {},
        env: { SHARED_SECRET: envString('secret') },
      }),
    });

    await expect(
      config.loadSectionEnvironment({ SHARED_SECRET: 'value' }),
    ).rejects.toThrow(
      'Environment variable SHARED_SECRET is declared for both auth.secret and session.secret.',
    );
  });
});

describe('database connection options', () => {
  it('asks the dialect driver whether it accepts the options, without connecting', async () => {
    const { default: sqlite } = await import('@nocobase/db-sqlite');
    const config = await createConfig({
      database: defineAppDatabaseConfig(() => ({
        default: 'main',
        drivers: { sqlite },
        connections: {
          main: { dialect: 'sqlite', filename: ':memory:' },
          broken: {
            dialect: 'sqlite',
            filename: ':memory:',
            driverOptions: { filename: 'elsewhere.sqlite' },
          },
        },
      })),
    });

    expect(await config.validate()).toEqual([
      {
        level: 'error',
        path: 'database.connections.broken',
        message:
          'Database driverOptions cannot include filename. Use flattened connection parameters.',
      },
    ]);
  });
});

it('describes merged variants without instances, credentials or fixed-path variants', async () => {
  const config = await createConfig({
    jobs: defineAppConfig({
      defaults: {},
      variants: {
        'backends.*': { by: 'adapter', fields: { memory: ['concurrency'] } },
        transport: { by: 'kind', fields: { local: [] } },
      },
      fields: { 'backends.*.concurrency': { type: 'number', default: 1 } },
    }),
  });
  config.defineSections(
    defaultAppConfigs({
      jobs: defineAppConfig({
        defaults: {},
        variants: {
          'backends.*': { by: 'adapter', fields: { redis: ['connection'] } },
        },
        fields: {
          'backends.*.connection.port': { type: 'number', advanced: true },
          'backends.*.connection.pin': {
            required: true,
            default: 'never-return',
            enum: ['never-return'],
          },
        },
        secret: ['backends.*.connection.pin', 'backends.*.connection.password'],
        apply: 'restart-all',
      }),
    }).sections!,
  );
  expect(config.namedEntries()).toEqual([
    {
      path: 'jobs.backends',
      section: 'jobs',
      discriminator: 'adapter',
      reserved: [],
      protected: [],
      writable: false,
      readonlyReason: 'notWritable',
      apply: 'restart-all',
      variants: {
        memory: {
          hasSecret: false,
          fields: [{ path: 'concurrency', type: 'number', default: 1 }],
        },
        redis: {
          hasSecret: true,
          fields: [
            { path: 'connection.port', type: 'number', advanced: true },
            {
              path: 'connection.pin',
              type: 'string',
              secret: true,
              required: true,
            },
            { path: 'connection.password', type: 'string', secret: true },
          ],
        },
      },
    },
  ]);
});

it('matches every secret prefix and re-evaluates changed rules', () => {
  const rules = {
    secret: ['account.password', 'providers.*.key', 'a.**.b.**.pin'],
  };
  for (const path of [
    '',
    'account.password',
    'account.password.hash',
    'account.passwordHint',
    'providers.one.key',
    'providers.one.key.value',
    'a.b.pin',
    'a.x.b.y.pin.child',
    'a.x.b.y',
  ]) {
    const parts = path.split('.');
    expect(isSecret(rules, path)).toBe(
      Boolean(path) &&
        parts.some((_, i) =>
          rules.secret.some((pattern) =>
            matchesConfigPath(pattern, parts.slice(0, i + 1).join('.')),
          ),
        ),
    );
  }
  expect(isSecret(rules, 'account.apiKey')).toBe(false);
  rules.secret.push('account.apiKey');
  expect(isSecret(rules, 'account.apiKey')).toBe(true);
});

describe('scoped configuration variants', () => {
  const target = {
    section: 'delivery',
    group: 'providers.*',
    variant: 'alpha',
  };
  const alpha = defineConfigVariant({
    ...target,
    fields: {
      token: {
        type: 'number',
        secret: false,
        writable: true,
        enum: [1, 2],
        default: 1,
        examples: [2],
        description: 'Public slot',
      },
      'server.pin': {
        type: 'string',
        secret: true,
        writable: true,
        required: true,
        default: 'never-show',
        examples: ['never-show'],
      },
    },
    aliases: { code: 'server.pin' },
    validate(entry, ctx) {
      if (entry.token === 2) {
        const pin = (entry.server as { pin: string }).pin;
        ctx.warning('token', 'Invalid PIN' + pin, { fix: 'Remove PIN' + pin });
      }
    },
  });
  const beta = defineConfigVariant({
    ...target,
    variant: 'beta',
    fields: {
      token: { type: 'string', secret: true },
      'server.pin': { type: 'number', secret: false },
    },
  });
  const variants = {
    'providers.*': { by: 'type', fields: { local: ['path'] } },
  };
  const dynamicEntries = { 'providers.*': { keyPattern: '^[a-z]+$' } };
  const delivery = defineAppConfig({
    defaults: {},
    variants,
    dynamicEntries,
    writable: ['providers.*.type'],
  });
  it.each([
    '',
    '*',
    'a.**',
    'a..b',
    'a.__proto__',
    'prototype',
    'constructor',
    'server',
  ])('rejects invalid and overlapping field %s', (key) => {
    expect(() =>
      defineConfigVariant({
        ...target,
        fields: { 'server.pin': {}, [key]: {} },
      }),
    ).toThrow();
  });
  it('rechecks secrets when the same entry changes provider', async () => {
    const config = await createConfig({ delivery });
    config.registerConfigVariants([alpha, beta]);
    const rules = config.sectionRules().get('delivery')!;
    const value = { providers: { a: { type: 'alpha' } } };
    expect(isSecret(rules, 'providers.a.token', value)).toBe(false);
    expect(isSecret(rules, 'providers.a.code', value)).toBe(true);
    value.providers.a.type = 'beta';
    expect(isSecret(rules, 'providers.a.token', value)).toBe(true);
    expect(isSecret(rules, 'providers.a.server.pin', value)).toBe(false);
  });

  it('checks both names of a scoped alias before and after its first write', async () => {
    const config = await createConfig({ delivery });
    config.registerConfigVariants([
      alpha,
      defineConfigVariant({
        ...target,
        variant: 'restricted',
        fields: { pin: {} },
        aliases: { code: 'pin' },
      }),
    ]);
    const rules = config.sectionRules().get('delivery')!;
    const path = 'providers.a.code';
    for (const entry of [{ type: 'alpha' }, { type: 'alpha', code: 'saved' }]) {
      const context = { value: { providers: { a: entry } } };
      expect(readonlyReason(rules, path, context)).toBeUndefined();
      for (const pattern of ['providers.*.server.pin', path])
        expect(
          readonlyReason({ ...rules, readonly: [pattern] }, path, context),
        ).toBe('notWritable');
    }
    expect(
      readonlyReason(rules, path, {
        value: { providers: { a: { type: 'restricted' } } },
      }),
    ).toBe('notWritable');
  });

  it('keeps validation, policy and metadata local across subsequent section definitions', async () => {
    const config = await createConfig(
      { delivery },
      {
        delivery: {
          providers: {
            a: { type: 'alpha', token: 2, server: { pin: 'x7' } },
            b: { type: 'beta', token: 'private', server: { pin: 9 } },
          },
        },
      },
    );
    config.registerConfigVariants([alpha, beta]);
    config.defineSections(defaultAppConfigs({ delivery }).sections!);
    const rules = config.sectionRules().get('delivery')!;
    expect(Object.isFrozen(alpha.writable)).toBe(true);
    expect(rules.writable).toEqual(['providers.*.type']);
    expect(rules.secret).toEqual([]);
    expect(rules.fields).toBeUndefined();
    expect(rules.variants['providers.*'].aliases?.alpha).toEqual({
      code: 'server.pin',
    });
    expect(
      scopedVariantOf(rules, 'providers.a.server.pin', config.get('delivery')),
    ).toMatchObject({
      entryPath: 'providers.a',
      field: 'server.pin',
      scoped: alpha,
    });
    expect(
      config.requiresSealing('delivery.providers.new.server.pin', 'abc'),
    ).toBe(true);
    expect(
      config.requiresSealing('delivery.providers.a.token', 2, { entries: {} }),
    ).toBe(false);
    expect(config.isSensitive('delivery.providers.b.token')).toBe(true);
    expect(config.isSensitive('delivery.providers.b.server.pin')).toBe(false);
    expect(config.publicPath('delivery.providers.a.server.pin.child')).toBe(
      'delivery.providers.a.server.pin',
    );
    expect(config.desired()).toMatchObject({
      delivery: {
        providers: {
          a: { token: 2, server: { pin: '[redacted]' } },
          b: { token: '[redacted]', server: { pin: 9 } },
        },
      },
    });
    expect(await config.validate()).toEqual([
      {
        level: 'warning',
        path: 'delivery.providers.a.token',
        message: 'Invalid PIN[redacted]',
        fix: 'Remove PIN[redacted]',
      },
    ]);
    expect(config.items()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'delivery.providers.a.token',
          secret: false,
          type: 'number',
          enum: [1, 2],
          readonlyReason: 'storeDisabled',
        }),
        expect.objectContaining({
          path: 'delivery.providers.b.token',
          secret: true,
          type: 'string',
          readonlyReason: 'notWritable',
        }),
      ]),
    );
    const group = config.namedEntries()[0];
    expect(group.variants.alpha.fields[0]).toMatchObject({
      path: 'token',
      secret: false,
      writable: true,
      enum: [1, 2],
    });
    expect(group.variants.beta.fields[0]).toMatchObject({
      path: 'token',
      secret: true,
      writable: false,
    });
    const manifest = config.manifest().sections.delivery;
    expect(manifest.namedEntries?.[0]).not.toHaveProperty('readonlyReason');
    expect(manifest.namedEntries?.[0].variants.alpha.fields[0]).toMatchObject({
      description: 'Public slot',
      default: 1,
      examples: [2],
      enum: [1, 2],
    });
    expect(JSON.stringify(manifest)).not.toContain('never-show');
  });
  it('validates bootstrap entries without granting plugin writes or disclosing defaults', async () => {
    const config = await createConfig(
      {
        delivery: defineAppConfig({
          bootstrap: true,
          variants,
          defaults: {
            providers: {
              code: { type: 'alpha', server: { pin: 'default-pin' } },
            },
          },
        }),
      },
      {
        delivery: {
          providers: {
            a: { type: 'alpha', token: 8 },
            b: { type: 'beta', token: 42 },
          },
        },
      },
    );
    config.registerConfigVariants([alpha, beta]);
    expect(config.canWriteToStore('delivery.providers.a.token')).toBe(false);
    expect(config.isSensitive('delivery.providers.code.server.pin')).toBe(true);
    expect(JSON.stringify(config.manifest())).not.toContain('default-pin');
    expect(
      config.manifest().sections.delivery.namedEntries?.[0].variants.alpha
        .fields[0].writable,
    ).toBe(false);
    expect(await config.validate()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'delivery.providers.a.server.pin',
          fix: 'pnpm nocobase config set --from-env delivery.providers.a.server.pin=ENV_NAME',
        }),
        expect.objectContaining({
          path: 'delivery.providers.a.token',
          message: 'must be an allowed value.',
        }),
        expect.objectContaining({
          path: 'delivery.providers.b.token',
          message: 'must have type string.',
        }),
      ]),
    );
  });
  it('keeps plugin fields read-only when the host does not allow selector writes', async () => {
    const config = await createConfig(
      {
        delivery: defineAppConfig({
          defaults: {},
          variants,
          dynamicEntries,
          writable: ['providers.*.token'],
        }),
      },
      {
        delivery: {
          providers: { a: { type: 'alpha', token: 1, server: { pin: 'x7' } } },
        },
      },
    );
    config.registerConfigVariants([alpha]);
    expect(config.canWriteToStore('delivery.providers.a.token')).toBe(false);
    expect(
      config.items().find((item) => item.path === 'delivery.providers.a.token'),
    ).toMatchObject({ readonlyReason: 'notWritable' });
    expect(config.namedEntries()[0].variants.alpha.fields[0].writable).toBe(
      false,
    );
  });

  it('runs without a broken entry of an isolated group, and refuses to break another', async () => {
    const setup = async (isolated: boolean) => {
      const config = await createConfig(
        {
          delivery: defineAppConfig({
            defaults: {},
            variants,
            dynamicEntries: {
              'providers.*': { ...dynamicEntries['providers.*'], isolated },
            },
            writable: ['providers.*.type', 'title'],
            fields: { title: { type: 'string' } },
          }),
        },
        { delivery: { providers: { a: { type: 'beta', token: 42 } } } },
      );
      config.registerConfigVariants([alpha, beta]);
      return config;
    };
    let snapshot = {
      revision: '1',
      entries: {} as Record<string, string>,
    };
    const store = {
      name: 'memory',
      shared: false,
      read: async () => snapshot,
      write: async (
        changes: readonly { op: string; path: string; value?: unknown }[],
      ) => {
        const entries = { ...snapshot.entries };
        for (const { path, value } of changes) entries[path] = value as string;
        snapshot = { revision: `${snapshot.revision}1`, entries };
        return snapshot;
      },
    };
    await expect((await setup(false)).attachStore(store)).rejects.toThrow(
      AppConfigInvalidError,
    );

    const config = await setup(true);
    // A check still fails on it.
    expect(await config.validate()).toContainEqual(
      expect.objectContaining({
        level: 'error',
        path: 'delivery.providers.a.token',
      }),
    );
    await config.attachStore(store);
    expect(config.status()).toMatchObject({
      errors: [],
      warnings: [{ path: 'delivery.providers.a.token' }],
    });
    const update = (path: string, value: string | { type: string }) =>
      config.update([{ op: 'set', path, value }], {
        expectedRevision: config.revisions().store,
      });
    await update('delivery.title', 'changed');
    await expect(
      update('delivery.providers.b', { type: 'alpha' }),
    ).rejects.toThrow(AppConfigInvalidError);
    await expect(config.reload()).resolves.toBeDefined();
  });
  it('skips absent sections and rejects discriminator overrides and conflicting declarations', async () => {
    const config = await createConfig({ delivery });
    config.registerConfigVariants([
      defineConfigVariant({ ...target, section: 'missing', fields: {} }),
    ]);
    expect(await config.validate()).toEqual([]);
    config.registerConfigVariants([
      alpha,
      defineConfigVariant({ ...target, fields: { other: {} } }),
      defineConfigVariant({
        ...target,
        variant: 'illegal',
        fields: { type: {} },
      }),
    ]);
    expect((await config.validate()).map((issue) => issue.path)).toEqual([
      'delivery.providers.*',
    ]);
    expect(config.namedEntries()[0].variants).not.toHaveProperty('illegal');
    await expect(config.attachStore()).rejects.toMatchObject({
      code: 'CONFIG_INVALID',
    });
  });

  it('starts without a group its section never declared, until entries are written for it', async () => {
    // How an application declared the section before a plugin added the group.
    const legacy = defineAppConfig({ defaults: { title: 'kept' } });
    const config = await createConfig({ delivery: legacy });
    config.registerConfigVariants([alpha, beta]);
    expect(await config.validate()).toEqual([
      expect.objectContaining({ level: 'warning', path: 'delivery.providers' }),
    ]);
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: '/test/app' }),
    });
    await app.start();
    await app.shutdown();

    const written = await createConfig(
      { delivery: legacy },
      { delivery: { providers: { a: { type: 'alpha', token: 1 } } } },
    );
    written.registerConfigVariants([alpha]);
    await expect(written.attachStore()).rejects.toThrow(
      /delivery\.providers\s+has entries/u,
    );
  });

  it('finds the settings that name an entry of another section', async () => {
    const config = await createConfig(
      {
        delivery: defineAppConfig({
          ...{ defaults: {}, variants, dynamicEntries },
          fields: {
            default: { type: 'string', references: 'people.accounts' },
            backups: { type: 'array', references: 'people.accounts' },
            'providers.*.owner': { references: 'people.accounts' },
            'providers.*.other': { references: 'people.groups' },
          },
        }),
      },
      {
        delivery: {
          default: 'ann',
          backups: ['bob', 'ann'],
          providers: {
            a: { type: 'local', owner: 'ann', other: 'ann' },
            b: { type: 'signed', accessToken: 'ann' },
            c: { type: 'signed', token: 'ann' },
            d: { type: 'signed', accessToken: 'bob' },
            // Another type's field of the same name selects nothing.
            e: { type: 'local', accessToken: 'ann' },
          },
        },
      },
    );
    config.registerConfigVariants([
      defineConfigVariant({
        ...target,
        variant: 'signed',
        // A name that reads as a credential, whose value a redacted view hides.
        fields: { accessToken: { references: 'people.accounts' } },
        aliases: { token: 'accessToken' },
      }),
    ]);
    expect(findConfigReferences(config, 'people.accounts', 'ann')).toEqual([
      { path: 'delivery.default', section: 'delivery' },
      { path: 'delivery.backups', section: 'delivery' },
      {
        path: 'delivery.providers.a.owner',
        section: 'delivery.providers',
        name: 'a',
      },
      {
        path: 'delivery.providers.b.accessToken',
        section: 'delivery.providers',
        name: 'b',
      },
      {
        path: 'delivery.providers.c.accessToken',
        section: 'delivery.providers',
        name: 'c',
      },
    ]);
    expect(findConfigReferences(config, 'people.accounts', 'eve')).toEqual([]);
  });
});

describe('field-aggregated defineAppConfig', () => {
  it('isolates arrays and their nested defaults across factory calls', () => {
    const groups = [{ tags: ['first'] }];
    const factory = defineAppConfig<{ groups: typeof groups }>({
      fields: { groups: { type: 'array', default: groups } },
    });

    const first = factory(runtime);
    first.groups[0]!.tags.push('second');
    first.groups.push({ tags: [] });

    expect(factory(runtime).groups).toEqual([{ tags: ['first'] }]);
    expect(groups).toEqual([{ tags: ['first'] }]);
  });

  it('synthesizes defaults, rules, apply, and env mappings from fields', async () => {
    const factory = defineAppConfig<{
      readonly enabled: boolean;
      readonly pageSize: number;
      readonly sampleRate: number;
      readonly tags: readonly string[];
      readonly nested: { readonly label: string };
      readonly apiSecret?: string;
      readonly resetToken?: string;
    }>({
      apply: 'restart',
      fields: {
        enabled: {
          type: 'boolean',
          default: true,
          writable: true,
          apply: 'live',
          public: true,
          env: 'EXAMPLE_ENABLED',
          description: 'Enable the feature.',
        },
        pageSize: {
          type: 'number',
          default: 20,
          writable: true,
          apply: 'live',
          env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        },
        sampleRate: {
          type: 'number',
          default: 0.5,
          env: 'EXAMPLE_SAMPLE_RATE',
        },
        tags: {
          type: 'array',
          default: ['default'],
          env: { name: 'EXAMPLE_TAGS', separator: ';' },
        },
        'nested.label': {
          type: 'string',
          default: 'hello',
          readonly: true,
        },
        resetToken: {
          type: 'string',
          secret: false,
          env: 'EXAMPLE_RESET_TOKEN',
        },
        apiSecret: {
          type: 'string',
          secret: true,
          required: true,
          writable: true,
          env: 'EXAMPLE_API_SECRET',
          description: 'Upstream API secret.',
        },
        'providers.*.timeoutMs': {
          type: 'number',
          default: 3000,
          writable: true,
        },
      },
    });

    expect(factory(runtime)).toEqual({
      enabled: true,
      pageSize: 20,
      sampleRate: 0.5,
      tags: ['default'],
      nested: { label: 'hello' },
    });

    const config = await createConfig({ example: factory });
    const rules = config.sectionRules().get('example')!;
    expect(rules.liveMode).toBe('read-on-use');
    expect(rules.public).toEqual(['enabled']);
    expect(rules.secret).toEqual(['apiSecret']);
    expect(rules.writable).toEqual([
      'enabled',
      'pageSize',
      'apiSecret',
      'providers.*.timeoutMs',
    ]);
    expect(rules.readonly).toEqual(['nested.label']);
    expect(matchApply(rules, 'enabled')).toBe('live');
    expect(matchApply(rules, 'pageSize')).toBe('live');
    expect(matchApply(rules, 'sampleRate')).toBe('restart');
    expect(matchApply(rules, 'apiSecret')).toBe('restart');

    expect(config.environmentVariableMappings()).toMatchObject({
      EXAMPLE_ENABLED: {
        path: 'example.enabled',
        type: 'boolean',
        description: 'Enable the feature.',
        required: false,
      },
      EXAMPLE_PAGE_SIZE: {
        path: 'example.pageSize',
        type: 'integer',
        required: false,
      },
      EXAMPLE_SAMPLE_RATE: {
        path: 'example.sampleRate',
        type: 'number',
        required: false,
      },
      EXAMPLE_TAGS: {
        path: 'example.tags',
        type: 'strings',
        required: false,
      },
      EXAMPLE_RESET_TOKEN: { path: 'example.resetToken', secret: false },
      EXAMPLE_API_SECRET: {
        path: 'example.apiSecret',
        type: 'string',
        secret: true,
        description: 'Upstream API secret.',
        required: true,
      },
    });

    await config.loadSectionEnvironment({
      EXAMPLE_ENABLED: 'false',
      EXAMPLE_PAGE_SIZE: '40',
      EXAMPLE_SAMPLE_RATE: '0.75',
      EXAMPLE_TAGS: 'alpha; beta',
      EXAMPLE_API_SECRET: 's3cr3t',
    });
    expect(config.get('example.enabled')).toBe(false);
    expect(config.get('example.pageSize')).toBe(40);
    expect(config.get('example.sampleRate')).toBe(0.75);
    expect(config.get('example.tags')).toEqual(['alpha', 'beta']);
    expect(config.get('example.apiSecret')).toBe('s3cr3t');
    expect(config.publicValues()).toEqual({ example: { enabled: false } });
  });

  it.each([
    ['a boolean default', { default: true }, {}, 'boolean'],
    ['a number default', { default: 0.5 }, {}, 'number'],
    [
      'integer over a number default',
      { default: 20 },
      { integer: true },
      'integer',
    ],
    ['integer without a default', {}, { integer: true }, 'integer'],
    ['an array default', { default: ['a'] }, { separator: ';' }, 'strings'],
    ['a string default', { default: 'a' }, {}, 'string'],
    ['no default', {}, {}, 'string'],
    [
      'several accepted types',
      { default: true, types: ['boolean', 'string'] as const },
      {},
      'string',
    ],
    [
      'a declared type over the default',
      { type: 'string' as const, default: 5 },
      {},
      'string',
    ],
  ])(
    'parses the environment variable of a field with %s by its type',
    (_case, field, env, type) => {
      const { rules } = defineAppConfig({
        fields: { value: { ...field, env: { name: 'EXAMPLE_VALUE', ...env } } },
      });
      expect(rules?.env?.['EXAMPLE_VALUE']?.type).toBe(type);
    },
  );

  it('deep-merges explicit defaults on top of synthesized field defaults', () => {
    const factory = defineAppConfig<{
      readonly nested: { readonly a: number; readonly b: number };
      readonly label: string;
    }>({
      defaults: () => ({
        nested: { b: 20 } as { readonly a: number; readonly b: number },
        label: 'explicit',
      }),
      fields: {
        'nested.a': { type: 'number', default: 1 },
        'nested.b': { type: 'number', default: 2 },
        label: { type: 'string', default: 'field' },
      },
    });

    expect(factory(runtime)).toEqual({
      nested: { a: 1, b: 20 },
      label: 'explicit',
    });
  });

  it('rejects invalid field env declarations and flags public+secret conflicts', async () => {
    expect(() =>
      defineAppConfig({
        fields: {
          'providers.*.endpoint': {
            type: 'string',
            env: 'BAD_WILDCARD',
          },
        },
      }),
    ).toThrow(/wildcard/u);

    expect(() =>
      defineAppConfig({
        fields: {
          token: { type: 'string', env: '   ' },
        },
      }),
    ).toThrow(/empty environment variable name/u);

    expect(() =>
      defineAppConfig({
        fields: {
          a: { type: 'string', env: 'DUP_VAR' },
          b: { type: 'string', env: 'DUP_VAR' },
        },
      }),
    ).toThrow(/Duplicate environment variable/u);

    const config = await createConfig({
      example: defineAppConfig({
        fields: {
          token: {
            type: 'string',
            default: 'nope',
            public: true,
            secret: true,
          } as never,
        },
      }),
    });
    expect(await config.validate()).toContainEqual(
      expect.objectContaining({
        level: 'error',
        path: 'example.token',
        message: expect.stringContaining('both public and secret'),
      }),
    );
  });
});
