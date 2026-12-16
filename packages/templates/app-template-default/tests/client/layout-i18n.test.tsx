import foundation from '@nocobase/app-plugin-foundation/client/plugin';
import {
  APP_CLIENT_NAMESPACE,
  ClientApplicationContext,
  createAppI18nRuntime,
  NavigationGuardProvider,
  usePageBreadcrumb,
  type ClientApplication,
  createAppClientConfig,
} from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { I18nProvider } from '@nocobase/i18n/client';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { ReactNode } from 'react';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import manifest from '../../package.json' with { type: 'json' };
import locales from '../../client/locales/index.js';
import { AppLayout } from '../../client/layouts/app-layout.js';
import {
  resolveSidebarEdition,
  type ProductEdition,
} from '../../client/lib/shell-config.js';
import { inApplication } from '../../client/routing/settings-shell.js';
import {
  createAppSidebarPreferenceStore,
  SidebarPreferenceProvider,
} from '../../client/layouts/use-sidebar-preference.js';

const EDITION_LABELS: Readonly<Record<ProductEdition, string>> = {
  ce: 'CE',
  pro: 'Pro',
  ee: 'EE',
};

// Commercial and generated templates run this test against their own package.json.
const manifestMetadata: typeof manifest.nocobase & {
  templatePackage?: string;
  edition?: string;
} = manifest.nocobase;
const sourceTemplatePackage =
  manifestMetadata.templatePackage ??
  (manifest.name.startsWith('@nocobase/app-template-')
    ? manifest.name
    : undefined);
const expectedEdition = resolveSidebarEdition(
  manifestMetadata.edition,
  sourceTemplatePackage,
);
if (!expectedEdition) {
  throw new Error(
    `Expected an official NocoBase template edition in package.json (name: ${manifest.name})`,
  );
}
const expectedEditionLabel = EDITION_LABELS[expectedEdition];
vi.mock('@nocobase/app-plugin-i18n/client', () => ({
  useSyncServerLocale: () => {},
}));

vi.mock('../../client/theme/index.js', () => ({ ThemeSettings: () => null }));
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({
    session: {
      user: { id: 'u1', name: 'Ada Lovelace', email: 'ada@example.com' },
    },
  }),
}));
vi.mock('../../client/layouts/components/user-menu.js', () => ({
  UserMenu: () => null,
}));
// Saving the theme to the signed-in account is covered with the preferences page.
vi.mock('../../client/theme/theme-account.js', () => ({
  ThemeAccountSync: () => null,
}));
vi.mock('../../client/routing/route-navigation.js', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../client/routing/route-navigation.js')
    >();
  return {
    ...actual,
    // Everything allowed, without an authorization client.
    useRouteNavigation: (routes: readonly AppClientRegisteredRoute[]) => ({
      items: actual.buildRouteNavigation(routes, new Set()),
      loading: false,
      denied: new Set<string>(),
    }),
  };
});

// The personal settings dialog's pages need an authorization client; its menu is what these tests look at.
vi.mock('../../client/routing/client-route.js', () => ({
  ClientRoute: () => null,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  // The icon mode is a saved preference.
  localStorage.clear();
});

/** The page the shell opens on: the header names it. */
const overview: AppClientRegisteredRoute = {
  id: 'overview',
  name: 'overview',
  path: '/',
  packageName: 'test',
  source: 'application',
  auth: 'optional',
  breadcrumb: { title: 'Overview' },
  componentLoader: async () => ({ default: () => null }),
};

async function setup(
  children: ReactNode,
  initialEntry = '/',
  /** The `client` section of config.yml. */
  rawConfig: Record<string, unknown> = {},
) {
  const sidebarPreference = createAppSidebarPreferenceStore('/test-app');
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  // As an application starts: app-client's own namespace, which titles the built-in settings categories, comes along.
  const runtime = await createAppI18nRuntime({
    defaultLocale: 'en-US',
    initialLocale: 'en-US',
    contributions: [
      { packageName: 'test-app', source: 'application', locales },
      {
        packageName: '@nocobase/app-plugin-foundation',
        source: 'plugin',
        locales: foundation().locales!,
      },
    ],
  });
  const app = {
    config: createAppClientConfig({ rawConfig }),
    runtime: {},
  } as unknown as ClientApplication;
  render(
    <I18nProvider runtime={runtime}>
      <ClientApplicationContext.Provider value={app}>
        <SidebarPreferenceProvider value={sidebarPreference}>
          <MemoryRouter initialEntries={[initialEntry]}>
            <NavigationGuardProvider>{children}</NavigationGuardProvider>
          </MemoryRouter>
        </SidebarPreferenceProvider>
      </ClientApplicationContext.Provider>
    </I18nProvider>,
  );
  return runtime;
}

describe('shell translations', () => {
  it('updates header, footer and accessible labels without remounting', async () => {
    const runtime = await setup(<AppLayout routes={[overview]} />);
    // The header's trail, where a tagline used to be.
    expect(
      screen.getByRole('navigation', { name: 'Breadcrumb' }),
    ).toHaveTextContent('Overview');
    const footer = document.querySelector<HTMLElement>(
      '[data-slot=sidebar-footer]',
    )!;
    expect(within(footer).getByText(expectedEditionLabel)).toBeVisible();
    expect(within(footer).getByText(expectedEditionLabel)).toHaveAttribute(
      'data-edition',
      expectedEdition,
    );
    expect(
      within(footer).getByTitle(/^Based on the .+ template v/),
    ).toBeVisible();
    await act(() => runtime.changeLanguage('zh-CN'));
    expect(screen.getByRole('navigation', { name: '面包屑' })).toBeVisible();
    expect(within(footer).getByText(expectedEditionLabel)).toBeVisible();
    expect(within(footer).getByTitle(/^基于 .+ 模板 v/)).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'NocoBase' }).parentElement,
    ).toHaveTextContent('AI + NocoBase');
    expect(
      screen.getByRole('button', { name: '展开或收起导航' }),
    ).toHaveAttribute('title', '展开或收起导航');
    expect(screen.getByRole('link', { name: 'NocoBase' })).toHaveAttribute(
      'href',
      'https://www.nocobase.com',
    );
    await act(() => runtime.changeLanguage('en-US'));
    expect(
      screen.getByRole('navigation', { name: 'Breadcrumb' }),
    ).toBeVisible();
  });
});

