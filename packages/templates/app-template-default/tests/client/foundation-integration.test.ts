import { pageAccess } from '@nocobase/app-client/plugins';
import { resolveAppRuntime } from '@nocobase/app-client/runtime';
import { describe, expect, it } from 'vitest';

import { appEdition } from '../../client/lib/edition.js';
import appRuntime from '../../client/runtime.js';
import { permissionPageCatalog } from '../../client/pages/settings/permission-catalog.js';
import cliPlugins from '../../cli/plugins.js';
import {
  buildRouteNavigation,
  buildSettingsCatalog,
} from '../../client/routing/route-navigation.js';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';

function flatten(
  routes: readonly AppClientRegisteredRoute[],
): AppClientRegisteredRoute[] {
  return routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);
}

describe('plugins page integration', () => {
  it('lists Plugins in System settings behind its page grant', async () => {
    const runtime = await resolveAppRuntime(appRuntime);
    const system = buildSettingsCatalog(runtime.routes, new Set()).find(
      ({ route }) => route.name === 'systemSettings.system',
    );
    const plugins = system?.modules.find(
      ({ route }) => route.name === 'plugins',
    );
    expect(plugins?.target.path).toBe('/settings/plugins');
    expect(plugins?.route).toMatchObject({
      id: '@nocobase/app-plugin-foundation:plugins',
      auth: 'required',
      authz: pageAccess('settings.plugins'),
    });
    // A settings page, not a business menu entry.
    expect(
      buildRouteNavigation(runtime.routes, new Set()).some(
        ({ route }) => route.name === 'plugins',
      ),
    ).toBe(false);
  });

  it('lists Plugins in the role editor’s System category, not among the menus', async () => {
    const { routes } = await resolveAppRuntime(appRuntime);
    const catalog = permissionPageCatalog(routes);
    const owners = catalog.settings.flatMap((category) =>
      category.modules
        .filter(({ route }) => route.name === 'plugins')
        .map(() => category.route.name),
    );
    expect(owners).toEqual(['systemSettings.system']);
    const menu = (items: typeof catalog.navigation): readonly string[] =>
      items.flatMap((item) => [item.route.name, ...menu(item.children)]);
    expect(menu(catalog.navigation)).not.toContain('plugins');
  });

  it('registers Edition and support only for Community applications', async () => {
    const runtime = await resolveAppRuntime(appRuntime);
    const system = buildSettingsCatalog(runtime.routes, new Set()).find(
      ({ route }) => route.name === 'systemSettings.system',
    );
    const edition = system?.modules.find(
      ({ route }) => route.name === 'edition',
    );
    if (appEdition === 'ce') {
      expect(edition?.target.path).toBe('/settings/edition');
      expect(edition?.route).toMatchObject({
        id: '@nocobase/app-plugin-foundation:edition',
        auth: 'required',
        authz: pageAccess('settings.edition'),
      });
    } else {
      expect(edition).toBeUndefined();
    }
  });

  it('sends the earlier Foundation and capability guide addresses to the plugins page', async () => {
    const runtime = await resolveAppRuntime(appRuntime);
    const paths = flatten(runtime.routes)
      .filter(
        (route) =>
          route.packageName === '@nocobase/app-plugin-foundation' &&
          route.name !== 'plugins' &&
          route.name !== 'edition',
      )
      .map((route) => [route.path, route.navigation]);
    expect(paths).toEqual([
      ['/settings/foundation', undefined],
      ['/settings/capabilities', undefined],
      ['/settings/capabilities/:entryId', undefined],
    ]);
  });

  it('adds no build step: the plugin contributes no commands', () => {
    expect(
      cliPlugins.plugins.map((plugin) => plugin.packageName),
    ).not.toContain('@nocobase/app-plugin-foundation');
  });
});
