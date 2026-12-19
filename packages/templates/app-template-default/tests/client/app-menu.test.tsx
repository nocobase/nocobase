import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  resolveAppClientContributions,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Bell,
  CalendarClock,
  Home,
  Inbox,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SidebarProvider } from '#components/ui/sidebar';
import { ComposedNavigation } from '../../client/layouts/components/settings-navigation.js';

import {
  buildDefaultAppMenu,
  divider,
  firstAppMenuPage,
  group,
  hide,
  isPromotedSettingsPath,
  item,
  promotedSettingsRouteKeys,
  remaining,
  resolveAppMenu,
  submenu,
  type AppMenuConfig,
} from '../../client/config/app-menu.js';
import type { MenuNode } from '@nocobase/app-client';
import {
  firstSettingsMenuPage,
  resolveSettingsMenu,
} from '../../client/config/settings-menu.js';
import { AppLayout } from '../../client/layouts/app-layout.js';
import {
  createAppSidebarPreferenceStore,
  SidebarPreferenceProvider,
} from '../../client/layouts/use-sidebar-preference.js';
import enUS from '../../client/locales/en-US.js';
import settingsShellRoutes from '../../client/pages/settings/shell-routes.js';
import {
  buildAppNavigationCatalog,
  buildRouteNavigation,
  buildSettingsNavigation,
  routeKey,
} from '../../client/routing/route-navigation.js';
import { withSettingsShell } from '../../client/routing/settings-shell.js';
import packageMetadata from '../../package.json' with { type: 'json' };

vi.mock('@nocobase/app-plugin-authentication/client', async (original) => ({
  ...(await original<
    typeof import('@nocobase/app-plugin-authentication/client')
  >()),
  useAuthentication: () => ({
    session: {
      user: { id: 'u1', name: 'Ada Lovelace', email: 'ada@example.com' },
    },
  }),
}));
vi.mock('@nocobase/app-plugin-i18n/client', () => ({
  useSyncServerLocale: () => {},
}));
vi.mock('@nocobase/app-plugin-authorization/client', async (original) => ({
  ...(await original<
    typeof import('@nocobase/app-plugin-authorization/client')
  >()),
  useAuthorizationClient: () => ({ can: async () => true }),
  useAuthorizationRevision: () => 0,
  useCan: () => ({ can: true, isPending: false }),
}));
vi.mock('../../client/layouts/components/header-actions.js', () => ({
  HeaderActions: () => null,
}));
vi.mock('../../client/layouts/components/user-menu.js', () => ({
  UserMenu: () => null,
}));
vi.mock('../../client/theme/theme-account.js', () => ({
  ThemeAccountSync: () => null,
}));

beforeEach(() =>
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
);
afterEach(() => vi.unstubAllGlobals());

const stubLoader = async () => ({ default: () => null });