/** A business page and a Settings area holding one category with one page. */
function settingsFixture(): AppClientRegisteredRoute[] {
  const page = async () => ({ default: () => null });
  const settings = (
    route: Omit<
      AppClientRegisteredRoute,
      'packageName' | 'source' | 'surface' | 'auth' | 'authz'
    > & { readonly packageName?: string },
  ): AppClientRegisteredRoute => ({
    packageName: 'test',
    source: 'application',
    surface: 'systemSettings',
    auth: 'required',
    authz: 'skip',
    ...route,
  });
  return [
    {
      ...overview,
      id: 'test:projects',
      name: 'projects',
      path: '/projects',
      navigation: { title: 'Projects' },
    },
    settings({
      id: 'test:settingsHome',
      name: 'settingsHome',
      path: '/settings',
      componentLoader: page,
    }),
    settings({
      id: `${APP_CLIENT_NAMESPACE}:systemSettings.account`,
      name: 'systemSettings.account',
      packageName: APP_CLIENT_NAMESPACE,
      kind: 'category',
      category: 'account',
      path: '/settings',
      navigation: { title: 'settings.categories.account' },
      children: [
        settings({
          id: 'test:settingsUsers',
          name: 'settingsUsers',
          path: '/settings/users',
          navigation: { title: 'settings.users' },
          componentLoader: page,
        }),
      ],
    }),
  ];
}

it('opens the settings navigation from the Settings entry and leads back', async () => {
  const routes = settingsFixture();
  const runtime = await setup(<AppLayout routes={routes} />);
  const navigation = screen.getByRole('navigation', {
    name: 'Application navigation',
  });
  fireEvent.click(within(navigation).getByRole('link', { name: 'Projects' }));
  await waitFor(() =>
    expect(
      within(navigation).getByRole('link', { name: 'Projects' }),
    ).toHaveAttribute('aria-current', 'page'),
  );
  // The Settings entry stands apart from the application's menu, pinned below it outside the scrolling content.
  const entries = within(
    screen.getByRole('complementary', { name: 'Application navigation' }),
  ).getAllByRole('link');
  const entry = entries.find((link) => link.textContent === 'System settings');
  expect(entry).toHaveAttribute('href', '/settings');
  expect(entry?.closest('[data-slot="sidebar-content"]')).toBeNull();
  expect(entry?.closest('[data-sidebar="sidebar"]')).not.toBeNull();
  expect(within(navigation).queryByText('System settings')).toBeNull();
  expect(
    screen.queryByRole('navigation', { name: 'Resources' }),
  ).not.toBeInTheDocument();

  fireEvent.click(entry!);
  const menu = await screen.findByRole('navigation', {
    name: 'Settings navigation',
  });
  // Categories head their modules; the application's own menu is gone.
  expect(within(menu).getByText('Accounts & permissions')).toBeVisible();
  const users = within(menu).getByRole('link', { name: 'Users' });
  expect(users).toHaveAttribute('href', '/settings/users');
  expect(screen.queryByRole('link', { name: 'Projects' })).toBeNull();
  const back = screen.getByRole('link', { name: 'Back' });
  expect(back).toHaveAttribute('href', '/projects');

  fireEvent.click(users);
  await waitFor(() =>
    expect(
      within(
        screen.getByRole('navigation', { name: 'Settings navigation' }),
      ).getByRole('link', { name: 'Users' }),
    ).toHaveAttribute('aria-current', 'page'),
  );
  await act(() => runtime.changeLanguage('zh-CN'));
  expect(
    within(screen.getByRole('navigation', { name: '设置导航' })).getByRole(
      'link',
      { name: '用户管理' },
    ),
  ).toHaveAttribute('href', '/settings/users');
  fireEvent.click(screen.getByRole('link', { name: '返回' }));
  expect(
    await screen.findByRole('navigation', { name: '应用导航' }),
  ).toBeVisible();
});

