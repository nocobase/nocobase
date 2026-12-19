// @vitest-environment node
import { expect, it } from 'vitest';
import client from '../client/index.js';
import server, {
  createFileServerPlugin,
  FILE_COLUMNS,
} from '../server/index.js';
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