function buildSampleRoutes(): readonly AppClientRegisteredRoute[] {
  const resolved = resolveAppClientContributions([
    {
      packageName: packageMetadata.name,
      source: 'application',
      routes: [
        defineAppRoutes([
          {
            name: 'home',
            path: '/',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'Home', icon: Home },
            breadcrumb: { title: 'Home' },
            componentLoader: stubLoader,
          },
          {
            name: 'orders',
            path: '/orders',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'Orders', icon: Inbox },
            breadcrumb: { title: 'Orders' },
            componentLoader: stubLoader,
            children: [
              {
                name: 'orderApprovals',
                path: 'approvals',
                auth: 'required',
                authz: 'skip',
                navigation: { title: 'Approvals' },
                breadcrumb: { title: 'Approvals' },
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
            breadcrumb: { title: 'Reports' },
            componentLoader: stubLoader,
          },
        ]),
        settingsShellRoutes,
      ],
    },
    {
      packageName: '@nocobase/app-plugin-mail',
      source: 'plugin',
      routes: defineAppRoutes([
        {
          name: 'mail',
          path: '/mail',
          auth: 'required',
          authz: 'skip',
          navigation: {
            title: 'Mail',
            icon: Mail,
            badge: () => ({ count: 3 }),
            visibility: 'optional',
          },
          breadcrumb: { title: 'Mail' },
          componentLoader: stubLoader,
        },
        {
          name: 'mailTeam',
          path: '/mail/team',
          auth: 'required',
          authz: 'skip',
          navigation: {
            title: 'Team mail',
            icon: Mail,
            visibility: 'optional',
          },
          breadcrumb: { title: 'Team mail' },
          componentLoader: stubLoader,
        },
      ]),
    },
    {
      packageName: '@nocobase/app-plugin-notification-in-app',
      source: 'plugin',
      routes: defineAppRoutes([
        {
          name: 'inbox',
          path: '/inbox',
          auth: 'required',
          authz: 'skip',
          navigation: {
            title: 'Inbox',
            icon: Bell,
            badge: () => ({ count: 5, tone: 'attention' }),
            visibility: 'optional',
          },
          breadcrumb: { title: 'Inbox' },
          componentLoader: stubLoader,
        },
      ]),
    },
    {
      packageName: '@nocobase/app-plugin-users',
      source: 'plugin',
      routes: defineSystemSettingsRoutes([
        {
          parent: SYSTEM_SETTINGS_CATEGORIES.account,
          name: 'settingsUsers',
          path: '/users',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Users', icon: Users, order: 100 },
          breadcrumb: { title: 'Users' },
          componentLoader: stubLoader,
        },
      ]),
    },
    {
      packageName: '@nocobase/app-plugin-authorization',
      source: 'plugin',
      routes: defineSystemSettingsRoutes([
        {
          parent: SYSTEM_SETTINGS_CATEGORIES.account,
          name: 'permissionManagement',
          kind: 'module',
          navigation: {
            title: 'Roles & permissions',
            icon: ShieldCheck,
            order: 200,
          },
          breadcrumb: { title: 'Roles & permissions' },
          children: [
            {
              name: 'settingsRoles',
              path: '/roles',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Roles' },
              breadcrumb: { title: 'Roles' },
              componentLoader: stubLoader,
            },
            {
              name: 'settingsPermissionCheck',
              path: '/permissions/check',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Permission check' },
              breadcrumb: { title: 'Permission check' },
              componentLoader: stubLoader,
            },
          ],
        },
      ]),
    },
    {
      packageName: '@nocobase/app-plugin-scheduler',
      source: 'plugin',
      routes: defineSystemSettingsRoutes([
        {
          parent: SYSTEM_SETTINGS_CATEGORIES.automation,
          name: 'schedules',
          path: '/schedules',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Schedules', icon: CalendarClock, order: 100 },
          breadcrumb: { title: 'Schedules' },
          componentLoader: stubLoader,
        },
      ]),
    },
  ]);
  return withSettingsShell(resolved.routes);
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
      [node.kind]: node.title,
      children: summarize(node.children),
    };
  });
}

describe('appMenu composition primitives', () => {
  it('omits visibility: optional routes from default navigation and buildDefaultAppMenu', () => {
    const routes = buildSampleRoutes();
    const defaultNav = buildRouteNavigation(routes, new Set());
    expect(defaultNav.map((entry) => entry.route.name)).toEqual([
      'home',
      'orders',
      'reports',
      'settingsHome',
    ]);

    const catalog = buildAppNavigationCatalog(routes, new Set());
    expect(catalog.map((entry) => entry.route.name)).toEqual([
      'home',
      'orders',
      'reports',
      'mail',
      'mailTeam',
      'inbox',
    ]);

    const defaults = buildDefaultAppMenu(catalog);
    expect(summarize(defaults)).toEqual([
      { item: 'home' },
      { item: 'orders', children: ['orderApprovals'] },
      { item: 'reports' },
    ]);
  });

  it('pulls optional built-in pages, applies hide + remaining, and promotes settings pages without leaking other settings', () => {
    const routes = buildSampleRoutes();
    const catalog = buildAppNavigationCatalog(routes, new Set());
    const settings = buildSettingsNavigation(routes, new Set());

    const nodes = resolveAppMenu(
      catalog,
      () => [
        item('home'),
        group({
          id: 'workspace',
          title: { 'en-US': 'Workspace', 'zh-CN': '工作台' },
          children: [
            item('@nocobase/app-plugin-mail:mail'),
            item('@nocobase/app-plugin-notification-in-app:inbox'),
            item('@nocobase/app-plugin-scheduler:schedules'),
          ],
        }),
        divider(),
        submenu({
          id: 'empty-sub',
          title: 'Nothing here',
          children: [item('nonexistent')],
        }),
        divider(),
        hide('reports'),
        remaining(),
      ],
      settings,
    );

    expect(summarize(nodes)).toEqual([
      { item: 'home' },
      {
        group: { 'en-US': 'Workspace', 'zh-CN': '工作台' },
        children: [{ item: 'mail' }, { item: 'inbox' }, { item: 'schedules' }],
      },
      '---',
      { item: 'orders', children: ['orderApprovals'] },
    ]);
    expect(firstAppMenuPage(nodes)?.name).toBe('home');
    expect(isPromotedSettingsPath(nodes, routes, '/settings/schedules')).toBe(
      true,
    );
    expect(isPromotedSettingsPath(nodes, routes, '/settings/users')).toBe(
      false,
    );
  });

  it('accepts static JSON MenuEntry arrays, flattens clickable parents, and trims denied entries cleanly', () => {
    const routes = buildSampleRoutes();
    const ordersRoute = routes.find((r) => r.name === 'orders')!;
    const denied = new Set([routeKey(ordersRoute)]);
    const catalog = buildAppNavigationCatalog(routes, denied);

    const staticSpec: AppMenuConfig = [
      divider(),
      group({
        id: 'blocked',
        title: 'Blocked',
        children: [item('orders')],
      }),
      item('home', { title: { 'en-US': 'Start', 'zh-CN': '起始页' } }),
      remaining(),
      divider(),
    ];

    expect(summarize(resolveAppMenu(catalog, staticSpec))).toEqual([
      { item: 'home', title: { 'en-US': 'Start', 'zh-CN': '起始页' } },
      { item: 'reports' },
    ]);

    const fullCatalog = buildAppNavigationCatalog(routes, new Set());
    expect(
      summarize(
        resolveAppMenu(fullCatalog, [item('orders', { flatten: true })]),
      ),
    ).toEqual([{ item: 'orders' }, { item: 'orderApprovals' }]);
  });

  it('tracks promoted tabbed settings modules across all tabs and supports hide() in resolveSettingsMenu', () => {
    const routes = buildSampleRoutes();
    const catalog = buildAppNavigationCatalog(routes, new Set());
    const settings = buildSettingsNavigation(routes, new Set());

    const appNodes = resolveAppMenu(
      catalog,
      [
        item('home'),
        item('@nocobase/app-plugin-authorization:permissionManagement'),
      ],
      settings,
    );
    expect(isPromotedSettingsPath(appNodes, routes, '/settings/roles')).toBe(
      true,
    );
    expect(
      isPromotedSettingsPath(appNodes, routes, '/settings/permissions/check'),
    ).toBe(true);
    expect(promotedSettingsRouteKeys(appNodes).size).toBeGreaterThanOrEqual(2);

    const filteredSettings = resolveSettingsMenu(settings, [
      hide('@nocobase/app-plugin-scheduler:schedules'),
      remaining(),
    ]);
    expect(summarize(filteredSettings)).toEqual([
      { item: 'settingsUsers' },
      { item: 'settingsRoles' },
    ]);

    const promotedKeys = promotedSettingsRouteKeys(appNodes);
    const fullSettings = resolveSettingsMenu(settings);
    expect(
      firstSettingsMenuPage(
        fullSettings,
        (route) => !promotedKeys.has(routeKey(route)),
      )?.name,
    ).toBe('settingsUsers');
  });
});

