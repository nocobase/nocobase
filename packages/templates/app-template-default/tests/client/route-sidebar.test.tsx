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
  definePersonalSettingsRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  resolveAppClientContributions,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRegisteredRoute,
  type AppClientRouteSidebar,
  type AppClientRouteSidebarContentLoader,
  type AppClientRouteSidebarContentProps,
} from '@nocobase/app-client/plugins';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FolderKanban, Home, Inbox, List, Plus, Users } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';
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
import { usePageLeave } from '../../client/routing/route-leave-boundary.js';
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

interface RouteOptions {
  /** Guard the Demo root with its own page grant, which the test may deny, and let its lists skip their own check. */
  readonly guardedDemo?: boolean;
  /** Leave the Demo root out of every menu, so only its sidebar shows its pages. */
  readonly demoWithoutNavigation?: boolean;
  /** Let the Demo sidebar draw its own content (`sidebar.contentLoader`) in place of the menu of its children. */
  readonly demoContent?: AppClientRouteSidebarContentLoader;
  /** Replaces the Demo sidebar's primary action, the link to its New demo page. */
  readonly demoAction?: AppClientRouteSidebar['primaryAction'];
  /** Custom back label declared on `sidebar.backLabel`. */
  readonly demoBackLabel?: AppClientRouteSidebar['backLabel'];
  /** Contributes a Pro footer shortcut above Demo admin via `sidebarFooter`. */
  readonly proFooterShortcut?: boolean;
}

