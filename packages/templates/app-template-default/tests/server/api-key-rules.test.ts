import { randomUUID } from 'node:crypto';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
  type TestSession,
} from '@nocobase/app-plugin-authentication/testing';
import { createAppTest } from '@nocobase/app-testing/server';
import { describe, expect } from 'vitest';

import { createStandaloneServer } from '../../server/standalone.js';

const base = {
  app: { publicOrigin: 'http://localhost' },
  auth: { secret: 'test-auth-secret-at-least-32-characters' },
};
const json = (body: unknown, method: string) => ({
  method,
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  },
  body: JSON.stringify(body),
});
const read = async (session: TestSession) =>
  (await (await session.fetch('/apiKeys/rules')).json()).data;
const save = async (session: TestSession, values: Record<string, unknown>) => {
  const { configuration } = await read(session);
  return session.fetch(
    '/apiKeys/rules',
    json({ revision: configuration.revision, ...values }, 'PATCH'),
  );
};

// config.yml limits keys to 90 days and disables idle keys after 60; the default expiry is locked.
const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    ...base,
    apiKeys: { personalMaxDays: 90, idleDisableDays: 60 },
    config: { locked: ['apiKeys.personalDefaultDays'] },
  },
});

test('the page overrides config.yml with no limit and off, restores it, and new keys follow at once', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  expect(await read(admin)).toMatchObject({
    personalMaxDays: 90,
    personalDefaultDays: 90,
    idleDisableDays: 60,
    configuration: { storeEnabled: true, canConfigure: true },
    fields: {
      personalMaxDays: { source: 'config', editable: true, stored: false },
      idleDisableDays: { source: 'config', editable: true },
      allowSameAsMe: { source: 'default', editable: true },
      personalDefaultDays: { editable: false, readonlyReason: 'locked' },
    },
  });

  const lifted = await save(admin, {
    personalMaxDays: null,
    idleDisableDays: null,
  });
  expect(lifted.status).toBe(200);
  expect((await lifted.json()).data).toMatchObject({
    change: { takesEffect: 'now' },
    rules: {
      personalMaxDays: null,
      idleDisableDays: null,
      fields: {
        personalMaxDays: {
          source: 'store',
          overridden: true,
          restoreValue: 90,
        },
        idleDisableDays: { overridden: true, restoreValue: 60 },
      },
    },
  });
  // The configuration keeps 0 for "no limit" and "off".
  expect(app.config.get('apiKeys.personalMaxDays')).toBe(0);
  expect(app.config.get('apiKeys.idleDisableDays')).toBe(0);
  const create = (expiresInDays: number | null) =>
    admin.fetch(
      '/apiKeys',
      json(
        { name: `key ${randomUUID()}`, expiresInDays, permissions: null },
        'POST',
      ),
    );
  // Saved rules apply to the next key at once: same-as-me is still off.
  expect((await (await create(null)).json()).error).toMatchObject({
    reason: 'SAME_AS_ME_DISABLED',
  });
  expect((await save(admin, { allowSameAsMe: true })).status).toBe(200);
  expect((await create(null)).status).toBe(201);

  const restored = await save(admin, {
    restore: ['personalMaxDays', 'idleDisableDays'],
  });
  expect(restored.status).toBe(200);
  expect((await restored.json()).data.rules).toMatchObject({
    personalMaxDays: 90,
    idleDisableDays: 60,
    fields: { personalMaxDays: { source: 'config', stored: false } },
  });
  // A key with permissions lives no longer than config.yml allows again.
  const limited = (expiresInDays: number) =>
    admin.fetch(
      '/apiKeys',
      json(
        {
          name: `limited ${randomUUID()}`,
          expiresInDays,
          permissions: {
            grants: [
              {
                resource: { type: 'resource', id: 'users' },
                actions: [{ action: 'view' }],
              },
            ],
          },
        },
        'POST',
      ),
    );
  expect((await (await limited(120)).json()).error).toMatchObject({
    reason: 'INVALID_EXPIRY',
  });
  expect((await limited(30)).status).toBe(201);
});

