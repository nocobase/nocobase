import { usePageBreadcrumb } from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { renderWithApp, answerApi } from '@nocobase/app-testing/client';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest';

import { SidebarProvider } from '#components/ui/sidebar';

import { AppLayout } from '../../client/layouts/app-layout.js';
import PersonalSettingsHomePage from '../../client/pages/me/personal-settings-home.js';
import { RouteTreeProvider } from '../../client/routing/route-context.js';
import {
  createAppSidebarPreferenceStore,
  SidebarPreferenceProvider,
} from '../../client/layouts/use-sidebar-preference.js';
import enUS from '../../client/locales/en-US.js';
import packageMetadata from '../../package.json' with { type: 'json' };

vi.mock('@nocobase/app-plugin-authorization/client', async (original) => ({
  ...(await original<
    typeof import('@nocobase/app-plugin-authorization/client')
  >()),
  useCan: () => ({ can: true, isPending: false }),
}));
vi.mock('../../client/routing/route-navigation.js', async (original) => ({
  ...(await original<
    typeof import('../../client/routing/route-navigation.js')
  >()),
  useRouteNavigation: () => ({ items: [], denied: new Set(), loading: false }),
}));
vi.mock('../../client/layouts/components/app-sidebar.js', async (original) => ({
  ...(await original<
    typeof import('../../client/layouts/components/app-sidebar.js')
  >()),
  AppSidebar: () => null,
}));
beforeEach(() =>
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
);
afterEach(() => vi.unstubAllGlobals());
vi.mock('../../client/layouts/components/header-actions.js', () => ({
  HeaderActions: () => null,
}));
// The personal settings dialog names the signed-in person above its menu.
vi.mock('@nocobase/app-plugin-authentication/client', async (original) => ({
  ...(await original<
    typeof import('@nocobase/app-plugin-authentication/client')
  >()),
  useAuthentication: () => ({
    session: { user: { id: 'u1', name: 'Ada Lovelace' } },
  }),
}));
// Saving the theme to the signed-in account is covered with the preferences page.
vi.mock('../../client/theme/theme-account.js', () => ({
  ThemeAccountSync: () => null,
}));

const detail: AppClientRegisteredRoute = {
  id: 'detail',
  name: 'detail',
  packageName: 'test',
  source: 'application',
  auth: 'required',
  path: '/orders/:id',
  breadcrumb: { title: 'Detail' },
  componentLoader: async () => ({ default: () => null }),
};
const routes = [
  {
    ...detail,
    id: 'orders',
    name: 'orders',
    path: '/orders',
    breadcrumb: { title: 'Orders' },
    children: [detail],
  },
];

function OrderPage(): ReactElement {
  usePageBreadcrumb([
    { label: 'Orders', to: '/orders?status=open' },
    { label: 'Order #42' },
  ]);
  return <h1>Order #42</h1>;
}

async function renderLayout(
  page: ReactElement,
  initialRoute = '/orders/42',
  registered: readonly AppClientRegisteredRoute[] = routes,
): Promise<HTMLElement> {
  const sidebarPreference = createAppSidebarPreferenceStore('/test-app');
  await renderWithApp(
    <SidebarPreferenceProvider value={sidebarPreference}>
      <Routes>
        <Route element={<AppLayout routes={registered} />}>
          <Route path='/orders/:id' element={page} />
        </Route>
      </Routes>
    </SidebarPreferenceProvider>,
    {
      route: initialRoute,
      namespace: packageMetadata.name,
      namespaces: {
        [packageMetadata.name]: enUS,
        test: { Orders: 'Orders', Detail: 'Detail' },
      },
      fetch: answerApi(() => ({ data: {} })),
    },
  );
  return screen.getByRole('banner', { hidden: true });
}

it('shows the route trail of a nested page in its header', async () => {
  const header = await renderLayout(<h1>Detail page</h1>);
  const trail = within(header).getByRole('navigation', { name: 'Breadcrumb' });
  expect(within(trail).getByRole('link', { name: 'Orders' })).toHaveAttribute(
    'href',
    '/orders',
  );
  expect(within(trail).getByText('Detail')).toHaveAttribute(
    'aria-current',
    'page',
  );
  // The header carries the only trail: the page renders none of its own.
  expect(
    screen.getAllByRole('navigation', { name: 'Breadcrumb' }),
  ).toHaveLength(1);
});

it('shows the trail a page declares, with its record names, in place of the route trail', async () => {
  const header = await renderLayout(<OrderPage />);
  const trail = within(header).getByRole('navigation', { name: 'Breadcrumb' });
  expect(within(trail).getByRole('link', { name: 'Orders' })).toHaveAttribute(
    'href',
    '/orders?status=open',
  );
  expect(within(trail).getByText('Order #42')).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(within(trail).queryByText('Detail')).toBeNull();
});

it('opens a registered personal settings page over the current business route', async () => {
  const profile: AppClientRegisteredRoute = {
    ...detail,
    id: 'profile',
    name: 'profile',
    authz: 'skip',
    surface: 'personalSettings',
    path: '/me/profile',
    packageName: packageMetadata.name,
    navigation: { title: 'settings.personal.appearance.title' },
    componentLoader: async () => ({ default: () => <h2>Profile settings</h2> }),
  };
  await renderLayout(
    <h1>Current order</h1>,
    '/orders/42?personalSettings=profile',
    [profile, ...routes],
  );
  const dialog = await screen.findByRole('dialog');
  expect(
    await within(dialog).findByRole('heading', { name: 'Profile settings' }),
  ).toBeVisible();
  expect(within(dialog).getByRole('link')).toHaveAttribute(
    'href',
    '/orders/42?personalSettings=profile',
  );
  expect(screen.getByText('Current order')).toBeInTheDocument();
});

