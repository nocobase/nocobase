// @vitest-environment node
import { createDriveDriverRegistry, type DriveText } from '@nocobase/drive';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { createI18nMiddleware, I18nRuntime } from '@nocobase/i18n/server';
import { Hono } from 'hono';
import { expect, it, vi } from 'vitest';
import client from '../client/index.js';
import english from '../client/locales/en-US.js';
import server, {
  createFileServerPlugin,
  FILE_COLUMNS,
} from '../server/index.js';
import { describeDriver, diskFields, valueAt } from '../server/disk-fields.js';
import { FileStorageAuthorizationProvider } from '../server/providers/authorization.js';
import serverLocales from '../server/locales/index.js';
import { requestText } from '../server/request-text.js';
import storageRoutes from '../server/routes/index.js';

it('provides services, public disk limits and the file storage settings page without owning collections', () => {
  expect(server.serviceProviders).toHaveLength(2);
  expect(server.routes).toEqual(storageRoutes);
  expect(server.database).toBeUndefined();
  const registration = client();
  expect(registration.serviceProviders).toHaveLength(1);
  expect(registration.routes).toHaveLength(1);
  expect(Object.keys(registration.locales ?? {})).toEqual([
    'en-US',
    'zh-CN',
    'zh-TW',
    'ja-JP',
    'es-ES',
    'pt-BR',
    'fr-FR',
    'de-DE',
    'vi-VN',
    'id-ID',
    'ru-RU',
    'ko-KR',
  ]);
});

it('names every storage permission action in the English locale', async () => {
  const define = vi.fn();
  const container = {
    has: () => true,
    resolve: () => ({ resources: { define } }),
  };
  await new FileStorageAuthorizationProvider({
    container,
  } as unknown as AppPluginApplication).boot();
  const { actions } = define.mock.calls[0][0] as {
    actions: Record<string, { title: { key: string; ns: string } }>;
  };
  const own = Object.values(actions)
    .map(({ title }) => title)
    .filter(({ ns }) => ns === '@nocobase/app-plugin-file');
  expect(own).toHaveLength(2);
  for (const { key } of own)
    expect(valueAt(english, key)).toEqual(expect.any(String));
});

it('publishes the file column contract from the Server entry', () => {
  expect(FILE_COLUMNS).toEqual([
    'id',
    'disk',
    'key',
    'filename',
    'ext',
    'mimeType',
    'size',
    'createdAt',
    'updatedAt',
  ]);
});

it('can omit storage management routes while keeping file services', () => {
  expect(createFileServerPlugin().routes).toEqual(server.routes);
  const plugin = createFileServerPlugin({ storageManagementRoutes: false });
  expect(plugin.routes).toEqual([]);
  expect(plugin.serviceProviders).toEqual(server.serviceProviders);
});

it("translates the drivers' texts, whose English is the locale's, and keeps the disk's name for the form", async () => {
  const english = (await import('../server/locales/en-US.js')).default;
  const texts: Exclude<DriveText, string>[] = [];
  const collect = (value: unknown): void => {
    if (typeof value !== 'object' || value === null) return;
    if ('defaultValue' in value) texts.push(value as (typeof texts)[number]);
    else Object.values(value).forEach(collect);
  };
  for (const definition of createDriveDriverRegistry().list())
    collect({ ...definition, fields: diskFields(definition) });
  expect(texts.length).toBeGreaterThan(30);
  for (const { ns, key, defaultValue } of texts)
    expect([ns, valueAt(english, key)]).toEqual([
      '@nocobase/app-plugin-file',
      defaultValue,
    ]);

  const i18n = new I18nRuntime({
    defaultLocale: 'en-US',
    locales: ['en-US', 'zh-CN'],
  });
  i18n.registry.register('@nocobase/app-plugin-file', serverLocales);
  await i18n.init();
  const router = new Hono()
    .use(createI18nMiddleware(i18n))
    .get('/', (context) =>
      context.json(
        describeDriver(
          createDriveDriverRegistry().get('fs')!,
          requestText(context),
        ),
      ),
    );
  const response = await router.request('/', {
    headers: { 'accept-language': 'zh-CN' },
  });
  expect(await response.json()).toMatchObject({
    label: '本地磁盘',
    hint: '文件保存在 storage/uploads/{{name}}。',
  });
});