it('shows the settings navigation in the mobile drawer', async () => {
  vi.stubGlobal('innerWidth', 375);
  await setup(<AppLayout routes={settingsFixture()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
  const drawer = await screen.findByRole('dialog');
  fireEvent.click(
    within(drawer).getByRole('link', { name: 'System settings' }),
  );
  // Opening a page closes the drawer; opened again, it holds the settings menu.
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
  const menu = await screen.findByRole('navigation', {
    name: 'Settings navigation',
  });
  expect(within(menu).getByRole('link', { name: 'Users' })).toHaveAttribute(
    'href',
    '/settings/users',
  );
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/',
  );
});

/** The Settings fixture plus a personal settings area holding one category with one page. */
function personalSettingsFixture(): AppClientRegisteredRoute[] {
  const page = async () => ({ default: () => null });
  const personal = (
    route: Omit<
      AppClientRegisteredRoute,
      'packageName' | 'source' | 'surface' | 'auth' | 'authz'
    > & { readonly packageName?: string },
  ): AppClientRegisteredRoute => ({
    packageName: 'test',
    source: 'application',
    surface: 'personalSettings',
    auth: 'required',
    authz: 'skip',
    ...route,
  });
  return [
    ...settingsFixture(),
    personal({
      id: 'test:personalSettingsHome',
      name: 'personalSettingsHome',
      path: '/me',
      componentLoader: page,
    }),
    personal({
      id: `${APP_CLIENT_NAMESPACE}:personalSettings.account`,
      name: 'personalSettings.account',
      packageName: APP_CLIENT_NAMESPACE,
      kind: 'category',
      category: 'account',
      path: '/me',
      navigation: { title: 'settings.personal.categories.account' },
      children: [
        personal({
          id: 'test:personalAppearance',
          name: 'personalAppearance',
          path: '/me/preferences',
          navigation: { title: 'settings.personal.appearance.title' },
          componentLoader: page,
        }),
      ],
    }),
  ];
}

it('shows personal settings in their own navigation and keeps the way back across both settings areas', async () => {
  await setup(
    <>
      <AppLayout routes={personalSettingsFixture()} />
      <Link to='/me/preferences'>Open personal settings</Link>
      <Link to='/settings/users'>Open system settings</Link>
    </>,
  );
  const navigation = screen.getByRole('navigation', {
    name: 'Application navigation',
  });
  // Personal settings never join the application's menu; they open from the account menu.
  expect(within(navigation).queryByText('Personal settings')).toBeNull();
  fireEvent.click(within(navigation).getByRole('link', { name: 'Projects' }));
  await waitFor(() =>
    expect(
      within(navigation).getByRole('link', { name: 'Projects' }),
    ).toHaveAttribute('aria-current', 'page'),
  );

  fireEvent.click(screen.getByRole('link', { name: 'Open personal settings' }));
  const menu = await screen.findByRole('navigation', {
    name: 'Personal settings navigation',
  });
  expect(within(menu).getByText('Account')).toBeVisible();
  expect(
    within(menu).getByRole('link', { name: 'Preferences' }),
  ).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('Ada Lovelace')).toBeVisible();
  expect(screen.queryByRole('link', { name: 'System settings' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/projects',
  );

  // Moving on to system settings still leads back to the page left before either.
  fireEvent.click(screen.getByRole('link', { name: 'Open system settings' }));
  await screen.findByRole('navigation', { name: 'Settings navigation' });
  expect(screen.queryByText('Ada Lovelace')).toBeNull();
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/projects',
  );
});

it('returns to an application page under /settings when system settings are off', async () => {
  const reports: AppClientRegisteredRoute = {
    id: 'test:reports',
    name: 'reports',
    path: '/settings/reports',
    packageName: 'test',
    source: 'application',
    auth: 'required',
    authz: 'skip',
    navigation: { title: 'Reports' },
    componentLoader: async () => ({ default: () => null }),
  };
  await setup(
    <>
      <AppLayout
        routes={[
          ...personalSettingsFixture().filter(
            (route) => route.surface !== 'systemSettings',
          ),
          reports,
        ]}
      />
      <Link to='/settings/reports'>Open reports</Link>
      <Link to='/me/preferences'>Open personal settings</Link>
    </>,
  );
  fireEvent.click(screen.getByRole('link', { name: 'Open reports' }));
  // The application's page keeps the application's menu.
  await waitFor(() =>
    expect(
      screen.getByRole('navigation', { name: 'Application navigation' }),
    ).toBeVisible(),
  );
  fireEvent.click(screen.getByRole('link', { name: 'Open personal settings' }));
  await screen.findByRole('navigation', {
    name: 'Personal settings navigation',
  });
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/settings/reports',
  );
});

it('links the first breadcrumb level of personal settings back to /me', async () => {
  await setup(
    <AppLayout routes={personalSettingsFixture()} />,
    '/me/preferences',
  );
  const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(
    within(trail).getByRole('link', { name: 'Personal settings' }),
  ).toHaveAttribute('href', '/me');
  expect(trail).toHaveTextContent('Preferences');
  expect(trail).not.toHaveTextContent('Account');
});

