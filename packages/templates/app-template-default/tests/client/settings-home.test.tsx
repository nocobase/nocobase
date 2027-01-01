import {
  authorizationPages,
  registeredPluginRoutes,
} from '../helpers/plugin-routes.js';
import packageMetadata from '../../package.json' with { type: 'json' };
import { createAuthenticatedClientRenderer } from '../helpers/authenticated-client.js';
import {
  defineSystemSettingsRoutes,
  resolveAppClientContributions,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarProvider } from '#components/ui/sidebar';
import { Breadcrumbs } from '../../client/components/breadcrumbs.js';
import SettingsHomePage from '../../client/pages/settings/settings-home.js';
import userEvent from '@testing-library/user-event';
import { ListFeedback } from '../../client/components/list-feedback.js';
import { SettingsModulePage } from '../../client/pages/settings/settings-module-page.js';
import shellRoutes from '../../client/pages/settings/shell-routes.js';
import { RouteTreeProvider } from '../../client/routing/route-context.js';
import {
  routeKey,
  useRouteNavigation,
} from '../../client/routing/route-navigation.js';
import { withSettingsShell } from '../../client/routing/settings-shell.js';

const renderAuthenticatedClient = createAuthenticatedClientRenderer();

// A module with several views, as an application registers one: its pages are the tabs of `SettingsModulePage`. Its
// copy borrows existing locale keys, because the test i18n runtime refuses a missing translation.
const componentLoader = async () => ({ default: () => null });
const sampleRoutes = defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.automation,
    kind: 'module',
    name: 'sampleModule',
    navigation: {
      title: 'settings.permissionManagement',
      description: 'settings.permissionManagementDescription',
    },
    breadcrumb: { title: 'settings.permissionManagement' },
    children: (['users', 'roles'] as const).map((view) => ({
      name: view === 'users' ? 'sampleUsers' : 'sampleRoles',
      path: `/sample/${view}`,
      auth: 'required' as const,
      authz: 'unrestricted' as const,
      navigation: { title: `settings.${view}` },
      breadcrumb: { title: `settings.${view}` },
      componentLoader,
    })),
  },
]);

function SamplePage({ empty }: { empty: string }) {
  return (
    <SettingsModulePage>
      <ListFeedback state='empty' empty={empty} />
    </SettingsModulePage>
  );
}

const { routes } = resolveAppClientContributions([
  {
    packageName: packageMetadata.name,
    source: 'application',
    routes: [shellRoutes, sampleRoutes],
  },
  registeredPluginRoutes('@nocobase/app-plugin-users'),
  ...authorizationPages(),
]);

function Shell({
  children,
  promotedSettings,
}: {
  children: ReactNode;
  promotedSettings?: ReadonlySet<string>;
}) {
  const { denied, loading } = useRouteNavigation(routes);
  return (
    <SidebarProvider>
      <RouteTreeProvider
        routes={routes}
        access={{ denied, loading }}
        promotedSettings={promotedSettings}
      >
        <Breadcrumbs denied={denied} />
        {children}
      </RouteTreeProvider>
    </SidebarProvider>
  );
}

// The sidebar's provider follows the window's width; jsdom has no media queries of its own.
beforeEach(() =>
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
);
afterEach(() => vi.unstubAllGlobals());

/** A phone's width, below the sidebar's breakpoint, where the sidebar is a closed sheet. */
function onPhone() {
  vi.stubGlobal('innerWidth', 390);
}

function Where() {
  return <output aria-label='Route'>{useLocation().pathname}</output>;
}

function mount(
  options: Parameters<typeof renderAuthenticatedClient>[1] = {},
  route = '/settings',
  promotedSettings?: ReadonlySet<string>,
) {
  return renderAuthenticatedClient(
    <Shell promotedSettings={promotedSettings}>
      <Routes>
        <Route path='/settings' element={<SettingsHomePage />} />
        <Route
          path='/settings/sample/users'
          element={<SamplePage empty='First view content' />}
        />
        <Route
          path='/settings/sample/roles'
          element={<SamplePage empty='Second view content' />}
        />
        <Route path='*' element={<Where />} />
      </Routes>
    </Shell>,
    { route, ...options },
  );
}

it('opens the first system settings page an administrator may open', async () => {
  await mount();
  await waitFor(() =>
    expect(screen.getByRole('status', { name: 'Route' })).toHaveTextContent(
      '/settings/users',
    ),
  );
});

/** Route keys of the settings pages `promoted` accepts, as the shell publishes the ones `appMenu` promotes. */
function settingsKeys(
  promoted: (path: string) => boolean,
): ReadonlySet<string> {
  const keys = new Set<string>();
  const visit = (nodes: readonly AppClientRegisteredRoute[]) => {
    for (const route of nodes) {
      if (route.surface === 'systemSettings' && promoted(route.path))
        keys.add(routeKey(route));
      visit(route.children ?? []);
    }
  };
  visit(withSettingsShell(routes));
  return keys;
}

it('skips the settings pages the main sidebar holds', async () => {
  await mount(
    {},
    '/settings',
    settingsKeys((path) => path === '/settings/users'),
  );
  await waitFor(() =>
    expect(screen.getByRole('status', { name: 'Route' })).toHaveTextContent(
      '/settings/roles',
    ),
  );
});

