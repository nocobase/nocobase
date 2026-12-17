import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import enUS from '../../locales/en-US.js';
import zhCN from '../../locales/zh-CN.js';
import {
  authenticationClientSettingsToken,
  authenticationPermissionCheckToken,
} from '../../tokens.js';
import type {
  AuthenticationSettings,
  AuthenticationSignInMethod,
  ConfigOrigin,
} from '../../settings/data.js';

const i18n = vi.hoisted(() => ({ resource: {} as unknown }));
const permission = vi.hoisted(() => ({
  check: undefined as undefined | (() => Promise<boolean>),
}));
const copied = vi.hoisted(() => ({ text: [] as string[] }));
const declared = vi.hoisted(() => ({
  settings: { signInButtons: ['acme-sso'] } as {
    signInButtons: readonly string[];
    signInMethods?: readonly string[];
  },
  locale: 'en-US',
}));

/** The plugin's resources with interpolation and `_other` plurals, as its `t` resolves them. */
function translate(key: string, values: Record<string, unknown> = {}): string {
  const lookup = (path: string): unknown =>
    path
      .split('.')
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        i18n.resource,
      );
  const found = lookup(key) ?? lookup(`${key}_other`);
  const text =
    typeof found === 'string' ? found : String(values.defaultValue ?? key);
  return text.replace(/\{\{(\w+)\}\}/gu, (_match, name: string) =>
    String(values[name]),
  );
}

vi.mock('@nocobase/i18n/client', () => ({
  useTranslation: () => ({ t: translate }),
  useLocale: () => ({ locale: declared.locale }),
}));
vi.mock('@nocobase/app-client', () => {
  const services = {
    has: (token: unknown) =>
      token !== authenticationPermissionCheckToken ||
      permission.check !== undefined,
    resolve: (token: unknown) =>
      token === authenticationClientSettingsToken
        ? declared.settings
        : permission.check,
  };
  return {
    copyText: (text: string) => {
      copied.text.push(text);
      return Promise.resolve(true);
    },
    useToaster: () => ({ show: () => 'toast' }),
    useClientApplication: () => ({ services }),
    useService: (token: unknown) => services.resolve(token),
  };
});

const { MethodsTab, RegistrationTab, PasswordTab } =
  await import('../../pages/authentication-settings-page-content.js');
// The shared page frame, marked so a test can tell it from a hand-written one with the same markup.
vi.mock('../../components/page-container.js', async (importOriginal) => {
  const { PageContainer } =
    await importOriginal<typeof import('../../components/page-container.js')>();
  return {
    PageContainer: (props: Parameters<typeof PageContainer>[0]) => (
      <PageContainer data-testid='shared-page-container' {...props} />
    ),
  };
});
vi.mock('../../components/page-header.js', async (importOriginal) => {
  const { PageHeader } =
    await importOriginal<typeof import('../../components/page-header.js')>();
  return {
    PageHeader: (props: Parameters<typeof PageHeader>[0]) => (
      <div data-testid='shared-page-header'>
        <PageHeader {...props} />
      </div>
    ),
  };
});
// The page itself, with its parts left out: only its frame is under test here.
vi.mock('../../pages/authentication-settings-page-parts.js', () => ({
  useAuthenticationSettingsPage: () => ({
    settings: { isPending: true },
    tab: 'methods',
    select: () => undefined,
    tabs: [],
  }),
  Issues: () => null,
  MethodsTab: () => null,
  RegistrationTab: () => null,
  PasswordTab: () => null,
  SessionTab: () => null,
}));
const { default: AuthenticationSettingsPage } =
  await import('../../pages/authentication-settings-page.js');

const fromFile = (path: string): ConfigOrigin => ({ path, source: 'file' });
const fromEnv = (path: string, env: string): ConfigOrigin => ({
  path,
  source: 'env',
  env,
});

function method(
  id: string,
  guide: AuthenticationSignInMethod['guide'],
  providers: readonly string[],
): AuthenticationSignInMethod {
  return {
    id,
    title: { key: `settings.methods.${id}.title`, ns: 'x', defaultValue: id },
    status: providers.length ? 'enabled' : 'notConfigured',
    signInEntry: true,
    providers,
    ...(guide ? { guide } : {}),
  };
}