it('leads back home from a settings page opened directly in a tab that showed application pages before', async () => {
  // An earlier visit in this tab remembered a business page; this document starts on a settings page.
  sessionStorage.setItem('nocobase:settings-return-to', '/projects');
  await setup(<AppLayout routes={settingsFixture()} />, '/settings/users');
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/',
  );
});

it('returns only to paths inside the application', () => {
  expect(inApplication('/projects?tab=open#top')).toBe(
    '/projects?tab=open#top',
  );
  expect(inApplication('//evil.example/x')).toBeUndefined();
  expect(inApplication('/\\evil.example/x')).toBeUndefined();
  expect(inApplication('https://evil.example/x')).toBeUndefined();
  expect(inApplication('javascript:alert(1)')).toBeUndefined();
  expect(inApplication(null)).toBeUndefined();
});

it('renders plugin personal settings pages in the full main content area', async () => {
  const routes = personalSettingsFixture();
  await setup(
    <Routes>
      <Route element={<AppLayout routes={routes} />}>
        <Route path='/me/plugin' element={<p>Plugin page</p>} />
        <Route path='/projects' element={<p>Business page</p>} />
      </Route>
    </Routes>,
    '/me/plugin',
  );
  expect(screen.getByRole('main')).toContainElement(
    screen.getByText('Plugin page'),
  );
  // Only the layout's shared content width applies; the page itself is not narrowed.
  expect(
    screen.getByText('Plugin page').closest('[class*="max-w-"]'),
  ).toHaveAttribute('data-slot', 'app-content');
});

/** A page declaring its whole trail, as the agents plugin's skill pages do. */
function DeclaredTrail({ list }: { readonly list: string }) {
  usePageBreadcrumb([{ label: 'Skills', to: list }, { label: 'New skill' }]);
  return <p>Declared trail</p>;
}

it.each([
  ['System settings', '/settings/skills/new', '/settings/skills', '/settings'],
  ['Personal settings', '/me/skills/new', '/me/skills', '/me'],
  [undefined, '/projects/skills/new', '/projects/skills', undefined],
] as const)(
  'keeps the settings area ahead of a trail a page declares (%s)',
  async (areaTitle, path, list, home) => {
    const surface = path.startsWith('/settings')
      ? 'systemSettings'
      : path.startsWith('/me')
        ? 'personalSettings'
        : undefined;
    // The skill library and its new page, mounted in the area under test.
    const skills: AppClientRegisteredRoute = {
      id: `test:skills:${list}`,
      name: 'skills',
      path: list,
      packageName: 'test',
      source: 'application',
      auth: 'required',
      authz: 'skip',
      ...(surface ? { surface } : {}),
      componentLoader: async () => ({ default: () => null }),
      children: [
        {
          id: `test:skillsNew:${list}`,
          name: 'skillsNew',
          path,
          packageName: 'test',
          source: 'application',
          auth: 'required',
          authz: 'skip',
          ...(surface ? { surface } : {}),
          componentLoader: async () => ({ default: () => null }),
        },
      ],
    };
    const routes = [...personalSettingsFixture(), skills];
    await setup(
      <Routes>
        <Route element={<AppLayout routes={routes} />}>
          <Route path={path} element={<DeclaredTrail list={list} />} />
        </Route>
      </Routes>,
      path,
    );
    await screen.findByText('Declared trail');
    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const links = within(trail)
      .getAllByRole('link')
      .filter((link) => link.textContent && link.getAttribute('href'))
      .map((link) => [link.textContent, link.getAttribute('href')]);
    expect(links).toEqual([
      ...(areaTitle ? [[areaTitle, home]] : []),
      ['Skills', list],
    ]);
    expect(within(trail).getByText('New skill')).toHaveAttribute(
      'aria-current',
      'page',
    );
  },
);

/** The Settings fixture with a second category, System, holding one page. */
function twoCategorySettingsFixture(): AppClientRegisteredRoute[] {
  const page = async () => ({ default: () => null });
  return [
    ...settingsFixture(),
    {
      id: `${APP_CLIENT_NAMESPACE}:systemSettings.system`,
      name: 'systemSettings.system',
      packageName: APP_CLIENT_NAMESPACE,
      source: 'application',
      surface: 'systemSettings',
      auth: 'required',
      authz: 'skip',
      kind: 'category',
      category: 'system',
      path: '/settings',
      navigation: { title: 'settings.categories.system' },
      children: [
        {
          id: 'test:settingsLicense',
          name: 'settingsLicense',
          packageName: 'test',
          source: 'application',
          surface: 'systemSettings',
          auth: 'required',
          authz: 'skip',
          path: '/settings/license',
          navigation: { title: 'License' },
          componentLoader: page,
        },
        {
          id: 'test:settingsPlugins',
          name: 'settingsPlugins',
          packageName: 'test',
          source: 'application',
          surface: 'systemSettings',
          auth: 'required',
          authz: 'skip',
          path: '/settings/plugins',
          navigation: { title: 'Plugins' },
          componentLoader: page,
        },
      ],
    },
  ];
}