it('keeps the personal settings menu labelled while the application sidebar is collapsed', async () => {
  localStorage.setItem('nocobase:sidebar:collapsed:app:/test-app', 'true');
  onTestFinished(() => localStorage.clear());
  const profile: AppClientRegisteredRoute = {
    ...detail,
    id: 'profile',
    name: 'profile',
    authz: 'skip',
    surface: 'personalSettings',
    path: '/me/profile',
    packageName: packageMetadata.name,
    navigation: { title: 'settings.personal.appearance.title' },
    componentLoader: async () => ({ default: () => <h2>Profile settings</h2> }),
  };
  await renderLayout(
    <h1>Current order</h1>,
    '/orders/42?personalSettings=profile',
    [profile, ...routes],
  );
  const dialog = await screen.findByRole('dialog');
  const entry = within(dialog).getByRole('link', { name: 'Preferences' });
  // A collapsed sidebar's menu names its icons with tooltips; the dialog's menu shows its labels instead.
  await userEvent.setup().hover(entry);
  expect(screen.queryByRole('tooltip')).toBeNull();
});

it('keeps pages within the theme content width unless their route spans the column', async () => {
  await renderLayout(<h1>Detail page</h1>);
  const content = screen
    .getByRole('heading', { name: 'Detail page' })
    .closest('[data-slot="app-content"]');
  expect(content).toHaveClass('max-w-(--app-layout-content-width)', 'h-full');
  expect(
    (content as HTMLElement).style.getPropertyValue(
      '--app-layout-content-width',
    ),
  ).toBe('var(--app-content-max-width)');
});

it('lets a full-width route and its children span the content column', async () => {
  await renderLayout(<h1>Board</h1>, '/orders/42', [
    {
      ...routes[0]!,
      layout: 'fullWidth',
      children: [{ ...detail, layout: 'fullWidth' }],
    },
  ]);
  const content = screen
    .getByRole('heading', { name: 'Board' })
    .closest('[data-slot="app-content"]') as HTMLElement;
  expect(content.style.getPropertyValue('--app-layout-content-width')).toBe(
    'none',
  );
});

it.each([
  { device: 'a phone', width: 390, outcome: 'lists the pages' },
  { device: 'a desktop', width: 1280, outcome: 'opens the first page' },
])(
  'on $device, personal settings home $outcome',
  async ({ width, outcome }) => {
    vi.stubGlobal('innerWidth', width);
    const profile: AppClientRegisteredRoute = {
      ...detail,
      id: 'profile',
      name: 'profile',
      authz: 'skip',
      surface: 'personalSettings',
      path: '/me/profile',
      packageName: packageMetadata.name,
      navigation: { title: 'settings.personal.appearance.title' },
      componentLoader: async () => ({ default: () => null }),
    };
    await renderWithApp(
      <SidebarProvider>
        <RouteTreeProvider
          routes={[profile]}
          access={{ denied: new Set(), loading: false }}
        >
          <Routes>
            <Route path='/me' element={<PersonalSettingsHomePage />} />
            <Route path='/me/profile' element={<h1>Profile page</h1>} />
          </Routes>
        </RouteTreeProvider>
      </SidebarProvider>,
      {
        route: '/me',
        namespace: packageMetadata.name,
        namespaces: { [packageMetadata.name]: enUS },
        fetch: answerApi(() => ({ data: {} })),
      },
    );
    if (outcome.startsWith('lists')) {
      // A page's way back on a phone leads here, so it stays rather than moving on to the first page.
      const heading = await screen.findByRole('heading', {
        name: 'Personal settings',
      });
      expect(heading).toBeVisible();
      expect(screen.getByRole('link', { name: 'Preferences' })).toHaveAttribute(
        'href',
        '/me/profile',
      );
      // Leaving personal settings takes one tap beside the page title, without a separate Back row or divider.
      const back = screen.getByRole('link', { name: 'Back' });
      expect(back).toHaveAttribute('href', '/');
      expect(back).toHaveTextContent('');
      const header = back.closest('[data-slot="settings-directory-header"]');
      expect(header).not.toBeNull();
      expect(header).toContainElement(heading);
      expect(
        back.compareDocumentPosition(heading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        document.querySelector('[data-slot="sidebar-separator"]'),
      ).toBeNull();
    } else {
      expect(
        await screen.findByRole('heading', { name: 'Profile page' }),
      ).toBeVisible();
    }
  },
);

it('keeps the way back beside the empty personal settings home on a phone', async () => {
  vi.stubGlobal('innerWidth', 390);
  await renderWithApp(
    <SidebarProvider>
      <RouteTreeProvider
        routes={[]}
        access={{ denied: new Set(), loading: false }}
      >
        <Routes>
          <Route path='/me' element={<PersonalSettingsHomePage />} />
        </Routes>
      </RouteTreeProvider>
    </SidebarProvider>,
    {
      route: '/me',
      namespace: packageMetadata.name,
      namespaces: { [packageMetadata.name]: enUS },
      fetch: answerApi(() => ({ data: {} })),
    },
  );
  expect(
    await screen.findByText('There are no personal settings yet.'),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/',
  );
});
