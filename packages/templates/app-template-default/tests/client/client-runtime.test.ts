import { createApp } from '../../client/app.js';
import { ServiceProvider } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';

import { ClientApplication, toasterToken } from '@nocobase/app-client';
import {
  createAppClientConfig,
  defineAppClientRenderConfig,
  defineClientPlugins,
} from '@nocobase/app-client';
import {
  defineAppRuntime,
  resolveAppRuntime,
  type AppRuntimeDefinition,
} from '@nocobase/app-client/runtime';
import type { ClientApplication as ClientApplicationType } from '@nocobase/app-client';

import { defineAppRoutes } from '@nocobase/app-client/plugins';
import agents from '@nocobase/app-plugin-agents/client';
import mail from '@nocobase/app-plugin-mail/client';
import notificationInApp from '@nocobase/app-plugin-notification-in-app/client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import routeComponentOverrides from '../../client/overrides/index.ts';
import appRuntime from '../../client/runtime.ts';

describe('app client runtime', () => {
  it('loads Repository audit labels when the viewer switches language', async () => {
    const { i18n } = await resolveAppRuntime(appRuntime);
    const namespace = '@nocobase/audit';
    const name = () =>
      i18n.getFixedT(namespace)('audit.operations.createOne', {
        defaultValue: 'Stored operation name',
      });

    expect(name()).toBe('Create a record');
    expect(i18n.i18n.hasResourceBundle('zh-CN', namespace)).toBe(false);
    await i18n.changeLanguage('zh-CN');
    expect(name()).toBe('创建记录');
    await i18n.changeLanguage('en-US');
    expect(name()).toBe('Create a record');
  });

  it('lets an application own the chat, inbox and mail URLs with the plugins registered', async () => {
    const paths = [
      '/chat',
      '/chat/:conversationId',
      '/inbox',
      '/mailboxes',
      '/mailboxes/team',
      '/mailboxes/accounts',
      // The Mail workspace's former addresses, which redirect while the plugin registers its workspace.
      '/mail',
      '/mail/team',
      '/mail/accounts',
      '/settings/mail',
      '/me/mail',
    ];
    const runtime = await resolveAppRuntime(
      defineAppRuntime({
        packageName: '@example/custom',
        createAppConfig: createAppClientConfig,
        plugins: defineClientPlugins([
          agents({ chatRoutes: false, panel: false, headerAction: false }),
          notificationInApp({ inboxRoute: false, headerButton: false }),
          mail({ workspaceRoutes: false }),
        ]),
        systemSettingsRoutes: false,
        personalSettingsRoutes: false,
        routes: defineAppRoutes(
          paths.map((path, index) => ({
            name: 'custom' + index,
            path,
            authz: 'skip',
            componentLoader: async () => ({ default: () => null }),
          })),
        ),
      }),
    );
    expect(runtime.routes.map((route) => route.path)).toEqual(paths);
    expect(runtime.headerActions).toEqual([]);
  });

  it('resolves static contributions without running ServiceProvider lifecycle', async () => {
    const calls: string[] = [];
    class Provider extends ServiceProvider<ClientApplicationType> {
      public readonly name: string = '@example/provider';

      public override boot(): Promise<void> {
        calls.push('boot');
        return Promise.resolve();
      }
    }
    const runtime = await resolveAppRuntime(
      defineAppRuntime({
        packageName: '@example/app',
        createAppConfig: createAppClientConfig,
        serviceProviders: [Provider],
        reactProviders: [],
        routes: [],
        plugins: defineClientPlugins([]),
      }),
    );

    expect(runtime.serviceProviders[0]).toMatchObject({
      Provider,
      context: { packageName: '@example/app', source: 'application' },
    });
    expect(runtime.reactProviders).toEqual([]);
    expect(calls).toEqual([]);
  });

  it('runs provider lifecycle through ClientApplication', async () => {
    const calls: string[] = [];
    class Provider extends ServiceProvider<ClientApplicationType> {
      public readonly name: string = '@example/provider';

      public override boot(): Promise<void> {
        calls.push('boot');
        return Promise.resolve();
      }

      public override shutdown(): Promise<void> {
        calls.push('shutdown');
        return Promise.resolve();
      }
    }
    const runtime = await resolveAppRuntime(
      defineAppRuntime({
        packageName: '@example/app',
        createAppConfig: createAppClientConfig,
        serviceProviders: [Provider],
        plugins: defineClientPlugins([]),
      }),
    );
    const app = new ClientApplication({
      runtime,
      createRenderConfig: () => defineAppClientRenderConfig({ routes: null }),
    });

    await app.start();
    expect(calls).toEqual(['boot']);
    await app.shutdown();
    expect(calls).toEqual(['boot', 'shutdown']);
  });

  it('uses the default template Application and static plugin declarations', async () => {
    const runtime = await resolveAppRuntime(appRuntime, {
      rawConfig: { app: { title: 'Configured application' } },
    });
    const app = createApp(runtime);

    expect(app).toBeInstanceOf(ClientApplication);
    await expect(app.start()).resolves.toBeUndefined();
    expect(app.config.get('app.title')).toBe('Configured application');
    // Plugins and pages report through the registered toaster, and the mounted Toaster renders what it forwards.
    // Without either half, toasts disappear.
    expect(app.services.has(toasterToken)).toBe(true);
    expect(runtime.reactProviders).toContainEqual(
      expect.objectContaining({ name: 'toaster', layer: 'application' }),
    );
    await app.shutdown();
  });

  it('renders every page ejected with `nocobase plugin eject` in place of the plugin page, in the same presentation', async () => {
    // Empty until the application ejects a page; then each copy listed in `client/overrides/index.ts` is checked.
    const routesById = async (definition: AppRuntimeDefinition) => {
      const flatten = (
        routes: readonly AppClientRegisteredRoute[],
      ): AppClientRegisteredRoute[] =>
        routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);
      const { routes } = await resolveAppRuntime(definition, { rawConfig: {} });
      return new Map(flatten(routes).map((route) => [route.id, route]));
    };
    const pluginRoutes = await routesById({
      ...appRuntime,
      routeComponentOverrides: [],
    });
    const routes = await routesById(appRuntime);

    for (const { routeId, componentLoader } of routeComponentOverrides) {
      const route = routes.get(routeId);
      // A dialog or drawer page stays a dialog or drawer: the generated registration inherits the route's presentation.
      expect(route?.presentation).toEqual(
        pluginRoutes.get(routeId)?.presentation,
      );
      const [page, copy] = await Promise.all([
        route!.componentLoader!(),
        componentLoader(),
      ]);
      expect(page.default).toBe(copy.default);
    }
  });

  it('requires a Client config factory in the breaking static Runtime protocol', async () => {
    const { createAppConfig: _createAppConfig, ...withoutConfig } = appRuntime;
    await expect(
      resolveAppRuntime(withoutConfig as AppRuntimeDefinition),
    ).rejects.toThrow();
  });
});
