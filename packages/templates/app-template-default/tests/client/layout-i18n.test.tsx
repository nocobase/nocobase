import foundation from '@nocobase/app-plugin-foundation/client/plugin';
import {
  APP_CLIENT_NAMESPACE,
  ClientApplicationContext,
  createAppI18nRuntime,
  divider,
  group,
  item,
  NavigationGuardProvider,
  remaining,
  resolveSettingsMenu,
  submenu,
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
  AppSidebar,
  AppSidebarProvider,
} from '../../client/layouts/components/app-sidebar.js';
import { SettingsNavigation } from '../../client/layouts/components/settings-navigation.js';
import { buildSettingsNavigation } from '../../client/routing/route-navigation.js';
import {
  allowsCustomSidebarFooter,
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
    await act(() => runtime.changeLanguage('ja-JP'));
    expect(
      screen.getByRole('navigation', { name: 'パンくずリスト' }),
    ).toBeVisible();
    expect(within(footer).getByTitle(/テンプレート v.+ を使用$/)).toBeVisible();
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
  // Regular categories flatten their modules directly into the settings menu; the application's own menu is gone.
  expect(within(menu).queryByText('Accounts & permissions')).toBeNull();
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
      { name: '用户' },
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

it('shows personal settings in their own navigation and steps back across sidebar areas', async () => {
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
  expect(within(menu).queryByText('Account')).toBeNull();
  expect(
    within(menu).getByRole('link', { name: 'Preferences' }),
  ).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('Ada Lovelace')).toBeVisible();
  expect(screen.queryByRole('link', { name: 'System settings' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/projects',
  );

  // Moving on to system settings steps back to personal settings first, then to the business page.
  fireEvent.click(screen.getByRole('link', { name: 'Open system settings' }));
  await screen.findByRole('navigation', { name: 'Settings navigation' });
  expect(screen.queryByText('Ada Lovelace')).toBeNull();
  const systemBack = screen.getByRole('link', { name: 'Back' });
  expect(systemBack).toHaveAttribute('href', '/me/preferences');
  fireEvent.click(systemBack);
  await screen.findByRole('navigation', {
    name: 'Personal settings navigation',
  });
  const personalBack = screen.getByRole('link', { name: 'Back' });
  expect(personalBack).toHaveAttribute('href', '/projects');
  fireEvent.click(personalBack);
  expect(
    await screen.findByRole('navigation', { name: 'Application navigation' }),
  ).toBeVisible();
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

it('preserves the area return stack across a browser reload of the same settings area', async () => {
  sessionStorage.setItem(
    'nocobase:sidebar-return-stack',
    JSON.stringify({
      area: 'personalSettings',
      url: '/me/preferences',
      stack: [
        { area: 'app', to: '/projects' },
        { area: 'systemSettings', to: '/settings/users' },
      ],
    }),
  );
  const spy = vi
    .spyOn(performance, 'getEntriesByType')
    .mockImplementation((type) =>
      type === 'navigation'
        ? ([{ type: 'reload' }] as unknown as PerformanceEntryList)
        : [],
    );
  try {
    await setup(
      <AppLayout routes={personalSettingsFixture()} />,
      '/me/preferences',
    );
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/settings/users',
    );
  } finally {
    spy.mockRestore();
  }
});

it('sets a hover title on the sidebar back header only when the title overflows', async () => {
  await setup(
    <AppLayout routes={personalSettingsFixture()} />,
    '/me/preferences',
  );
  const back = screen.getByRole('link', { name: 'Back' });
  const label = within(back).getByText('Personal settings');
  Object.defineProperty(label, 'clientWidth', {
    configurable: true,
    value: 140,
  });
  Object.defineProperty(label, 'scrollWidth', {
    configurable: true,
    value: 120,
  });
  fireEvent.mouseEnter(label);
  expect(label).not.toHaveAttribute('title');

  Object.defineProperty(label, 'scrollWidth', {
    configurable: true,
    value: 180,
  });
  fireEvent.mouseEnter(label);
  expect(label).toHaveAttribute('title', 'Personal settings');

  Object.defineProperty(label, 'scrollWidth', {
    configurable: true,
    value: 120,
  });
  fireEvent.mouseEnter(label);
  expect(label).not.toHaveAttribute('title');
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
    {
      id: `${APP_CLIENT_NAMESPACE}:systemSettings.ai`,
      name: 'systemSettings.ai',
      packageName: APP_CLIENT_NAMESPACE,
      source: 'application',
      surface: 'systemSettings',
      auth: 'required',
      authz: 'skip',
      kind: 'category',
      category: 'ai',
      submenu: true,
      defaultOpen: false,
      path: '/settings',
      navigation: { title: 'settings.categories.ai' },
      children: [
        {
          id: 'test:settingsAgents',
          name: 'settingsAgents',
          packageName: 'test',
          source: 'application',
          surface: 'systemSettings',
          auth: 'required',
          authz: 'skip',
          path: '/settings/agents',
          navigation: { title: 'Agents' },
          componentLoader: page,
        },
        {
          id: 'test:settingsModels',
          name: 'settingsModels',
          packageName: 'test',
          source: 'application',
          surface: 'systemSettings',
          auth: 'required',
          authz: 'skip',
          path: '/settings/models',
          navigation: { title: 'Models' },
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

  it('aligns the header System settings leave link with the area return stack', async () => {
    await setup(
      <>
        <AppLayout routes={personalSettingsFixture()} />
        <Link to='/me/preferences'>Open personal settings</Link>
      </>,
      '/projects',
      { systemSettings: { entry: 'header' } },
    );
    fireEvent.click(
      screen.getByRole('link', { name: 'Open personal settings' }),
    );
    await screen.findByRole('navigation', {
      name: 'Personal settings navigation',
    });
    fireEvent.click(
      await screen.findByRole('link', { name: 'Open system settings' }),
    );
    await screen.findByRole('navigation', { name: 'Settings navigation' });
    const leave = await screen.findByRole('link', {
      name: 'Leave system settings',
    });
    expect(leave).toHaveAttribute('href', '/me/preferences');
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

  it('flattens regular categories, defaults AI submenu to collapsed, and filters with search', async () => {
    await setup(
      <AppLayout routes={twoCategorySettingsFixture()} />,
      '/settings/users',
    );
    const menu = await screen.findByRole('navigation', {
      name: 'Settings navigation',
    });
    const ai = () => within(menu).getByRole('button', { name: 'AI' });
    const link = (name: string) => within(menu).queryByRole('link', { name });
    // Regular categories flatten directly into top-level links without category headings.
    expect(within(menu).queryByText('Accounts & permissions')).toBeNull();
    expect(within(menu).queryByText('System')).toBeNull();
    expect(link('Users')).toHaveAttribute('aria-current', 'page');
    expect(link('License')).toBeVisible();
    expect(link('Plugins')).toBeVisible();
    // Submenu categories such as AI start collapsed by default.
    expect(ai()).toHaveAttribute('aria-expanded', 'false');
    expect(link('Agents')).toBeNull();

    // Expanding AI reveals its indented entries under SidebarMenuSub and persists across other settings pages.
    fireEvent.click(ai());
    expect(ai()).toHaveAttribute('aria-expanded', 'true');
    expect(
      link('Agents')?.closest('[data-slot="sidebar-menu-sub"]'),
    ).not.toBeNull();
    fireEvent.click(link('License')!);
    await waitFor(() =>
      expect(link('License')).toHaveAttribute('aria-current', 'page'),
    );
    expect(ai()).toHaveAttribute('aria-expanded', 'true');
    // Collapsing AI hides its children again.
    fireEvent.click(ai());
    expect(ai()).toHaveAttribute('aria-expanded', 'false');
    expect(link('Agents')).toBeNull();

    // Search stays above the scrolling menu, while Back moves into the sidebar header beside the compact brand mark.
    const search = screen.getByRole('searchbox', { name: 'Search settings' });
    expect(menu).not.toContainElement(search);
    expect(search.closest('[data-slot="sidebar-content"]')).toBeNull();
    const back = screen.getByRole('link', { name: 'Back' });
    expect(back).toHaveAttribute('data-slot', 'sidebar-back-header');
    expect(back).toHaveTextContent('System settings');
    expect(
      back.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const compactBrand = document.querySelector<HTMLElement>(
      '[data-slot="sidebar-header-brand-mark"]',
    );
    expect(compactBrand).not.toBeNull();
    expect(compactBrand).toHaveAttribute('href', '/');
    expect(back.parentElement).toContainElement(compactBrand);
    const settingsTop = search.closest('[data-slot="settings-top"]');
    expect(settingsTop).not.toBeNull();
    expect(settingsTop).not.toContainElement(back);
    fireEvent.change(search, { target: { value: 'ai' } });
    expect(ai()).toHaveAttribute('aria-expanded', 'true');
    expect(link('Agents')).toBeVisible();
    expect(link('Models')).toBeVisible();
    expect(link('Users')).toBeNull();
    // While searching, toggling a submenu cannot fold it, so clearing restores the prior collapsed state.
    fireEvent.click(ai());
    expect(ai()).toHaveAttribute('aria-expanded', 'true');
    fireEvent.change(search, { target: { value: 'nothing like it' } });
    expect(within(menu).getByRole('status')).toHaveTextContent(
      'No matching settings',
    );
    fireEvent.change(search, { target: { value: 'age' } });
    expect(link('Agents')).toBeVisible();
    expect(link('Models')).toBeNull();
    // Escape clears search and restores the collapsed state when the current page is outside AI.
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(search).toHaveValue('');
    expect(ai()).toHaveAttribute('aria-expanded', 'false');
    expect(link('Agents')).toBeNull();

    // Navigating to a page inside a folded submenu via search opens that submenu and keeps it open after clearing.
    fireEvent.change(search, { target: { value: 'age' } });
    fireEvent.click(link('Agents')!);
    await waitFor(() =>
      expect(link('Agents')).toHaveAttribute('aria-current', 'page'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(search).toHaveFocus();
    expect(ai()).toHaveAttribute('aria-expanded', 'true');
    expect(link('Agents')).toHaveAttribute('aria-current', 'page');
  });

  it('auto-expands a default-collapsed submenu when opening directly on one of its pages', async () => {
    await setup(
      <AppLayout routes={twoCategorySettingsFixture()} />,
      '/settings/agents',
    );
    const menu = await screen.findByRole('navigation', {
      name: 'Settings navigation',
    });
    expect(within(menu).getByRole('button', { name: 'AI' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(within(menu).getByRole('link', { name: 'Agents' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('shows flat personal settings without category headings and keeps identity above the menu', async () => {
    await setup(
      <>
        <AppLayout
          routes={[
            ...twoCategorySettingsFixture(),
            ...twoCategoryPersonalFixture().filter(
              (route) => route.surface === 'personalSettings',
            ),
          ]}
        />
        <Link to='/me/preferences'>Open personal settings</Link>
      </>,
      '/settings/users',
    );
    fireEvent.click(
      screen.getByRole('link', { name: 'Open personal settings' }),
    );
    const personal = await screen.findByRole('navigation', {
      name: 'Personal settings navigation',
    });
    expect(within(personal).queryByRole('button')).toBeNull();
    expect(within(personal).queryByText('Account')).toBeNull();
    expect(within(personal).queryByText('Integrations')).toBeNull();
    expect(
      within(personal).getByRole('link', { name: 'Preferences' }),
    ).toBeVisible();
    expect(
      within(personal).getByRole('link', { name: 'API keys' }),
    ).toBeVisible();
    // Back carries the Personal settings title in the sidebar header; the person's identity with email stays above the menu.
    const back = screen.getByRole('link', { name: 'Back' });
    expect(back).toHaveAttribute('data-slot', 'sidebar-back-header');
    expect(back).toHaveTextContent('Personal settings');
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(personal).not.toContainElement(screen.getByText('Ada Lovelace'));
    expect(screen.getByText('ada@example.com')).toBeVisible();
  });

  it('renders flat entries as icons and submenus as popovers in the icon-only sidebar', async () => {
    await setup(
      <AppLayout routes={twoCategorySettingsFixture()} />,
      '/settings/users',
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Collapse navigation' }),
    );
    const menu = await screen.findByRole('navigation', {
      name: 'Settings navigation',
    });
    await waitFor(() =>
      expect(
        within(menu).getByRole('link', { name: 'License' }),
      ).toHaveAttribute('href', '/settings/license'),
    );
    expect(
      menu.querySelectorAll('[data-slot="sidebar-separator"]'),
    ).toHaveLength(0);
    // In icon mode Back stays centered in the header without the compact brand mark, and search hides.
    const back = screen.getByRole('link', { name: 'Back' });
    expect(back).toBeVisible();
    act(() => back.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Back');
    act(() => back.blur());
    expect(
      document.querySelector('[data-slot="sidebar-header-brand-mark"]'),
    ).toBeNull();
    expect(screen.queryByRole('searchbox')).toBeNull();
    // The AI submenu stays one icon opening its entries in a popover.
    const ai = within(menu).getByRole('button', { name: 'AI' });
    fireEvent.focus(ai);
    fireEvent.mouseEnter(ai);
    expect(await screen.findByRole('link', { name: 'Agents' })).toHaveAttribute(
      'href',
      '/settings/agents',
    );
  });

  it('keeps flat personal settings entries usable in the icon-only sidebar', async () => {
    await setup(
      <AppLayout routes={twoCategoryPersonalFixture()} />,
      '/me/preferences',
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Collapse navigation' }),
    );
    const menu = await screen.findByRole('navigation', {
      name: 'Personal settings navigation',
    });
    // The identity gives way to the icons, as the System settings search does.
    await waitFor(() => expect(screen.queryByText('Ada Lovelace')).toBeNull());
    expect(
      menu.querySelectorAll('[data-slot="sidebar-separator"]'),
    ).toHaveLength(0);
    const keys = within(menu).getByRole('link', { name: 'API keys' });
    expect(keys).toHaveAttribute('href', '/me/keys');
    fireEvent.click(keys);
    await waitFor(() =>
      expect(
        within(
          screen.getByRole('navigation', {
            name: 'Personal settings navigation',
          }),
        ).getByRole('link', { name: 'API keys' }),
      ).toHaveAttribute('aria-current', 'page'),
    );
  });

  it('keeps submenu fold state while the phone sheet closes and opens', async () => {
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
    // The phone sheet places Back with the title in its header above the full-width search and omits the compact brand mark.
    const sheet = within(screen.getByRole('dialog'));
    const sheetBack = sheet.getByRole('link', { name: 'Back' });
    expect(sheetBack).toHaveAttribute('data-slot', 'sidebar-back-header');
    expect(sheetBack).toHaveTextContent('System settings');
    expect(sheetBack).toHaveClass('min-h-[44px]');
    expect(
      screen
        .getByRole('dialog')
        .querySelector('[data-slot="sidebar-header-brand-mark"]'),
    ).toBeNull();
    const sheetSearch = sheet.getByRole('searchbox');
    expect(
      sheetBack.compareDocumentPosition(sheetSearch) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      sheetSearch.closest('[data-slot="settings-top"]'),
    ).not.toContainElement(sheetBack);
    // AI starts collapsed; open it, then open a page outside AI to close the sheet.
    fireEvent.click(within(menu).getByRole('button', { name: 'AI' }));
    expect(within(menu).getByRole('link', { name: 'Agents' })).toBeVisible();
    fireEvent.click(within(menu).getByRole('link', { name: 'License' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    menu = await openSheet('Settings navigation');
    expect(within(menu).getByRole('button', { name: 'AI' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(within(menu).getByRole('link', { name: 'Agents' })).toBeVisible();
    fireEvent.keyDown(menu, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    // Visiting personal settings and returning keeps the System settings fold state intact.
    fireEvent.click(
      screen.getByRole('link', { name: 'Open personal settings' }),
    );
    menu = await openSheet('Personal settings navigation');
    expect(within(menu).queryByRole('button')).toBeNull();
    fireEvent.keyDown(menu, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('link', { name: 'Open plugins' }));
    menu = await openSheet('Settings navigation');
    expect(within(menu).getByRole('button', { name: 'AI' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('shows the identity and flat menu in the personal settings dialog', async () => {
    await setup(
      <AppLayout routes={personalSettingsFixture()} />,
      '/projects?personalSettings=preferences',
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Personal settings',
    });
    const menu = within(dialog).getByRole('navigation', {
      name: 'Personal settings',
    });
    expect(within(dialog).getByText('Ada Lovelace')).toBeVisible();
    expect(within(dialog).getByText('ada@example.com')).toBeVisible();
    expect(menu).not.toContainElement(within(dialog).getByText('Ada Lovelace'));
    expect(
      within(menu).getByRole('link', { name: 'Preferences' }),
    ).toBeVisible();
    expect(within(menu).queryAllByRole('button')).toHaveLength(0);
  });

  it('renders custom composed group, submenu, item, and divider primitives cleanly', async () => {
    const categories = buildSettingsNavigation(
      twoCategorySettingsFixture(),
      new Set(),
    );
    const nodes = resolveSettingsMenu(categories, () => [
      group({
        id: 'people',
        title: 'People',
        children: [item('settingsUsers')],
      }),
      divider('sep-1'),
      group({
        id: 'ops',
        title: 'Operations',
        collapsible: true,
        children: [
          submenu({
            id: 'release',
            title: 'Release',
            children: [
              item('settingsLicense'),
              divider('sep-inner-submenu'),
              group({
                id: 'extensions',
                title: 'Extensions',
                collapsible: true,
                children: [item('settingsPlugins')],
              }),
            ],
          }),
          divider('sep-inner-group'),
          item('settingsAgents'),
        ],
      }),
      divider('sep-2'),
      remaining(),
    ]);
    await setup(
      <AppSidebarProvider>
        <AppSidebar label='Settings'>
          <SettingsNavigation
            nodes={nodes}
            label='Custom settings'
            selectedKey={undefined}
          />
        </AppSidebar>
      </AppSidebarProvider>,
      '/settings',
    );
    const menu = screen.getByRole('navigation', { name: 'Custom settings' });
    // Static group heading + collapsible group heading + default-collapsed custom submenu + remaining AI submenu.
    expect(within(menu).getByText('People')).toBeVisible();
    expect(within(menu).getByRole('link', { name: 'Users' })).toBeVisible();
    // Top-level dividers sit between blocks; nested dividers inside `<ul>` wrap in `<li role="presentation">`.
    expect(
      menu.querySelectorAll('[data-slot="sidebar-separator"]'),
    ).toHaveLength(3);
    for (const ul of menu.querySelectorAll('ul')) {
      for (const child of Array.from(ul.children)) {
        expect(child.tagName).toBe('LI');
      }
    }
    const ops = within(menu).getByRole('button', { name: 'Operations' });
    expect(ops).toHaveAttribute('aria-expanded', 'true');
    const release = within(menu).getByRole('button', { name: 'Release' });
    expect(release).toHaveAttribute('aria-expanded', 'false');
    expect(within(menu).queryByRole('link', { name: 'License' })).toBeNull();
    fireEvent.click(release);
    expect(within(menu).getByRole('link', { name: 'License' })).toBeVisible();
    expect(
      menu.querySelectorAll('[data-slot="sidebar-separator"]'),
    ).toHaveLength(4);
    for (const ul of menu.querySelectorAll('ul')) {
      for (const child of Array.from(ul.children)) {
        expect(child.tagName).toBe('LI');
      }
    }
    // Collapsible group nested inside a submenu toggles its children consistently.
    const extensions = within(menu).getByRole('button', { name: 'Extensions' });
    expect(extensions).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu).getByRole('link', { name: 'Plugins' })).toBeVisible();
    fireEvent.click(extensions);
    expect(extensions).toHaveAttribute('aria-expanded', 'false');
    expect(within(menu).queryByRole('link', { name: 'Plugins' })).toBeNull();
    // Collapsing the enclosing group hides its submenu and entries.
    fireEvent.click(ops);
    expect(ops).toHaveAttribute('aria-expanded', 'false');
    expect(within(menu).queryByRole('button', { name: 'Release' })).toBeNull();
    // Remaining AI submenu was appended automatically and starts collapsed.
    expect(within(menu).getByRole('button', { name: 'AI' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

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

  // The application's own footer text is a Professional and Enterprise feature; Community keeps the NocoBase footer.
  it('shows the application’s own footer text where its edition offers it', async () => {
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
    if (!allowsCustomSidebarFooter(expectedEdition)) {
      expect(footer).toHaveAttribute('data-footer', 'default');
      expect(footer).not.toHaveTextContent('Acme Cloud');
      expect(within(footer).getByText(expectedEditionLabel)).toBeVisible();
      return;
    }
    expect(
      within(footer).getByRole('link', { name: 'Acme Cloud' }),
    ).toHaveAttribute('href', 'https://acme.example');
    expect(footer).toHaveTextContent('Internal platform');
    expect(within(footer).queryByRole('link', { name: 'NocoBase' })).toBeNull();
    expect(footer.querySelector('[data-edition]')).toBeNull();
  });

  it('links the CE footer badge to Edition and support when the viewer may open it', async () => {
    const editionRoute: AppClientRegisteredRoute = {
      id: 'test:edition',
      name: 'edition',
      packageName: 'test',
      source: 'application',
      surface: 'systemSettings',
      auth: 'required',
      authz: 'skip',
      path: '/settings/edition',
      navigation: { title: 'edition.title' },
      componentLoader: async () => ({ default: () => null }),
    };
    await setup(
      <AppLayout routes={[...settingsFixture(), editionRoute]} />,
      '/projects',
    );
    const footer = document.querySelector<HTMLElement>(
      '[data-slot=sidebar-footer]',
    )!;
    if (expectedEdition === 'ce') {
      const badge = within(footer).getByRole('link', {
        name: expectedEditionLabel,
      });
      expect(badge).toHaveAttribute('href', '/settings/edition');
      expect(badge).toHaveAttribute('data-edition', 'ce');
      expect(badge).toHaveAttribute('title', 'Edition and support');
      return;
    }
    expect(
      within(footer).queryByRole('link', { name: expectedEditionLabel }),
    ).toBeNull();
    expect(within(footer).getByText(expectedEditionLabel)).toBeVisible();
  });

  it('brands the sidebar with the configured logo and title, and draws its own watermark', async () => {
    await setup(<AppLayout routes={[overview]} />, '/', {
      app: {
        title: 'Acme',
        logo: 'https://cdn.example/acme.svg',
        watermark: '/api/config/appearance/assets/w.png',
      },
    });
    // An uploaded image is served below the mount path, decorative and out of the way of the page.
    const watermark = document.querySelector('main img[data-watermark]')!;
    expect(watermark).toHaveAttribute(
      'src',
      '/main/api/config/appearance/assets/w.png',
    );
    expect(watermark).toHaveAttribute('aria-hidden', 'true');
    expect(watermark).toHaveClass('pointer-events-none', 'object-contain');
    // One that does not load is left out rather than drawn broken.
    fireEvent.error(watermark);
    expect(document.querySelector('main [data-watermark]')).toBeNull();
    const home = screen.getByRole('link', { name: 'Acme home' });
    const logo = within(home).getByRole('img', { name: 'Acme' });
    expect(logo).toHaveAttribute('src', 'https://cdn.example/acme.svg');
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
    expect(
      document.querySelector('main svg[data-watermark=builtin]'),
    ).not.toBeNull();
  });

  it('draws no watermark when it is left empty', async () => {
    await setup(<AppLayout routes={[overview]} />, '/', {
      app: { watermark: '' },
    });
    expect(document.querySelector('main [data-watermark]')).toBeNull();
  });
});
