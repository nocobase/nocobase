import { randomUUID } from 'node:crypto';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
  type TestSession,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createAppTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: 'test-auth-secret-at-least-32-characters' },
  },
});
const json = (body: unknown, method = 'POST') => ({
  method,
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  },
  body: JSON.stringify(body),
});

const read = async (session: TestSession) =>
  (await (await session.fetch('/config/appearance')).json()).data;
const change = async (
  session: TestSession,
  values: Record<string, unknown>,
) => {
  const { revision } = await read(session);
  return session.fetch(
    '/config/appearance',
    json({ revision, ...values }, 'PATCH'),
  );
};

test('a role granted the appearance changes it, and a value the application refuses is named', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const { permissionSets } = app.container.resolve(authorizationToken);
  await permissionSets.create({
    key: 'brand',
    grants: [
      {
        resource: { type: 'page', id: 'settings.appearance' },
        actions: [{ action: 'access' }],
      },
      {
        resource: { type: 'resource', id: 'config.appearance' },
        actions: [{ action: 'read' }, { action: 'manage' }],
      },
    ],
  });
  const account = { username: 'brandcase', password: 'Member-test-123!' };
  const created = await admin.fetch(
    '/users',
    json({
      ...account,
      name: account.username,
      email: 'brandcase@example.test',
      roleScopes: { app: [] },
    }),
  );
  expect(created.status).toBe(201);
  const { id } = (await created.json()).data;
  const brand = await signIn(testApp, account);
  expect((await brand.fetch('/config/appearance')).status).toBe(403);
  await permissionSets.assign({
    subject: { type: 'user', id: String(id) },
    permissionSet: 'brand',
  });

  const saved = await change(brand, {
    title: 'Acme',
    sidebarVariant: 'inset',
  });
  expect(saved.status).toBe(200);
  expect((await saved.json()).data.takesEffect).toBe('now');
  expect(app.config.get('client.app.title')).toBe('Acme');

  const invalid = await change(brand, { logoLight: 'nowhere' });
  expect(invalid.status).toBe(400);
  expect((await invalid.json()).error).toMatchObject({
    reason: 'CONFIG_INVALID',
    metadata: { paths: [{ path: 'client.app.logo.light' }] },
  });
});

test('a new default language applies at once and leaves a language someone chose alone', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const languageOf = async (cookie?: string) =>
    (
      await testApp.request('/i18n/locales', {
        headers: cookie ? { cookie } : {},
      })
    ).json();
  expect((await languageOf()).data.defaultLocale).toBe('en-US');
  const chosen = await admin.fetch(
    '/users/me/preferences/i18n.locale',
    json({ value: 'en-US' }, 'PUT'),
  );
  expect(chosen.status).toBeLessThan(300);

  const saved = await change(admin, { defaultLocale: 'zh-CN' });
  expect(saved.status).toBe(200);
  expect((await saved.json()).data.takesEffect).toBe('now');

  expect((await languageOf()).data.defaultLocale).toBe('zh-CN');
  expect(app.config.get('i18n.defaultLocale')).toBe('zh-CN');
  const preferences = await (await admin.fetch('/users/me/preferences')).json();
  expect(JSON.stringify(preferences)).toContain('"en-US"');

  // Removing the stored value returns to the one the deployment gives.
  await change(admin, { defaultLocale: null });
  expect((await languageOf()).data.defaultLocale).toBe('en-US');
});