const settings = {
  issues: [],
  app: {
    publicOrigin: {
      value: 'https://crm.example.com',
      origin: fromFile('app.publicOrigin'),
    },
    authBasePath: '/api/auth',
    authBaseUrl: 'https://crm.example.com/api/auth',
  },
  methods: [
    method('sso', 'sso', ['acme-sso']),
    method('social', 'social', ['github']),
    {
      ...method('twoFactor', 'twoFactor', []),
      config: 'twoFactor()',
      configNote: {
        key: 'settings.methods.migration',
        ns: 'x',
        defaultValue: 'Database migration',
      },
    },
  ],
  signInPage: { password: true, signUp: true, forgotPassword: true },
  registration: {
    selfSignUp: {
      value: true,
      origin: fromFile('auth.emailAndPassword.disableSignUp'),
    },
    autoSignIn: {
      value: true,
      origin: fromFile('auth.emailAndPassword.autoSignIn'),
    },
    requireEmailVerification: {
      value: false,
      origin: fromEnv(
        'auth.emailAndPassword.requireEmailVerification',
        'AUTH_REQUIRE_EMAIL_VERIFICATION',
      ),
    },
  },
  password: {
    minLength: {
      value: 8,
      origin: fromFile('auth.emailAndPassword.minPasswordLength'),
    },
    maxLength: {
      value: 128,
      origin: fromFile('auth.emailAndPassword.maxPasswordLength'),
    },
    username: null,
  },
  passwordReset: {
    available: false,
    passwordSignIn: true,
    enabled: { value: true, origin: fromFile('auth.passwordReset.enabled') },
    customSender: false,
    sender: {
      kind: 'none',
      configured: false,
      origin: fromEnv('mailers.default', 'MAILERS_DEFAULT'),
    },
    publicOrigin: true,
    tokenExpiresIn: {
      value: 1800,
      origin: fromFile('auth.emailAndPassword.resetPasswordTokenExpiresIn'),
    },
  },
} as unknown as AuthenticationSettings;

function show(element: ReactElement): void {
  render(<MemoryRouter>{element}</MemoryRouter>);
}