function buildRoutes(
  options: RouteOptions = {},
): readonly AppClientRegisteredRoute[] {
  const listAuthz = options.guardedDemo ? { authz: 'skip' as const } : {};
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
            authz: options.guardedDemo ? pageAccess('demo') : 'skip',
            ...(options.demoWithoutNavigation
              ? {}
              : { navigation: { title: 'Demo', icon: FolderKanban } }),
            breadcrumb: { title: 'Demo' },
            sidebar: {
              primaryAction: options.demoAction ?? { routeId: 'demo-new' },
              footerItems: [{ routeId: 'demo-admin', order: 100 }],
              ...(options.demoBackLabel !== undefined
                ? { backLabel: options.demoBackLabel }
                : {}),
              ...(options.demoContent
                ? { contentLoader: options.demoContent }
                : {}),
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
                    ...listAuthz,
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
                    ...listAuthz,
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
        definePersonalSettingsRoutes([
          {
            name: 'profile',
            path: '/profile',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'Profile' },
            componentLoader: async () => ({ default: ProfileSettings }),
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
        ...(options.proFooterShortcut
          ? [
              {
                name: 'demo-pro-rules',
                parent: DEMO,
                path: 'rules',
                auth: 'required' as const,
                authz: 'skip' as const,
                navigation: {
                  title: 'Pro rules',
                  icon: List,
                  visibility: 'optional' as const,
                },
                sidebarFooter: { title: 'nav.rules', order: 10 },
                componentLoader: stubLoader,
              },
            ]
          : []),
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

/**
 * A fresh Demo sidebar content for one test, so no load is cached from another: its loader fails the first `failures`
 * times, and `stats` counts how often the shell loaded and mounted it.
 */
function createDemoContent(failures = 0) {
  const stats = { loads: 0, mounts: 0 };
  function DemoContent({
    routeId,
    collapsed,
    closeMobile,
  }: AppClientRouteSidebarContentProps): ReactElement {
    useEffect(() => {
      stats.mounts += 1;
    }, []);
    return (
      <nav aria-label='Folders'>
        <output data-testid='demo-content'>{`${routeId} collapsed=${collapsed}`}</output>
        <button type='button' onClick={closeMobile}>
          Pick folder
        </button>
      </nav>
    );
  }
  const load: AppClientRouteSidebarContentLoader = async () => {
    stats.loads += 1;
    if (stats.loads <= failures) throw new Error('Network unavailable');
    return { default: DemoContent };
  };
  return { load, stats };
}

function AdminDetail(): ReactElement {
  useNavigationSelection('demo-admin');
  return <h1>Admin detail</h1>;
}

function ProfileSettings(): ReactElement {
  return <h2>Profile settings</h2>;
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

function DraftPage(): ReactElement {
  const leave = usePageLeave(true, false);
  return (
    <>
      <h1>Unsaved draft</h1>
      {leave.dialog}
    </>
  );
}

function DemoDetail(): ReactElement {
  useNavigationSelection('demo-a');
  return <h1>Demo detail</h1>;
}

async function renderShell(
  route: string,
  options: RouteOptions & {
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
              routes={buildRoutes(options)}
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
          <Route path='/demo/rules' element={<h1>Pro rules</h1>} />
          <Route path='/demo/admin-detail' element={<AdminDetail />} />
          <Route path='/demo/draft' element={<DraftPage />} />
          <Route path='/demo/:id' element={<DemoDetail />} />
          <Route path='/settings/users' element={<h1>Users settings</h1>} />
          <Route path='/me/profile' element={<h1>Profile page</h1>} />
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
          Profile: 'Profile',
        },
        '@example/pro': {
          Pro: 'Pro',
          'Pro page': 'Pro page',
          'Pro rules': 'Pro rules',
          nav: { rules: 'Delegation rules' },
        },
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
    expect(
      await within(nav).findByRole('link', { name: 'Demo' }),
    ).toHaveAttribute('href', '/demo');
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
    expect(await within(nav).findByText('Lists')).toBeVisible();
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
      (await within(nav).findAllByRole('link')).map((link) => link.textContent),
    ).toEqual(['Pro page', 'Second']);
  });

  it('keeps the route in the main sidebar when sidebarMenus turns its sidebar off', async () => {
    await renderShell('/demo/a', { sidebarMenus: { demo: false } });
    const nav = await screen.findByRole('navigation', {
      name: 'Application navigation',
    });
    expect(
      await within(nav).findByRole('link', { name: 'Demo A · 2' }),
    ).toBeVisible();
    expect(activeSidebar()).toBe('none');
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('returns one sidebar area at a time across settings without looping', async () => {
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
    // Leaving system settings returns to the workspace page left behind, not straight past it.
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/demo/b',
    );
    // Returning to the workspace area truncates the stack so Back still leads to the app page without looping.
    await go('/demo/a');
    expect(await workspaceNav()).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/orders?tab=open',
    );
  });

  it('strips the personal settings overlay param without altering unrelated query parameters', async () => {
    await renderShell('/orders?q=hello%20world&flag');
    await go('/demo/a');
    expect(await screen.findByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/orders?q=hello%20world&flag',
    );
    await go('/orders?tab=open');
    await go('/orders?tab=open&personalSettings=profile');
    await go('/demo/a');
    expect(await screen.findByRole('link', { name: 'Back' })).toHaveAttribute(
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

  /** The row the expanded sidebar gives the primary action, when it shows one. */
  const topRow = () =>
    document.querySelector<HTMLElement>('[data-slot="route-sidebar-top"]');

  it('places Back with the workspace title and compact brand mark in the header, giving the primary action full width', async () => {
    const user = userEvent.setup();
    await renderShell('/demo/a');
    await screen.findByRole('link', { name: 'New demo' });
    const back = screen.getByRole('link', { name: 'Back' });
    expect(back).toHaveAttribute('data-slot', 'sidebar-back-header');
    expect(back).toHaveTextContent('Demo');
    const compactBrand = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-header-brand-mark"]',
    );
    expect(compactBrand).not.toBeNull();
    expect(compactBrand).toHaveAttribute('href', '/');
    expect(back.parentElement).toContainElement(compactBrand);
    expect(
      within(topRow()!)
        .getAllByRole('link')
        .map((link) => link.getAttribute('aria-label') ?? link.textContent),
    ).toEqual(['New demo']);
    await user.click(
      screen.getByRole('button', { name: 'Collapse navigation' }),
    );
    expect(topRow()).toBeNull();
    expect(
      document.querySelector('[data-slot="sidebar-header-brand-mark"]'),
    ).toBeNull();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveTextContent('');
    expect(screen.getByRole('link', { name: 'New demo' })).toHaveAttribute(
      'data-sidebar',
      'menu-button',
    );
  });

  it('names Back in a tooltip on hover and keyboard focus only while the sidebar is collapsed', async () => {
    const user = userEvent.setup();
    await renderShell('/demo/a', {
      demoBackLabel: { 'en-US': 'Return to workspace' },
    });
    const back = () =>
      screen.getByRole('link', { name: 'Return to workspace' });
    const home = screen.getByRole('link', { name: 'NocoBase home' });
    for (const link of [back(), home]) {
      await user.hover(link);
      act(() => link.focus());
      // Long enough for a tooltip without delay to open.
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(screen.queryByRole('tooltip')).toBeNull();
      await user.unhover(link);
    }

    await user.click(
      screen.getByRole('button', { name: 'Collapse navigation' }),
    );
    await user.hover(back());
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Return to workspace',
    );
    await user.unhover(back());
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());

    act(() => (document.activeElement as HTMLElement).blur());
    await user.tab();
    expect(back()).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Return to workspace',
    );
  });

  it.each([
    ['Back', '/orders'],
    ['NocoBase home', '/'],
  ])(
    'asks before %s in the sidebar header leaves a page with unsaved changes',
    async (name, destination) => {
      const user = userEvent.setup();
      await renderShell('/orders');
      await go('/demo/draft');
      await screen.findByRole('heading', { name: 'Unsaved draft' });
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', destination);

      await user.click(link);
      let question = await screen.findByRole('alertdialog');
      await user.click(
        within(question).getByRole('button', { name: 'Cancel' }),
      );
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(
        screen.getByRole('heading', { name: 'Unsaved draft' }),
      ).toBeVisible();

      await user.click(screen.getByRole('link', { name }));
      question = await screen.findByRole('alertdialog');
      await user.click(
        within(question).getByRole('button', { name: 'Confirm' }),
      );
      await waitFor(() => expect(activeSidebar()).toBe('none'));
      expect(
        screen.queryByRole('heading', { name: 'Unsaved draft' }),
      ).toBeNull();
    },
  );

  it('keeps Back in the header and omits the top action row while no primary action shows', async () => {
    authorization.client.can = () => new Promise<boolean>(() => {});
    await renderShell('/demo/a', {
      demoBackLabel: { 'en-US': 'Return to workspace' },
    });
    expect(topRow()).toBeNull();
    const topSection = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-top-section"]',
    );
    expect(topSection).not.toBeNull();
    expect(topSection).toHaveAttribute('data-sidebar', 'header');
    // jsdom loads no styles: `:empty` matches only without any child node, and `empty:hidden` then drops the section's
    // padding and border.
    expect(topSection).toBeEmptyDOMElement();
    expect(topSection).toHaveClass('empty:hidden');
    const back = screen.getByRole('link', { name: 'Return to workspace' });
    expect(back).toHaveAttribute('data-slot', 'sidebar-back-header');
    expect(back).toHaveTextContent('Demo');
  });

  it('draws the top section divider only while the sidebar menu is scrolled', async () => {
    await renderShell('/demo/a');
    const topSection = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-top-section"]',
    );
    const sidebarContent = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-content"]',
    );
    expect(topSection).not.toBeNull();
    expect(sidebarContent).not.toBeNull();
    expect(topSection).toHaveClass('border-transparent');
    expect(topSection).not.toHaveClass('border-sidebar-border');

    sidebarContent!.scrollTop = 24;
    fireEvent.scroll(sidebarContent!);
    expect(topSection).toHaveClass('border-sidebar-border');
    expect(topSection).not.toHaveClass('border-transparent');

    sidebarContent!.scrollTop = 0;
    fireEvent.scroll(sidebarContent!);
    expect(topSection).toHaveClass('border-transparent');
    expect(topSection).not.toHaveClass('border-sidebar-border');
  });

  it('runs a primary action in place, following what its hook answers', async () => {
    vi.stubGlobal('innerWidth', 390);
    const user = userEvent.setup();
    const onSelect = vi.fn();
    let show: (state: 'hidden' | 'disabled' | 'ready') => void;
    function useAction() {
      const [state, setState] = useState<'hidden' | 'disabled' | 'ready'>(
        'hidden',
      );
      useEffect(() => {
        show = setState;
      }, []);
      return state === 'hidden'
        ? undefined
        : { onSelect, disabled: state === 'disabled' };
    }
    await renderShell('/demo/a', {
      demoAction: { title: 'New demo', useAction },
    });
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    const sheet = await screen.findByRole('dialog', { name: 'Demo' });
    expect(topRow()).toBeNull();
    expect(within(sheet).getByRole('link', { name: 'Back' })).toBeVisible();

    act(() => show('disabled'));
    const action = within(topRow()!).getByRole('button', { name: 'New demo' });
    expect(action).toHaveAttribute('aria-disabled', 'true');
    action.focus();
    await user.keyboard('{Enter}');
    expect(onSelect).not.toHaveBeenCalled();
    // A finger's target in the phone sheet header, without the compact desktop brand mark, leaving the primary action full width.
    const sheetBack = within(sheet).getByRole('link', { name: 'Back' });
    expect(sheetBack).toHaveAttribute('data-slot', 'sidebar-back-header');
    expect(sheetBack).toHaveClass('min-h-[44px]');
    expect(topRow()!).not.toContainElement(sheetBack);
    expect(
      sheet.querySelector('[data-slot="sidebar-header-brand-mark"]'),
    ).toBeNull();

    act(() => show('ready'));
    await user.click(within(sheet).getByRole('button', { name: 'New demo' }));
    expect(onSelect).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Demo' })).toBeNull(),
    );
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
      await user.click(await within(sheet).findByRole('link', { name }));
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

  it('gives System and Personal settings pages precedence over the route sidebar', async () => {
    await renderShell('/orders');
    await go('/demo/a');
    expect(await workspaceNav()).toBeVisible();
    await go('/settings/users');
    expect(
      await screen.findByRole('navigation', { name: 'Settings navigation' }),
    ).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Demo' })).toBeNull();
    await go('/demo/a');
    await go('/me/profile');
    expect(
      await screen.findByRole('heading', { name: 'Profile page' }),
    ).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Demo' })).toBeNull();
    // Personal settings step back to the workspace left behind, which in turn steps back to the business page.
    const personalBack = screen.getByRole('link', { name: 'Back' });
    expect(personalBack).toHaveAttribute('href', '/demo/a');
    fireEvent.click(personalBack);
    expect(await workspaceNav()).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/orders',
    );
  });

  it('opens the personal settings dialog over the route sidebar without remounting it or its page', async () => {
    await renderShell('/demo/a');
    const nav = await workspaceNav();
    const page = screen.getByTestId('active-sidebar');
    await go('/demo/a?personalSettings=profile');
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByRole('heading', { name: 'Profile settings' }),
    ).toBeVisible();
    // The same elements stay in place behind the dialog: neither the sidebar nor the page mounted again.
    expect(screen.getByRole('navigation', { name: 'Demo', hidden: true })).toBe(
      nav,
    );
    expect(screen.getByTestId('active-sidebar')).toBe(page);
    expect(page).toHaveTextContent(DEMO);
  });

  it('shows nothing of a route sidebar whose root the viewer may not open, even pages that skip their own check', async () => {
    const can = vi.fn((check: unknown) =>
      Promise.resolve(
        JSON.stringify(check) !== JSON.stringify(pageAccess('demo')),
      ),
    );
    authorization.client.can = can;
    await renderShell('/demo/a', { guardedDemo: true });
    const sidebar = screen.getByRole('complementary', { name: 'Demo' });
    await waitFor(() => expect(can).toHaveBeenCalled());
    await act(async () => {});
    expect(within(sidebar).queryByRole('link', { name: /Demo A/ })).toBeNull();
    expect(within(sidebar).queryByRole('link', { name: 'Demo B' })).toBeNull();
    expect(within(sidebar).queryByText('Pro page')).toBeNull();
    expect(
      within(sidebar).queryByRole('link', { name: 'New demo' }),
    ).toBeNull();
    expect(
      within(sidebar).queryByRole('link', { name: 'Demo admin' }),
    ).toBeNull();
  });

  it('keeps the pages of a route sidebar without a menu entry of its own out of the main menu', async () => {
    const mainNav = () =>
      screen.findByRole('navigation', { name: 'Application navigation' });
    const sidebarPages = /Demo A|Demo B|Pro page/;

    await renderShell('/', { demoWithoutNavigation: true });
    const nav = await mainNav();
    expect(
      await within(nav).findByRole('link', { name: 'Orders' }),
    ).toBeVisible();
    expect(within(nav).queryByRole('link', { name: sidebarPages })).toBeNull();
    expect(within(nav).queryByText('Pro')).toBeNull();
    // Its own sidebar still lists them.
    await go('/demo/a');
    expect(
      await within(await workspaceNav()).findByRole('link', {
        name: 'Demo A · 2',
      }),
    ).toBeVisible();
  });

  it('leaves a route sidebar page out of the main menu even when appMenu names it', async () => {
    await renderShell('/', {
      demoWithoutNavigation: true,
      appMenu: [item('home'), item(DEMO), item('demo-a'), remaining()],
    });
    const nav = await screen.findByRole('navigation', {
      name: 'Application navigation',
    });
    expect(
      await within(nav).findByRole('link', { name: 'Orders' }),
    ).toBeVisible();
    expect(
      within(nav).queryByRole('link', { name: /Demo A|Demo B|Pro page/ }),
    ).toBeNull();
  });

  it('puts the pages back in the main menu when sidebarMenus turns off a sidebar without a menu entry', async () => {
    await renderShell('/', {
      demoWithoutNavigation: true,
      sidebarMenus: { demo: false },
    });
    const nav = await screen.findByRole('navigation', {
      name: 'Application navigation',
    });
    expect(
      await within(nav).findByRole('link', { name: 'Demo A · 2' }),
    ).toBeVisible();
    expect(within(nav).getByRole('link', { name: 'Pro page' })).toBeVisible();
  });
});

