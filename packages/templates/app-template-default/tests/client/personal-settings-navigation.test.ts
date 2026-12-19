import { registeredPluginRoutes } from '../helpers/plugin-routes.js';
import {
  definePersonalSettingsRoutes,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { describe, expect, it } from 'vitest';
import {
  buildDefaultSettingsMenu,
  firstSettingsMenuPage,
  item,
  remaining,
  resolveSettingsMenu,
  type SettingsMenuNode,
} from '../../client/config/settings-menu.js';
import personal from '../../client/pages/me/routes.js';
import shell from '../../client/pages/settings/shell-routes.js';
import {
  buildPersonalSettingsNavigation,
  buildRouteNavigation,
  firstNavigationPage,
  routeKey,
  selectedNavigationId,
} from '../../client/routing/route-navigation.js';
import {
  isAnySettingsPath,
  isPersonalSettingsPath,
  isSettingsPath,
} from '../../client/routing/settings-shell.js';

const componentLoader = async () => ({ default: () => null });
const app = '@nocobase/app-template-default';

function resolve(...plugins: AppClientRouteContribution[]) {
  return resolveAppClientContributions([
    {
      packageName: app,
      source: 'application',
      routes: [shell, personal],
    },
    registeredPluginRoutes('@nocobase/app-plugin-users'),
    ...plugins.map((routes) => ({ packageName: '@example/plugin', routes })),
  ]).routes;
}

function find(
  routes: readonly AppClientRegisteredRoute[],
  name: string,
): AppClientRegisteredRoute | undefined {
  for (const route of routes) {
    if (route.name === name) return route;
    const nested = route.children && find(route.children, name);
    if (nested) return nested;
  }
  return undefined;
}

const outline = (items: ReturnType<typeof buildPersonalSettingsNavigation>) =>
  items.map(({ route, children }) => [
    route.name,
    children.map((child) => child.route.path),
  ]);

describe('Personal settings navigation', () => {
  it('mounts personal settings under /me, open to every signed-in person', () => {
    const routes = resolve();
    expect(find(routes, 'personalSettingsHome')).toMatchObject({
      path: '/me',
      surface: 'personalSettings',
      auth: 'required',
      authz: 'skip',
    });
    expect(find(routes, 'personalAppearance')).toMatchObject({
      path: '/me/preferences',
      authz: 'skip',
    });
  });

  it('keeps personal settings out of the application menu, leaving the single System settings entry', () => {
    const menu = buildRouteNavigation(resolve(), new Set());
    expect(menu.map(({ route }) => route.name)).toEqual(['settingsHome']);
  });

  it('lists personal settings by category, hides empty categories and opens the first page from /me', () => {
    const routes = resolve();
    const menu = buildPersonalSettingsNavigation(routes, new Set());
    expect(outline(menu)).toEqual([
      ['personalSettings.account', ['/me/preferences']],
    ]);
    expect(firstNavigationPage(menu)?.path).toBe('/me/preferences');
    expect(
      selectedNavigationId(routes, '/me/preferences', new Set(), menu),
    ).toBe(routeKey(menu[0]!.children[0]!.route));
  });

  it('adds a plugin page to its category', () => {
    const routes = resolve(
      definePersonalSettingsRoutes([
        {
          parent: 'integrations',
          name: 'apiKeys',
          path: '/api-keys',
          navigation: { title: 'API keys' },
          componentLoader,
        },
      ]),
    );
    const menu = buildPersonalSettingsNavigation(routes, new Set());
    expect(outline(menu)).toEqual([
      ['personalSettings.account', ['/me/preferences']],
      ['personalSettings.integrations', ['/me/api-keys']],
    ]);
    expect(firstNavigationPage(menu)?.path).toBe('/me/preferences');
  });

  it('tells system and personal settings locations apart', () => {
    expect(isSettingsPath('/settings/users')).toBe(true);
    expect(isPersonalSettingsPath('/settings/users')).toBe(false);
    expect(isPersonalSettingsPath('/me')).toBe(true);
    expect(isPersonalSettingsPath('/me/preferences')).toBe(true);
    expect(isPersonalSettingsPath('/members')).toBe(false);
    expect(isAnySettingsPath('/me/preferences')).toBe(true);
    expect(isAnySettingsPath('/orders')).toBe(false);
  });

  it('omits navigation.visibility: optional personal settings pages from defaults and remaining(), and includes them when explicitly placed', () => {
    const routes = resolve(
      definePersonalSettingsRoutes([
        {
          parent: 'account',
          name: 'developerTokens',
          path: '/developer-tokens',
          navigation: {
            title: 'Developer tokens',
            order: 50,
            visibility: 'optional',
          },
          componentLoader,
        },
        {
          parent: 'integrations',
          name: 'apiKeys',
          path: '/api-keys',
          navigation: { title: 'API keys' },
          componentLoader,
        },
      ]),
    );
    const categories = buildPersonalSettingsNavigation(routes, new Set());
    const flatNames = (nodes: readonly SettingsMenuNode[]): string[] =>
      nodes.flatMap((node) =>
        node.kind === 'item'
          ? [node.item.route.name]
          : node.kind === 'divider'
            ? []
            : flatNames(node.children),
      );

    const defaults = buildDefaultSettingsMenu(categories);
    expect(flatNames(defaults)).toEqual(['personalAppearance', 'apiKeys']);
    expect(firstSettingsMenuPage(defaults)?.path).toBe('/me/preferences');

    const byCategory = resolveSettingsMenu(categories, [item('account')]);
    expect(flatNames(byCategory)).toEqual(['personalAppearance']);

    const withRemaining = resolveSettingsMenu(categories, [
      item('apiKeys'),
      remaining(),
    ]);
    expect(flatNames(withRemaining)).toEqual(['apiKeys', 'personalAppearance']);

    const explicit = resolveSettingsMenu(categories, [
      item('developerTokens'),
      remaining(),
    ]);
    expect(flatNames(explicit)).toEqual([
      'developerTokens',
      'personalAppearance',
      'apiKeys',
    ]);
    expect(firstSettingsMenuPage(explicit)?.path).toBe('/me/developer-tokens');
  });
});
