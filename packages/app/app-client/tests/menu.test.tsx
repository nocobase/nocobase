import { act, renderHook } from '@testing-library/react';
import {
  Bell,
  CalendarClock,
  Home,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { describe, expect, it } from 'vitest';

import {
  buildDefaultAppMenu,
  buildDefaultSettingsMenu,
  divider,
  firstSettingsMenuPage,
  group,
  hide,
  isPromotedSettingsPath,
  item,
  promotedSettingsRouteKeys,
  remaining,
  resolveAppMenu,
  resolveMenuIcon,
  resolveMenuTitle,
  resolveSettingsMenu,
  routeKey,
  submenu,
  useMenuFolds,
  type MenuNode,
  type RouteNavigationItem,
} from '../src/menu/index.js';
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  resolveAppClientContributions,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRegisteredRoute,
} from '../src/plugins.js';

const stubLoader = async () => ({ default: () => null });

function buildTestTree(): {
  readonly routes: readonly AppClientRegisteredRoute[];
  readonly appCatalog: RouteNavigationItem[];
  readonly settingsCategories: RouteNavigationItem[];
} {
  const { routes } = resolveAppClientContributions([
    {
      packageName: '@example/app',
      source: 'application',
      routes: defineAppRoutes([
        {
          name: 'home',
          path: '/',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Home', icon: Home },
          componentLoader: stubLoader,
        },
        {
          name: 'orders',
          path: '/orders',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Orders' },
          componentLoader: stubLoader,
          children: [
            {
              name: 'orderApprovals',
              path: 'approvals',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Approvals' },
              componentLoader: stubLoader,
            },
            {
              name: 'orderArchive',
              path: 'archive',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Archive', visibility: 'optional' },
              componentLoader: stubLoader,
            },
          ],
        },
        {
          name: 'reports',
          path: '/reports',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Reports' },
          componentLoader: stubLoader,
        },
      ]),
    },
    {
      packageName: '@example/mail',
      source: 'plugin',
      routes: defineAppRoutes([
        {
          name: 'mail',
          path: '/mail',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Mail', icon: Mail, visibility: 'optional' },
          componentLoader: stubLoader,
        },
      ]),
    },
    {
      packageName: '@example/settings',
      source: 'plugin',
      routes: defineSystemSettingsRoutes([
        {
          parent: SYSTEM_SETTINGS_CATEGORIES.account,
          name: 'settingsUsers',
          path: '/users',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Users', icon: Users, order: 100 },
          componentLoader: stubLoader,
        },
        {
          parent: SYSTEM_SETTINGS_CATEGORIES.account,
          name: 'permissionManagement',
          kind: 'module',
          navigation: {
            title: 'Roles & permissions',
            icon: ShieldCheck,
            order: 200,
          },
          children: [
            {
              name: 'settingsRoles',
              path: '/roles',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Roles' },
              componentLoader: stubLoader,
            },
            {
              name: 'settingsPermissionCheck',
              path: '/permissions/check',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Permission check' },
              componentLoader: stubLoader,
            },
          ],
        },
        {
          parent: SYSTEM_SETTINGS_CATEGORIES.automation,
          name: 'schedules',
          path: '/schedules',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Schedules', icon: CalendarClock, order: 100 },
          componentLoader: stubLoader,
        },
        {
          parent: SYSTEM_SETTINGS_CATEGORIES.automation,
          name: 'diagnostics',
          path: '/diagnostics',
          auth: 'required',
          authz: 'skip',
          navigation: {
            title: 'Diagnostics',
            order: 200,
            visibility: 'optional',
          },
          componentLoader: stubLoader,
        },
      ]),
    },
  ]);

  const toNav = (
    list: readonly AppClientRegisteredRoute[],
  ): RouteNavigationItem[] =>
    list.flatMap((route) => {
      const children = toNav(route.children ?? []);
      return route.navigation && (route.componentLoader || children.length)
        ? [{ route, children }]
        : children;
    });

  const appCatalog = toNav(
    routes.filter((route) => route.surface !== 'systemSettings'),
  );

  const settingsCategories: RouteNavigationItem[] = routes
    .filter((route) => route.surface === 'systemSettings')
    .map((category) => ({
      route: category,
      children: (category.children ?? []).map((entry) => {
        if (entry.componentLoader) return { route: entry, children: [] };
        const tabs = entry.children ?? [];
        const firstTab = tabs[0]!;
        return {
          route: { ...firstTab, navigation: entry.navigation },
          moduleRoute: entry,
          children: [],
          activeRouteKeys: [firstTab, ...tabs].map(routeKey),
        };
      }),
    }));

  return { routes, appCatalog, settingsCategories };
}