describe('route sidebar content', () => {
  const content = () => screen.findByTestId('demo-content');
  const failure = () => screen.findByRole('alert');
  // The content suspends while it loads; rendering inside an awaited act lets React retry it once the load settles,
  // as it does in the browser (a render in a synchronous act leaves that retry queued).
  const renderContentShell = (
    route: string,
    options: Parameters<typeof renderShell>[1],
  ): Promise<void> => act(() => renderShell(route, options));

  it('loads the content only inside the subtree and keeps it mounted across its pages', async () => {
    const demo = createDemoContent();
    await renderContentShell('/orders', { demoContent: demo.load });
    await screen.findByRole('navigation', { name: 'Application navigation' });
    expect(demo.stats.loads).toBe(0);

    await go('/demo/a');
    expect(await content()).toHaveTextContent(`${DEMO} collapsed=false`);
    const element = screen.getByTestId('demo-content');
    expect(
      document.querySelector(`[data-route-sidebar-content="${DEMO}"]`),
    ).not.toBeNull();
    // The content replaces the menu of the route's children, so none of them shows.
    expect(screen.queryByRole('navigation', { name: 'Demo' })).toBeNull();
    const sidebar = screen.getByRole('complementary', { name: 'Demo' });
    expect(within(sidebar).queryByRole('link', { name: /Demo A/ })).toBeNull();
    expect(activeSidebar()).toBe(DEMO);

    await go('/demo/b');
    expect(
      await screen.findByRole('heading', { name: 'Demo B page' }),
    ).toBeVisible();
    expect(screen.getByTestId('demo-content')).toBe(element);
    expect(demo.stats.loads).toBe(1);
    expect(demo.stats.mounts).toBe(1);
  });

  it('keeps the way back, the primary action and the footer items around the content', async () => {
    await renderContentShell('/orders', {
      demoContent: createDemoContent().load,
    });
    await go('/demo/admin-detail');
    await content();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/orders',
    );
    expect(
      await screen.findByRole('link', { name: 'New demo' }),
    ).toHaveAttribute('href', '/demo/new');
    // A page's declared selection highlights the footer item it names.
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Demo admin' })).toHaveAttribute(
        'aria-current',
        'page',
      ),
    );
  });

  it('tells the content when the desktop sidebar collapses', async () => {
    const user = userEvent.setup();
    await renderContentShell('/demo/a', {
      demoContent: createDemoContent().load,
    });
    expect(await content()).toHaveTextContent('collapsed=false');
    await user.click(
      screen.getByRole('button', { name: 'Collapse navigation' }),
    );
    expect(screen.getByTestId('demo-content')).toHaveTextContent(
      'collapsed=true',
    );
  });

  it('closes the phone drawer from the content, keeping the page behind it', async () => {
    vi.stubGlobal('innerWidth', 390);
    const user = userEvent.setup();
    await renderContentShell('/demo/a', {
      demoContent: createDemoContent().load,
    });
    const page = screen.getByTestId('active-sidebar');
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    const sheet = await screen.findByRole('dialog', { name: 'Demo' });
    expect(await within(sheet).findByTestId('demo-content')).toHaveTextContent(
      'collapsed=false',
    );
    await user.click(
      within(sheet).getByRole('button', { name: 'Pick folder' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Demo' })).toBeNull(),
    );
    expect(screen.getByTestId('active-sidebar')).toBe(page);
  });

  it('neither loads nor mounts the content when sidebarMenus turns the sidebar off', async () => {
    const demo = createDemoContent();
    await renderContentShell('/demo/a', {
      demoContent: demo.load,
      sidebarMenus: { demo: false },
    });
    const nav = await screen.findByRole('navigation', {
      name: 'Application navigation',
    });
    expect(
      await within(nav).findByRole('link', { name: 'Demo A · 2' }),
    ).toBeVisible();
    expect(activeSidebar()).toBe('none');
    expect(document.querySelector('[data-route-sidebar-content]')).toBeNull();
    expect(demo.stats.loads).toBe(0);
  });

  it('stops loading after a failure and keeps the rest of the sidebar usable', async () => {
    const demo = createDemoContent(Infinity);
    await renderContentShell('/orders', { demoContent: demo.load });
    await go('/demo/a');
    expect(await failure()).toHaveTextContent(
      'Unable to load this navigation.',
    );
    expect(screen.queryByTestId('demo-content')).toBeNull();
    // Moving between the route's pages re-renders the shell without loading again.
    await go('/demo/b');
    expect(
      await screen.findByRole('heading', { name: 'Demo B page' }),
    ).toBeVisible();
    expect(screen.getByRole('alert')).toBeVisible();
    expect(demo.stats.loads).toBe(1);
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/orders',
    );
    expect(
      await screen.findByRole('link', { name: 'New demo' }),
    ).toHaveAttribute('href', '/demo/new');
    expect(
      await screen.findByRole('link', { name: 'Demo admin' }),
    ).toHaveAttribute('href', '/demo/admin');
  });

  it('loads the content again when the viewer retries', async () => {
    const user = userEvent.setup();
    const demo = createDemoContent(1);
    await renderContentShell('/demo/a', { demoContent: demo.load });
    await failure();
    const retry = screen.getByRole('button', { name: 'Retry' });
    await act(() => user.click(retry));
    expect(await content()).toHaveTextContent(`${DEMO} collapsed=false`);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(demo.stats.loads).toBe(2);
  });

  it('offers a full reload once a retry fails too', async () => {
    const user = userEvent.setup();
    const demo = createDemoContent(2);
    await renderContentShell('/demo/a', { demoContent: demo.load });
    await failure();
    expect(screen.queryByRole('button', { name: 'Reload page' })).toBeNull();
    const retry = screen.getByRole('button', { name: 'Retry' });
    await act(() => user.click(retry));
    expect(
      await screen.findByRole('button', { name: 'Reload page' }),
    ).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'It still could not be loaded.',
    );
    expect(demo.stats.loads).toBe(2);
  });

  it('loads the content again when the viewer leaves the route and comes back', async () => {
    const demo = createDemoContent(1);
    await renderContentShell('/demo/a', { demoContent: demo.load });
    await failure();
    await go('/orders');
    expect(
      await screen.findByRole('navigation', { name: 'Application navigation' }),
    ).toBeVisible();
    await go('/demo/a');
    expect(await content()).toHaveTextContent(`${DEMO} collapsed=false`);
    expect(demo.stats.loads).toBe(2);
  });

  it('renders plugin sidebarFooter contributions alongside host footerItems in order, with their own namespace and active state', async () => {
    const demo = createDemoContent();
    await renderContentShell('/demo/rules', {
      demoContent: demo.load,
      proFooterShortcut: true,
    });
    const footer = await waitFor(() => {
      const node = document.querySelector<HTMLElement>(
        '[data-sidebar-footer-items]',
      );
      expect(node).not.toBeNull();
      return node!;
    });
    await waitFor(() => {
      const links = within(footer).getAllByRole('link');
      expect(links.map((el) => el.textContent)).toEqual([
        'Delegation rules',
        'Demo admin',
      ]);
    });
    expect(
      within(footer).getByRole('link', { name: 'Delegation rules' }),
    ).toHaveAttribute('aria-current', 'page');
  });
});