/** The personal settings fixture plus a second category, Integrations, holding one page. */
function twoCategoryPersonalFixture(): AppClientRegisteredRoute[] {
  const personal = {
    packageName: APP_CLIENT_NAMESPACE,
    source: 'application',
    surface: 'personalSettings',
    auth: 'required',
    authz: 'skip',
  } as const;
  return [
    ...personalSettingsFixture(),
    {
      ...personal,
      id: `${APP_CLIENT_NAMESPACE}:personalSettings.integrations`,
      name: 'personalSettings.integrations',
      kind: 'category',
      category: 'integrations',
      path: '/me',
      navigation: { title: 'settings.personal.categories.integrations' },
      children: [
        {
          ...personal,
          packageName: 'test',
          id: 'test:personalKeys',
          name: 'personalKeys',
          path: '/me/keys',
          navigation: { title: 'API keys' },
          componentLoader: async () => ({ default: () => null }),
        },
      ],
    },
  ];
}

describe('configured shell', () => {
  const sidebarEntry = () =>
    within(
      document.querySelector<HTMLElement>('[data-slot=sidebar]')!,
    ).queryByRole('link', { name: 'System settings' });

  it('places the System settings entry in the header, marked current on settings pages', async () => {
    await setup(<AppLayout routes={settingsFixture()} />, '/projects', {
      systemSettings: { entry: 'header' },
    });
    expect(sidebarEntry()).toBeNull();
    const button = await screen.findByRole('link', {
      name: 'Open system settings',
    });
    expect(button).toHaveAttribute('href', '/settings');
    expect(button).not.toHaveAttribute('aria-current');
    fireEvent.click(button);
    const menu = await screen.findByRole('navigation', {
      name: 'Settings navigation',
    });
    // On settings pages it leads back to the page the viewer left, as Back does, from whichever settings page.
    fireEvent.click(within(menu).getByRole('link', { name: 'Users' }));
    const leave = await screen.findByRole('link', {
      name: 'Leave system settings',
    });
    expect(leave).toHaveAttribute('aria-current', 'page');
    expect(leave).toHaveAttribute('href', '/projects');
    fireEvent.click(leave);
    expect(
      await screen.findByRole('navigation', { name: 'Application navigation' }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Open system settings' }),
    ).not.toHaveAttribute('aria-current');
  });

  it('shows no entry with entry: none and keeps the sidebar entry by default', async () => {
    await setup(<AppLayout routes={settingsFixture()} />, '/projects', {
      systemSettings: { entry: 'none' },
    });
    expect(sidebarEntry()).toBeNull();
    expect(
      screen.queryByRole('link', { name: 'Open system settings' }),
    ).toBeNull();
  });

  it('shows the header entry only to a viewer who may open a settings page', async () => {
    await setup(
      <AppLayout routes={settingsFixture().filter((r) => !r.surface)} />,
      '/projects',
      { systemSettings: { entry: 'header' } },
    );
    expect(
      screen.getByRole('navigation', { name: 'Breadcrumb' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('link', { name: 'Open system settings' }),
    ).toBeNull();
  });

  it('filters the settings menu and folds its categories', async () => {
    await setup(
      <AppLayout routes={twoCategorySettingsFixture()} />,
      '/settings/users',
    );
    const menu = await screen.findByRole('navigation', {
      name: 'Settings navigation',
    });
    // Looked up each time: a search that matches nothing replaces the categories.
    const account = () =>
      within(menu).getByRole('button', { name: /Accounts & permissions/ });
    const system = () => within(menu).getByRole('button', { name: /System/ });
    const link = (name: string) => within(menu).queryByRole('link', { name });
    // Every category starts open; its heading is its name alone, without a count.
    expect(account()).toHaveAttribute('aria-expanded', 'true');
    expect(account()).toHaveTextContent(/^Accounts & permissions$/);
    expect(system()).toHaveAttribute('aria-expanded', 'true');
    // A folded category stays folded while the viewer moves between pages of another.
    fireEvent.click(account());
    expect(account()).toHaveAttribute('aria-expanded', 'false');
    expect(link('Users')).toBeNull();
    fireEvent.click(link('License')!);
    await waitFor(() =>
      expect(link('License')).toHaveAttribute('aria-current', 'page'),
    );
    fireEvent.click(link('Plugins')!);
    await waitFor(() =>
      expect(link('Plugins')).toHaveAttribute('aria-current', 'page'),
    );
    expect(account()).toHaveAttribute('aria-expanded', 'false');
    expect(system()).toHaveAttribute('aria-expanded', 'true');
    // Folding the current page's category hides it too.
    fireEvent.click(system());
    expect(link('Plugins')).toBeNull();

    // A search opens every matching category, by an entry's name or its category's. It stays above the scrolling
    // menu, after the way back.
    const search = screen.getByRole('searchbox', { name: 'Find a setting' });
    expect(menu).not.toContainElement(search);
    expect(search.closest('[data-slot="sidebar-content"]')).toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'Back' })
        .compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.change(search, { target: { value: 'system' } });
    expect(link('License')).toBeVisible();
    expect(link('Users')).toBeNull();
    fireEvent.change(search, { target: { value: 'nothing like it' } });
    expect(within(menu).getByRole('status')).toHaveTextContent(
      'No matching settings',
    );
    fireEvent.change(search, { target: { value: 'use' } });
    expect(link('License')).toBeNull();
    // Opening a page from a folded category opens it; clearing the search brings back what the viewer folded.
    fireEvent.click(link('Users')!);
    await waitFor(() =>
      expect(link('Users')).toHaveAttribute('aria-current', 'page'),
    );
    // While searching, a heading cannot fold its category, so clearing still brings back what the viewer folded.
    fireEvent.change(search, { target: { value: 's' } });
    fireEvent.click(account());
    fireEvent.keyDown(system(), { key: ' ' });
    fireEvent.click(system());
    expect(account()).toHaveAttribute('aria-expanded', 'true');
    expect(system()).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(search).toHaveFocus();
    expect(account()).toHaveAttribute('aria-expanded', 'true');
    expect(system()).toHaveAttribute('aria-expanded', 'false');
    expect(link('License')).toBeNull();
  });

  it('shows static category headings in the grouped menu style, on system and personal settings pages', async () => {
    await setup(
      <>
        <AppLayout
          routes={[
            ...twoCategorySettingsFixture(),
            ...personalSettingsFixture().filter(
              (route) => route.surface === 'personalSettings',
            ),
          ]}
        />
        <Link to='/me/preferences'>Open personal settings</Link>
      </>,
      '/settings/users',
      { layout: { settingsMenuStyle: 'grouped' } },
    );
    const menu = await screen.findByRole('navigation', {
      name: 'Settings navigation',
    });
    expect(within(menu).queryByRole('button')).toBeNull();
    expect(within(menu).getByText('Accounts & permissions')).toBeVisible();
    expect(within(menu).getByRole('link', { name: 'License' })).toBeVisible();
    fireEvent.click(
      screen.getByRole('link', { name: 'Open personal settings' }),
    );
    const personal = await screen.findByRole('navigation', {
      name: 'Personal settings navigation',
    });
    expect(within(personal).queryByRole('button')).toBeNull();
    expect(within(personal).getByText('Account')).toBeVisible();
    // The person's identity stays above the menu, as the search does in System settings.
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(personal).not.toContainElement(screen.getByText('Ada Lovelace'));
  });

  it('draws each category as a folding entry over its indented pages in the submenu menu style', async () => {
    await setup(
      <AppLayout routes={twoCategorySettingsFixture()} />,
      '/settings/users',
      { layout: { settingsMenuStyle: 'submenu' } },
    );
    const menu = await screen.findByRole('navigation', {
      name: 'Settings navigation',
    });
    const system = () => within(menu).getByRole('button', { name: 'System' });
    const link = (name: string) => within(menu).queryByRole('link', { name });
    expect(system()).toHaveAttribute('aria-expanded', 'true');
    expect(
      link('License')?.closest('[data-slot="sidebar-menu-sub"]'),
    ).not.toBeNull();
    fireEvent.click(system());
    expect(link('License')).toBeNull();
    // A search holds matching categories open; clearing it brings back the folded one.
    const search = screen.getByRole('searchbox', { name: 'Find a setting' });
    fireEvent.change(search, { target: { value: 'lic' } });
    expect(link('License')).toBeVisible();
    expect(link('Users')).toBeNull();
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(search).toHaveValue('');
    expect(link('License')).toBeNull();
    expect(link('Users')).toHaveAttribute('aria-current', 'page');
  });

  it.each([
    ['collapsible', 2, 0],
    ['grouped', 2, 0],
    ['submenu', 0, 2],
  ] as const)(
    'keeps the %s categories apart in the icon-only sidebar',
    async (settingsMenuStyle, separated, popovers) => {
      await setup(
        <AppLayout routes={twoCategorySettingsFixture()} />,
        '/settings/users',
        { layout: { settingsMenuStyle } },
      );
      fireEvent.click(
        screen.getByRole('button', { name: 'Collapse navigation' }),
      );
      const menu = await screen.findByRole('navigation', {
        name: 'Settings navigation',
      });
      await waitFor(() =>
        expect(
          within(menu).queryByRole('button', {
            name: /Accounts & permissions/,
            expanded: true,
          }),
        ).toBeNull(),
      );
      // The headings give way to the entries' icons, a separator between categories; a submenu category is one icon
      // opening its pages in a popover.
      expect(
        menu.querySelectorAll('[data-slot="sidebar-group"][aria-label]'),
      ).toHaveLength(separated);
      expect(
        menu.querySelectorAll('[data-slot="sidebar-separator"]'),
      ).toHaveLength(separated ? separated - 1 : 0);
      expect(
        within(menu).queryAllByRole('button', { expanded: false }),
      ).toHaveLength(popovers);
      if (popovers) {
        const system = within(menu).getByRole('button', { name: 'System' });
        fireEvent.focus(system);
        fireEvent.mouseEnter(system);
        expect(
          await screen.findByRole('link', { name: 'License' }),
        ).toHaveAttribute('href', '/settings/license');
      } else {
        expect(
          within(menu).getByRole('link', { name: 'License' }),
        ).toHaveAttribute('href', '/settings/license');
      }
    },
  );

  it.each([
    ['collapsible', 2, 0],
    ['grouped', 2, 0],
    ['submenu', 0, 2],
  ] as const)(
    'keeps the %s personal settings categories apart in the icon-only sidebar and opens their pages',
    async (settingsMenuStyle, separated, popovers) => {
      await setup(
        <AppLayout routes={twoCategoryPersonalFixture()} />,
        '/me/preferences',
        { layout: { settingsMenuStyle } },
      );
      fireEvent.click(
        screen.getByRole('button', { name: 'Collapse navigation' }),
      );
      const menu = await screen.findByRole('navigation', {
        name: 'Personal settings navigation',
      });
      // The identity gives way to the icons, as the System settings search does.
      await waitFor(() =>
        expect(screen.queryByText('Ada Lovelace')).toBeNull(),
      );
      expect(
        menu.querySelectorAll('[data-slot="sidebar-group"][aria-label]'),
      ).toHaveLength(separated);
      expect(
        menu.querySelectorAll('[data-slot="sidebar-separator"]'),
      ).toHaveLength(separated ? separated - 1 : 0);
      expect(
        within(menu).queryAllByRole('button', { expanded: false }),
      ).toHaveLength(popovers);
      let keys: HTMLElement;
      if (popovers) {
        const integrations = within(menu).getByRole('button', {
          name: 'Integrations',
        });
        fireEvent.focus(integrations);
        fireEvent.mouseEnter(integrations);
        keys = await screen.findByRole('link', { name: 'API keys' });
      } else keys = within(menu).getByRole('link', { name: 'API keys' });
      expect(keys).toHaveAttribute('href', '/me/keys');
      fireEvent.click(keys);
      await waitFor(() =>
        expect(
          within(
            screen.getByRole('navigation', {
              name: 'Personal settings navigation',
            }),
          ).getByRole(popovers ? 'button' : 'link', {
            name: popovers ? 'Integrations' : 'API keys',
          }),
        ).toHaveAttribute(popovers ? 'data-active' : 'aria-current'),
      );
    },
  );

  it('keeps folded categories while the phone sheet closes and opens, apart for each settings area', async () => {
    vi.stubGlobal('innerWidth', 375);
    await setup(
      <>
        <AppLayout
          routes={[
            ...twoCategorySettingsFixture(),
            ...personalSettingsFixture().filter(
              (route) => route.surface === 'personalSettings',
            ),
          ]}
        />
        <Link to='/me/preferences'>Open personal settings</Link>
        <Link to='/settings/plugins'>Open plugins</Link>
      </>,
      '/settings/users',
    );
    const openSheet = async (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
      return within(await screen.findByRole('dialog')).getByRole('navigation', {
        name,
      });
    };
    let menu = await openSheet('Settings navigation');
    fireEvent.click(
      within(menu).getByRole('button', { name: /Accounts & permissions/ }),
    );
    // Opening a page in another category closes the sheet, which unmounts its menu.
    fireEvent.click(within(menu).getByRole('link', { name: 'License' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    menu = await openSheet('Settings navigation');
    expect(
      within(menu).getByRole('button', { name: /Accounts & permissions/ }),
    ).toHaveAttribute('aria-expanded', 'false');
    expect(within(menu).queryByRole('link', { name: 'Users' })).toBeNull();
    fireEvent.keyDown(menu, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    // Personal settings fold on their own, and System settings keep what was folded meanwhile.
    fireEvent.click(
      screen.getByRole('link', { name: 'Open personal settings' }),
    );
    menu = await openSheet('Personal settings navigation');
    expect(
      within(menu).getByRole('button', { name: 'Account' }),
    ).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(menu, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('link', { name: 'Open plugins' }));
    menu = await openSheet('Settings navigation');
    expect(
      within(menu).getByRole('button', { name: /Accounts & permissions/ }),
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it.each(['collapsible', 'grouped', 'submenu'] as const)(
    'shows the identity and the %s menu in the personal settings dialog',
    async (settingsMenuStyle) => {
      await setup(
        <AppLayout routes={personalSettingsFixture()} />,
        '/projects?personalSettings=preferences',
        { layout: { settingsMenuStyle } },
      );
      const dialog = await screen.findByRole('dialog', {
        name: 'Personal settings',
      });
      const menu = within(dialog).getByRole('navigation', {
        name: 'Personal settings',
      });
      expect(within(dialog).getByText('Ada Lovelace')).toBeVisible();
      expect(within(dialog).getByText('ada@example.com')).toBeVisible();
      expect(menu).not.toContainElement(
        within(dialog).getByText('Ada Lovelace'),
      );
      expect(menu).toHaveAttribute('data-menu', settingsMenuStyle);
      expect(
        within(menu).getByRole('link', { name: 'Preferences' }),
      ).toBeVisible();
      expect(within(menu).queryAllByRole('button')).toHaveLength(
        settingsMenuStyle === 'grouped' ? 0 : 1,
      );
    },
  );

  it.each(['sidebar', 'floating', 'inset'] as const)(
    'draws the %s sidebar variant, the page column inset beside it',
    async (sidebarVariant) => {
      await setup(<AppLayout routes={[overview]} />, '/', {
        layout: { sidebarVariant },
      });
      expect(document.querySelector('[data-slot=sidebar]')).toHaveAttribute(
        'data-variant',
        sidebarVariant,
      );
      // The page column is the sidebar's inset sibling, holding the header and the only main landmark.
      const inset = document.querySelector<HTMLElement>(
        '[data-slot=sidebar] ~ [data-slot=sidebar-inset]',
      )!;
      expect(inset).toContainElement(screen.getByRole('main'));
      expect(inset).toContainElement(
        screen.getByRole('navigation', { name: 'Breadcrumb' }),
      );
      expect(screen.getAllByRole('main')).toHaveLength(1);
    },
  );

  it('keeps the configured footer consistent across application and settings pages', async () => {
    await setup(<AppLayout routes={settingsFixture()} />, '/projects');
    const footer = () =>
      document.querySelector<HTMLElement>('[data-slot=sidebar-footer]');
    const settingsLink = screen.getByRole('link', { name: 'System settings' });
    expect(settingsLink.closest('.app-navigation')).not.toBeNull();
    expect(footer()).toHaveAttribute('data-footer', 'default');
    expect(within(footer()!).getByText(expectedEditionLabel)).toBeVisible();
    expect(
      within(footer()!).getByTitle(/^Based on the .+ template v/),
    ).toBeVisible();
    fireEvent.click(settingsLink);
    await screen.findByRole('navigation', { name: 'Settings navigation' });
    expect(footer()).toHaveAttribute('data-footer', 'default');
    expect(within(footer()!).getByText(expectedEditionLabel)).toBeVisible();
    expect(
      within(footer()!).getByTitle(/^Based on the .+ template v/),
    ).toBeVisible();
  });

  it('shows the single-line compact footer with edition badge across pages', async () => {
    await setup(<AppLayout routes={settingsFixture()} />, '/projects', {
      layout: { sidebarFooter: 'compact' },
    });
    const footer = () =>
      document.querySelector<HTMLElement>('[data-slot=sidebar-footer]');
    expect(footer()).toHaveAttribute('data-footer', 'compact');
    expect(within(footer()!).getByText(expectedEditionLabel)).toHaveAttribute(
      'title',
      expect.stringMatching(/^Based on the .+ template v/),
    );
    expect(
      within(footer()!).getByRole('link', { name: 'NocoBase' }),
    ).not.toHaveAttribute('title');
    fireEvent.click(screen.getByRole('link', { name: 'System settings' }));
    await screen.findByRole('navigation', { name: 'Settings navigation' });
    expect(footer()).toHaveAttribute('data-footer', 'compact');
    expect(within(footer()!).getByText(expectedEditionLabel)).toBeVisible();
  });

  it('hides the footer or shows the application’s own text', async () => {
    await setup(<AppLayout routes={[overview]} />, '/', {
      layout: { sidebarFooter: false },
    });
    expect(document.querySelector('[data-slot=sidebar-footer]')).toBeNull();
  });

  it('shows the application’s own footer text without the NocoBase link', async () => {
    await setup(<AppLayout routes={[overview]} />, '/', {
      layout: {
        sidebarFooter: {
          title: 'Acme Cloud',
          subtitle: 'Internal platform',
          href: 'https://acme.example',
        },
      },
    });
    const footer = document.querySelector<HTMLElement>(
      '[data-slot=sidebar-footer]',
    )!;
    expect(
      within(footer).getByRole('link', { name: 'Acme Cloud' }),
    ).toHaveAttribute('href', 'https://acme.example');
    expect(footer).toHaveTextContent('Internal platform');
    expect(within(footer).queryByRole('link', { name: 'NocoBase' })).toBeNull();
    expect(footer.querySelector('[data-edition]')).toBeNull();
  });

  it('brands the sidebar with the configured logo and title, without the NocoBase watermark', async () => {
    await setup(<AppLayout routes={[overview]} />, '/', {
      app: { title: 'Acme', logo: 'https://cdn.example/acme.svg' },
    });
    const home = screen.getByRole('link', { name: 'Acme home' });
    const logo = within(home).getByRole('img', { name: 'Acme' });
    expect(logo).toHaveAttribute('src', 'https://cdn.example/acme.svg');
    expect(document.querySelector('main svg[aria-hidden=true]')).toBeNull();
    // A logo that fails to load gives way to the title.
    fireEvent.error(logo);
    expect(within(home).queryByRole('img')).toBeNull();
    expect(home).toHaveTextContent('Acme');
  });

  it('keeps the NocoBase logo and watermark by default', async () => {
    await setup(<AppLayout routes={[overview]} />);
    const home = screen.getByRole('link', { name: 'NocoBase home' });
    expect(
      within(home)
        .getAllByRole('img', { name: 'NocoBase' })
        .map((image) => image.getAttribute('src')),
    ).toEqual(['/main/assets/logo.png', '/main/assets/logo-dark.png']);
    expect(document.querySelector('main svg[aria-hidden=true]')).not.toBeNull();
  });
});
