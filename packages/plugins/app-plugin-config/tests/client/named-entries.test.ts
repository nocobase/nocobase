import type {
  ConfigItemView,
  ConfigNamedEntryGroupView,
} from '@nocobase/app-client/config';
import type { ComponentType } from 'react';
import { expect, it } from 'vitest';

import { registerBuiltinForms } from '../../client/lib/builtin.js';
import { createConfigFormRegistry } from '../../client/lib/registry.js';
import {
  buildEntryValue,
  formFields,
  initialValues,
  nameError,
  placeErrors,
} from '../../client/pages/config/entry-form.js';
import {
  buildCategories,
  buildEntries,
  entryFieldRegistration,
  optionsOf,
} from '../../client/pages/config/model.js';

function leaf(
  path: string,
  value: unknown,
  overrides: Partial<ConfigItemView> = {},
): ConfigItemView {
  return {
    path,
    type: typeof value === 'number' ? 'number' : 'string',
    value,
    source: 'store',
    editable: true,
    apply: 'restart',
    secret: false,
    status: 'customized',
    actions: ['set', 'reset'],
    ...overrides,
  };
}

const MAILERS: ConfigNamedEntryGroupView = {
  path: 'mailers',
  section: 'mailers',
  keyPattern: '^[A-Za-z][A-Za-z0-9_-]*$',
  reserved: ['default'],
  protected: [],
  discriminator: 'provider',
  writable: true,
  apply: 'restart',
  variants: {
    smtp: {
      hasSecret: true,
      fields: [
        { path: 'host', type: 'string', required: true },
        { path: 'port', type: 'number', required: true },
        { path: 'auth.user', type: 'string' },
        { path: 'auth.pass', type: 'string', secret: true },
      ],
    },
    resend: {
      hasSecret: true,
      fields: [
        { path: 'apiKey', type: 'string', required: true, secret: true },
      ],
    },
  },
};

const PRIMARY = [
  leaf('mailers.default', 'primary', { source: 'deployment' }),
  leaf('mailers.primary.provider', 'smtp', {
    source: 'deployment',
    baseValue: 'smtp',
    baseSource: { source: 'deployment', sourceName: 'config.yml' },
  }),
  leaf('mailers.primary.host', 'old.example.com', {
    pendingValue: 'smtp.example.com',
    status: 'pendingRestart',
    baseValue: 'old.example.com',
    baseSource: { source: 'deployment', sourceName: 'config.yml' },
  }),
  leaf('mailers.primary.port', 465),
  // Saved and waiting for a restart: kept like a running secret.
  leaf('mailers.primary.auth.pass', null, {
    secret: true,
    pendingValue: '[redacted]',
    status: 'pendingRestart',
  }),
  // Accepted under `auth` though the form has no input for it: an edit keeps it.
  leaf('mailers.primary.auth.method', 'LOGIN'),
  // Not a field of the smtp variant: the server refuses it, so an edit leaves it out.
  leaf('mailers.primary.tls.ciphers', 'HIGH'),
];

it('gathers an entry from its leaves as it will be after a restart, leaving reserved names out', () => {
  const [primary, ...rest] = buildEntries(MAILERS, PRIMARY);
  expect(rest).toEqual([]);
  expect(primary).toMatchObject({
    name: 'primary',
    path: 'mailers.primary',
    variant: 'smtp',
    values: {
      provider: 'smtp',
      host: 'smtp.example.com',
      port: 465,
      'auth.pass': '[redacted]',
      'auth.method': 'LOGIN',
      'tls.ciphers': 'HIGH',
    },
    stored: true,
    hasBase: true,
    baseSourceName: 'config.yml',
    pending: true,
    removing: false,
  });
  // A running entry deleted from the store, as the server lists it before a restart: every leaf is read-only with
  // `pendingValue: null`. It shows what runs until then.
  const removed = buildEntries(
    MAILERS,
    PRIMARY.filter((item) => item.path !== 'mailers.default').map((item) => ({
      ...item,
      value: item.pendingValue ?? item.value,
      pendingValue: null,
      status: 'readonly' as const,
      readonlyReason: 'unknownPath' as const,
    })),
  );
  expect(removed[0]).toMatchObject({
    removing: true,
    pending: true,
    variant: 'smtp',
    values: { host: 'smtp.example.com', port: 465 },
  });
  expect(
    optionsOf(
      leaf('mailers.default', 'primary'),
      PRIMARY.filter((item) => item.path !== 'mailers.default').map((item) => ({
        ...item,
        pendingValue: null,
        status: 'readonly' as const,
      })),
      [MAILERS],
      undefined,
    ),
  ).toEqual(['primary']);
  // Removed entries are not offered where an entry is named, except as the value in use.
  expect(
    optionsOf(
      leaf('drive.default', 'local'),
      [
        leaf('drive.disks.local.driver', 'fs'),
        leaf('drive.disks.old.driver', 's3', {
          pendingValue: null,
          status: 'readonly',
        }),
        leaf('drive.disks.assets.driver', 's3', {
          value: undefined,
          pendingValue: 's3',
          status: 'pendingRestart',
        }),
      ],
      [{ ...MAILERS, path: 'drive.disks', section: 'drive', reserved: [] }],
      undefined,
    ),
  ).toEqual(['local', 'assets']);
});

