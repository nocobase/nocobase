import {
  AppConfig,
  AppConfigRevisionConflictError,
  defineAppConfig,
  type AppConfigAccessor,
  envString,
} from '@nocobase/app-server/config';
import { ApiError } from '@nocobase/app-server/router';
import type { Context } from 'hono';
import { describe, expect, it } from 'vitest';

import type { NotificationSettingsGroup } from '../server/channel-type.js';
import {
  channelConfigViews,
  createNotificationChannel,
  deleteNotificationChannel,
  NOTIFICATION_RUNTIME_SETTINGS,
  readRuntimeSettings,
  settingsConfiguration,
  toNotificationSettingsError,
  updateNotificationChannel,
  updateRuntimeSettings,
  type SettingsChannelType,
} from '../server/settings-configuration.js';

/** A request without the i18n middleware: texts and errors are in English. */
const context = { get: () => undefined } as unknown as Context;

const types: readonly SettingsChannelType[] = [
  {
    type: 'webhook',
    fields: [
      { key: 'url', label: 'URL', input: 'text', required: true },
      { key: 'token', label: 'Token', input: 'secret', required: true },
    ],
  },
];

const push: NotificationSettingsGroup = {
  key: 'push',
  title: 'Browser push',
  fields: [
    { key: 'push.privateKey', label: 'Key', input: 'secret' },
    { key: 'push.contact', label: 'Contact', input: 'text' },
  ],
};

/** The configuration as an application declares it, with config.yml's channels and a store kept in memory. */
async function configuration({
  store = true,
  env = {},
}: {
  readonly store?: boolean;
  readonly env?: Readonly<Record<string, string>>;
} = {}) {
  const config = new AppConfig().load({
    name: 'configuration-file',
    read: async () => ({
      kind: 'map',
      value: {
        notification: {
          channels: { deployed: { type: 'webhook', url: 'https://a.test' } },
        },
      },
    }),
  });
  await config.loadAll();
  config.defineSections(
    new Map([
      [
        'notification',
        defineAppConfig({
          defaults: {},
          variants: {
            'channels.*': {
              by: 'type',
              fields: { webhook: ['enabled', 'url', 'token'] },
            },
          },
          dynamicEntries: { 'channels.*': { keyPattern: '^[a-z]+$' } },
          writable: [
            'channels.*.type',
            'channels.*.enabled',
            'channels.*.url',
            'channels.*.token',
            'retry.maxAttempts',
            'retry.intervalMs',
            'rateLimits.channelTest.max',
            'rateLimits.channelTest.windowMs',
          ],
          secret: ['channels.*.token'],
          apply: 'restart',
        }).rules!,
      ],
      [
        'push',
        defineAppConfig({
          defaults: { contact: 'mailto:admin@example.com' },
          writable: ['privateKey', 'contact'],
          env: {
            WEB_PUSH_CONTACT: envString('contact', { required: false }),
          },
          secret: ['privateKey'],
        }).rules!,
      ],
    ]),
  );
  await config.loadSectionEnvironment(env);
  let snapshot: {
    revision: string;
    entries: Record<string, unknown>;
  } = { revision: '0', entries: {} };
  if (store)
    await config.attachStore({
      name: 'memory',
      shared: false,
      supportsSecrets: true,
      read: async () => snapshot,
      write: async (
        changes: readonly {
          readonly op: 'set' | 'unset';
          readonly path: string;
          readonly value?: unknown;
        }[],
        { expectedRevision }: { readonly expectedRevision: string },
      ) => {
        if (expectedRevision !== snapshot.revision)
          throw new AppConfigRevisionConflictError(snapshot.revision);
        const entries = { ...snapshot.entries };
        for (const change of changes)
          if (change.op === 'set') entries[change.path] = change.value;
          else delete entries[change.path];
        snapshot = { revision: String(Number(snapshot.revision) + 1), entries };
        return snapshot;
      },
    } as never);
  config.toApiError = async (error) =>
    error instanceof AppConfigRevisionConflictError
      ? new ApiError({
          status: 'ABORTED',
          reason: 'CONFIG_REVISION_CONFLICT',
          domain: 'config',
          message: error.message,
        })
      : undefined;
  return {
    config,
    stored: () => snapshot.entries,
    view: (name: string) => channelConfigViews(config, types, true).get(name),
  };
}

