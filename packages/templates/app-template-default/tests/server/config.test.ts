import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import type { AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  AppConfig,
  defaultAppConfigs,
  isSecret,
  variantOf,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import { type AppDatabaseConfig } from '@nocobase/app-server/database';
import {
  applyConfigStoreChanges,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import { resolveStandaloneAppRuntime } from '@nocobase/app-server/node';
import type { AppJobsConfig } from '@nocobase/app-server/jobs';
import {
  type CachingConfig,
  type AppDriveConfig,
  type AppLoggingConfig,
  type AppQueueConfig,
  type AppSessionConfigInput,
} from '@nocobase/app-server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  allowsCustomSidebarFooter,
  appEdition,
} from '../../client/lib/edition.js';
import { clientConfig } from '../../server/config/client.js';
import logging from '../../server/config/logging.js';
import appRuntime from '../../server/runtime.ts';

const templateRootDir = fileURLToPath(new URL('../..', import.meta.url));

const emptyStore = {
  name: 'test',
  shared: false,
  read: async () => ({ revision: '0', entries: {} }),
  write: async () => {
    throw new Error('Unexpected configuration write');
  },
};

describe('application config', () => {
  let configRoot: string;
  let configPath: string;
  beforeAll(async () => {
    configRoot = await mkdtemp(path.join(os.tmpdir(), 'app-config-test-'));
    configPath = path.join(configRoot, 'config.yml');
    await writeFile(configPath, '{}');
  });
  afterAll(async () => {
    await rm(configRoot, { recursive: true, force: true });
  });

  it('merges the Redis YAML example with the real template defaults', async () => {
    const source = await readFile(
      new URL('../../config.example.yml', import.meta.url),
      'utf8',
    );
    const example = source.match(/^# jobs:\n(?:#(?: {2,}.*)?\n)*/m)?.[0];
    expect(example).toBeDefined();
    const examplePath = path.join(configRoot, 'redis-example.yml');
    await writeFile(
      examplePath,
      source.replace(example!, example!.replace(/^# ?/gm, '')),
    );
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath: examplePath,
      env: { AUTH_SECRET: 'test-auth-secret-at-least-32-characters' },
    });

    expect(runtime.config.get<AppJobsConfig>('jobs')).toEqual({
      default: 'redis',
      backends: {
        memory: {
          adapter: 'memory',
          persistence: { path: runtime.paths.storage('jobs') },
        },
        redis: {
          adapter: 'redis',
          connection: { host: '127.0.0.1', port: 6379 },
        },
      },
    });
  });

  it('warns when live providers have not subscribed at startup', async () => {
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: {},
    });
    try {
      expect(
        runtime.config.subscriptionIssues().map((issue) => issue.path),
      ).toEqual(expect.arrayContaining(['i18n', 'concurrency']));
    } finally {
      await runtime.scope.destroy();
    }
  });

  it('classifies the built-in driver fields and masks connection and disk credentials', async () => {
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: {},
    });
    try {
      const rules = runtime.config.sectionRules();
      expect(
        variantOf(
          rules.get('caching')!,
          { providers: { main: { driver: 'memory' } } },
          'providers.main.maxTtl',
        )?.status,
      ).toBe('field');
      expect(
        variantOf(
          rules.get('drive')!,
          { disks: { files: { driver: 's3' } } },
          'disks.files.credentials.accessKeyId',
        )?.status,
      ).toBe('field');
      expect(
        isSecret(rules.get('drive')!, 'disks.files.credentials.accessKeyId'),
      ).toBe(true);
      expect(
        isSecret(rules.get('drive')!, 'disks.oss.options.accessKeySecret'),
      ).toBe(true);
      expect(
        isSecret(
          rules.get('database')!,
          'connections.analytics.driverOptions.authentication.options.password',
        ),
      ).toBe(true);
    } finally {
      await runtime.scope.destroy();
    }
  });

  it('lists empty groups and read-only backends independently of configured leaves', async () => {
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: {},
    });
    const { config } = runtime;
    try {
      expect(
        config.namedEntries().find((group) => group.path === 'drive.disks'),
      ).toMatchObject({ writable: false, readonlyReason: 'storeDisabled' });
      await config.attachStore(emptyStore);
      const groups = new Map(
        config.namedEntries().map((group) => [group.path, group]),
      );
      for (const path of ['drive.disks', 'mailers', 'notification.channels']) {
        expect(groups.get(path)).toMatchObject({
          writable: true,
          // Application mailers and notification channels are read on use; Drive replaces its disks.
          apply: 'live',
        });
      }
      const disks = groups.get('drive.disks')!;
      expect(disks.protected).toEqual(['local']);
      expect(disks.variants.fs.hasSecret).toBe(false);
      expect(disks.variants.s3.fields).toContainEqual({
        path: 'credentials.secretAccessKey',
        type: 'string',
        secret: true,
      });
      expect(disks.variants.oss.fields).toContainEqual({
        path: 'credentials.provider',
        type: 'string',
        enum: ['aliyun-ecs-ram-role'],
      });
      expect(
        disks.variants.s3.fields.some(
          (field) => field.path === 'credentials.provider',
        ),
      ).toBe(false);
      expect(
        groups.get('notification.channels')!.variants.email.fields,
      ).toContainEqual({
        path: 'mailer',
        type: 'string',
        references: 'mailers',
      });
      for (const path of [
        'jobs.backends',
        'caching.providers',
        'concurrency.backends',
        'queue.backends',
        'messageBroker.backends',
        'session.stores',
      ]) {
        expect(groups.get(path)).toMatchObject({
          writable: false,
          readonlyReason: 'notWritable',
        });
      }
      expect(groups.get('database.connections')).toMatchObject({
        writable: false,
        readonlyReason: 'bootstrap',
      });
      expect(
        groups.get('session.stores')!.variants.redis.fields,
      ).toContainEqual({ path: 'password', type: 'string', secret: true });
      expect(
        config.items().find((item) => item.path === 'concurrency.default'),
      ).toMatchObject({ editable: true, apply: 'live' });
      expect(config.items().some((item) => item.path.includes('*'))).toBe(
        false,
      );
    } finally {
      await runtime.scope.destroy();
    }
  });

  it('validates only stored disks and allows role credentials without sealing keys', async () => {
    const file = path.join(configRoot, 'drives.yml');
    const fs = (location: string) => ({
      driver: 'fs',
      visibility: 'private',
      location,
    });
    await writeFile(
      file,
      JSON.stringify({ drive: { disks: { custom: fs('storage/custom') } } }),
    );
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath: file,
      env: { APP_STORAGE_DIR: path.join(configRoot, 'storage') },
    });
    const { config } = runtime;
    try {
      await config.attachStore({ ...emptyStore, supportsSecrets: false });
      const preview = (value: unknown, path = 'drive.disks.assets') =>
        config.update([{ op: 'set', path, value }], {
          expectedRevision: '0',
          dryRun: true,
        });
      const s3 = {
        driver: 's3',
        visibility: 'private',
        region: 'us-east-1',
        bucket: 'test',
      };
      for (const disk of [
        fs('storage/uploads'),
        fs('storage/uploads/avatars'),
        s3,
        {
          ...s3,
          driver: 'oss',
          region: 'oss-cn-hangzhou',
          credentials: { provider: 'aliyun-ecs-ram-role', roleName: 'assets' },
        },
      ]) {
        await expect(preview(disk)).resolves.toMatchObject({ dryRun: true });
      }
      expect(config.get('drive.disks.custom.location')).toBe('storage/custom');
      // The deployment keeps its disk anywhere; only a location saved at runtime is bound to the upload directory.
      await expect(
        preview('public', 'drive.disks.custom.visibility'),
      ).resolves.toMatchObject({ dryRun: true });
      await expect(
        preview('storage/logs', 'drive.disks.custom.location'),
      ).rejects.toMatchObject({ code: 'CONFIG_INVALID' });
      await expect(preview(fs('storage/logs'))).rejects.toMatchObject({
        code: 'CONFIG_INVALID',
        issues: expect.arrayContaining([
          expect.objectContaining({ path: 'drive.disks.assets.location' }),
        ]),
      });
      await expect(
        preview({ ...s3, credentials: { accessKeyId: 'test' } }),
      ).rejects.toMatchObject({ code: 'CONFIG_SECRET_REQUIRES_SEALED_STORE' });
      await expect(
        preview({ ...s3, credentials: { provider: 'aliyun-ecs-ram-role' } }),
      ).rejects.toMatchObject({ code: 'CONFIG_PATH_NOT_WRITABLE' });
      await expect(preview('missing', 'drive.default')).rejects.toMatchObject({
        code: 'CONFIG_INVALID',
      });
      await expect(preview(s3, 'drive.disks.local')).rejects.toMatchObject({
        code: 'CONFIG_PATH_NOT_WRITABLE',
      });
      await expect(
        preview('storage/uploads', 'drive.disks.local.location'),
      ).rejects.toMatchObject({ code: 'CONFIG_PATH_NOT_WRITABLE' });
      await expect(
        config.update([{ op: 'unset', path: 'drive.disks.local' }], {
          expectedRevision: '0',
          dryRun: true,
        }),
      ).rejects.toMatchObject({ code: 'CONFIG_PATH_NOT_WRITABLE' });
    } finally {
      await runtime.scope.destroy();
    }
  });

  it('finds no variant residuals in config.example.yml', async () => {
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath: path.join(templateRootDir, 'config.example.yml'),
      env: {},
    });
    try {
      const findings = await runtime.config.validate();
      expect(
        findings.filter((finding) =>
          finding.message.includes('does not belong'),
        ),
      ).toEqual([]);
    } finally {
      await runtime.scope.destroy();
    }
  });

  it('lists editable logging outputs with their types even without output defaults', async () => {
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({ logging: { level: 'info' } });
    config.defineSections(defaultAppConfigs({ logging }).sections!);
    await config.attachStore(emptyStore);

    const items = config.items();
    for (const [path, type] of Object.entries({
      'logging.console.enabled': 'boolean',
      'logging.console.pretty': 'boolean',
      'logging.file.enabled': 'boolean',
      'logging.file.retentionDays': 'number',
      'logging.file.maxFileSizeMB': 'number',
      'logging.file.maxTotalSizeMB': 'number',
    })) {
      expect(items).toContainEqual(
        expect.objectContaining({ path, type, value: null, editable: true }),
      );
    }
  });

  it.each([false, true])(
    'resolves audit retention and enforces deployment locks (locked: %s)',
    async (locked) => {
      const file = path.join(configRoot, 'audit.yml');
      const key = 'audit.retentionDays';
      await writeFile(
        file,
        'audit:\n  retentionDays: 45\n' +
          (locked ? 'config:\n  locked: [audit.retentionDays]\n' : ''),
      );
      const runtime = await resolveStandaloneAppRuntime(appRuntime, {
        rootDir: templateRootDir,
        configPath: file,
        env: locked ? { AUDIT_RETENTION_DAYS: '90' } : {},
      });
      const { config } = runtime;
      try {
        let snapshot: ConfigStoreSnapshot = { revision: '0', entries: {} };
        await config.attachStore({
          ...emptyStore,
          read: async () => snapshot,
          write: async (changes) => {
            snapshot = {
              revision: '1',
              entries: applyConfigStoreChanges(snapshot.entries, changes),
            };
            return snapshot;
          },
        });
        expect(config.get(key)).toBe(locked ? 90 : 45);
        const update = config.update([{ op: 'set', path: key, value: 60 }], {
          expectedRevision: '0',
        });
        if (locked) {
          await expect(update).rejects.toMatchObject({
            details: [{ reason: 'locked' }],
          });
          expect(snapshot.entries).toEqual({});
        } else {
          await expect(update).resolves.toMatchObject({
            applied: [key],
            pendingRestart: [],
          });
          expect(config.get(key)).toBe(60);
          expect(snapshot.entries[key]).toBe(60);
        }
      } finally {
        await runtime.scope.destroy();
      }
    },
  );

  it('applies only the selected scalar settings live and validates the next restart', async () => {
    // Mail accepts a stored push webhook only on the application's public origin.
    const publicOriginPath = path.join(configRoot, 'public-origin.yml');
    await writeFile(
      publicOriginPath,
      'app:\n  publicOrigin: https://app.example.com\n',
    );
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath: publicOriginPath,
      env: {},
    });
    const { config } = runtime;
    try {
      await config.attachStore(emptyStore);
      const preview = (values: Record<string, string | boolean | number>) =>
        config.update(
          Object.entries(values).map(([path, value]) => ({
            op: 'set',
            path,
            value,
          })),
          { dryRun: true, expectedRevision: '0' },
        );
      const live = {
        'client.app.title': 'Example',
        'client.app.defaultColorScheme': 'dark',
        'client.app.defaultTheme': 'compact',
        'client.app.logo.light': '/assets/logo.svg',
        'client.app.logo.dark': '/assets/logo-dark.svg',
        'client.app.logo.mark': 'https://cdn.example.com/mark.png',
        'client.app.logo.markDark': 'data:image/svg+xml,<svg/>',
        'client.app.favicon': '/icon.png',
        'client.app.watermark': '/api/config/appearance/assets/w.png',
        'client.personalSettings.openMode': 'dialog',
        'client.systemSettings.entry': 'header',
        // The sidebar footer's own text, which only Professional and Enterprise applications declare.
        ...(allowsCustomSidebarFooter(appEdition)
          ? {
              'client.layout.sidebarFooter.title': 'Acme Cloud',
              'client.layout.sidebarFooter.subtitle': 'Enterprise Platform',
              'client.layout.sidebarFooter.href': 'https://example.com',
            }
          : {}),
        'client.layout.sidebarVariant': 'floating',
        'i18n.defaultLocale': 'ja-JP',
        'logging.level': 'debug',
        'agents.runs.retentionDays': 0,
        'agents.conversations.archivedRetentionDays': 5,
        'auth.passwordReset.enabled': false,
        'auth.emailAndPassword.enabled': false,
        'auth.emailAndPassword.disableSignUp': true,
      };
      const restart = {
        'logging.file.retentionDays': 20,
        'logging.console.enabled': false,
        'logging.file.enabled': false,
        'logging.file.maxFileSizeMB': 4,
        'logging.file.maxTotalSizeMB': 100,
        'api.bodyLimit': '2mb',
        'api.timeout': '2s',
        'api.rateLimit.max': 20,
        'api.rateLimit.window': '1m',
        'agents.runs.retryBaseDelayMs': 0,
        'agents.runners.sweepIntervalMs': 10000,
      };
      expect((await preview(live)).applied).toEqual(Object.keys(live).sort());
      expect((await preview(restart)).pendingRestart).toEqual(
        Object.keys(restart).sort(),
      );
      for (const path of [
        'client.systemSettings.enabled',
        'client.app.logo',
        'client.layout.sidebarFooter',
        'client.layout.settingsMenuStyle',
        'auth.secret',
        'agents.app.id',
        'agents.cli.name',
        'agents.dist',
        'agents.skills.disk',
        'agents.uiRecovery',
        'agents.modelServices',
        'concurrency.backends.memory.adapter',
        'logging.file.name',
        'app.publicOrigin',
        'audit.enabled',
        'audit.autoDetect',
        'audit.captureBody',
        'audit.redact.fields',
        'audit.transports.local.driver',
        'jobs.backends.memory.adapter',
      ])
        expect(config.canWriteToStore(path)).toBe(false);
      for (const [path, value] of Object.entries({
        'client.app.watermark': 'watermark.svg',
        'client.app.defaultTheme': 'unknown',
        'client.app.defaultColorScheme': 'unknown',
        'client.app.logo.light': 'javascript:alert(1)',
        'client.systemSettings.entry': 'unknown',
        'client.layout.sidebarVariant': 'unknown',
        'i18n.defaultLocale': 'bad tag',
        'logging.file.retentionDays': 0,
        'api.rateLimit.window': '30s',
        'api.rateLimit.max': 1,
        'auth.passwordReset.mailer': 'missing',
        'auth.passwordReset.enabled': 1,
        'agents.runners.sweepIntervalMs': 0,
        'agents.runs.retentionDays': -1,
      }))
        await expect(preview({ [path]: value })).rejects.toMatchObject({
          code: 'CONFIG_INVALID',
        });
    } finally {
      await runtime.scope.destroy();
    }
  });

  it.each([
    ['NB12AB34', 'NB12AB34', false],
    ['', undefined, false],
    ['ACME', 'ACME', true],
  ])(
    'reads the partner’s referral code %j from the environment and never refuses to start over it',
    async (code, expected, warns) => {
      const runtime = await resolveStandaloneAppRuntime(appRuntime, {
        rootDir: templateRootDir,
        configPath,
        env: { NOCOBASE_PARTNER_CODE: code },
      });
      const { config } = runtime;
      try {
        await config.attachStore(emptyStore);
        expect(config.get('foundation.partner.code') || undefined).toBe(
          expected,
        );
        expect(config.canWriteToStore('foundation.partner.code')).toBe(false);
        expect(config.publicValues().foundation).toEqual({
          partner: { code },
        });
        const issues = (await config.validate()).filter(
          ({ path }) => path === 'foundation.partner.code',
        );
        expect(issues.map(({ level }) => level)).toEqual(
          warns ? ['warning'] : [],
        );
      } finally {
        await runtime.scope.destroy();
      }
    },
  );

  it('declares the sidebar footer’s own text only in Professional and Enterprise applications', async () => {
    const footerPaths = [
      'client.layout.sidebarFooter.title',
      'client.layout.sidebarFooter.subtitle',
      'client.layout.sidebarFooter.href',
    ];
    const open = async (
      edition: 'ce' | 'pro' | 'ee',
      client: Record<string, unknown> = {},
    ) => {
      const config = new AppConfig();
      await config.loadAll();
      config.mergeDefaults({ client });
      config.defineSections(
        defaultAppConfigs({ client: clientConfig(edition) }).sections!,
      );
      await config.attachStore(emptyStore);
      return config;
    };

    for (const edition of ['pro', 'ee'] as const) {
      const config = await open(edition);
      const paths = new Set(config.items().map(({ path }) => path));
      for (const path of footerPaths) {
        expect(paths.has(path)).toBe(true);
        expect(config.canWriteToStore(path)).toBe(true);
      }
      const preview = (values: Record<string, string>) =>
        config.update(
          Object.entries(values).map(([path, value]) => ({
            op: 'set',
            path,
            value,
          })),
          { dryRun: true, expectedRevision: '0' },
        );
      expect(
        (
          await preview({
            'client.layout.sidebarFooter.title': 'Acme Cloud',
            'client.layout.sidebarFooter.href': 'https://example.com',
          })
        ).applied,
      ).toEqual([
        'client.layout.sidebarFooter.href',
        'client.layout.sidebarFooter.title',
      ]);
      for (const invalid of [
        { 'client.layout.sidebarFooter.subtitle': 'Without a title' },
        { 'client.layout.sidebarFooter.href': 'javascript:alert(1)' },
        ...[
          'https://',
          'https://bad url',
          'https://example.com/a b',
          'https://user:pass@example.com',
        ].map((href) => ({
          'client.layout.sidebarFooter.title': 'Acme Cloud',
          'client.layout.sidebarFooter.href': href,
        })),
      ])
        await expect(preview(invalid)).rejects.toMatchObject({
          code: 'CONFIG_INVALID',
        });
    }

    // Community keeps the NocoBase footer: nothing to change, and text left in config.yml neither stops a start nor
    // becomes a setting the page offers.
    const community = await open('ce', {
      layout: { sidebarFooter: { subtitle: 'Without a title' } },
    });
    const items = new Map(community.items().map((item) => [item.path, item]));
    for (const path of footerPaths) {
      expect(community.canWriteToStore(path)).toBe(false);
      if (items.has(path))
        expect(items.get(path)).toMatchObject({
          editable: false,
          readonlyReason: 'notWritable',
        });
    }
    expect(items.has('client.layout.sidebarFooter.subtitle')).toBe(true);
    expect(
      (await community.validate()).filter(({ path }) =>
        path?.startsWith('client.layout.sidebarFooter'),
      ),
    ).toEqual([]);
    // The same text is checked where the edition offers it.
    await expect(
      open('pro', {
        layout: { sidebarFooter: { subtitle: 'Without a title' } },
      }),
    ).rejects.toThrow(/must be set when subtitle or href is configured/u);
  });

  it('exposes custom sidebar footer leaves and theme enum choices from config.example.yml', async () => {
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath: path.join(templateRootDir, 'config.example.yml'),
      env: { SECRETS_KEYS: `1:${'a'.repeat(64)}` },
    });
    try {
      await runtime.config.attachStore(emptyStore);
      const items = new Map(
        runtime.config.items().map((item) => [item.path, item]),
      );
      // As this application's edition allows.
      const customFooter = allowsCustomSidebarFooter(appEdition);
      for (const footerPath of [
        'client.layout.sidebarFooter.title',
        'client.layout.sidebarFooter.subtitle',
        'client.layout.sidebarFooter.href',
      ]) {
        expect(items.get(footerPath)?.editable).toBe(
          customFooter ? true : undefined,
        );
        expect(runtime.config.canWriteToStore(footerPath)).toBe(customFooter);
      }
      expect(items.get('client.app.defaultTheme')?.enum).toEqual([
        'compact',
        'default',
      ]);
      expect(items.get('client.app.defaultColorScheme')?.enum).toEqual([
        'light',
        'dark',
        'system',
      ]);
      await expect(
        runtime.config.update(
          [
            { op: 'set', path: 'client.app.defaultTheme', value: 'unknown' },
            { op: 'set', path: 'client.app.title', value: '' },
          ],
          { dryRun: true, expectedRevision: '0' },
        ),
      ).rejects.toMatchObject({
        code: 'CONFIG_INVALID',
        issues: expect.arrayContaining([
          expect.objectContaining({
            path: 'client.app.defaultTheme',
            message: 'Use one of compact, default.',
          }),
          expect.objectContaining({
            path: 'client.app.title',
            message: 'must be a non-empty string.',
          }),
        ]),
      });
    } finally {
      await runtime.scope.destroy();
    }
  });

  it.each([true, false])(
    'saves and reads back a watermark image or none over the switch config.yml keeps from earlier versions (%s)',
    async (legacy) => {
      const legacyPath = path.join(configRoot, `watermark-${legacy}.yml`);
      await writeFile(
        legacyPath,
        ['client:', '  app:', `    watermark: ${legacy}`].join('\n'),
      );
      const runtime = await resolveStandaloneAppRuntime(appRuntime, {
        rootDir: templateRootDir,
        configPath: legacyPath,
        env: {},
      });
      let snapshot: ConfigStoreSnapshot = { revision: '0', entries: {} };
      try {
        await runtime.config.attachStore({
          name: 'memory',
          shared: false,
          read: async () => snapshot,
          write: async (changes) => {
            snapshot = {
              revision: String(Number(snapshot.revision) + 1),
              entries: applyConfigStoreChanges(snapshot.entries, changes),
            };
            return snapshot;
          },
        });
        const key = 'client.app.watermark';
        expect(runtime.config.get(key)).toBe(legacy);
        for (const value of ['/api/config/appearance/assets/w.png', '', true])
          await runtime.config.update([{ op: 'set', path: key, value }], {
            expectedRevision: runtime.config.status().revision,
          });
        await runtime.config.reload();
        expect(runtime.config.get(key)).toBe(true);
        expect(snapshot.entries[key]).toBe(true);
        await runtime.config.update([{ op: 'set', path: key, value: '' }], {
          expectedRevision: runtime.config.status().revision,
        });
        await runtime.config.reload();
        expect(runtime.config.get(key)).toBe('');
      } finally {
        await runtime.scope.destroy();
      }
    },
  );

  it('omits client object sub-leaves when a polymorphic parent uses its scalar shorthand', async () => {
    const shorthandPath = path.join(configRoot, 'client-shorthand.yml');
    await writeFile(
      shorthandPath,
      [
        'client:',
        '  app:',
        '    logo: /assets/custom-logo.svg',
        '  layout:',
        '    sidebarFooter: compact',
        '    settingsMenuStyle: collapsible',
      ].join('\n'),
    );
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath: shorthandPath,
      env: {},
    });
    try {
      await runtime.config.attachStore(emptyStore);
      const paths = new Set(runtime.config.items().map(({ path }) => path));
      expect(paths.has('client.app.logo')).toBe(true);
      expect(paths.has('client.layout.sidebarFooter')).toBe(true);
      for (const hidden of [
        'client.app.logo.light',
        'client.app.logo.dark',
        'client.app.logo.mark',
        'client.app.logo.markDark',
        'client.layout.sidebarFooter.title',
        'client.layout.sidebarFooter.subtitle',
        'client.layout.sidebarFooter.href',
      ]) {
        expect(paths.has(hidden)).toBe(false);
        expect(runtime.config.canWriteToStore(hidden)).toBe(false);
      }
      expect(
        runtime.config.canWriteToStore('client.layout.settingsMenuStyle'),
      ).toBe(false);
      expect(
        runtime.config.canWriteToStore('client.layout.sidebarVariant'),
      ).toBe(true);
    } finally {
      await runtime.scope.destroy();
    }
  });

  it('assembles module defaults in the runtime', async () => {
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: { AUTH_SECRET: 'test-auth-secret-at-least-32-characters' },
    });

    expect(await runtime.config.validate()).toEqual([]);
    expect(runtime.config.get<AppIdentityConfig>('app')!.name).toBe('main');
    const authorization =
      runtime.config.get<AuthorizationConfig>('authorization')!;
    expect(authorization.permissionSets).toEqual({
      rootSet: 'root',
      defaultSet: 'member',
    });
    expect(authorization.plugins?.map((plugin) => plugin.id)).toEqual([
      'default-access',
      'sharing-rules',
      'restriction-rules',
    ]);
    expect(runtime.config.get<CachingConfig>('caching')!.default).toBe(
      'memory',
    );
    expect(runtime.config.get<AppDatabaseConfig>('database')!.default).toBe(
      'main',
    );
    const drive = runtime.config.get<AppDriveConfig>('drive')!;
    expect(drive.default).toBe('local');
    expect(drive.disks.local).toEqual({
      driver: 'fs',
      location: fileURLToPath(new URL('../../storage', import.meta.url)),
      visibility: 'private',
    });
    expect(drive.disks.public).toBeUndefined();
    // No placeholder object storage disk, so a new application has nothing incomplete to warn about.
    expect(drive.disks.s3).toBeUndefined();
    expect(
      runtime.config.get<AppLoggingConfig>('logging')!.default,
    ).toBeUndefined();
    expect(runtime.config.get('logging.file.name')).toBe('app');
    // No default: queues run on the built-in memory configuration until one is named.
    expect(runtime.config.get<AppQueueConfig>('queue')).toEqual({
      backends: {
        memory: {
          adapter: 'inMemory',
          persistence: { path: runtime.paths.storage('queue') },
        },
      },
    });
    expect(runtime.config.get<AppJobsConfig>('jobs')).toEqual({
      backends: {
        memory: {
          adapter: 'memory',
          persistence: { path: runtime.paths.storage('jobs') },
        },
      },
    });
    expect(runtime.config.get<AppSessionConfigInput>('session')!.default).toBe(
      'memory',
    );
  });

  it('reads the secrets keys from SECRETS_KEYS and rejects a weak one', async () => {
    const key = 'a'.repeat(64);
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: { SECRETS_KEYS: `2:${key},1:short` },
    });

    expect(runtime.config.get('secrets.keys')).toEqual([
      { version: 2, key },
      { version: 1, key: 'short' },
    ]);
    expect(
      (await runtime.config.validate()).filter(
        (issue) => issue.level === 'error',
      ),
    ).toEqual([
      // Issues below a secret-looking name are named by that name.
      expect.objectContaining({
        path: 'secrets',
        message: expect.stringContaining('use at least 32 random bytes'),
      }),
    ]);
  });

  it('reloads a file-backed configuration explicitly', async () => {
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: { AUTH_SECRET: 'test-auth-secret-at-least-32-characters' },
    });

    const result = await runtime.config.reload();

    expect(result.changedNamespaces).toEqual([]);
  });
  it('lets the environment select the jobs configuration Scheduler runs on', async () => {
    const defaults = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
    });
    expect(defaults.config.get('scheduler')).toEqual({
      retentionDays: 90,
      maxOccurrencesPerSchedule: 1000,
      autoPrune: true,
    });

    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: { SCHEDULER_JOBS: 'redis', SCHEDULER_RETENTION_DAYS: '42' },
    });

    expect(runtime.config.get('scheduler.retentionDays')).toBe(42);
    expect(runtime.config.get('scheduler.jobs')).toBe('redis');
  });

  it('scopes the session cookie to the application base path', async () => {
    const defaults = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
    });
    expect(defaults.config.get('session.cookie.path')).toBe('/main');

    // Two applications on one origin keep separate session cookies.
    const mounted = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: { APP_BASE_PATH: '/crm/' },
    });
    expect(mounted.config.get('session.cookie.path')).toBe('/crm');
    expect(mounted.config.get('session.cookie.name')).toBe(
      'nocobase_session_%2Fcrm',
    );
  });

  it('loads only explicit env overrides and stages their removal for restart', async () => {
    const runtime = await resolveStandaloneAppRuntime(appRuntime, {
      rootDir: templateRootDir,
      configPath,
      env: {
        APP_SERVER_PORT: '14001',
        APP_SERVER_START_LOG: 'false',
        REDIS_HOST: 'ignored',
        NODE_ENV: 'production',
      },
    });
    expect(runtime.config.get('server.port')).toBe(14001);
    expect(runtime.config.get('server.startLog')).toBe(false);
    expect(runtime.config.get('queue.redis')).toBeUndefined();
    expect(runtime.config.get('queue.backends.memory.adapter')).toBe(
      'inMemory',
    );
    expect(runtime.config.get('session.stores.redis.host')).toBe('127.0.0.1');
    expect(runtime.config.get('logging.console.pretty')).toBe(false);
    expect(runtime.config.get('session.cookie.secure')).toBe(true);
    delete runtime.env.APP_SERVER_PORT;
    delete runtime.env.APP_SERVER_START_LOG;
    await runtime.config.reload();
    expect(runtime.config.get('server.port')).toBe(14001);
    expect(runtime.config.get('server.startLog')).toBe(false);
    expect(runtime.config.desired()).toMatchObject({
      server: { port: 13000, startLog: true },
    });
    expect(runtime.config.status().pendingRestart).toEqual([
      'server.port',
      'server.startLog',
    ]);
  });
});