it('keeps an unchanged secret as [redacted] and leaves the form does not show when the type stays', () => {
  const [primary] = buildEntries(MAILERS, PRIMARY);
  const fields = formFields(MAILERS.variants.smtp);
  const values = initialValues(fields, primary, 'smtp');
  expect(values).toMatchObject({
    host: 'smtp.example.com',
    port: '465',
    'auth.pass': '',
  });
  const built = buildEntryValue({
    group: MAILERS,
    variant: 'smtp',
    fields,
    values: { ...values, port: '587', 'auth.user': 'noreply' },
    entry: primary,
    sealed: true,
  });
  expect(built.errors).toEqual({});
  expect(built.newSecrets).toEqual([]);
  expect(built.value).toEqual({
    provider: 'smtp',
    host: 'smtp.example.com',
    port: 587,
    auth: { user: 'noreply', pass: '[redacted]', method: 'LOGIN' },
  });
});

it('writes what the store or config.yml holds for a field an environment variable overrides, never the variable', () => {
  const host = (overrides: Partial<ConfigItemView>) =>
    leaf('mailers.system.host', 'env.example.com', {
      source: 'env',
      variable: 'MAILERS_SYSTEM_HOST',
      status: 'lockedByEnv',
      ...overrides,
    });
  const entryWith = (item: ConfigItemView) =>
    buildEntries(MAILERS, [
      leaf('mailers.system.provider', 'smtp'),
      item,
      leaf('mailers.system.port', 465),
    ])[0]!;
  const fields = formFields(MAILERS.variants.smtp);
  const write = (entry: ReturnType<typeof entryWith>) => {
    const values = initialValues(fields, entry, 'smtp');
    return {
      shown: values.host,
      value: buildEntryValue({
        group: MAILERS,
        variant: 'smtp',
        fields,
        values: { ...values, 'auth.user': 'sender' },
        entry,
        sealed: true,
      }).value,
    };
  };
  const stored = entryWith(
    host({
      storeValue: 'stored.example.com',
      shadowedBy: 'MAILERS_SYSTEM_HOST',
      baseValue: 'file.example.com',
      baseSource: { source: 'deployment', sourceName: 'config.yml' },
    }),
  );
  // The row shows what runs; the form starts from, and keeps, the stored value.
  expect(stored.values.host).toBe('env.example.com');
  expect(stored.shadowed).toEqual({ host: 'MAILERS_SYSTEM_HOST' });
  expect(write(stored)).toEqual({
    shown: 'stored.example.com',
    value: {
      provider: 'smtp',
      host: 'stored.example.com',
      port: 465,
      auth: { user: 'sender' },
    },
  });
  expect(
    write(
      entryWith(
        host({
          baseValue: 'file.example.com',
          baseSource: { source: 'deployment', sourceName: 'config.yml' },
        }),
      ),
    ).value.host,
  ).toBe('file.example.com');
  // Nothing below the variable: the field stays empty rather than saving the variable's value.
  const bare = write(entryWith(host({})));
  expect(bare.shown).toBe('');
  expect(bare.value).not.toHaveProperty('host');
});

