import { AppConfig, createAppPaths } from '@nocobase/app-server/config';
import {
  createSecretsService,
  secretsServiceToken,
} from '@nocobase/app-server/secrets';
import {
  createNotificationRegistry,
  notificationExtensionRegistryToken,
} from '@nocobase/app-plugin-notification/server';
import {
  notificationServiceToken,
  type NotificationService,
} from '@nocobase/notification';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { expect, it } from 'vitest';
import WebPushProvider from '../../server/providers/web-push.js';

it.each([
  'before Web Push registration',
  'after Web Push registration',
  'during boot before Web Push with a late registry',
  'during boot after Web Push',
] as const)('accepts a legacy provider registered %s', async (order) => {
  const registry = createNotificationRegistry();
  const container = new ServiceContainer();
  function registerNotifications() {
    container.instance(notificationExtensionRegistryToken, registry);
    container.instance(notificationServiceToken, {
      channels: registry,
    } as NotificationService);
  }
  container.instance(secretsServiceToken, createSecretsService({ keys: [] }));
  const config = new AppConfig();
  await config.loadAll();
  const provider = new WebPushProvider({
    appName: 'main',
    publicBasePath: '/',
    paths: createAppPaths({ rootDir: process.cwd() }),
    container,
    config,
    router: new Hono(),
  });
  const registerCustom = () =>
    container.resolve(notificationExtensionRegistryToken).registerProvider({
      type: 'custom-web-push',
      messageType: 'web-push',
      async createProvider() {
        return {
          type: 'custom-web-push',
          async send() {
            return { status: 'accepted' };
          },
        };
      },
    });

  const late = order === 'during boot before Web Push with a late registry';
  if (!late) registerNotifications();
  if (order === 'before Web Push registration') registerCustom();
  provider.register();
  if (late) registerNotifications();
  if (late || order === 'after Web Push registration') registerCustom();
  await provider.boot();
  if (order === 'during boot after Web Push') registerCustom();

  expect(() =>
    registry.validate({
      channels: {
        webPush: { type: 'web-push' },
        custom: { type: 'custom-web-push' },
        legacy: { provider: 'custom-web-push' },
      },
    }),
  ).not.toThrow();
});
