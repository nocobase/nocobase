import { randomUUID } from 'node:crypto';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
  type TestSession,
} from '@nocobase/app-plugin-authentication/testing';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';
import { findConfigReferences } from '@nocobase/app-server/config';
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

test('changing the default disk applies at once and keeps the images and skill files stored before', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const files = app.container.resolve(serverFileRepositoryManagerToken);
  const { skills } = app.container.resolve(agentsToken);
  const upload = async () => {
    const form = new FormData();
    form.append(
      'file',
      new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'logo.svg', {
        type: 'image/svg+xml',
      }),
    );
    const response = await admin.fetch('/config/appearance/assets', {
      method: 'POST',
      headers: { origin: 'http://localhost' },
      body: form,
    });
    expect(response.status).toBe(201);
    return (await response.json()).data.url.replace(/^\/api/u, '') as string;
  };
  const skill = (name: string) =>
    skills.create('1', {
      content: `---\nname: ${name}\ndescription: Notes.\n---\n\nRead a.md.\n`,
      files: [{ path: 'a.md', content: `contents of ${name}` }],
    });
  const disksOf = async (id: string) => {
    const usage = files.describeUsages().find((item) => item.id === id)!;
    const { disks } = await files.usageStats({
      collection: usage.collection,
      disk: usage.disk,
    });
    return {
      disk: usage.disk,
      stored: Object.fromEntries(disks.map((item) => [item.disk, item.files])),
    };
  };
  const shipped = (await disksOf('agents.skillFiles')).stored.local ?? 0;

  const image = await upload();
  const before = await skill('before');
  const { revision } = app.config.status!();
  await app.config.update!(
    [
      {
        op: 'set',
        path: 'drive.disks.archive',
        value: {
          driver: 'fs',
          visibility: 'private',
          location: 'storage/uploads/archive',
        },
      },
      { op: 'set', path: 'drive.default', value: 'archive' },
    ],
    { expectedRevision: revision },
  );
  const secondImage = await upload();
  const after = await skill('after');

  for (const url of [image, secondImage])
    expect((await testApp.request(url)).status).toBe(200);
  expect(await disksOf('config.appearanceImages')).toEqual({
    disk: 'archive',
    stored: { archive: 1, local: 1 },
  });
  expect(await disksOf('agents.skillFiles')).toEqual({
    disk: 'archive',
    stored: { archive: 1, local: shipped + 1 },
  });
  for (const { id, slug } of [before, after])
    expect((await skills.get(id)).files[0]!.content).toBe(
      `contents of ${slug}`,
    );
  expect(findConfigReferences(app.config, 'drive.disks', 'archive')).toEqual([
    { path: 'drive.default', section: 'drive' },
  ]);
});