it('edits other fields of an entry whose required field only an environment variable provides, without writing the variable', () => {
  const edit = (
    group: ConfigNamedEntryGroupView,
    variant: string,
    items: ConfigItemView[],
    changes: Record<string, unknown>,
  ) => {
    const entry = buildEntries(group, items)[0]!;
    const fields = formFields(group.variants[variant]);
    const values = initialValues(fields, entry, variant);
    return buildEntryValue({
      group,
      variant,
      fields,
      values: { ...values, ...changes },
      entry,
      sealed: true,
    });
  };
  const fromEnv = (path: string, value: unknown, secret = false) =>
    leaf(path, value, {
      source: 'env',
      variable: path.toUpperCase().replaceAll('.', '_'),
      status: 'lockedByEnv',
      secret,
    });
  // An ordinary field: SMTP's host.
  const smtp = edit(
    MAILERS,
    'smtp',
    [
      leaf('mailers.system.provider', 'smtp'),
      fromEnv('mailers.system.host', 'env.example.com'),
      leaf('mailers.system.port', 465),
    ],
    { 'auth.user': 'sender' },
  );
  expect(smtp.errors).toEqual({});
  expect(smtp.value).toEqual({
    provider: 'smtp',
    port: 465,
    auth: { user: 'sender' },
  });
  // A secret: Resend's API key.
  const resend = {
    ...MAILERS.variants.resend!,
    fields: [
      ...MAILERS.variants.resend!.fields,
      { path: 'from', type: 'string' as const },
    ],
  };
  const group = { ...MAILERS, variants: { ...MAILERS.variants, resend } };
  const withKey = edit(
    group,
    'resend',
    [
      leaf('mailers.system.provider', 'resend'),
      fromEnv('mailers.system.apiKey', '[redacted]', true),
      leaf('mailers.system.from', 'old@example.com'),
    ],
    { from: 'new@example.com' },
  );
  expect(withKey.errors).toEqual({});
  expect(withKey.newSecrets).toEqual([]);
  expect(withKey.value).toEqual({
    provider: 'resend',
    from: 'new@example.com',
  });
  // Switching to the type afresh still needs the field: the variable belongs to the old entry's shape.
  expect(
    edit(
      MAILERS,
      'resend',
      [
        leaf('mailers.system.provider', 'smtp'),
        fromEnv('mailers.system.apiKey', '[redacted]', true),
        leaf('mailers.system.host', 'smtp.example.com'),
      ],
      {},
    ).errors,
  ).toEqual({ apiKey: 'required' });
});

it('edits an entry whose type change waits for a restart from the new type, without the old fields or an alias', () => {
  // smtp → resend saved: the old fields are removed after the restart, the new key waits.
  const [switched] = buildEntries(MAILERS, [
    leaf('mailers.system.provider', 'smtp', {
      pendingValue: 'resend',
      status: 'pendingRestart',
    }),
    leaf('mailers.system.host', 'smtp.example.com', {
      pendingValue: null,
      status: 'pendingRestart',
    }),
    leaf('mailers.system.port', 465, {
      pendingValue: null,
      status: 'pendingRestart',
    }),
    leaf('mailers.system.apiKey', null, {
      secret: true,
      pendingValue: '[redacted]',
      status: 'pendingRestart',
    }),
  ]);
  expect(switched).toMatchObject({ variant: 'resend', removing: false });
  expect(switched!.values).toEqual({
    provider: 'resend',
    apiKey: '[redacted]',
  });
  const resend = {
    ...MAILERS.variants.resend!,
    fields: [
      ...MAILERS.variants.resend!.fields,
      { path: 'from', type: 'string' as const },
    ],
  };
  const group = { ...MAILERS, variants: { ...MAILERS.variants, resend } };
  const fields = formFields(resend);
  expect(
    buildEntryValue({
      group,
      variant: 'resend',
      fields,
      values: {
        ...initialValues(fields, switched, 'resend'),
        from: 'a@example.com',
      },
      entry: switched,
      sealed: true,
    }),
  ).toEqual({
    value: { provider: 'resend', apiKey: '[redacted]', from: 'a@example.com' },
    errors: {},
    newSecrets: [],
  });
  // A channel listed with its legacy `provider` alias beside `type` is written without the alias.
  const channels: ConfigNamedEntryGroupView = {
    ...MAILERS,
    path: 'notification.channels',
    section: 'notification',
    discriminator: 'type',
    reserved: [],
    variants: {
      email: {
        hasSecret: false,
        fields: [{ path: 'mailer', type: 'string', references: 'mailers' }],
      },
    },
  };
  const [mail] = buildEntries(channels, [
    leaf('notification.channels.mail.type', 'email'),
    leaf('notification.channels.mail.provider', 'email'),
    leaf('notification.channels.mail.mailer', 'system'),
  ]);
  expect(
    buildEntryValue({
      group: channels,
      variant: 'email',
      fields: formFields(channels.variants.email),
      values: { mailer: 'backup' },
      entry: mail,
      sealed: true,
    }).value,
  ).toEqual({ type: 'email', mailer: 'backup' });
});

