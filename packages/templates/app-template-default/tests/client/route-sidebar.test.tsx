import {
  hide,
  item,
  remaining,
  useNavigationSelection,
  useRouteSidebarActive,
  type AppMenuConfig,
  type SidebarMenusConfig,
} from '@nocobase/app-client';
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  resolveAppClientContributions,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FolderKanban, Home, Inbox, List, Plus, Users } from 'lucide-react';
import { useEffect, type ReactElement } from 'react';
import {
  Route,
  Routes,
  useNavigate,
  type NavigateFunction,
} from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppLayout } from '../../client/layouts/app-layout.js';
import {
  createAppSidebarPreferenceStore,
  SidebarPreferenceProvider,
} from '../../client/layouts/use-sidebar-preference.js';
import enUS from '../../client/locales/en-US.js';
import settingsShellRoutes from '../../client/pages/settings/shell-routes.js';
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
// One stable client, so the shell's permission check runs once; a test may deny guarded pages or hold the answer back.
const authorization = vi.hoisted(() => ({
  client: { can: (_check: unknown): Promise<boolean> => Promise.resolve(true) },
}));
vi.mock('@nocobase/app-plugin-authorization/client', async (original) => ({
  ...(await original<
    typeof import('@nocobase/app-plugin-authorization/client')
  >()),
  useAuthorizationClient: () => authorization.client,
  useAuthorizationRevision: () => 0,
  useCan: () => ({ can: true, isPending: false }),
}));
vi.mock('../../client/layouts/components/header-actions.js', () => ({
  HeaderActions: () => null,
}));
vi.mock('../../client/theme/theme-account.js', () => ({
  ThemeAccountSync: () => null,
}));

const APP = packageMetadata.name;
const DEMO = `${APP}:demo`;
const PREFERENCE_KEY = 'nocobase:sidebar:collapsed:app:/test-app';

beforeEach(() =>
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
);
afterEach(() => {
  vi.unstubAllGlobals();
  authorization.client.can = () => Promise.resolve(true);
  sessionStorage.clear();
  localStorage.clear();
});

const stubLoader = async () => ({ default: () => null });

