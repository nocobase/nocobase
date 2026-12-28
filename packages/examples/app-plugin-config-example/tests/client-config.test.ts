import {
  ClientApplication,
  createAppClientConfig,
  defaultAppConfigs,
  defineClientPlugins,
} from '@nocobase/app-client';
import {
  defineAppRuntime,
  resolveAppRuntime,
} from '@nocobase/app-client/runtime';
import { describe, expect, it } from 'vitest';

import exampleClientPlugin, {
  defineExampleClientConfig,
  exampleClientSettingsToken,
  readExamplePublic,
} from '../client/index.js';

describe('app-plugin-config-example zero-template client configuration', () => {
  it('applies defineClientPlugin({ config }) defaults and typed ClientAppConfig reads without host files', async () => {
    const runtime = await resolveAppRuntime(
      defineAppRuntime({
        packageName: '@example/host-app',
        createAppConfig: createAppClientConfig,
        plugins: defineClientPlugins([exampleClientPlugin()]),
      }),
      {
        rawConfig: {},
        rawPublicConfig: {
          example: { enabled: false, pageSize: 35 },
        },
      },
    );
    const app = new ClientApplication({
      runtime,
      createRenderConfig: () => ({ routes: null }),
    });
    await app.start();
    try {
      const settings = app.container.resolve(exampleClientSettingsToken);
      expect(settings.enabled).toBe(false);
      expect(settings.pageSize).toBe(35);
      expect(settings.labelPrefix).toBe('Example');
      expect(settings.minQueryLength).toBe(2);
      expect(settings.hasCustomFormatter).toBe(false);
      expect(settings.canRunQuery('a')).toBe(false);
      expect(settings.canRunQuery('ab')).toBe(true);
      expect(app.config.get('example.labelPrefix')).toBe('Example');
      expect(
        settings.formatTitle({
          id: 'ITEM-1',
          category: 'alpha',
          title: '  Example item  ',
          summary: 'Summary',
        }),
      ).toBe('Example item');
      expect(readExamplePublic(app)).toEqual({
        enabled: false,
        pageSize: 35,
      });

      expect(() => app.config.get('example.pageSize')).toThrow(
        "config.public.get('example.pageSize')",
      );
    } finally {
      await app.shutdown();
    }
  });

  it('merges plugin config < host client/config < server client.* rawConfig and runs formatTitle', async () => {
    const runtime = await resolveAppRuntime(
      defineAppRuntime({
        packageName: '@example/host-app',
        createAppConfig: createAppClientConfig,
        defaultConfigs: defaultAppConfigs({
          example: defineExampleClientConfig(() => ({
            labelPrefix: 'Host',
            minQueryLength: 3,
            formatTitle: (item) =>
              `[${item.category.toUpperCase()}] ${item.id} ${item.title.trim()}`,
          })),
        }),
        plugins: defineClientPlugins([exampleClientPlugin()]),
      }),
      {
        rawConfig: {
          example: { minQueryLength: 1 },
        },
        rawPublicConfig: {
          example: { enabled: true, pageSize: 15 },
        },
      },
    );
    const app = new ClientApplication({
      runtime,
      createRenderConfig: () => ({ routes: null }),
    });
    await app.start();
    try {
      const settings = app.container.resolve(exampleClientSettingsToken);
      expect(settings.minQueryLength).toBe(1);
      expect(settings.canRunQuery('a')).toBe(true);
      expect(settings.labelPrefix).toBe('Host');
      expect(settings.hasCustomFormatter).toBe(true);
      expect(settings.pageSize).toBe(15);
      expect(
        settings.formatTitle({
          id: 'ITEM-1',
          category: 'beta',
          title: '  Demo  ',
          summary: 'Summary',
        }),
      ).toBe('[BETA] ITEM-1 Demo');
    } finally {
      await app.shutdown();
    }
  });
});
