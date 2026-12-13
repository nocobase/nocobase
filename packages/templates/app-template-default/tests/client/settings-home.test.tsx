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
} from '@nocobase/app-client/plugins';
import { screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { expect, it } from 'vitest';
import { Breadcrumbs } from '../../client/components/breadcrumbs.js';
import SettingsHomePage from '../../client/pages/settings/settings-home.js';
import userEvent from '@testing-library/user-event';
import { ListFeedback } from '../../client/components/list-feedback.js';
import { SettingsModulePage } from '../../client/pages/settings/settings-module-page.js';
import shellRoutes from '../../client/pages/settings/shell-routes.js';
import { RouteTreeProvider } from '../../client/routing/route-context.js';
import { useRouteNavigation } from '../../client/routing/route-navigation.js';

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
  authorizationPages(),
]);

function Shell({ children }: { children: ReactNode }) {
  const { denied, loading } = useRouteNavigation(routes);
  return (
    <RouteTreeProvider routes={routes} access={{ denied, loading }}>
      <Breadcrumbs denied={denied} />
      {children}
    </RouteTreeProvider>
  );
}

function Where() {
  return <output aria-label='Route'>{useLocation().pathname}</output>;
}

function mount(
  options: Parameters<typeof renderAuthenticatedClient>[1] = {},
  route = '/settings',
) {
  return renderAuthenticatedClient(
    <Shell>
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

it('opens a restricted viewer on the first page they may open', async () => {
  await mount({
    member: true,
    grants: [
      {
        resource: { type: 'settings', id: 'authorization.default-access' },
        actions: [{ action: 'read' }],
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

it('links the System settings breadcrumb back to the home from a module view', async () => {
  await mount({}, '/settings/roles');
  const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' });
  expect(
    await within(trail).findByRole('link', { name: 'System settings' }),
  ).toHaveAttribute('href', '/main/settings');
  expect(within(trail).getByText('Roles & permissions')).toBeVisible();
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