it('opens the first settings page when the main sidebar holds them all', async () => {
  await mount(
    {},
    '/settings',
    settingsKeys(() => true),
  );
  await waitFor(() =>
    expect(screen.getByRole('status', { name: 'Route' })).toHaveTextContent(
      '/settings/users',
    ),
  );
});

it('opens a restricted viewer on the first page they may open', async () => {
  await mount({
    member: true,
    grants: [
      {
        resource: { type: 'page', id: 'settings.defaultAccess' },
        actions: [{ action: 'access' }],
      },
    ],
  });
  await waitFor(() =>
    expect(screen.getByRole('status', { name: 'Route' })).toHaveTextContent(
      '/settings/default-access',
    ),
  );
});

it('explains when there is nothing to manage', async () => {
  await mount({ member: true, locale: 'zh-CN' });
  expect(await screen.findByText('暂时没有你可以管理的设置。')).toBeVisible();
  expect(screen.queryByRole('status', { name: 'Route' })).toBeNull();
});

it.each([
  '/settings/roles',
  '/settings/roles/admin/edit',
  '/settings/default-access',
  '/settings/sharing-rules',
  '/settings/restriction-rules',
  '/settings/permission-check',
])('stops the breadcrumb at the module on %s', async (route) => {
  await mount({}, route);
  const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' });
  expect(
    await within(trail).findByRole('link', { name: 'System settings' }),
  ).toHaveAttribute('href', '/main/settings');
  expect(within(trail).getByText('Roles & permissions')).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(trail).toHaveTextContent(/^System settingsRoles & permissions$/u);
});

it('describes a settings module under its title and switches between its views', async () => {
  const user = userEvent.setup();
  await mount({}, '/settings/sample/users');
  const heading = await screen.findByRole('heading', {
    name: 'Roles & permissions',
  });
  expect(
    within(heading.closest('header') as HTMLElement).getByText(
      'Set what each role can open and do, and the data it can see.',
    ),
  ).toBeVisible();
  expect(screen.getByText('First view content')).toBeVisible();
  await user.click(await screen.findByRole('tab', { name: 'Roles' }));
  expect(await screen.findByText('Second view content')).toBeVisible();
  expect(screen.getByRole('tab', { name: 'Roles' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

it('lists the system settings pages on a phone, with search and a way back', async () => {
  onPhone();
  const user = userEvent.setup();
  await mount();
  const heading = await screen.findByRole('heading', {
    name: 'System settings',
  });
  expect(heading).toBeVisible();
  const back = screen.getByRole('link', { name: 'Back' });
  expect(back).toHaveAttribute('href', '/main');
  // The arrow sits to the left of the page title, leaving search full width below.
  expect(back).toHaveTextContent('');
  const header = back.closest('[data-slot="settings-directory-header"]');
  expect(header).not.toBeNull();
  expect(header).toContainElement(heading);
  expect(
    back.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  const search = screen.getByRole('searchbox');
  expect(search.closest('[data-slot="settings-top"]')).not.toContainElement(
    back,
  );
  expect(document.querySelector('[data-slot="sidebar-separator"]')).toBeNull();
  const menu = screen.getByRole('navigation', { name: 'Settings navigation' });
  expect(within(menu).getByRole('link', { name: 'Users' })).toBeVisible();
  const roles = () =>
    within(menu)
      .getAllByRole('link', { name: 'Roles & permissions' })
      .find((link) => link.getAttribute('href') === '/main/settings/roles')!;
  expect(roles()).toBeVisible();
  await user.type(screen.getByRole('searchbox'), 'role');
  expect(within(menu).queryByRole('link', { name: 'Users' })).toBeNull();
  await user.click(roles());
  await waitFor(() =>
    expect(screen.getByRole('status', { name: 'Route' })).toHaveTextContent(
      '/settings/roles',
    ),
  );
});

it('lists only the pages a restricted viewer may open on a phone', async () => {
  onPhone();
  await mount({
    member: true,
    grants: [
      {
        resource: { type: 'page', id: 'settings.defaultAccess' },
        actions: [{ action: 'access' }],
      },
    ],
  });
  const menu = await screen.findByRole('navigation', {
    name: 'Settings navigation',
  });
  await waitFor(() =>
    expect(within(menu).getAllByRole('link')).toHaveLength(1),
  );
  expect(within(menu).getByRole('link')).toHaveAttribute(
    'href',
    '/main/settings/default-access',
  );
});

it('keeps the way back beside the empty state on a phone', async () => {
  onPhone();
  await mount({ member: true });
  expect(
    await screen.findByText('No settings are available to you yet.'),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: 'Back' })).toBeVisible();
  expect(screen.queryByRole('searchbox')).toBeNull();
});

it.each(['/settings/users', '/settings/roles'])(
  'leads back from %s to the list of pages on a phone',
  async (route) => {
    onPhone();
    const user = userEvent.setup();
    await mount({}, route);
    await user.click(
      await screen.findByRole('link', { name: 'Back to System settings' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'System settings' }),
    ).toBeVisible();
    expect(
      screen.getByRole('navigation', { name: 'Settings navigation' }),
    ).toBeVisible();
  },
);