describe('the frame of the Authentication page', () => {
  it('has the shared page header and container of the other settings pages', () => {
    i18n.resource = enUS;
    show(<AuthenticationSettingsPage />);
    const [heading, ...others] = screen.getAllByRole('heading', { level: 1 });
    expect(others).toEqual([]);
    expect(heading).toHaveTextContent('Authentication');
    const container = screen.getByTestId('shared-page-container');
    expect(heading?.closest('[data-testid="shared-page-header"]')).toBe(
      screen.getByTestId('shared-page-header'),
    );
    expect(container).toContainElement(
      screen.getByTestId('shared-page-header'),
    );
    expect(container).toContainElement(screen.getByRole('status'));
  });

  it('renders the setup guide its address names', () => {
    i18n.resource = enUS;
    render(
      <MemoryRouter initialEntries={['/settings/authentication/sso?type=sso']}>
        <Routes>
          <Route
            path='/settings/authentication'
            element={<AuthenticationSettingsPage />}
          >
            <Route path='sso' element={<p>Single sign-on guide</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('Single sign-on guide')).toBeInTheDocument();
  });
});

describe('the sign-in methods of the Authentication page', () => {
  it('still offers to add a provider once single sign-on and social sign-in are on', () => {
    i18n.resource = enUS;
    show(<MethodsTab settings={settings} />);
    for (const [id, href] of [
      ['sso', '/sso?type=sso'],
      ['social', '/sso?type=social'],
    ] as const) {
      const link = screen
        .getByTestId(`sign-in-method-${id}`)
        .querySelector('a');
      expect(link).toHaveTextContent('Add a provider');
      expect(link?.getAttribute('href')).toBe(href);
    }
    expect(screen.getByTestId('sign-in-method-twoFactor')).toHaveTextContent(
      'How to enable',
    );
  });

  it('tells a provider lacking a setting apart from one that is on, and names what it lacks', () => {
    i18n.resource = enUS;
    show(
      <MethodsTab
        settings={{
          ...settings,
          methods: [
            {
              ...method('social', 'social', ['github']),
              status: 'incomplete',
              incompleteProviders: [
                { id: 'github', missing: ['clientSecret'] },
              ],
            },
          ],
        }}
      />,
    );
    const row = screen.getByTestId('sign-in-method-social');
    expect(row).toHaveTextContent('Incomplete');
    expect(row).not.toHaveTextContent(/\bOn\b/u);
    expect(row).toHaveTextContent('github is missing clientSecret');
    const link = row.querySelector('a');
    expect(link).toHaveTextContent('How to enable');
    expect(link?.getAttribute('href')).toBe('/sso?type=social');
  });
});

describe('what the sign-in page shows', () => {
  const group = (testId: string) =>
    [
      ...(screen
        .queryByTestId(testId)
        ?.querySelectorAll('[data-testid="sign-in-page-entry"]') ?? []),
    ].map((entry) => entry.textContent);
  const entries = () => group('sign-in-page-shown');
  const hidden = () => group('sign-in-page-hidden');
  const platform: AuthenticationSignInMethod = {
    id: 'platform-sso',
    title: {
      key: 'platformSso.title',
      ns: 'platform',
      defaultValue: 'Platform single sign-on',
    },
    status: 'enabled',
    signInEntry: true,
    providers: [],
  };

  it('lists the entry a plugin adds to the sign-in page instead of reporting no third-party sign-in', () => {
    i18n.resource = enUS;
    show(
      <MethodsTab
        settings={{
          ...settings,
          methods: [platform, method('sso', 'sso', [])],
        }}
      />,
    );
    expect(entries()).toEqual([
      'Email or username and password',
      'No account? Register',
      'Forgot password',
      'Platform single sign-on',
    ]);
    // Nothing is left out, so there is no "not shown" group.
    expect(screen.queryByTestId('sign-in-page-hidden')).toBeNull();
    // What the sign-in page shows comes before the list of methods behind it.
    expect(
      screen
        .getByTestId('sign-in-page-entries')
        .compareDocumentPosition(screen.getByTestId('sign-in-method-sso')),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('lists the configured providers by whether the sign-in page has their button', () => {
    i18n.resource = enUS;
    show(<MethodsTab settings={settings} />);
    expect(entries().slice(3)).toEqual(['Sign in with acme-sso']);
    expect(hidden()).toEqual([
      'Sign in with github · configured, no button on the sign-in page',
    ]);
  });

  describe('when the application declares the methods its sign-in page renders', () => {
    const ldap: AuthenticationSignInMethod = {
      id: 'ldap',
      title: {
        key: 'method.title',
        ns: '@nocobase/app-plugin-auth-ldap',
        defaultValue: 'LDAP / Active Directory',
      },
      status: 'enabled',
      signInEntry: true,
      entryLabel: {
        label: 'Contoso AD',
        labels: { 'zh-CN': 'Contoso 域账号' },
      },
      providers: [],
    };
    const withDeclaration = (
      signInMethods: readonly string[],
      run: () => void,
    ) => {
      const previous = declared.settings;
      declared.settings = { signInButtons: ['acme-sso'], signInMethods };
      try {
        run();
      } finally {
        declared.settings = previous;
        declared.locale = 'en-US';
      }
    };

    it('lists a declared method under the name the application configured', () => {
      i18n.resource = enUS;
      withDeclaration(['ldap'], () => {
        show(
          <MethodsTab
            settings={{
              ...settings,
              methods: [ldap, method('sso', 'sso', [])],
            }}
          />,
        );
        expect(entries().slice(3)).toEqual(['Contoso AD']);
      });
    });

    it('marks an enabled method the sign-in page does not render', () => {
      i18n.resource = enUS;
      withDeclaration([], () => {
        show(
          <MethodsTab
            settings={{
              ...settings,
              methods: [ldap, platform, method('sso', 'sso', [])],
            }}
          />,
        );
        expect(entries().slice(3)).toEqual([]);
        expect(hidden()).toEqual([
          'Contoso AD · enabled, but your sign-in page doesn’t show it · signInMethods: ldap',
          'Platform single sign-on · enabled, but your sign-in page doesn’t show it · signInMethods: platform-sso',
        ]);
      });
    });

    it('names the entry as the sign-in page does while the application configures no name', () => {
      i18n.resource = enUS;
      withDeclaration(['ldap'], () => {
        const { entryLabel: _configured, ...unnamed } = ldap;
        show(
          <MethodsTab
            settings={{
              ...settings,
              methods: [
                {
                  ...unnamed,
                  entryTitle: {
                    key: 'login.label',
                    ns: '@nocobase/app-plugin-auth-ldap',
                    defaultValue: 'LDAP',
                  },
                },
                method('sso', 'sso', []),
              ],
            }}
          />,
        );
        expect(entries().slice(3)).toEqual(['LDAP']);
      });
    });

    it('names the entry in the reader’s language', () => {
      i18n.resource = zhCN;
      withDeclaration(['ldap'], () => {
        declared.locale = 'zh-CN';
        show(
          <MethodsTab
            settings={{
              ...settings,
              methods: [ldap, method('sso', 'sso', [])],
            }}
          />,
        );
        expect(entries().slice(3)).toEqual(['Contoso 域账号']);
      });
    });
  });

  it('groups what the sign-in page leaves out, such as third-party sign-in when nothing adds an entry', () => {
    i18n.resource = enUS;
    show(
      <MethodsTab
        settings={{
          ...settings,
          signInPage: { password: true, signUp: true, forgotPassword: false },
          methods: [{ ...platform, status: 'notConfigured' }],
        }}
      />,
    );
    expect(entries()).toEqual([
      'Email or username and password',
      'No account? Register',
    ]);
    expect(hidden()).toEqual([
      'Forgot password',
      'Third-party sign-in buttons',
    ]);
    expect(screen.getByTestId('sign-in-page-hidden')).toHaveTextContent(
      'Not shown',
    );
  });
});

describe('the sign-in methods in Chinese', () => {
  it('translates what a method needs besides its code', () => {
    i18n.resource = zhCN;
    show(<MethodsTab settings={settings} />);
    const row = screen.getByTestId('sign-in-method-twoFactor');
    expect(row).toHaveTextContent('twoFactor()');
    expect(row).toHaveTextContent('数据库迁移');
    expect(row).not.toHaveTextContent('database migration');
  });
});

describe('the registration section', () => {
  it('links to User management only for those who may read users', async () => {
    i18n.resource = enUS;
    permission.check = undefined;
    const { unmount } = render(
      <MemoryRouter>
        <RegistrationTab settings={settings} />
      </MemoryRouter>,
    );
    expect(screen.queryByText('Invite in Users')).toBeNull();
    unmount();

    permission.check = () => Promise.resolve(false);
    const denied = render(
      <MemoryRouter>
        <RegistrationTab settings={settings} />
      </MemoryRouter>,
    );
    await act(() => Promise.resolve());
    expect(screen.queryByText('Invite in Users')).toBeNull();
    denied.unmount();

    permission.check = () => Promise.resolve(true);
    show(<RegistrationTab settings={settings} />);
    expect(
      (await screen.findByText('Invite in Users')).closest('a'),
    ).toHaveAttribute('href', '/settings/users');
  });

  it('copies its configuration with translated comments, naming every value an environment variable sets', async () => {
    i18n.resource = zhCN;
    permission.check = undefined;
    copied.text = [];
    show(<RegistrationTab settings={settings} />);
    fireEvent.click(screen.getByRole('button', { name: /怎么改/u }));
    // A code block in the theme's colors stays readable in dark mode.
    expect(screen.getByTestId('config-snippet')).toHaveClass('bg-muted');
    expect(screen.getByTestId('config-snippet').className).not.toMatch(
      /zinc|gray|slate|neutral/u,
    );
    const snippet = screen.getByTestId('config-snippet').textContent ?? '';
    expect(snippet).toContain('disableSignUp: true # 仅邀请');
    expect(snippet).toContain(
      '# auth.emailAndPassword.requireEmailVerification 由环境变量 AUTH_REQUIRE_EMAIL_VERIFICATION 设置，请在那里修改。',
    );
    fireEvent.click(screen.getByRole('button', { name: /复制/u }));
    await act(() => Promise.resolve());
    expect(copied.text).toEqual([snippet]);
  });
});

describe('the password recovery section', () => {
  it('names where the mail sender comes from, and labels each check in the reader’s language', () => {
    i18n.resource = zhCN;
    show(<PasswordTab settings={settings} />);
    expect(screen.getByText('MAILERS_DEFAULT')).toBeInTheDocument();
    expect(screen.getAllByLabelText('已满足').length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('未满足').length).toBeGreaterThan(0);
  });

  it('shows how long a reset link stays valid and where that comes from', () => {
    i18n.resource = enUS;
    copied.text = [];
    show(<PasswordTab settings={settings} />);
    const row = screen.getByText('Reset link valid for').closest('.grid');
    expect(row).toHaveTextContent('30 minutes');
    expect(row).toHaveTextContent('config.yml');
    expect(row).toHaveTextContent('separate from how long a sign-in lasts');
    fireEvent.click(
      screen.getAllByRole('button', { name: /How to change/u })[1]!,
    );
    expect(screen.getByTestId('config-snippet')).toHaveTextContent(
      'resetPasswordTokenExpiresIn: 3600 # seconds, 1 hour',
    );
  });
});