describe('notification settings saved at runtime', () => {
  it('adds, changes and deletes a channel without ever answering its secret', async () => {
    const { config, stored, view } = await configuration();
    expect(settingsConfiguration(config, true)).toEqual({
      revision: '0',
      storeEnabled: true,
      canConfigure: true,
      channelsWritable: true,
    });

    await expect(
      createNotificationChannel(
        context,
        config,
        types,
        { name: 'ops', type: 'webhook', values: { url: 'https://b.test' } },
        'admin',
      ),
    ).rejects.toMatchObject({
      reason: 'NOTIFICATION_SETTING_REQUIRED',
      fieldViolations: [{ field: 'token' }],
    });
    await expect(
      createNotificationChannel(
        context,
        config,
        types,
        {
          name: 'deployed',
          type: 'webhook',
          values: { url: 'https://b.test', token: 'x' },
        },
        'admin',
      ),
    ).rejects.toMatchObject({ reason: 'NOTIFICATION_CHANNEL_NAME_TAKEN' });

    const created = await createNotificationChannel(
      context,
      config,
      types,
      {
        name: 'ops',
        type: 'webhook',
        values: { url: 'https://b.test', token: 'private-token' },
      },
      'admin',
    );
    expect(created.takesEffect).toBe('restart');
    expect(stored()).toEqual({
      'notification.channels.ops.type': 'webhook',
      'notification.channels.ops.url': 'https://b.test',
      'notification.channels.ops.token': 'private-token',
    });
    const added = view('ops');
    expect(added).toMatchObject({
      values: { url: 'https://b.test' },
      secrets: { token: true },
      editable: true,
      deletable: true,
      source: 'store',
      pendingRestart: true,
    });
    expect(JSON.stringify(added)).not.toContain('private-token');

    // A secret left out keeps its value; a save over an older revision is a conflict.
    await updateNotificationChannel(
      context,
      config,
      types,
      'ops',
      { revision: '1', values: { url: 'https://c.test' } },
      'admin',
    );
    expect(view('ops')).toMatchObject({
      values: { url: 'https://c.test' },
      secrets: { token: true },
    });
    const conflict = await updateNotificationChannel(
      context,
      config,
      types,
      'ops',
      { revision: '1', enabled: false },
      'admin',
    ).catch((error: unknown) =>
      toNotificationSettingsError(config, error, context),
    );
    expect(conflict).toMatchObject({
      status: 'ABORTED',
      reason: 'CONFIG_REVISION_CONFLICT',
    });

    // A channel from config.yml would come back, so only one added here is deleted.
    expect(view('deployed')).toMatchObject({
      source: 'config',
      deletable: false,
    });
    await expect(
      deleteNotificationChannel(context, config, 'deployed', 'admin'),
    ).rejects.toMatchObject({ reason: 'NOTIFICATION_CHANNEL_NOT_DELETABLE' });
    await deleteNotificationChannel(context, config, 'ops', 'admin');
    expect(Object.keys(stored())).toEqual([]);
  });

  it('reads and saves runtime settings, scaled as shown and refused where the environment sets them', async () => {
    const { config, stored } = await configuration({
      env: { WEB_PUSH_CONTACT: 'mailto:ops@example.org' },
    });
    const groups = [...NOTIFICATION_RUNTIME_SETTINGS, push];
    const read = () =>
      new Map(
        readRuntimeSettings(context, config, groups, true)
          .groups.flatMap((group) => group.settings)
          .map((setting) => [setting.key, setting]),
      );
    const before = read();
    expect(before.get('notification.retry.maxAttempts')).toMatchObject({
      value: 1,
      source: 'default',
      editable: true,
    });
    expect(before.get('notification.rateLimits.channelTest')).toMatchObject({
      value: { max: 10, windowMs: 60_000 },
      editable: true,
    });
    // Only the limits the deployment declares writable can be saved.
    expect(before.get('notification.rateLimits.kindPreview')).toMatchObject({
      editable: false,
    });
    // The page only shows the job queue: none named means the default.
    expect(before.get('notification.jobs')).toMatchObject({
      input: 'readonly',
      value: null,
      editable: false,
    });
    expect(before.get('push.privateKey')).toMatchObject({ value: false });
    expect(before.get('push.contact')).toMatchObject({
      value: 'mailto:ops@example.org',
      source: 'environment',
      variable: 'WEB_PUSH_CONTACT',
      editable: false,
    });

    await updateRuntimeSettings(
      context,
      config,
      groups,
      {
        revision: '0',
        values: {
          'notification.retry.maxAttempts': 3,
          'notification.retry.intervalMs': 30_000,
          'notification.rateLimits.channelTest': { max: 5, windowMs: 120_000 },
          'push.privateKey': 'generated-key',
        },
      },
      'admin',
    );
    expect(stored()).toMatchObject({
      'notification.retry.maxAttempts': 3,
      'notification.retry.intervalMs': 30_000,
      'notification.rateLimits.channelTest.max': 5,
      'notification.rateLimits.channelTest.windowMs': 120_000,
      'push.privateKey': 'generated-key',
    });
    const after = read();
    expect(after.get('notification.retry.intervalMs')).toMatchObject({
      value: 30_000,
    });
    expect(after.get('push.privateKey')).toMatchObject({ value: true });
    expect(JSON.stringify([...after.values()])).not.toContain('generated-key');

    await expect(
      updateRuntimeSettings(
        context,
        config,
        groups,
        { revision: '1', values: { 'notification.retry.maxAttempts': 99 } },
        'admin',
      ),
    ).rejects.toMatchObject({
      reason: 'NOTIFICATION_SETTING_INVALID',
      fieldViolations: [{ field: 'notification.retry.maxAttempts' }],
    });
    await expect(
      updateRuntimeSettings(
        context,
        config,
        groups,
        { revision: '1', values: { 'notification.jobs': 'memory' } },
        'admin',
      ),
    ).rejects.toMatchObject({
      reason: 'NOTIFICATION_SETTING_INVALID',
      fieldViolations: [{ field: 'notification.jobs' }],
    });
  });

  it('names the job queue the deployment chose', () => {
    const jobs = (values: Readonly<Record<string, string>>) =>
      readRuntimeSettings(
        context,
        { get: (path: string) => values[path] } as unknown as AppConfigAccessor,
        NOTIFICATION_RUNTIME_SETTINGS,
        true,
      )
        .groups.flatMap((group) => group.settings)
        .find((setting) => setting.key === 'notification.jobs')?.value;
    expect(jobs({})).toBeNull();
    expect(jobs({ 'jobs.default': 'redis' })).toBe('redis');
    expect(
      jobs({ 'jobs.default': 'redis', 'notification.jobs': 'deliveries' }),
    ).toBe('deliveries');
  });

  it('shows everything read only while the application has no store', async () => {
    const { config, view } = await configuration({ store: false });
    expect(settingsConfiguration(config, true)).toMatchObject({
      storeEnabled: false,
    });
    expect(view('deployed')).toMatchObject({
      editable: false,
      readonlyReason: 'storeDisabled',
    });
    const settings = readRuntimeSettings(
      context,
      config,
      NOTIFICATION_RUNTIME_SETTINGS,
      true,
    );
    expect(
      settings.groups.flatMap((group) =>
        group.settings.filter((setting) => setting.editable),
      ),
    ).toEqual([]);
  });
});