test('the store checks ranges, revisions and locks', async ({ testApp }) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  for (const values of [{ idleDisableDays: 7 }, { personalMaxDays: 400 }]) {
    const refused = await save(admin, values);
    expect(refused.status).toBe(400);
    expect((await refused.json()).error.reason).toBe('CONFIG_INVALID');
  }
  const locked = await save(admin, { personalDefaultDays: 30 });
  expect(locked.status).toBe(400);
  expect((await locked.json()).error.reason).toBe('CONFIG_PATH_NOT_WRITABLE');

  const stale = await read(admin);
  expect(
    (await save(admin, { allowSameAsMe: !stale.allowSameAsMe })).status,
  ).toBe(200);
  const conflict = await admin.fetch(
    '/apiKeys/rules',
    json(
      {
        revision: stale.configuration.revision,
        allowSameAsMe: stale.allowSameAsMe,
      },
      'PATCH',
    ),
  );
  expect(conflict.status).toBe(409);
  expect((await conflict.json()).error.reason).toBe('CONFIG_REVISION_CONFLICT');
  // Leave the rule as config.yml has it for the other cases.
  expect((await save(admin, { restore: ['allowSameAsMe'] })).status).toBe(200);
});

describe('with the former name in config.yml', () => {
  // config.yml from an earlier version; that version let the page save "no limit" over it.
  const test = createAppTest({
    createServer: createStandaloneServer,
    // Its own application: one with a file scope cannot start inside a describe block.
    scope: 'test',
    config: { ...base, apiKeys: { maxScopedKeyDays: 90 } },
  });

  test('a saved value wins over the former name and restores to it', async ({
    testApp,
  }) => {
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    expect(await read(admin)).toMatchObject({
      personalMaxDays: 90,
      fields: { personalMaxDays: { source: 'config', stored: false } },
    });
    const lifted = await save(admin, { personalMaxDays: null });
    expect(lifted.status).toBe(200);
    expect((await lifted.json()).data.rules).toMatchObject({
      personalMaxDays: null,
      fields: {
        personalMaxDays: { overridden: true, restoreValue: 90 },
      },
    });
    // A default expiry restores to what the longest lifetime then allows, not to 90 days.
    const shorter = await save(admin, {
      personalMaxDays: 30,
      personalDefaultDays: 7,
    });
    expect(shorter.status).toBe(200);
    expect(
      (await shorter.json()).data.rules.fields.personalDefaultDays,
    ).toMatchObject({ restoreValue: 30 });
    const restored = await save(admin, { restore: true });
    expect(restored.status).toBe(200);
    expect((await restored.json()).data.rules).toMatchObject({
      personalMaxDays: 90,
      personalDefaultDays: 90,
      fields: { personalMaxDays: { source: 'config', stored: false } },
    });
  });
});

describe('with no limit under the former name in config.yml', () => {
  const test = createAppTest({
    createServer: createStandaloneServer,
    scope: 'test',
    config: { ...base, apiKeys: { maxScopedKeyDays: 0 } },
  });

  test('an invalid lifetime is refused and leaves the saved one and the revision as they were', async ({
    testApp,
  }) => {
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    expect((await save(admin, { personalMaxDays: 30 })).status).toBe(200);
    const before = await read(admin);
    expect(before.personalMaxDays).toBe(30);
    // -1 is no lifetime at all, not the former name's "no limit".
    const refused = await save(admin, { personalMaxDays: -1 });
    expect(refused.status).toBe(400);
    expect((await refused.json()).error.reason).toBe('CONFIG_INVALID');
    expect(await read(admin)).toMatchObject({
      personalMaxDays: 30,
      configuration: { revision: before.configuration.revision },
      fields: { personalMaxDays: { source: 'store', restoreValue: null } },
    });
    // Restoring returns to the former name's "no limit".
    const restored = await save(admin, { restore: ['personalMaxDays'] });
    expect(restored.status).toBe(200);
    expect((await restored.json()).data.rules).toMatchObject({
      personalMaxDays: null,
      fields: { personalMaxDays: { source: 'config', stored: false } },
    });
  });
});

describe('without a configuration store', () => {
  // The application saves no settings at runtime, and the environment lifts config.yml's limit.
  const test = createAppTest({
    createServer: createStandaloneServer,
    scope: 'test',
    config: {
      ...base,
      apiKeys: { personalMaxDays: 90 },
      config: { store: { type: 'none' } },
    },
    server: { env: { API_KEYS_PERSONAL_MAX_DAYS: '0' } },
  });

  test('without a store every rule is read-only and the environment wins', async ({
    testApp,
  }) => {
    const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
    const rules = await read(admin);
    expect(rules).toMatchObject({
      personalMaxDays: null,
      configuration: { storeEnabled: false, canConfigure: true },
      fields: {
        personalMaxDays: {
          source: 'environment',
          env: 'API_KEYS_PERSONAL_MAX_DAYS',
          editable: false,
        },
        allowSameAsMe: { editable: false, readonlyReason: 'storeDisabled' },
      },
    });
    const refused = await save(admin, { allowSameAsMe: true });
    expect(refused.status).toBe(400);
    expect((await refused.json()).error.reason).toBe('CONFIG_STORE_DISABLED');
  });
});