function buildRoutes(): readonly AppClientRegisteredRoute[] {
  const resolved = resolveAppClientContributions([
    {
      packageName: APP,
      source: 'application',
      routes: [
        defineAppRoutes([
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
            navigation: { title: 'Orders', icon: Inbox },
            componentLoader: stubLoader,
          },
          {
            name: 'demo',
            path: '/demo',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'Demo', icon: FolderKanban },
            breadcrumb: { title: 'Demo' },
            sidebar: {
              primaryAction: { routeId: 'demo-new' },
              footerItems: [{ routeId: 'demo-admin' }],
            },
            componentLoader: stubLoader,
            children: [
              {
                name: 'demo-lists',
                navigation: { title: 'Lists', order: 10 },
                children: [
                  {
                    name: 'demo-a',
                    path: 'a',
                    navigation: {
                      title: 'Demo A',
                      icon: List,
                      badge: () => ({ count: 2 }),
                    },
                    componentLoader: stubLoader,
                  },
                  {
                    name: 'demo-b',
                    path: 'b',
                    navigation: { title: 'Demo B', icon: List },
                    componentLoader: stubLoader,
                  },
                ],
              },
              {
                name: 'demo-new',
                path: 'new',
                navigation: {
                  title: 'New demo',
                  icon: Plus,
                  visibility: 'optional',
                },
                componentLoader: stubLoader,
              },
              {
                name: 'demo-admin',
                path: 'admin',
                // Guarded, so a test can deny it or hold its check back.
                authz: 'unrestricted',
                navigation: { title: 'Demo admin', visibility: 'optional' },
                componentLoader: stubLoader,
              },
              {
                name: 'demo-detail',
                path: ':id',
                breadcrumb: { title: 'Detail' },
                componentLoader: stubLoader,
              },
            ],
          },
        ]),
        settingsShellRoutes,
      ],
    },
    {
      // Another package joins the sidebar with an ordinary parent, adding no URL segment of its own.
      packageName: '@example/pro',
      source: 'plugin',
      routes: defineAppRoutes([
        {
          name: 'demo-pro',
          parent: DEMO,
          navigation: { title: 'Pro', order: 100 },
          children: [
            {
              name: 'demo-pro-page',
              path: 'pro',
              navigation: { title: 'Pro page', icon: List },
              componentLoader: stubLoader,
            },
          ],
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
  ]);
  return withSettingsShell(resolved.routes);
}

let navigateTo: NavigateFunction | undefined;
function NavigateProbe(): null {
  const navigate = useNavigate();
  useEffect(() => {
    navigateTo = navigate;
  }, [navigate]);
  return null;
}
async function go(to: string): Promise<void> {
  await act(async () => {
    await navigateTo!(to);
  });
}

function ActiveSidebar(): ReactElement {
  return (
    <output data-testid='active-sidebar'>
      {useRouteSidebarActive() ?? 'none'}
    </output>
  );
}

function DemoDetail(): ReactElement {
  useNavigationSelection('demo-a');
  return <h1>Demo detail</h1>;
}

async function renderShell(
  route: string,
  options: {
    readonly appMenu?: AppMenuConfig;
    readonly sidebarMenus?: SidebarMenusConfig;
  } = {},
): Promise<void> {
  await renderWithApp(
    <SidebarPreferenceProvider
      value={createAppSidebarPreferenceStore('/test-app')}
    >
      <NavigateProbe />
      <Routes>
        <Route
          element={
            <AppLayout
              routes={buildRoutes()}
              appMenu={options.appMenu}
              sidebarMenus={options.sidebarMenus}
            />
          }
        >
          <Route path='/' element={<ActiveSidebar />} />
          <Route path='/orders' element={<ActiveSidebar />} />
          <Route path='/demo/a' element={<ActiveSidebar />} />
          <Route path='/demo/b' element={<h1>Demo B page</h1>} />
          <Route path='/demo/new' element={<h1>New demo page</h1>} />
          <Route path='/demo/admin' element={<h1>Demo admin page</h1>} />
          <Route path='/demo/pro' element={<h1>Pro page</h1>} />
          <Route path='/demo/:id' element={<DemoDetail />} />
          <Route path='/settings/users' element={<h1>Users settings</h1>} />
        </Route>
      </Routes>
    </SidebarPreferenceProvider>,
    {
      route,
      namespace: APP,
      namespaces: {
        [APP]: {
          ...enUS,
          Home: 'Home',
          Orders: 'Orders',
          Demo: 'Demo',
          Lists: 'Lists',
          'Demo A': 'Demo A',
          'Demo B': 'Demo B',
          'New demo': 'New demo',
          'Demo admin': 'Demo admin',
          Detail: 'Detail',
        },
        '@example/pro': { Pro: 'Pro', 'Pro page': 'Pro page' },
        '@nocobase/app-plugin-users': { Users: 'Users' },
      },
      fetch: answerApi(() => ({ data: {} })),
    },
  );
}

const workspaceNav = () => screen.findByRole('navigation', { name: 'Demo' });
const activeSidebar = () => screen.getByTestId('active-sidebar').textContent;

describe('route sidebar', () => {
  it('keeps the sidebar route one entry of the main menu without its children', async () => {
    await renderShell('/', { appMenu: [item('home'), item(DEMO)] });
    const nav = await screen.findByRole('navigation', {
      name: 'Application navigation',
    });
    expect(nav).toHaveAttribute('data-navigation', 'app');
    expect(within(nav).getByRole('link', { name: 'Demo' })).toHaveAttribute(
      'href',
      '/demo',
    );
    expect(within(nav).queryByRole('link', { name: /Demo A/ })).toBeNull();
    expect(activeSidebar()).toBe('none');
    expect(document.querySelector('[data-workspace-sidebar]')).toBeNull();
  });

  it('switches to the route sidebar inside its subtree and back to the main menu outside it', async () => {
    await renderShell('/demo/a');
    const nav = await workspaceNav();
    expect(nav).toHaveAttribute('data-navigation', 'workspace');
    expect(activeSidebar()).toBe(DEMO);
    expect(
      document.querySelector(`[data-workspace-sidebar="${DEMO}"]`),
    ).not.toBeNull();
    expect(within(nav).getByText('Lists')).toBeVisible();
    expect(
      within(nav).getByRole('link', { name: 'Demo A · 2' }),
    ).toHaveAttribute('aria-current', 'page');
    // The other package's group and page, with the sidebar route's URL.
    expect(within(nav).getByText('Pro')).toBeVisible();
    expect(within(nav).getByRole('link', { name: 'Pro page' })).toHaveAttribute(
      'href',
      '/demo/pro',
    );
    // Optional pages stay out of the menu: the primary action and the footer show them instead.
    expect(within(nav).queryByRole('link', { name: 'New demo' })).toBeNull();
    expect(
      await screen.findByRole('link', { name: 'New demo' }),
    ).toHaveAttribute('href', '/demo/new');
    expect(
      await screen.findByRole('link', { name: 'Demo admin' }),
    ).toHaveAttribute('href', '/demo/admin');
    expect(screen.getByRole('link', { name: 'Back' })).toBeVisible();
    // The main sidebar's System settings entry gives way to the footer items.
    expect(screen.queryByRole('link', { name: 'System settings' })).toBeNull();

    await go('/');
    expect(
      await screen.findByRole('navigation', { name: 'Application navigation' }),
    ).toBeVisible();
    expect(activeSidebar()).toBe('none');
    expect(screen.queryByRole('link', { name: 'New demo' })).toBeNull();
  });

  it('marks the primary action current on its page', async () => {
    await renderShell('/orders');
    await go('/demo/new');
    const sidebar = await screen.findByRole('complementary', { name: 'Demo' });
    expect(
      await within(sidebar).findByRole('link', { name: 'New demo' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('shows administration links only once their permission check admits the viewer', async () => {
    authorization.client.can = (check) =>
      Promise.resolve(check !== 'unrestricted');
    await renderShell('/demo/a');
    await workspaceNav();
    expect(await screen.findByRole('link', { name: 'New demo' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Demo admin' })).toBeNull();
  });

  it('shows neither the primary action nor the footer items while permissions load', async () => {
    authorization.client.can = () => new Promise<boolean>(() => {});
    await renderShell('/demo/a');
    expect(
      screen.getByRole('complementary', { name: 'Demo' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'New demo' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Demo admin' })).toBeNull();
  });

  it('arranges the sidebar with sidebarMenus', async () => {
    await renderShell('/demo/b', {
      sidebarMenus: {
        [DEMO]: [
          item('demo-pro-page'),
          item('demo-b', { title: { 'en-US': 'Second' } }),
          hide('demo-a'),
          remaining(),
        ],
      },
    });
    const nav = await workspaceNav();
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Pro page', 'Second']);
  });

  it('keeps the route in the main sidebar when sidebarMenus turns its sidebar off', async () => {
    await renderShell('/demo/a', { sidebarMenus: { demo: false } });
    const nav = await screen.findByRole('navigation', {
      name: 'Application navigation',
    });
    expect(within(nav).getByRole('link', { name: 'Demo A · 2' })).toBeVisible();
    expect(activeSidebar()).toBe('none');
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('returns to the page the viewer left, across settings, without looping', async () => {
    await renderShell('/orders?tab=open');
    await go('/demo/a');
    await go('/demo/b');
    expect(await screen.findByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/orders?tab=open',
    );
    await go('/settings/users');
    expect(
      await screen.findByRole('navigation', { name: 'Settings navigation' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/orders?tab=open',
    );
    await go('/demo/a');
    expect(await workspaceNav()).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/orders?tab=open',
    );
  });

  it('leads home from a route sidebar page the document opened on', async () => {
    sessionStorage.setItem('nocobase:settings-return-to', '/orders');
    await renderShell('/demo/a');
    expect(await screen.findByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('highlights the entry a detail page declares and the URL again after it', async () => {
    await renderShell('/orders');
    await go('/demo/42');
    expect(
      await screen.findByRole('heading', { name: 'Demo detail' }),
    ).toBeVisible();
    const nav = await workspaceNav();
    await waitFor(() =>
      expect(
        within(nav).getByRole('link', { name: 'Demo A · 2' }),
      ).toHaveAttribute('aria-current', 'page'),
    );
    await go('/demo/b');
    await waitFor(() =>
      expect(within(nav).getByRole('link', { name: 'Demo B' })).toHaveAttribute(
        'aria-current',
        'page',
      ),
    );
    expect(
      within(nav).getByRole('link', { name: 'Demo A · 2' }),
    ).not.toHaveAttribute('aria-current');
  });

  it('keeps the primary action as an icon with its tooltip and counts as dots in the icon mode', async () => {
    localStorage.setItem(PREFERENCE_KEY, 'true');
    await renderShell('/demo/a');
    const nav = await workspaceNav();
    const action = await screen.findByRole('link', { name: 'New demo' });
    expect(action).toHaveAttribute('data-sidebar', 'menu-button');
    expect(action.querySelector('svg')).not.toBeNull();
    expect(
      nav.querySelector('[data-slot="navigation-badge-dot"]'),
    ).not.toBeNull();
  });

  it('closes the phone sheet when the primary action, an entry, a footer item or Back is chosen', async () => {
    vi.stubGlobal('innerWidth', 390);
    const user = userEvent.setup();
    await renderShell('/orders');
    await go('/demo/a');
    for (const [name, heading] of [
      ['Demo B', 'Demo B page'],
      ['New demo', 'New demo page'],
      ['Demo admin', 'Demo admin page'],
    ] as const) {
      await user.click(screen.getByRole('button', { name: 'Open navigation' }));
      const sheet = await screen.findByRole('dialog', { name: 'Demo' });
      await user.click(within(sheet).getByRole('link', { name }));
      expect(
        await screen.findByRole('heading', { name: heading }),
      ).toBeVisible();
      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Demo' })).toBeNull(),
      );
    }
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    const sheet = await screen.findByRole('dialog', { name: 'Demo' });
    await user.click(within(sheet).getByRole('link', { name: 'Back' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(activeSidebar()).toBe('none');
  });

  it('gives System settings precedence and keeps the sidebar for query changes on its page', async () => {
    await renderShell('/demo/a');
    expect(await workspaceNav()).toBeVisible();
    await go('/demo/a?personal=preferences');
    expect(await workspaceNav()).toBeVisible();
    expect(activeSidebar()).toBe(DEMO);
    await go('/settings/users');
    expect(
      await screen.findByRole('navigation', { name: 'Settings navigation' }),
    ).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Demo' })).toBeNull();
  });
});