it('takes a typed value from a custom control and checks it against the field type', () => {
  const group: ConfigNamedEntryGroupView = {
    ...MAILERS,
    path: 'drive.disks',
    section: 'drive',
    discriminator: 'driver',
    reserved: [],
    variants: {
      fs: {
        hasSecret: false,
        fields: [
          { path: 'maxFileSizeMb', type: 'number' },
          { path: 'mimeTypes', type: 'array' },
        ],
      },
    },
  };
  const fields = formFields(group.variants.fs);
  const build = (values: Record<string, unknown>) =>
    buildEntryValue({
      group,
      variant: 'fs',
      fields,
      values,
      entry: undefined,
      sealed: true,
    });
  expect(build({ maxFileSizeMb: 50, mimeTypes: ['image/png'] })).toEqual({
    value: { driver: 'fs', maxFileSizeMb: 50, mimeTypes: ['image/png'] },
    errors: {},
    newSecrets: [],
  });
  expect(build({ maxFileSizeMb: '50' }).value).toEqual({
    driver: 'fs',
    maxFileSizeMb: 50,
  });
  expect(build({ maxFileSizeMb: ['50'], mimeTypes: 3 }).errors).toEqual({
    maxFileSizeMb: 'number',
    mimeTypes: 'json',
  });
});

it('puts a refused parent path on its first input, and keeps what no input shows in the summary', () => {
  const fields = formFields({
    hasSecret: true,
    fields: [
      { path: 'bucket', type: 'string', required: true },
      { path: 'credentials.accessKeyId', type: 'string' },
      { path: 'credentials.accessKeySecret', type: 'string', secret: true },
    ],
  });
  const paths = [
    {
      path: 'drive.disks.oss.credentials',
      message: 'Credentials are required.',
    },
    { path: 'drive.disks.oss.region', message: 'Unknown region.' },
    { path: 'drive.disks.oss', message: 'Unsupported fields.' },
    { path: 'drive.default', message: 'No such disk.' },
  ];
  expect(placeErrors('drive.disks.oss', paths, fields)).toEqual({
    fields: { 'credentials.accessKeyId': 'Credentials are required.' },
    other: [
      'region: Unknown region.',
      'Unsupported fields.',
      'drive.default: No such disk.',
    ],
  });
  // A custom form receives every error inside the entry by its path.
  expect(placeErrors('drive.disks.oss', paths, undefined)).toEqual({
    fields: {
      credentials: 'Credentials are required.',
      region: 'Unknown region.',
    },
    other: ['Unsupported fields.', 'drive.default: No such disk.'],
  });
});

it("finds an entry field's registration on its variant, then on its section, and only titles for a startup group", () => {
  const registry = createConfigFormRegistry();
  const Control = (() => null) as ComponentType<never>;
  const providers = {
    ...MAILERS,
    path: 'mail.providers',
    section: 'mail',
    reserved: [],
  };
  registry.sections.register({
    section: 'mail',
    fields: {
      'providers.*.clientId': { title: 'Client ID', component: Control },
    },
  });
  registry.variants.register({
    path: 'mail.providers',
    variant: 'gmail',
    fields: { clientSecret: { title: 'Client secret' } },
  });
  expect(
    entryFieldRegistration(
      registry,
      providers,
      'gmail',
      'google',
      'clientId',
      false,
    ),
  ).toEqual({ title: 'Client ID', component: Control });
  // A new entry has no name yet.
  expect(
    entryFieldRegistration(registry, providers, 'gmail', '', 'clientId', false)
      ?.component,
  ).toBe(Control);
  expect(
    entryFieldRegistration(
      registry,
      providers,
      'gmail',
      '',
      'clientSecret',
      false,
    ),
  ).toEqual({ title: 'Client secret' });
  expect(
    entryFieldRegistration(
      registry,
      { ...providers, writable: false, readonlyReason: 'bootstrap' },
      'gmail',
      'google',
      'clientId',
      true,
    ),
  ).toEqual({ title: 'Client ID' });
});

it('replaces the whole entry when the type changes, and needs secrets keys for a new secret', () => {
  const [primary] = buildEntries(MAILERS, PRIMARY);
  const fields = formFields(MAILERS.variants.resend);
  const unsealed = buildEntryValue({
    group: MAILERS,
    variant: 'resend',
    fields,
    values: { apiKey: 're_123' },
    entry: primary,
    sealed: false,
  });
  expect(unsealed.errors).toEqual({ apiKey: 'sealed' });
  expect(unsealed.newSecrets).toEqual(['apiKey']);
  const sealed = buildEntryValue({
    group: MAILERS,
    variant: 'resend',
    fields,
    values: { apiKey: 're_123' },
    entry: primary,
    sealed: true,
  });
  expect(sealed).toEqual({
    value: { provider: 'resend', apiKey: 're_123' },
    errors: {},
    newSecrets: ['apiKey'],
  });
  // A new entry must name every required field; a secret it does not set needs no keys.
  const smtp = formFields(MAILERS.variants.smtp);
  expect(
    buildEntryValue({
      group: MAILERS,
      variant: 'smtp',
      fields: smtp,
      values: { host: '', port: 'abc', 'auth.pass': '' },
      entry: undefined,
      sealed: false,
    }).errors,
  ).toEqual({ host: 'required', port: 'number' });
});

