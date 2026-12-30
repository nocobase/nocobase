import {
  AppConfig,
  AppConfigRevisionConflictError,
  defineAppConfig,
  type AppConfigAccessor,
  envString,
} from '@nocobase/app-server/config';
import {
  defineMailersConfig,
  mailerEnvironment,
} from '@nocobase/app-server/mailers';
import { ApiError } from '@nocobase/app-server/router';
import type { Context } from 'hono';
import { describe, expect, it } from 'vitest';

import type { NotificationSettingsGroup } from '@nocobase/notification';
import serverText from '../server/locales/en-US.js';
import {
  channelConfigViews,
  createNotificationChannel,
  deleteNotificationChannel,
  fieldView,
  NOTIFICATION_RUNTIME_SETTINGS,
  readRuntimeSettings,
  settingsConfiguration,
  toNotificationSettingsError,
  unattachedEntries,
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

/** A channel type whose settings live in a mailer, as the email channel's do. */
const sender: SettingsChannelType = {
  type: 'sender',
  fields: [
    {
      key: 'provider',
      label: 'Sending service',
      input: 'select',
      required: true,
      options: [{ value: 'smtp', label: 'SMTP' }],
    },
    { key: 'host', label: 'Host', input: 'text', required: true },
    { key: 'port', label: 'Port', input: 'number', required: true },
    { key: 'secure', label: 'TLS', input: 'switch' },
    { key: 'auth.user', label: 'Username', input: 'text' },
    { key: 'auth.pass', label: 'Password', input: 'secret' },
    { key: 'from', label: 'Sender', input: 'text' },
    { key: 'default', label: 'Default sender', input: 'switch' },
  ],
  settingsEntry: {
    section: 'mailers',
    reference: 'mailer',
    defaultKey: 'default',
    defaultField: 'default',
    usedBy: (config, name, isDefault) => {
      const mailer = config.get<string>('auth.passwordReset.mailer');
      return mailer === name || (mailer === undefined && isDefault)
        ? ['Password reset']
        : [];
    },
  },
};

const push: NotificationSettingsGroup = {
  key: 'push',
  title: 'Browser push',
  fields: [
    { key: 'push.privateKey', label: 'Key', input: 'secret' },
    { key: 'push.contact', label: 'Contact', input: 'text' },
  ],
};

function memoryStore() {
  let snapshot: {
    revision: string;
    entries: Record<string, unknown>;
  } = { revision: '0', entries: {} };
  return {
    stored: () => snapshot.entries,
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
  };
}

/** The configuration as an application declares it, with config.yml's channels and a store kept in memory. */
async function configuration({
  store = true,
  memory = memoryStore(),
  env = {},
  deployed = {},
}: {
  readonly store?: boolean;
  readonly memory?: ReturnType<typeof memoryStore>;
  readonly env?: Readonly<Record<string, string>>;
  /** More of config.yml, such as mailers or password reset. */
  readonly deployed?: Readonly<Record<string, unknown>>;
} = {}) {
  const config = new AppConfig().load({
    name: 'configuration-file',
    read: async () => ({
      kind: 'map',
      value: {
        notification: {
          channels: { deployed: { type: 'webhook', url: 'https://a.test' } },
        },
        ...deployed,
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
              fields: {
                webhook: ['enabled', 'url', 'token'],
                sender: ['enabled', 'mailer'],
                smtp: ['host', 'port', 'secure', 'auth'],
              },
            },
          },
          dynamicEntries: { 'channels.*': { keyPattern: '^[a-z]+$' } },
          writable: [
            'channels.*.type',
            'channels.*.enabled',
            'channels.*.url',
            'channels.*.token',
            'channels.*.mailer',
            'channels.*.host',
            'channels.*.auth.pass',
            'logs.retentionDays',
            'logs.pruneBatchSize',
            'retry.maxAttempts',
            'retry.intervalMs',
            'rateLimits.channelTest.max',
            'rateLimits.channelTest.windowMs',
          ],
          secret: ['channels.*.token', 'channels.*.auth.pass'],
          apply: 'restart',
        }).rules!,
      ],
      [
        'mailers',
        defineMailersConfig({
          defaults: {},
          env: mailerEnvironment('shared', 'MAILERS_SHARED'),
        }).rules!,
      ],
      [
        'auth',
        defineAppConfig({
          defaults: {},
          fields: { 'passwordReset.mailer': { type: 'string' } },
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
  if (store) await config.attachStore(memory as never);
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
    stored: memory.stored,
    view: (name: string) => channelConfigViews(config, types, true).get(name),
  };
}

it('offers the entries of another section as a field’s options, only those of the type it asks for', async () => {
  const { config } = await configuration({
    deployed: {
      auth: {
        authenticators: {
          default: 'staff',
          staff: { type: 'feishu', appId: 'a' },
          partners: { type: 'feishu', appId: 'b' },
          okta: { type: 'oidc', clientId: 'c' },
        },
      },
    },
  });
  const field = {
    key: 'authenticator',
    label: 'Authenticator',
    input: 'select',
    optionsFrom: 'auth.authenticators',
  } as const;
  const names = (extra: object) =>
    fieldView(context, config, { ...field, ...extra }).options?.map(
      ({ value }) => value,
    );
  expect(names({})).toEqual(['staff', 'partners', 'okta']);
  expect(names({ optionsWhere: { field: 'type', equals: 'feishu' } })).toEqual([
    'staff',
    'partners',
  ]);
  expect(names({ optionsWhere: { field: 'type', equals: 'wecom' } })).toEqual(
    [],
  );
});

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

  it('requires a replacement password for an inline SMTP channel too', async () => {
    const { config, stored } = await configuration({
      deployed: {
        notification: {
          channels: {
            inline: {
              type: 'smtp',
              host: 'original.test',
              port: 587,
              auth: { user: 'ops', pass: 'original' },
            },
          },
        },
      },
    });
    const change = (values: Record<string, string>) =>
      updateNotificationChannel(
        context,
        config,
        [{ type: 'smtp', fields: sender.fields, legacy: true }],
        'inline',
        { revision: '0', values },
        'admin',
      );
    await expect(change({ host: 'new.test' })).rejects.toMatchObject({
      reason: 'NOTIFICATION_SETTING_REQUIRED',
    });
    await expect(
      change({ host: 'new.test', 'auth.pass': '[redacted]' }),
    ).rejects.toMatchObject({
      reason: 'NOTIFICATION_SETTING_REQUIRED',
    });
    expect(stored()).toEqual({});
    expect(config.get('notification.channels.inline.host')).toBe(
      'original.test',
    );
    expect(config.get('notification.channels.inline.auth.pass')).toBe(
      'original',
    );
    await change({ host: 'new.test', 'auth.pass': 'replacement' });
    expect(stored()).toMatchObject({
      'notification.channels.inline.host': 'new.test',
      'notification.channels.inline.auth.pass': 'replacement',
    });
  });

  it('rejects an edit based on a newer store revision until the instance has loaded the password', async () => {
    const memory = memoryStore();
    const deployed = {
      notification: { channels: { ops: { type: 'sender', mailer: 'shared' } } },
      mailers: {
        shared: { provider: 'smtp', host: 'original.test', port: 587 },
      },
    };
    const first = await configuration({ deployed, memory });
    const second = await configuration({ deployed, memory });
    const edit = (config: AppConfig, values: Record<string, string>) =>
      updateNotificationChannel(
        context,
        config,
        [sender],
        'ops',
        {
          revision: first.config.revisions!().store,
          values,
        },
        'admin',
      );
    await edit(first.config, { 'auth.user': 'ops', 'auth.pass': 'first' });
    expect(second.config.revisions!().store).toBe('0');
    expect(first.config.revisions!().store).toBe('1');
    const before = second.stored();
    const conflict = await edit(second.config, { host: 'new.test' }).catch(
      (error: unknown) =>
        toNotificationSettingsError(second.config, error, context),
    );
    expect(conflict).toMatchObject({
      status: 'ABORTED',
      reason: 'CONFIG_REVISION_CONFLICT',
    });
    expect(second.stored()).toEqual(before);
    await second.config.reload();
    expect(second.config.get('mailers.shared.host')).toBe('original.test');
    expect(second.config.get('mailers.shared.auth.pass')).toBe('first');
    await expect(
      edit(second.config, { host: 'new.test' }),
    ).rejects.toMatchObject({ reason: 'NOTIFICATION_SETTING_REQUIRED' });
    await edit(second.config, { host: 'new.test', 'auth.pass': 'replacement' });
    expect(second.stored()).toMatchObject({
      'mailers.shared.host': 'new.test',
      'mailers.shared.auth.pass': 'replacement',
    });
  });

  it('refuses a destination change when a failed reload reports the new revision but retains old values', async () => {
    const memory = memoryStore();
    const { config, stored } = await configuration({
      memory,
      deployed: {
        mailers: {
          shared: { provider: 'smtp', host: 'original.test', port: 587 },
        },
      },
    });
    const snapshot = await memory.write(
      [
        { op: 'set', path: 'mailers.shared.auth.user', value: 'ops' },
        { op: 'set', path: 'mailers.shared.auth.pass', value: 'first' },
        { op: 'set', path: 'mailers.shared.port', value: -1 },
      ],
      { expectedRevision: '0' },
    );
    await expect(config.reload()).rejects.toMatchObject({
      code: 'CONFIG_INVALID',
    });
    expect(config.revisions!().store).toBe(snapshot.revision);
    expect(config.get('mailers.shared.auth.pass')).toBeUndefined();
    const edit = (values: Record<string, string | number | boolean>) =>
      updateNotificationChannel(
        context,
        config,
        [sender],
        'shared',
        { revision: config.revisions!().store, values },
        'admin',
      ).catch((error: unknown) =>
        toNotificationSettingsError(config, error, context),
      );
    for (const change of [
      { host: 'new.test' },
      { port: 465 },
      { secure: true },
    ]) {
      expect(
        await edit({ ...change, 'auth.pass': 'replacement' }),
      ).toMatchObject({
        status: 'FAILED_PRECONDITION',
        reason: 'NOTIFICATION_SMTP_CONFIG_LOAD_FAILED',
        message: expect.stringContaining('Check the server logs'),
      });
    }
    expect(stored()).toEqual(snapshot.entries);

    await memory.write(
      [{ op: 'set', path: 'mailers.shared.port', value: 587 }],
      { expectedRevision: snapshot.revision },
    );
    await config.reload();
    expect(await edit({ host: 'new.test' })).toMatchObject({
      reason: 'NOTIFICATION_SETTING_REQUIRED',
    });
    expect(stored()['mailers.shared.auth.pass']).toBe('first');
    await edit({ host: 'new.test', 'auth.pass': 'replacement' });
    expect(stored()).toMatchObject({
      'mailers.shared.host': 'new.test',
      'mailers.shared.auth.pass': 'replacement',
    });
  });

  it('refuses a new server when the environment would override the replacement password', async () => {
    const { config, stored } = await configuration({
      env: { MAILERS_SHARED_PASSWORD: 'fixed' },
      deployed: {
        mailers: {
          shared: {
            provider: 'smtp',
            host: 'original.test',
            port: 587,
            auth: { user: 'ops' },
          },
        },
      },
    });
    await expect(
      updateNotificationChannel(
        context,
        config,
        [sender],
        'shared',
        {
          revision: '0',
          values: { host: 'new.test', 'auth.pass': 'replacement' },
        },
        'admin',
      ),
    ).rejects.toMatchObject({ reason: 'NOTIFICATION_SETTING_INVALID' });
    expect(stored()).toEqual({});
  });

  it('saves a channel and its mailer in one update, and keeps a mailer something else still uses', async () => {
    const { config, stored } = await configuration({
      deployed: {
        mailers: {
          shared: { provider: 'smtp', host: 'smtp.deploy.test', port: 25 },
        },
      },
    });
    const all = [...types, sender];
    const view = (name: string) =>
      channelConfigViews(config, all, true).get(name);
    const create = (name: string, values: Record<string, unknown> = {}) =>
      createNotificationChannel(
        context,
        config,
        all,
        {
          name,
          type: 'sender',
          values: {
            provider: 'smtp',
            host: `smtp.${name}.test`,
            port: 587,
            'auth.user': name,
            'auth.pass': 'private-password',
            from: `${name}@example.test`,
            ...values,
          } as never,
        },
        'admin',
      );

    // A mailer config.yml defines that no channel uses is listed read only, with where it comes from.
    expect(unattachedEntries(config, all)).toEqual([
      expect.objectContaining({
        name: 'shared',
        view: expect.objectContaining({
          editable: false,
          deletable: false,
          entryOnly: true,
          source: 'config',
          values: expect.objectContaining({ host: 'smtp.deploy.test' }),
        }),
      }),
    ]);
    await expect(create('shared')).rejects.toMatchObject({
      reason: 'NOTIFICATION_CHANNEL_ENTRY_TAKEN',
      fieldViolations: [{ field: 'name' }],
    });

    // The first mailer added becomes the default, saved with its channel in a single revision.
    await create('ops');
    expect(config.revisions!().store).toBe('1');
    expect(stored()).toEqual({
      'notification.channels.ops.type': 'sender',
      'notification.channels.ops.mailer': 'ops',
      'mailers.ops.provider': 'smtp',
      'mailers.ops.host': 'smtp.ops.test',
      'mailers.ops.port': 587,
      'mailers.ops.auth.user': 'ops',
      'mailers.ops.auth.pass': 'private-password',
      'mailers.ops.from': 'ops@example.test',
      'mailers.default': 'ops',
    });
    expect(view('ops')).toMatchObject({
      entry: 'ops',
      isDefault: true,
      // Password reset uses the default mailer.
      usedBy: ['Password reset'],
      values: { provider: 'smtp', host: 'smtp.ops.test', default: true },
      secrets: { 'auth.pass': true },
      readonlyFields: expect.arrayContaining(['default']),
      editable: true,
      source: 'store',
    });
    expect(JSON.stringify(view('ops'))).not.toContain('private-password');
    expect(unattachedEntries(config, all).map(({ name }) => name)).toEqual([
      'shared',
    ]);

    // A second mailer is not the default until it is made one; editing changes its mailer in the same update.
    await create('backup');
    expect(stored()['mailers.default']).toBe('ops');
    const revision = config.revisions!().store;
    for (const values of [
      { host: 'smtp.changed.test' },
      { host: 'smtp.changed.test', 'auth.pass': '[redacted]' },
      { host: 'smtp.changed.test', 'auth.pass': '  [redacted] ' },
      { port: 465, 'auth.pass': '' },
      { secure: true, 'auth.pass': '   ' },
      { host: null, 'auth.pass': null },
    ]) {
      await expect(
        updateNotificationChannel(
          context,
          config,
          all,
          'backup',
          { revision, values },
          'admin',
        ),
      ).rejects.toMatchObject({ reason: 'NOTIFICATION_SETTING_REQUIRED' });
    }
    expect(config.revisions!().store).toBe(revision);
    expect(stored()).toMatchObject({
      'mailers.backup.host': 'smtp.backup.test',
      'mailers.backup.auth.pass': 'private-password',
    });
    await updateNotificationChannel(
      context,
      config,
      all,
      'backup',
      {
        revision,
        values: { host: 'smtp.backup.test', from: 'sender@example.test' },
      },
      'admin',
    );
    expect(stored()['mailers.backup.auth.pass']).toBe('private-password');
    await updateNotificationChannel(
      context,
      config,
      all,
      'backup',
      {
        revision: config.revisions!().store,
        values: {
          host: 'smtp.changed.test',
          'auth.pass': 'replacement',
          default: true,
        },
      },
      'admin',
    );
    expect(stored()).toMatchObject({
      'mailers.backup.host': 'smtp.changed.test',
      'mailers.backup.auth.pass': 'replacement',
      'mailers.default': 'backup',
    });
    expect(view('ops')).toMatchObject({ isDefault: false, usedBy: [] });
    expect(view('backup')).toMatchObject({
      isDefault: true,
      usedBy: ['Password reset'],
    });

    // Password reset still uses it: the channel and its mailer stay, and the refusal names who uses it.
    await expect(
      deleteNotificationChannel(context, config, 'backup', 'admin', all),
    ).rejects.toMatchObject({
      reason: 'NOTIFICATION_CHANNEL_ENTRY_IN_USE',
      metadata: { entry: 'backup', users: 'Password reset' },
    });
    expect(stored()['notification.channels.backup.type']).toBe('sender');

    // Nothing else uses this one: the channel and its mailer go together.
    await deleteNotificationChannel(context, config, 'ops', 'admin', all);
    expect(Object.keys(stored()).filter((key) => key.includes('ops'))).toEqual(
      [],
    );
    expect(stored()['mailers.default']).toBe('backup');
  });

  it('keeps a stored mailer editable and its settings loaded when its password is its own name', async () => {
    // Listed configuration items hide any value equal to a secret, so `mailer: test` read as `[redacted]`: the
    // channel lost its mailer, showed nothing, and read as defined by the application's code.
    const { config } = await configuration();
    const all = [...types, sender];
    const view = (name: string) =>
      channelConfigViews(config, all, true).get(name);
    const create = (name: string, pass: string) =>
      createNotificationChannel(
        context,
        config,
        all,
        {
          name,
          type: 'sender',
          values: {
            provider: 'smtp',
            host: `smtp.${name}.test`,
            port: 2626,
            'auth.user': 'PiEgg',
            'auth.pass': pass,
            from: `${name}@example.test`,
          } as never,
        },
        'admin',
      );
    await create('test', 'test');
    await create('other', 'another-password');
    await updateNotificationChannel(
      context,
      config,
      all,
      'other',
      { revision: config.revisions!().store, values: { default: true } },
      'admin',
    );
    expect(view('test')).toMatchObject({
      entry: 'test',
      isDefault: false,
      usedBy: [],
      editable: true,
      source: 'store',
      values: {
        provider: 'smtp',
        host: 'smtp.test.test',
        from: 'test@example.test',
        default: false,
      },
      secrets: { 'auth.pass': true },
    });
    expect(view('other')).toMatchObject({ entry: 'other', isDefault: true });
    expect(JSON.stringify(view('test'))).not.toContain('another-password');

    // A reference to no mailer that equals a secret stays hidden: it reads as unknown, not as the default.
    await create('ghost', 'ghost-password');
    await config.update!(
      [
        {
          op: 'set',
          path: 'notification.channels.ghost.mailer',
          value: 'another-password',
        },
      ],
      { expectedRevision: config.revisions!().store },
    );
    const ghost = view('ghost');
    expect(ghost).toBeDefined();
    expect(ghost?.entry).toBeUndefined();
    expect(ghost?.isDefault).toBeUndefined();
    expect(JSON.stringify(ghost)).not.toContain('another-password');
  });

  it('saves over a config.yml mailer as a channel of its own, keeps environment fields and restores config.yml', async () => {
    const { config, stored } = await configuration({
      env: { MAILERS_SHARED_FROM: 'Env <env@example.test>' },
      deployed: {
        mailers: {
          shared: { provider: 'smtp', host: 'smtp.deploy.test', port: 25 },
        },
      },
    });
    const all = [...types, sender];
    const row = () =>
      unattachedEntries(config, all, true).find(({ name }) => name === 'shared')
        ?.view;
    // Editable here, the field an environment variable sets excepted; config.yml would bring it back, so no delete.
    expect(row()).toMatchObject({
      editable: true,
      deletable: false,
      entryOnly: true,
      source: 'environment',
      environment: { from: 'MAILERS_SHARED_FROM' },
      readonlyFields: expect.arrayContaining(['from']),
    });
    expect(row()?.overridden).toBeUndefined();

    // Saving it adds its channel and overrides config.yml in one update, used at once.
    await updateNotificationChannel(
      context,
      config,
      all,
      'shared',
      { revision: '0', values: { host: 'smtp.override.test' } },
      'admin',
    );
    expect(stored()).toEqual({
      'mailers.shared.host': 'smtp.override.test',
      'notification.channels.shared.type': 'sender',
      'notification.channels.shared.mailer': 'shared',
    });
    expect(config.get('mailers.shared.host')).toBe('smtp.override.test');
    expect(row()).toBeUndefined();
    expect(channelConfigViews(config, all, true).get('shared')).toMatchObject({
      entry: 'shared',
      editable: true,
      deletable: false,
      overridden: true,
      values: { host: 'smtp.override.test', from: 'Env <env@example.test>' },
      readonlyFields: expect.arrayContaining(['from']),
    });

    // Restoring removes what was saved over config.yml; the channel stays.
    await updateNotificationChannel(
      context,
      config,
      all,
      'shared',
      { revision: config.revisions!().store, restore: true },
      'admin',
    );
    expect(stored()).toEqual({
      'notification.channels.shared.type': 'sender',
      'notification.channels.shared.mailer': 'shared',
    });
    expect(config.get('mailers.shared.host')).toBe('smtp.deploy.test');
    expect(
      channelConfigViews(config, all, true).get('shared')?.overridden,
    ).toBeUndefined();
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
          'notification.logs.retentionDays': 0,
          'notification.logs.pruneBatchSize': 25,
          'notification.retry.maxAttempts': 3,
          'notification.retry.intervalMs': 30_000,
          'notification.rateLimits.channelTest': { max: 5, windowMs: 120_000 },
          'push.privateKey': 'generated-key',
        },
      },
      'admin',
    );
    expect(stored()).toMatchObject({
      'notification.logs.retentionDays': 0,
      'notification.logs.pruneBatchSize': 25,
      'notification.retry.maxAttempts': 3,
      'notification.retry.intervalMs': 30_000,
      'notification.rateLimits.channelTest.max': 5,
      'notification.rateLimits.channelTest.windowMs': 120_000,
      'push.privateKey': 'generated-key',
    });
    const after = read();
    expect(after.get('notification.logs.retentionDays')).toMatchObject({
      value: 0,
    });
    expect(after.get('notification.logs.pruneBatchSize')).toMatchObject({
      value: 25,
    });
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

it('has a translation for every text of the runtime settings', () => {
  const texts = NOTIFICATION_RUNTIME_SETTINGS.flatMap((group) => [
    group.title,
    ...group.fields.flatMap(({ label, description, unit }) => [
      label,
      description,
      unit,
    ]),
  ]);
  for (const text of texts) {
    if (!text || typeof text === 'string') continue;
    const translated = text.key
      .split('.')
      .reduce<unknown>(
        (value, key) => (value as Record<string, unknown> | undefined)?.[key],
        serverText,
      );
    expect([text.key, translated]).toEqual([text.key, text.defaultValue]);
  }
});