describe('AppLayout with composable appMenu', () => {
  async function renderShell(
    initialRoute: string,
    customMenu?: AppMenuConfig,
  ): Promise<void> {
    const routes = buildSampleRoutes();
    const sidebarPreference = createAppSidebarPreferenceStore('/test-app');
    await renderWithApp(
      <SidebarPreferenceProvider value={sidebarPreference}>
        <Routes>
          <Route element={<AppLayout routes={routes} appMenu={customMenu} />}>
            <Route path='/' element={<h1>Home page</h1>} />
            <Route path='/mail' element={<h1>Mail workspace</h1>} />
            <Route path='/inbox' element={<h1>Inbox page</h1>} />
            <Route path='/orders' element={<h1>Orders page</h1>} />
            <Route path='/orders/approvals' element={<h1>Approvals page</h1>} />
            <Route path='/reports' element={<h1>Reports page</h1>} />
            <Route
              path='/settings/schedules'
              element={<h1>Schedules settings</h1>}
            />
            <Route path='/settings/roles' element={<h1>Roles settings</h1>} />
            <Route
              path='/settings/permissions/check'
              element={<h1>Permission check settings</h1>}
            />
            <Route path='/settings/users' element={<h1>Users settings</h1>} />
          </Route>
        </Routes>
      </SidebarPreferenceProvider>,
      {
        route: initialRoute,
        namespace: packageMetadata.name,
        namespaces: {
          [packageMetadata.name]: {
            ...enUS,
            Home: 'Home',
            Orders: 'Orders',
            Approvals: 'Approvals',
            Reports: 'Reports',
          },
          '@nocobase/app-plugin-mail': {
            Mail: 'Mail',
            'Team mail': 'Team mail',
          },
          '@nocobase/app-plugin-notification-in-app': {
            Inbox: 'Inbox',
          },
          '@nocobase/app-plugin-users': {
            Users: 'Users',
          },
          '@nocobase/app-plugin-authorization': {
            'Roles & permissions': 'Roles & permissions',
            Roles: 'Roles',
            'Permission check': 'Permission check',
          },
          '@nocobase/app-plugin-scheduler': {
            Schedules: 'Schedules',
          },
        },
        fetch: answerApi(() => ({ data: {} })),
      },
    );
  }

  it('keeps optional pages hidden by default and renders them with badges when included in appMenu', async () => {
    await renderShell('/');
    const defaultNav = await screen.findByRole('navigation', {
      name: 'Application navigation',
    });
    expect(within(defaultNav).queryByRole('link', { name: /Mail/ })).toBeNull();
    expect(
      within(defaultNav).queryByRole('link', { name: /Inbox/ }),
    ).toBeNull();
    expect(
      within(defaultNav).getByRole('link', { name: 'Home' }),
    ).toBeVisible();
  });

  it('keeps a promoted System settings page inside the main sidebar and suppresses the System settings breadcrumb', async () => {
    const user = userEvent.setup();
    const customMenu: AppMenuConfig = [
      item('home'),
      group({
        id: 'workspace',
        title: { 'en-US': 'Workspace', 'zh-CN': '工作台' },
        children: [
          item('@nocobase/app-plugin-mail:mail'),
          item('@nocobase/app-plugin-scheduler:schedules'),
          item('@nocobase/app-plugin-authorization:permissionManagement'),
        ],
      }),
      hide('reports'),
      remaining(),
    ];

    await renderShell('/', customMenu);
    const appNav = await screen.findByRole('navigation', {
      name: 'Application navigation',
    });
    expect(appNav).toHaveAttribute('data-navigation', 'app');
    expect(within(appNav).getByText('Workspace')).toBeVisible();
    // Optional Mail route renders with its unread badge when explicitly included.
    expect(
      within(appNav).getByRole('link', { name: 'Mail · 3' }),
    ).toBeVisible();
    // Hidden default route is omitted even with remaining().
    expect(within(appNav).queryByRole('link', { name: 'Reports' })).toBeNull();

    // Opening a promoted settings page stays in the main application sidebar without switching to settings sidebar.
    await user.click(within(appNav).getByRole('link', { name: 'Schedules' }));
    await screen.findByRole('heading', { name: 'Schedules settings' });
    const navAfter = screen.getByRole('navigation', {
      name: 'Application navigation',
    });
    expect(navAfter).toHaveAttribute('data-navigation', 'app');
    expect(
      within(navAfter).getByRole('link', { name: 'Schedules' }),
    ).toHaveAttribute('aria-current', 'page');

    // Breadcrumb on a promoted settings page omits the synthetic "System settings" wrapper level.
    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(breadcrumb).queryByText('System settings')).toBeNull();
    expect(within(breadcrumb).getByText('Schedules')).toBeVisible();
  });

  it('keeps a promoted tabbed System settings module highlighted across its secondary tabs', async () => {
    const customMenu: AppMenuConfig = [
      item('home'),
      item('@nocobase/app-plugin-authorization:permissionManagement'),
    ];

    await renderShell('/settings/permissions/check', customMenu);
    await screen.findByRole('heading', { name: 'Permission check settings' });
    const appNav = screen.getByRole('navigation', {
      name: 'Application navigation',
    });
    expect(appNav).toHaveAttribute('data-navigation', 'app');
    expect(
      within(appNav).getByRole('link', { name: 'Roles & permissions' }),
    ).toHaveAttribute('aria-current', 'page');
    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(breadcrumb).queryByText('System settings')).toBeNull();
  });

  it('preserves title and icon overrides on submenus and popover child items in desktop icon-only mode', async () => {
    const user = userEvent.setup();
    const routes = buildSampleRoutes();
    const catalog = buildAppNavigationCatalog(routes, new Set());
    const nodes = resolveAppMenu(catalog, [
      submenu({
        id: 'ops',
        title: { 'en-US': 'Operations Hub' },
        icon: CalendarClock,
        children: [
          item('reports', { title: { 'en-US': 'Executive Reports' } }),
        ],
      }),
    ]);

    await renderWithApp(
      <SidebarProvider defaultOpen={false}>
        <ComposedNavigation
          nodes={nodes}
          label='Application navigation'
          selectedKey={undefined}
        />
      </SidebarProvider>,
      {
        route: '/',
        namespace: packageMetadata.name,
        namespaces: {
          [packageMetadata.name]: {
            ...enUS,
            Reports: 'Reports',
          },
        },
        fetch: answerApi(() => ({ data: {} })),
      },
    );

    const trigger = screen.getByRole('button', { name: 'Operations Hub' });
    expect(trigger).toBeVisible();
    await user.hover(trigger);
    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: 'Executive Reports' }),
      ).toBeVisible();
    });
  });

  it('still enters the System settings sidebar for non-promoted settings pages', async () => {
    const customMenu: AppMenuConfig = [
      item('home'),
      item('@nocobase/app-plugin-scheduler:schedules'),
    ];

    await renderShell('/settings/users', customMenu);
    await waitFor(() => {
      const settingsNav = screen.getByRole('navigation', {
        name: 'Settings navigation',
      });
      expect(settingsNav).toHaveAttribute('data-navigation', 'settings');
      expect(
        within(settingsNav).getByRole('link', { name: 'Users' }),
      ).toHaveAttribute('aria-current', 'page');
    });
  });
});
