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
} from '../../client/pages/config/entry-form.js';
import {
  buildCategories,
  buildEntries,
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
      'tls.ciphers': 'HIGH',
    },
    stored: true,
    hasBase: true,
    baseSourceName: 'config.yml',
    pending: true,
    removing: false,
  });
  // Every leaf waiting with nothing after the restart: removed once the instances restart.
  const removed = buildEntries(
    MAILERS,
    PRIMARY.filter((item) => item.path !== 'mailers.default').map((item) => ({
      ...item,
      pendingValue: undefined,
      status: 'pendingRestart' as const,
    })),
  );
  expect(removed[0]?.removing).toBe(true);
  // Removed entries are not offered where an entry is named.
  expect(
    optionsOf(
      leaf('drive.default', 'local'),
      [
        leaf('drive.disks.local.driver', 'fs'),
        leaf('drive.disks.old.driver', 's3', {
          status: 'pendingRestart',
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
    auth: { user: 'noreply', pass: '[redacted]' },
    tls: { ciphers: 'HIGH' },
  });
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