function summarize(nodes: readonly MenuNode[]): unknown[] {
  return nodes.map((node) => {
    if (node.kind === 'divider') return '---';
    if (node.kind === 'item')
      return {
        item: node.item.route.name,
        ...(node.title !== undefined ? { title: node.title } : {}),
        ...(node.item.children.length > 0
          ? { children: node.item.children.map((c) => c.route.name) }
          : {}),
      };
    return {
      [node.kind]: node.id,
      title: node.title,
      children: summarize(node.children),
    };
  });
}

describe('@nocobase/app-client menu engine', () => {
  it('omits optional routes from default app and settings menus, including optional children of parents and categories', () => {
    const { appCatalog, settingsCategories } = buildTestTree();

    expect(summarize(buildDefaultAppMenu(appCatalog))).toEqual([
      { item: 'home' },
      { item: 'orders', children: ['orderApprovals'] },
      { item: 'reports' },
    ]);

    expect(summarize(buildDefaultSettingsMenu(settingsCategories))).toEqual([
      { item: 'settingsUsers' },
      { item: 'settingsRoles' },
      { item: 'schedules' },
    ]);

    expect(summarize(resolveAppMenu(appCatalog, [item('orders')]))).toEqual([
      { item: 'orders', children: ['orderApprovals'] },
    ]);

    expect(
      summarize(resolveSettingsMenu(settingsCategories, [item('automation')])),
    ).toEqual([{ item: 'schedules' }]);
  });

  it('composes optional routes, hide/remaining, static arrays, and cross-surface System settings promotion', () => {
    const { routes, appCatalog, settingsCategories } = buildTestTree();

    const appNodes = resolveAppMenu(
      appCatalog,
      [
        item('home'),
        group({
          id: 'workspace',
          title: { 'en-US': 'Workspace', 'zh-CN': '工作台' },
          children: [
            item('@example/mail:mail'),
            item('@example/app:orderArchive'),
            item('@example/settings:permissionManagement'),
            item('@example/settings:diagnostics'),
          ],
        }),
        divider(),
        hide('reports'),
        remaining(),
      ],
      settingsCategories,
    );

    expect(summarize(appNodes)).toEqual([
      { item: 'home' },
      {
        group: 'workspace',
        title: { 'en-US': 'Workspace', 'zh-CN': '工作台' },
        children: [
          { item: 'mail' },
          { item: 'orderArchive' },
          { item: 'settingsRoles' },
          { item: 'diagnostics' },
        ],
      },
      '---',
      { item: 'orders', children: ['orderApprovals'] },
    ]);

    expect(isPromotedSettingsPath(appNodes, routes, '/settings/roles')).toBe(
      true,
    );
    expect(
      isPromotedSettingsPath(appNodes, routes, '/settings/permissions/check'),
    ).toBe(true);
    expect(
      isPromotedSettingsPath(appNodes, routes, '/settings/diagnostics'),
    ).toBe(true);
    expect(isPromotedSettingsPath(appNodes, routes, '/settings/users')).toBe(
      false,
    );

    const promotedKeys = promotedSettingsRouteKeys(appNodes);
    const settingsNodes = resolveSettingsMenu(settingsCategories, [
      item('@example/settings:diagnostics'),
      remaining(),
    ]);
    expect(
      firstSettingsMenuPage(
        settingsNodes,
        (route) => !promotedKeys.has(routeKey(route)),
      )?.name,
    ).toBe('settingsUsers');
  });

  it('detaches an explicitly placed child from its parent in either order without losing or duplicating it', () => {
    const { appCatalog } = buildTestTree();

    const parentFirst = resolveAppMenu(appCatalog, [
      item('orders'),
      group({
        id: 'approvals-group',
        title: 'Approvals',
        children: [item('orderApprovals')],
      }),
    ]);
    expect(summarize(parentFirst)).toEqual([
      { item: 'orders' },
      {
        group: 'approvals-group',
        title: 'Approvals',
        children: [{ item: 'orderApprovals' }],
      },
    ]);

    const childFirst = resolveAppMenu(appCatalog, [
      item('orderApprovals'),
      item('orders'),
    ]);
    expect(summarize(childFirst)).toEqual([
      { item: 'orderApprovals' },
      { item: 'orders' },
    ]);

    const { settingsCategories } = buildTestTree();
    const categoryBeforeExplicit = resolveSettingsMenu(settingsCategories, [
      item('account'),
      group({
        id: 'pinned',
        title: 'Pinned',
        children: [item('permissionManagement')],
      }),
    ]);
    expect(summarize(categoryBeforeExplicit)).toEqual([
      { item: 'settingsUsers' },
      {
        group: 'pinned',
        title: 'Pinned',
        children: [{ item: 'settingsRoles' }],
      },
    ]);

    const promotedCategoryBeforeExplicit = resolveAppMenu(
      appCatalog,
      [
        item('account'),
        group({
          id: 'pinned',
          title: 'Pinned',
          children: [item('@example/settings:permissionManagement')],
        }),
      ],
      settingsCategories,
    );
    expect(summarize(promotedCategoryBeforeExplicit)).toEqual([
      { item: 'settingsUsers' },
      {
        group: 'pinned',
        title: 'Pinned',
        children: [{ item: 'settingsRoles' }],
      },
    ]);
  });

  it('resolves locale-map titles and string icon registry lookups', () => {
    const t = (key: string, options?: { readonly ns?: string }) =>
      options?.ns ? `${options.ns}:${key}` : key;
    expect(
      resolveMenuTitle({ 'en-US': 'Workspace', 'zh-CN': '工作台' }, t, 'zh-CN'),
    ).toBe('工作台');
    expect(
      resolveMenuTitle({ en: 'Workspace', zh: '工作台' }, t, 'zh-TW'),
    ).toBe('工作台');
    expect(resolveMenuTitle({ 'en-US': 'Workspace' }, t, 'ja-JP')).toBe(
      'Workspace',
    );
    expect(resolveMenuTitle('nav.home', t, 'en-US', '@example/app')).toBe(
      '@example/app:nav.home',
    );

    expect(resolveMenuIcon(Bell)).toBe(Bell);
    expect(resolveMenuIcon('bell', { bell: Bell })).toBe(Bell);
    expect(resolveMenuIcon('missing', { bell: Bell })).toBeUndefined();
  });

  it('tracks submenu and collapsible group folds and expands ancestors for the selected route', () => {
    const { appCatalog } = buildTestTree();
    const nodes = resolveAppMenu(appCatalog, [
      submenu({
        id: 'ops',
        title: 'Ops',
        children: [item('reports')],
      }),
      group({
        id: 'main',
        title: 'Main',
        collapsible: true,
        children: [item('home')],
      }),
    ]);
    const reportsKey = routeKey(
      appCatalog.find((entry) => entry.route.name === 'reports')!.route,
    );

    const { result, rerender } = renderHook(
      ({ selected }: { readonly selected: string | undefined }) =>
        useMenuFolds(nodes, selected),
      { initialProps: { selected: undefined as string | undefined } },
    );

    // Submenus start folded; collapsible groups start expanded.
    expect(result.current.isFolded('ops')).toBe(true);
    expect(result.current.isFolded('main')).toBe(false);

    act(() => result.current.set('main', true));
    expect(result.current.isFolded('main')).toBe(true);

    // Selecting a route inside a folded submenu auto-expands it while keeping other user toggles intact.
    rerender({ selected: reportsKey });
    expect(result.current.isFolded('ops')).toBe(false);
    expect(result.current.isFolded('main')).toBe(true);
  });
});
