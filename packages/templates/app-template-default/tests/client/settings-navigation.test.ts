import {
  authorizationPages,
  registeredPluginRoutes,
} from '../helpers/plugin-routes.js';
import {
  defineSystemSettingsRoutes,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { describe, expect, it } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import foundation from '@nocobase/app-plugin-foundation/client/routes';
import usersRoutes from '@nocobase/app-plugin-users/client/routes';
import shell from '../../client/pages/settings/shell-routes.js';
import { appEdition } from '../../client/lib/edition.js';
import { createApplicationRoutes } from '../../client/routes.js';
import {
  buildDefaultSettingsMenu,
  divider,
  firstSettingsMenuPage,
  group,
  item,
  normalizeSettingsMenu,
  remaining,
  resolveSettingsMenu,
  submenu,
  type SettingsMenuNode,
} from '@nocobase/app-client';
import { systemSettingsMenu } from '../../client/config/settings-menu.js';
import { permissionPageCatalog } from '../../client/pages/settings/permission-catalog.js';
import {
  buildRouteNavigation,
  buildSettingsCatalog,
  buildSettingsNavigation,
  filterRouteTree,
  selectedNavigationId,
  routeKey,
} from '../../client/routing/route-navigation.js';

const componentLoader = async () => ({ default: () => null });
const app = '@nocobase/app-template-default';
// User management joins Accounts and permissions from its plugin, as the application's client/plugins.ts registers it.
const users = {
  packageName: '@nocobase/app-plugin-users',
  source: 'plugin',
  routes: usersRoutes,
} as const;

function resolve(...extra: AppClientRouteContribution[]) {
  return resolveAppClientContributions([
    {
      packageName: app,
      source: 'application',
      routes: [shell, ...extra],
    },
    users,
    ...authorizationPages(),
  ]).routes;
}

function find(
  routes: readonly AppClientRegisteredRoute[],
  name: string,
): AppClientRegisteredRoute {
  for (const route of routes) {
    if (route.name === name) return route;
    const nested = route.children && find(route.children, name);
    if (nested) return nested;
  }
  return undefined as unknown as AppClientRegisteredRoute;
}

const catalog = (
  routes: readonly AppClientRegisteredRoute[],
  denied = new Set<string>(),
) =>
  buildSettingsCatalog(routes, denied).map((category) => [
    category.route.name,
    category.modules.map((module) => [module.route.name, module.target.path]),
  ]);

describe('System settings navigation', () => {
  it('keeps the existing URLs and authorization of the settings pages', () => {
    const routes = resolve();
    expect(
      [
        'settingsHome',
        'settingsUsers',
        'settingsRoles',
        'settingsDefaultAccess',
      ].map((name) => {
        const route = find(routes, name);
        return [name, route.path, route.authz];
      }),
    ).toEqual([
      ['settingsHome', '/settings', 'skip'],
      [
        'settingsUsers',
        '/settings/users',
        { resource: { type: 'page', id: 'settings.users' }, action: 'access' },
      ],
      [
        'settingsRoles',
        '/settings/roles',
        { resource: { type: 'page', id: 'settings.roles' }, action: 'access' },
      ],
      [
        'settingsDefaultAccess',
        '/settings/default-access',
        {
          resource: { type: 'page', id: 'settings.defaultAccess' },
          action: 'access',
        },
      ],
    ]);
    expect(find(routes, 'settingsUsers').id).toBe(
      '@nocobase/app-plugin-users:settingsUsers',
    );
  });

  it('shows one sidebar entry that opens the home and stays selected on every settings page', () => {
    const routes = resolve();
    const menu = buildRouteNavigation(routes, new Set());
    expect(menu.map(({ route }) => [route.name, route.path])).toEqual([
      ['settingsHome', '/settings'],
    ]);
    expect(menu[0].children).toEqual([]);
    expect(menu[0].route.navigation?.title).toBe('settings.title');
    const entry = routeKey(menu[0].route);
    for (const path of [
      '/settings',
      '/settings/users',
      '/settings/users/create',
      '/settings/roles/member/edit',
      '/settings/default-access',
    ])
      expect(selectedNavigationId(routes, path)).toBe(entry);
  });

  it('lists the settings navigation by category, one entry per module selected on all of its pages', () => {
    const routes = resolve();
    const menu = buildSettingsNavigation(routes, new Set());
    expect(
      menu.map(({ route, children }) => [
        route.name,
        children.map((child) => [
          child.route.path,
          child.route.navigation?.title,
        ]),
      ]),
    ).toEqual([
      [
        'systemSettings.account',
        [
          ['/settings/users', 'management.users'],
          // A module of several views opens its first view and carries the module's title.
          ['/settings/roles', 'settings.permissionManagement'],
        ],
      ],
    ]);
    const [users, permissions] = menu[0].children;
    for (const [path, entry] of [
      ['/settings/users', users],
      ['/settings/users/create', users],
      ['/settings/users/42/edit', users],
      ['/settings/roles', permissions],
      ['/settings/roles/member/edit', permissions],
      ['/settings/default-access', permissions],
    ] as const)
      expect(selectedNavigationId(routes, path, new Set(), menu)).toBe(
        routeKey(entry.route),
      );
    // A denied view leaves the module on the view still open to the viewer.
    const roles = routeKey(find(routes, 'settingsRoles'));
    expect(
      buildSettingsNavigation(routes, new Set([roles]))[0].children[1].route
        .path,
    ).toBe('/settings/default-access');
  });

  it('groups modules into categories, opens a tabbed module on its first readable tab and hides empty categories', () => {
    const routes = resolve();
    expect(catalog(routes)).toEqual([
      [
        'systemSettings.account',
        [
          ['settingsUsers', '/settings/users'],
          ['permissionManagement', '/settings/roles'],
        ],
      ],
    ]);
    const roles = find(routes, 'settingsRoles');
    expect(catalog(routes, new Set([routeKey(roles)]))).toEqual([
      [
        'systemSettings.account',
        [
          ['settingsUsers', '/settings/users'],
          ['permissionManagement', '/settings/default-access'],
        ],
      ],
    ]);
    const denied = new Set(
      [
        'settingsUsers',
        'settingsRoles',
        'settingsDefaultAccess',
        'settingsSharingRules',
        'settingsRestrictionRules',
        'settingsPermissionCheck',
      ].map((name) => routeKey(find(routes, name))),
    );
    expect(catalog(routes, denied)).toEqual([]);
    // Without a module to open, the sidebar entry disappears too.
    expect(buildRouteNavigation(routes, denied)).toEqual([]);
  });

  it('adds a later module with several views to its category without another sidebar entry', () => {
    const routes = resolve(
      defineSystemSettingsRoutes([
        {
          parent: 'messages',
          name: 'notificationManagement',
          kind: 'module',
          navigation: {
            title: 'Notifications',
            description: 'Channels and delivery records.',
          },
          breadcrumb: { title: 'Notifications' },
          children: [
            {
              name: 'notificationLogs',
              path: '/notifications/logs',
              authz: {
                resource: { type: 'page', id: 'notification.logs' },
                action: 'access',
              },
              navigation: { title: 'Delivery logs' },
              componentLoader,
            },
          ],
        },
      ]),
    );
    expect(find(routes, 'notificationLogs').path).toBe(
      '/settings/notifications/logs',
    );
    expect(catalog(routes).at(-1)).toEqual([
      'systemSettings.messages',
      [['notificationManagement', '/settings/notifications/logs']],
    ]);
    expect(buildRouteNavigation(routes, new Set())).toHaveLength(1);
    expect(selectedNavigationId(routes, '/settings/notifications/logs')).toBe(
      routeKey(buildRouteNavigation(routes, new Set())[0].route),
    );
  });

  it('places a plugin module in its built-in System category', () => {
    const routes = resolveAppClientContributions([
      { packageName: app, source: 'application', routes: [shell] },
      {
        packageName: '@nocobase/app-plugin-foundation',
        source: 'plugin',
        routes: foundation,
      },
    ]).routes;
    // The bare shell: only the plugins page; the old App Foundation addresses lead to it and stay out of the menu.
    const menu = buildRouteNavigation(routes, new Set());
    expect(menu.map(({ route }) => route.name)).toEqual(['settingsHome']);
    expect(catalog(routes)).toEqual([
      ['systemSettings.system', [['plugins', '/settings/plugins']]],
    ]);
    // The signed-in shell receives the tree filtered to its pages; empty categories keep their titles there.
    const signedIn = filterRouteTree(
      routes,
      (route) => route.auth === 'required',
    );
    expect(catalog(signedIn)).toEqual([
      ['systemSettings.system', [['plugins', '/settings/plugins']]],
    ]);
    const page = find(routes, 'plugins');
    expect(page.navigation?.description).toBe('nav.pluginsDescription');
    expect(buildRouteNavigation(routes, new Set([routeKey(page)]))).toEqual([]);
  });
});

it('places database browsing in Data and files and hides its card when access is denied', () => {
  const routes = resolveAppClientContributions([
    {
      packageName: app,
      source: 'application',
      routes: createApplicationRoutes(),
    },
    users,
    ...authorizationPages(),
  ]).routes;
  const page = find(routes, 'databaseExplorer');
  expect(page.path).toBe('/settings/database-explorer');
  expect(page.auth).toBe('required');
  expect(page.authz).toEqual({
    resource: { type: 'page', id: 'settings.databaseExplorer' },
    action: 'access',
  });
  const account = [
    'systemSettings.account',
    [
      ['settingsUsers', '/settings/users'],
      ['permissionManagement', '/settings/roles'],
    ],
  ];
  // Only Community applications have Edition and support.
  const system =
    appEdition === 'ce'
      ? [['systemSettings.system', [['edition', '/settings/edition']]]]
      : [];
  expect(catalog(routes)).toEqual([
    account,
    [
      'systemSettings.data',
      [['databaseExplorer', '/settings/database-explorer']],
    ],
    ...system,
  ]);
  // The empty Data and files category is hidden; the others stay.
  expect(catalog(routes, new Set([routeKey(page)]))).toEqual([
    account,
    ...system,
  ]);
});

describe('Settings menu primitives', () => {
  it('flattens regular categories and keeps submenu categories collapsed by default', () => {
    const routes = resolve(
      defineSystemSettingsRoutes([
        {
          parent: 'ai',
          name: 'aiAgents',
          path: '/agents',
          authz: 'skip',
          navigation: { title: 'Agents' },
          componentLoader,
        },
        {
          parent: 'ai',
          name: 'aiModels',
          path: '/models',
          authz: 'skip',
          navigation: { title: 'Models' },
          componentLoader,
        },
      ]),
    );
    const categories = buildSettingsNavigation(routes, new Set());
    const nodes = buildDefaultSettingsMenu(categories);
    expect(
      nodes.map((node) =>
        node.kind === 'item'
          ? ['item', node.item.route.name]
          : node.kind === 'submenu'
            ? [
                'submenu',
                node.route?.name,
                node.defaultOpen,
                node.children.map((child) =>
                  child.kind === 'item' ? child.item.route.name : child.kind,
                ),
              ]
            : [node.kind],
      ),
    ).toEqual([
      ['item', 'settingsUsers'],
      ['item', 'settingsRoles'],
      ['submenu', 'systemSettings.ai', false, ['aiAgents', 'aiModels']],
    ]);
  });

  it('composes custom groups, submenus, dividers, and remaining() while trimming empty containers and orphan dividers', () => {
    const routes = resolve(
      defineSystemSettingsRoutes([
        {
          parent: 'ai',
          name: 'aiAgents',
          path: '/agents',
          authz: 'skip',
          navigation: { title: 'Agents' },
          componentLoader,
        },
        {
          parent: 'system',
          name: 'systemPlugins',
          path: '/plugins',
          authz: 'skip',
          navigation: { title: 'Plugins' },
          componentLoader,
        },
      ]),
    );
    const categories = buildSettingsNavigation(routes, new Set());
    const composed = resolveSettingsMenu(categories, () => [
      divider('leading'),
      group({
        id: 'empty-group',
        title: 'Hidden',
        children: [item('nonexistent'), divider('inside-empty')],
      }),
      divider('after-empty'),
      group({
        id: 'access',
        title: 'Access',
        collapsible: true,
        children: [item('settingsUsers'), item('settingsUsers')],
      }),
      divider('mid-1'),
      divider('mid-2'),
      submenu({
        id: 'custom-sub',
        title: 'Ops',
        children: [item('systemPlugins')],
      }),
      divider('before-remaining'),
      remaining(),
      divider('trailing'),
    ]);
    expect(
      composed.map((node) =>
        node.kind === 'divider'
          ? ['divider']
          : node.kind === 'item'
            ? ['item', node.item.route.name]
            : [
                node.kind,
                node.id,
                node.children.map((child) =>
                  child.kind === 'item' ? child.item.route.name : child.kind,
                ),
              ],
      ),
    ).toEqual([
      ['group', 'access', ['settingsUsers']],
      ['divider'],
      ['submenu', 'custom-sub', ['systemPlugins']],
      ['divider'],
      ['item', 'settingsRoles'],
      [
        'submenu',
        '@nocobase/app-client:/settings:@nocobase/app-client:systemSettings.ai',
        ['aiAgents'],
      ],
    ]);
  });

  it('resolves category short ids like ai, supports flatten/defaultOpen options, and returns the first page in custom menu order', () => {
    const routes = resolve(
      defineSystemSettingsRoutes([
        {
          parent: 'ai',
          name: 'aiAgents',
          path: '/agents',
          authz: 'skip',
          navigation: { title: 'Agents' },
          componentLoader,
        },
      ]),
    );
    const categories = buildSettingsNavigation(routes, new Set());
    const composed = resolveSettingsMenu(categories, () => [
      item('ai', { defaultOpen: true }),
      remaining(),
    ]);
    expect(composed[0]).toMatchObject({ kind: 'submenu', defaultOpen: true });
    expect(firstSettingsMenuPage(composed)?.path).toBe('/settings/agents');

    const flattened = resolveSettingsMenu(categories, () => [
      item('ai', { flatten: true }),
      remaining(),
    ]);
    expect(flattened[0]).toMatchObject({ kind: 'item' });
    if (flattened[0]?.kind === 'item')
      expect(flattened[0].item.route.name).toBe('aiAgents');
  });

  it('resolves tabbed kind: module entries by module name and id regardless of which tab the viewer may open', () => {
    const routes = resolve();
    const fullMenu = resolveSettingsMenu(
      buildSettingsNavigation(routes, new Set()),
      () => [item('permissionManagement'), remaining()],
    );
    expect(firstSettingsMenuPage(fullMenu)?.path).toBe('/settings/roles');

    const rolesDenied = new Set([routeKey(find(routes, 'settingsRoles'))]);
    const restrictedMenu = resolveSettingsMenu(
      buildSettingsNavigation(routes, rolesDenied),
      () => [
        item('@nocobase/app-plugin-authorization:permissionManagement'),
        remaining(),
      ],
    );
    expect(firstSettingsMenuPage(restrictedMenu)?.path).toBe(
      '/settings/default-access',
    );
  });

  it('normalizes standalone divider-only trees to empty', () => {
    expect(
      normalizeSettingsMenu([
        { kind: 'divider', id: 'd1' },
        {
          kind: 'group',
          id: 'g1',
          title: 'G1',
          children: [{ kind: 'divider', id: 'd2' }],
        },
        { kind: 'divider', id: 'd3' },
      ]),
    ).toEqual([]);
  });
});

describe('The default System settings menu', () => {
  // The plugins this template registers in client/plugins.ts, in their order there. An edition or an application
  // built on it registers more, whose pages take their own places in the menu; the menu below is the template's own.
  // Name a plugin here when you add it to client/plugins.ts.
  const templatePlugins = [
    '@nocobase/app-plugin-authentication',
    '@nocobase/app-plugin-authorization',
    '@nocobase/app-plugin-authz-default-access',
    '@nocobase/app-plugin-authz-sharing-rules',
    '@nocobase/app-plugin-authz-restriction-rules',
    '@nocobase/app-plugin-database-explorer',
    '@nocobase/app-plugin-users',
    '@nocobase/app-plugin-department',
    '@nocobase/app-plugin-api-keys',
    '@nocobase/app-plugin-i18n',
    '@nocobase/audit',
    '@nocobase/app-plugin-notification-in-app',
    '@nocobase/app-plugin-notification',
    '@nocobase/app-plugin-notification-web-push',
    '@nocobase/app-plugin-file',
    '@nocobase/app-plugin-config',
    '@nocobase/app-plugin-scheduler',
    '@nocobase/app-plugin-agents',
    '@nocobase/app-plugin-foundation',
  ];
  // Every page the application and those plugins register, with the options client/plugins.ts gives them.
  const contributions = (...extra: AppClientRouteContribution[]) => [
    {
      packageName: app,
      source: 'application' as const,
      routes: createApplicationRoutes(),
    },
    ...templatePlugins.map(registeredPluginRoutes),
    ...(extra.length > 0
      ? [
          {
            packageName: '@example/pro',
            source: 'plugin' as const,
            routes: extra,
          },
        ]
      : []),
  ];
  const menu = (
    routes: readonly AppClientRegisteredRoute[],
    denied = new Set<string>(),
  ) =>
    resolveSettingsMenu(
      buildSettingsNavigation(routes, denied),
      systemSettingsMenu,
    );
  // Pages by route name, a submenu as its name and its pages, and `|` for a divider.
  const outline = (nodes: readonly SettingsMenuNode[]): unknown[] =>
    nodes.map((node) =>
      node.kind === 'divider'
        ? '|'
        : node.kind === 'item'
          ? node.item.route.name
          : [node.route?.name ?? node.id, outline(node.children)],
    );
  const ai = [
    'systemSettings.ai',
    ['agents', 'models', 'runtimes', 'skills', 'mcp', 'cli', 'usage'],
  ];
  // Applications composed from this template, such as the commercial editions, register more plugins whose pages join
  // the menu by their navigation.order. There the Default pages keep this order; in the template itself the menu has
  // no other entries.
  const composed = manifest.name !== '@nocobase/app-template-default';
  const key = (node: unknown) => (Array.isArray(node) ? node[0] : node);
  const defaultEntries = (
    actual: readonly unknown[],
    expected: readonly unknown[],
  ) => {
    if (!composed) return actual;
    const keys = new Set(expected.map(key));
    return actual.filter((node) => keys.has(key(node)));
  };

  it('opens User management first and places Departments immediately after it', () => {
    const routes = resolveAppClientContributions(contributions()).routes;
    const nodes = menu(routes);
    const expected = [
      'settingsUsers',
      'members',
      // Roles and permissions, opening on its first tab.
      'settingsRoles',
      'authenticationSettings',
      'apiKeysSystem',
      ai,
      'notificationSettings',
      'schedules',
      'fileStorage',
      'databaseExplorer',
      'appearance',
      'plugins',
      ...(appEdition === 'ce' ? ['edition'] : []),
    ];
    expect(outline(nodes)).not.toContain('|');
    expect(defaultEntries(outline(nodes), expected)).toEqual(expected);
    expect(firstSettingsMenuPage(nodes)?.path).toBe('/settings/users');
    const departmentPages = ['members', 'jobTitles'].map((name) =>
      find(routes, name),
    );
    expect(departmentPages.map(({ path, authz }) => [path, authz])).toEqual(
      ['/settings/department/members', '/settings/department/job-titles'].map(
        (path) => [
          path,
          {
            resource: { type: 'page', id: 'settings.department' },
            action: 'access',
          },
        ],
      ),
    );
    expect(
      outline(menu(routes, new Set(departmentPages.map(routeKey)))),
    ).not.toContain('members');
    // MCP and CLI access keep their addresses and page grants inside AI.
    const mcp = find(routes, 'mcp');
    expect(mcp.path).toBe('/settings/mcp');
    expect(mcp.authz).toEqual({
      resource: { type: 'page', id: 'settings.mcp' },
      action: 'access',
    });
    const cli = find(routes, 'cli');
    expect(cli.path).toBe('/settings/cli');
    expect(cli.authz).toEqual({
      resource: { type: 'page', id: 'settings.cli' },
      action: 'access',
    });
  });

  it('lists System settings in the role editor in this menu’s order, the AI pages under AI', () => {
    const routes = resolveAppClientContributions(contributions()).routes;
    const leaves = (
      nodes: readonly SettingsMenuNode[],
    ): AppClientRegisteredRoute[] =>
      nodes.flatMap((node) =>
        node.kind === 'item'
          ? [node.item.moduleRoute ?? node.item.route]
          : node.kind === 'divider'
            ? []
            : leaves(node.children),
      );
    const entries = permissionPageCatalog(routes).settingsMenu ?? [];
    expect(entries.map(({ route }) => route.id)).toEqual(
      leaves(menu(routes)).map((route) => route.id),
    );
    const titled = (name: string) =>
      entries
        .find(({ route }) => route.name === name)
        ?.parents?.map(({ title }) => title);
    expect(titled('mcp')).toEqual([
      find(routes, 'systemSettings.ai').navigation?.title,
    ]);
    expect(titled('cli')).toEqual([
      find(routes, 'systemSettings.ai').navigation?.title,
    ]);
    expect(titled('settingsUsers')).toBeUndefined();
  });

  it('orders optional and custom categories by navigation.order without dividers', () => {
    const routes = resolveAppClientContributions(
      contributions(
        defineSystemSettingsRoutes([
          // As @nocobase/app-plugin-organization declares its category.
          {
            name: 'organization',
            category: true,
            submenu: true,
            navigation: { title: 'Organization', order: 150 },
            children: [],
          },
          {
            parent: 'organization',
            name: 'departments',
            path: '/organization/departments',
            authz: 'skip',
            navigation: { title: 'Departments' },
            componentLoader,
          },
          // An application or third-party plugin's custom business category.
          {
            name: 'crm',
            category: true,
            navigation: { title: 'CRM', order: 450 },
            children: [],
          },
          {
            parent: 'crm',
            name: 'crmSettings',
            path: '/crm',
            authz: 'skip',
            navigation: { title: 'CRM settings' },
            componentLoader,
          },
          // A custom submenu category, named apart from the categories of the plugins a composed application adds.
          {
            name: 'releaseManagement',
            category: true,
            submenu: true,
            navigation: { title: 'Release management', order: 650 },
            children: [],
          },
          {
            parent: 'releaseManagement',
            name: 'releaseChannels',
            path: '/release-channels',
            authz: 'skip',
            navigation: { title: 'Release channels' },
            componentLoader,
          },
          {
            parent: 'system',
            name: 'clusterCheck',
            path: '/cluster-check',
            authz: 'skip',
            navigation: { title: 'Cluster check', order: 300 },
            componentLoader,
          },
          {
            parent: 'other',
            name: 'otherPage',
            path: '/other-page',
            authz: 'skip',
            navigation: { title: 'Other page' },
            componentLoader,
          },
        ]),
      ),
    ).routes;
    const top = outline(menu(routes)).map(key);
    const expected = [
      'settingsUsers',
      'members',
      'settingsRoles',
      'authenticationSettings',
      'apiKeysSystem',
      'systemSettings.organization',
      'systemSettings.ai',
      'notificationSettings',
      'schedules',
      'crmSettings',
      'fileStorage',
      'databaseExplorer',
      'appearance',
      'systemSettings.releaseManagement',
      'plugins',
      'clusterCheck',
      ...(appEdition === 'ce' ? ['edition'] : []),
      'otherPage',
    ];
    expect(top).not.toContain('|');
    expect(defaultEntries(top, expected)).toEqual(expected);
  });

  it('shows only allowed pages in order for a restricted viewer without dividers', () => {
    const routes = resolveAppClientContributions(contributions()).routes;
    const allowed = new Set([
      'notificationSettings',
      'schedules',
      'appearance',
    ]);
    const denied = new Set<string>();
    const deny = (list: readonly AppClientRegisteredRoute[]): void => {
      for (const route of list) {
        if (route.componentLoader && !allowed.has(route.name))
          denied.add(routeKey(route));
        deny(route.children ?? []);
      }
    };
    deny(routes);
    const nodes = menu(routes, denied);
    expect(outline(nodes)).toEqual([
      'notificationSettings',
      'schedules',
      'appearance',
    ]);
    expect(firstSettingsMenuPage(nodes)?.path).toBe('/settings/notifications');
  });

  it('omits navigation.visibility: optional settings pages from defaults, categories and remaining(), and includes them when explicitly placed', () => {
    const routes = resolve(
      defineSystemSettingsRoutes([
        {
          parent: 'system',
          name: 'advancedDiagnostics',
          path: '/diagnostics',
          authz: 'skip',
          navigation: {
            title: 'Diagnostics',
            order: 10,
            visibility: 'optional',
          },
          componentLoader,
        },
        {
          parent: 'system',
          name: 'systemOverview',
          path: '/system-overview',
          authz: 'skip',
          navigation: { title: 'System overview', order: 20 },
          componentLoader,
        },
      ]),
    );
    const categories = buildSettingsNavigation(routes, new Set());
    const defaults = buildDefaultSettingsMenu(categories);
    const flatNames = (nodes: readonly SettingsMenuNode[]): string[] =>
      nodes.flatMap((node) =>
        node.kind === 'item'
          ? [node.item.route.name]
          : node.kind === 'divider'
            ? []
            : flatNames(node.children),
      );

    expect(flatNames(defaults)).not.toContain('advancedDiagnostics');
    expect(flatNames(defaults)).toContain('systemOverview');
    expect(firstSettingsMenuPage(defaults)?.name).not.toBe(
      'advancedDiagnostics',
    );

    const byCategory = resolveSettingsMenu(categories, [item('system')]);
    expect(flatNames(byCategory)).toEqual(['systemOverview']);

    const withRemaining = resolveSettingsMenu(categories, [
      item('systemOverview'),
      remaining(),
    ]);
    expect(flatNames(withRemaining)).not.toContain('advancedDiagnostics');

    const explicit = resolveSettingsMenu(categories, [
      item('advancedDiagnostics'),
      remaining(),
    ]);
    expect(flatNames(explicit)[0]).toBe('advancedDiagnostics');
    expect(firstSettingsMenuPage(explicit)?.path).toBe('/settings/diagnostics');
  });
});