it('edits a map that wildcard fields describe as one JSON object', () => {
  const group: ConfigNamedEntryGroupView = {
    ...MAILERS,
    path: 'notification.channels',
    section: 'notification',
    discriminator: 'type',
    reserved: [],
    variants: {
      sms: {
        hasSecret: false,
        fields: [
          { path: 'templates.*.templateId', type: 'string', required: true },
          { path: 'templates.*.params.*', type: 'string' },
        ],
      },
    },
  };
  const fields = formFields(group.variants.sms);
  expect(fields).toEqual([
    { path: 'templates', type: 'object', map: true, required: true },
  ]);
  expect(
    buildEntryValue({
      group,
      variant: 'sms',
      fields,
      values: { templates: '{"otp": {"templateId": "T1"}}' },
      entry: undefined,
      sealed: true,
    }).value,
  ).toEqual({ type: 'sms', templates: { otp: { templateId: 'T1' } } });
  expect(
    buildEntryValue({
      group,
      variant: 'sms',
      fields,
      values: { templates: '[1]' },
      entry: undefined,
      sealed: true,
    }).errors,
  ).toEqual({ templates: 'json' });
});

it('refuses a new name that breaks the pattern, is reserved, protected or taken', () => {
  const group = { ...MAILERS, protected: ['system'] };
  expect(nameError(group, '', [])).toBe('required');
  expect(nameError(group, '1st', [])).toBe('pattern');
  expect(nameError(group, 'default', [])).toBe('reserved');
  expect(nameError(group, 'system', [])).toBe('reserved');
  expect(nameError(group, 'primary', ['primary'])).toBe('exists');
  expect(nameError(group, 'backup', ['primary'])).toBeUndefined();
});

it('lists every section under its category, startup sections last and never taken over', () => {
  const registry = createConfigFormRegistry();
  registerBuiltinForms(registry);
  const Form = (() => null) as ComponentType<never>;
  // A plugin may not move a startup section or replace its read-only panel.
  registry.sections.register({
    section: 'database',
    category: 'business',
    title: 'Databases',
    component: Form,
    fields: {
      'connections.main.dialect': { title: 'Dialect', component: Form },
    },
  });
  registry.sections.register({ section: 'acme', category: 'missing' });
  // Nor move the startup category first or unfold it; only its title applies.
  registry.categories.register({
    id: 'bootstrap',
    title: 'Boot',
    order: -100,
    collapsible: false,
  });
  registry.sections.register({ section: 'database', order: -5 });
  const categories = buildCategories(
    [
      leaf('logging.level', 'info'),
      leaf('database.default', 'main', {
        readonlyReason: 'bootstrap',
        actions: [],
      }),
      leaf('acme.enabled', true),
      leaf('knowledge.indexing', 'sqlite-vec'),
    ],
    {
      sections: [
        { section: 'database', bootstrap: true },
        { section: 'logging', bootstrap: false },
      ],
      // An empty group still lists its section.
      namedEntries: [
        { ...MAILERS, path: 'mail.providers', section: 'mail', reserved: [] },
      ],
    },
    registry,
    true,
  );
  expect(
    categories.map((category) => [
      category.id,
      category.sections.map((section) => section.key),
    ]),
  ).toEqual([
    ['business', ['mail']],
    ['runtime', ['logging']],
    ['extensions', ['acme', 'knowledge']],
    ['bootstrap', ['database']],
  ]);
  expect(categories.at(-1)).toMatchObject({ title: 'Boot', collapsible: true });
  const database = categories.at(-1)!.sections[0]!;
  expect(database.registration?.title).toBe('Databases');
  expect(database.registration?.component).toBeUndefined();
  expect(
    database.registration?.fields['connections.main.dialect'],
  ).toMatchObject({ title: 'Dialect' });
  expect(
    database.registration?.fields['connections.main.dialect']?.component,
  ).toBeUndefined();
  expect(database.editable).toBe(false);
  expect(categories[0]!.sections[0]!.editable).toBe(true);
});
