import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from '@testing-library/react';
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
const api = vi.hoisted(() => ({
  request: (() => Promise.reject(new Error('unexpected request'))) as (
    options: unknown,
  ) => Promise<unknown>,
}));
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
vi.mock('@nocobase/app-client', async (importOriginal) => {
  // The dialogs this page opens register with the Back gesture; outside a router the hook does nothing.
  const { useOverlayBackDismiss } =
    await importOriginal<typeof import('@nocobase/app-client')>();
  const services = {
    has: (token: unknown) =>
      token !== authenticationPermissionCheckToken ||
      permission.check !== undefined,
    resolve: (token: unknown) =>
      token === authenticationClientSettingsToken
        ? declared.settings
        : permission.check,
  };
  class ApiClientError extends Error {
    constructor(
      readonly reason: string,
      readonly payload: unknown,
    ) {
      super(reason);
    }
  }
  return {
    ApiClientError,
    useOverlayBackDismiss,
    useApiClient: () => api,
    useNavigationGuard: () => undefined,
    useToaster: () => ({ show: () => 'toast' }),
    useClientApplication: () => ({ services }),
    useService: (token: unknown) => services.resolve(token),
  };
});

const { MethodsTab, RegistrationTab, PasswordTab, SessionTab } =
  await import('../../pages/authentication-settings-page-content.js');
const { ApiClientError } = await import('@nocobase/app-client');
const { useAuthenticationSettings } = await import('../../settings/data.js');
const { usePermission } = await import('../../permissions.js');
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
    verificationSender: false,
    invitations: {
      mailer: {
        value: null,
        origin: { path: 'users.invitations.mailer', source: 'default' },
      },
      sender: { kind: 'mailer', mailer: 'system', followsDefault: true },
      fallback: { kind: 'mailer', mailer: 'system', followsDefault: true },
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
    mailer: {
      value: null,
      origin: { path: 'auth.passwordReset.mailer', source: 'default' },
    },
    mailers: [
      { name: 'marketing', provider: 'resend', isDefault: false },
      { name: 'system', provider: 'smtp', isDefault: true },
    ],
    fallback: { kind: 'mailer', mailer: 'system' },
    customSender: false,
    sender: {
      kind: 'none',
      configured: false,
      origin: fromEnv('mailers.default', 'MAILERS_DEFAULT'),
    },
    publicOrigin: true,
  },
  session: {
    expiresIn: { value: 604_800, origin: fromFile('auth.session.expiresIn') },
    updateAge: { value: 86_400, origin: fromFile('auth.session.updateAge') },
    storage: {
      value: 'database',
      origin: fromFile('auth.session.storeSessionInDatabase'),
    },
    cookieCache: {
      value: false,
      origin: fromFile('auth.session.cookieCache.enabled'),
    },
  },
  security: {
    rateLimit: {
      enabled: { value: true, origin: fromFile('auth.rateLimit.enabled') },
      window: { value: 10, origin: fromFile('auth.rateLimit.window') },
      max: { value: 100, origin: fromFile('auth.rateLimit.max') },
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

describe('the links of the sign-in methods', () => {
  it('links a method’s details only to a page in this application', () => {
    i18n.resource = enUS;
    show(
      <MethodsTab
        settings={{
          ...settings,
          methods: [
            {
              ...method('ldap', undefined, []),
              status: 'enabled',
              detailsPath: '/settings/authentication/ldap',
            },
            {
              ...method('elsewhere', undefined, []),
              status: 'enabled',
              detailsPath: '/\t/evil.example',
            },
          ],
        }}
      />,
    );
    expect(
      screen.getByTestId('sign-in-method-ldap').querySelector('a'),
    ).toHaveAttribute('href', '/settings/authentication/ldap');
    expect(
      screen.getByTestId('sign-in-method-elsewhere').querySelector('a'),
    ).toBeNull();
  });
});

describe('reading the settings', () => {
  it('sends one read for the page and a guide opened over it, even once the page has read, and a new one on refetch', async () => {
    const request = vi.fn(() => Promise.resolve({ data: settings }));
    api.request = request;
    let refetch!: () => void;
    function Reader({ name }: { readonly name: string }): ReactElement {
      const query = useAuthenticationSettings();
      refetch = query.refetch;
      return <p>{query.data ? `${name} read` : `${name} reading`}</p>;
    }
    // The guide's page loads after the Authentication page has read the settings.
    const { rerender } = render(<Reader name='Page' />);
    expect(await screen.findByText('Page read')).toBeInTheDocument();
    rerender(
      <>
        <Reader name='Page' />
        <Reader name='Guide' />
      </>,
    );
    expect(await screen.findByText('Guide read')).toBeInTheDocument();
    expect(request).toHaveBeenCalledOnce();
    await act(async () => refetch());
    expect(request).toHaveBeenCalledTimes(2);
  });
});

describe('a permission the page asks about', () => {
  it('shows no earlier answer while another requirement is checked', async () => {
    const answers: Record<string, (allowed: boolean) => void> = {};
    permission.check = vi.fn(
      (requirement: { readonly resource: { readonly id: string } }) =>
        new Promise<boolean>((resolve) => {
          answers[requirement.resource.id] = resolve;
        }),
    ) as unknown as () => Promise<boolean>;
    const { result, rerender } = renderHook(
      ({ id }: { readonly id: string }) =>
        usePermission({ resource: { type: 'page', id }, action: 'view' }),
      { initialProps: { id: 'settings.users' } },
    );
    expect(result.current).toBe(false);
    await act(async () => answers['settings.users']!(true));
    expect(result.current).toBe(true);
    rerender({ id: 'settings.notifications' });
    expect(result.current).toBe(false);
    await act(async () => answers['settings.notifications']!(false));
    expect(result.current).toBe(false);
    permission.check = undefined;
  });
});

describe('what the sign-in page shows', () => {
  const entries = () =>
    [...screen.getByTestId('sign-in-page-entries').children].map(
      (entry) => entry.textContent,
    );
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
  });

  it('lists the configured providers by whether the sign-in page has their button', () => {
    i18n.resource = enUS;
    show(<MethodsTab settings={settings} />);
    expect(entries().slice(3)).toEqual([
      'Sign in with acme-sso',
      'Sign in with github (configured, no button on the sign-in page)',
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
        expect(entries().slice(3)).toEqual([
          'Contoso AD (enabled, but your sign-in page doesn’t show it · signInMethods: ldap)',
          'Platform single sign-on (enabled, but your sign-in page doesn’t show it · signInMethods: platform-sso)',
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

  it('says third-party sign-in is not shown when nothing adds an entry', () => {
    i18n.resource = enUS;
    show(
      <MethodsTab
        settings={{
          ...settings,
          methods: [{ ...platform, status: 'notConfigured' }],
        }}
      />,
    );
    expect(entries().slice(3)).toEqual([
      'Third-party sign-in buttons (not shown)',
    ]);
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

/** The settings as a person who may change them sees them, with `locked` set by the deployment. */
function editable(
  locked: readonly string[] = [],
  configuration: Partial<
    NonNullable<AuthenticationSettings['configuration']>
  > = {},
): AuthenticationSettings {
  const open = <T extends { origin: ConfigOrigin }>(value: T): T => ({
    ...value,
    editable: !locked.includes(value.origin.path),
  });
  return {
    ...settings,
    configuration: {
      revision: '3',
      storeEnabled: true,
      canConfigure: true,
      ...configuration,
    },
    registration: {
      ...settings.registration,
      selfSignUp: open(settings.registration.selfSignUp),
      autoSignIn: open(settings.registration.autoSignIn),
      requireEmailVerification: open(
        settings.registration.requireEmailVerification,
      ),
      invitations: {
        ...settings.registration.invitations!,
        mailer: open(settings.registration.invitations!.mailer),
      },
    },
    password: {
      ...settings.password,
      minLength: open(settings.password.minLength),
      maxLength: open(settings.password.maxLength),
    },
    passwordReset: {
      ...settings.passwordReset,
      enabled: open(settings.passwordReset.enabled),
      mailer: open(settings.passwordReset.mailer),
    },
    session: {
      ...settings.session,
      expiresIn: open(settings.session.expiresIn),
      updateAge: open(settings.session.updateAge),
    },
  };
}

function saveBar(): HTMLElement | null {
  return document.querySelector(
    '[data-slot="authentication-settings-save-bar"]',
  );
}

describe('the registration section', () => {
  it('links to User management from the invitation links row only for those who may read users', async () => {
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
    // Nothing to act on: the row only says where invitation links are sent.
    expect(screen.getByText('Sent from Users')).toBeInTheDocument();
    denied.unmount();

    permission.check = () => Promise.resolve(true);
    show(<RegistrationTab settings={settings} />);
    const link = await screen.findByRole('link', { name: 'Invite in Users' });
    expect(link).toHaveAttribute('href', '/settings/users');
    // In the row, as a text link like the one to adding an email channel, and no longer a button in the card header.
    expect(link.closest('[data-setting]')).toHaveTextContent(
      'Invitation links',
    );
    expect(link).toHaveClass('text-primary');
    expect(screen.queryByText('Sent from Users')).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Invite in Users' }),
    ).toBeNull();
    permission.check = undefined;
  });

  it('shows values as text, and why, to those who may not change them', () => {
    i18n.resource = enUS;
    show(<RegistrationTab settings={editable([], { canConfigure: false })} />);
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByText('Allowed')).toBeInTheDocument();
    expect(
      screen.getByText(/that needs the Configure permission/u),
    ).toBeInTheDocument();
    // The reason is told once at the top; each row only names where its value comes from.
    expect(screen.queryByText(/Can’t be changed here/u)).toBeNull();
    const row = screen.getByText('Allowed').closest('[data-setting]');
    expect(row).toHaveTextContent('Sourceconfig.yml');
  });

  it('saves only the changed setting with the revision it was read at', async () => {
    i18n.resource = enUS;
    const requests: unknown[] = [];
    const saved = { ...editable(), configuration: { revision: '4' } };
    api.request = (options) => {
      requests.push(options);
      return Promise.resolve({
        data: { settings: saved, change: { takesEffect: 'now', shadowed: [] } },
      });
    };
    const onSaved = vi.fn();
    show(<RegistrationTab onSaved={onSaved} settings={editable()} />);
    expect(saveBar()).toBeNull();

    fireEvent.click(
      screen.getByRole('switch', { name: 'People can register themselves' }),
    );
    expect(saveBar()).toHaveTextContent('Unsaved changes');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await act(() => Promise.resolve());

    expect(requests).toEqual([
      {
        path: 'authentication/settings',
        method: 'PATCH',
        json: { revision: '3', selfSignUp: false },
      },
    ]);
    expect(onSaved).toHaveBeenCalledWith(saved);
  });

  it('keeps the rows as they are while a save is on its way, with its inputs waiting', async () => {
    i18n.resource = enUS;
    let answer: (value: unknown) => void = () => undefined;
    api.request = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    show(
      <RegistrationTab
        settings={editable(['auth.emailAndPassword.requireEmailVerification'])}
      />,
    );
    const lockedNotes = () =>
      screen.queryAllByText(/Can’t be changed here/u).length;
    expect(lockedNotes()).toBe(1);
    const signUp = screen.getByRole('switch', {
      name: 'People can register themselves',
    });
    fireEvent.click(signUp);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await act(() => Promise.resolve());

    expect(signUp).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByRole('switch', { name: 'Signed in right after registering' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(lockedNotes()).toBe(1);
    expect(
      screen
        .getByText('AUTH_REQUIRE_EMAIL_VERIFICATION')
        .closest('[data-setting]'),
    ).toHaveAttribute('data-setting', 'requireEmailVerification');

    await act(async () => {
      answer({
        data: {
          settings: editable([
            'auth.emailAndPassword.requireEmailVerification',
          ]),
          change: { takesEffect: 'now', shadowed: [] },
        },
      });
      await Promise.resolve();
    });
    expect(signUp).not.toHaveAttribute('aria-disabled', 'true');
    expect(lockedNotes()).toBe(1);
  });

  it('refuses email verification at once while nothing sends the email', () => {
    i18n.resource = enUS;
    api.request = vi.fn();
    show(<RegistrationTab settings={editable()} />);
    const verification = screen.getByRole('switch', {
      name: 'Email verification',
    });
    fireEvent.click(verification);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'No mailer can send verification emails yet.',
    );
    expect(verification).toHaveAttribute('aria-invalid', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(api.request).not.toHaveBeenCalled();
  });

  it('names the environment variable that keeps a setting from being changed here', () => {
    i18n.resource = enUS;
    show(
      <RegistrationTab
        settings={editable(['auth.emailAndPassword.requireEmailVerification'])}
      />,
    );
    expect(
      screen.getByRole('switch', { name: 'Email verification' }),
    ).toHaveAttribute('aria-disabled', 'true');
    const row = screen
      .getByText('AUTH_REQUIRE_EMAIL_VERIFICATION')
      .closest('[data-setting]');
    expect(row).toHaveAttribute('data-setting', 'requireEmailVerification');
    expect(row).toHaveTextContent('Can’t be changed here · set by');
  });
});

/** The settings of an application with no mailer at all, so nothing sends its emails. */
function withoutMailers(): AuthenticationSettings {
  const open = editable();
  return {
    ...open,
    registration: {
      ...open.registration,
      invitations: {
        ...open.registration.invitations!,
        sender: { kind: 'none' },
        fallback: { kind: 'none' },
      },
    },
    passwordReset: {
      ...open.passwordReset,
      mailers: [],
      fallback: { kind: 'none' },
    },
  };
}

describe('the mailer these emails are sent through', () => {
  it('chooses the invitation mailer like the reset mailer and saves it with the other settings', async () => {
    i18n.resource = zhCN;
    const requests: unknown[] = [];
    api.request = (options) => {
      requests.push(options);
      return Promise.resolve({
        data: {
          settings: editable(),
          change: { takesEffect: 'now', shadowed: [] },
        },
      });
    };
    show(<RegistrationTab settings={editable()} />);
    const select = screen.getByRole('combobox', { name: '邀请邮件' });
    expect(select).toHaveTextContent('默认发件服务（system）');
    fireEvent.click(select);
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      '默认发件服务（system）',
      'marketing',
    ]);
    // Base UI selects an option when the pointer is released over it.
    fireEvent.pointerDown(options[1]!, { pointerType: 'mouse' });
    fireEvent.pointerUp(options[1]!, { pointerType: 'mouse' });
    fireEvent.click(options[1]!);
    fireEvent.click(await screen.findByRole('button', { name: '保存' }));
    await act(() => Promise.resolve());
    expect(requests).toEqual([
      {
        path: 'authentication/settings',
        method: 'PATCH',
        json: { revision: '3', invitationMailer: 'marketing' },
      },
    ]);
    expect(
      screen.queryByRole('link', { name: '去「通知」添加邮件渠道' }),
    ).toBeNull();
  });

  it('shows the invitation mailer as text with its source where it cannot be changed here', () => {
    i18n.resource = enUS;
    const open = editable(['users.invitations.mailer']);
    show(
      <RegistrationTab
        settings={{
          ...open,
          registration: {
            ...open.registration,
            invitations: {
              ...open.registration.invitations!,
              mailer: {
                value: 'system',
                origin: { path: 'users.invitations.mailer', source: 'file' },
                editable: false,
              },
              sender: {
                kind: 'mailer',
                mailer: 'system',
                followsDefault: false,
              },
            },
          },
        }}
      />,
    );
    const row = screen
      .getByText('Invitation emails')
      .closest('[data-setting]')!;
    expect(within(row as HTMLElement).getByRole('combobox')).toHaveAttribute(
      'data-disabled',
    );
    expect(row).toHaveTextContent('config.yml');
  });

  it('shows the invitation mailer as text to those who may not change the settings', () => {
    i18n.resource = enUS;
    show(<RegistrationTab settings={editable([], { canConfigure: false })} />);
    const row = screen
      .getByText('Invitation emails')
      .closest('[data-setting]')!;
    expect(within(row as HTMLElement).queryByRole('combobox')).toBeNull();
    expect(row).toHaveTextContent('Default mailer (system)');
  });

  it('leads to adding an email channel when there is no mailer, for those who may open Notifications', async () => {
    i18n.resource = enUS;
    permission.check = () => Promise.resolve(false);
    const denied = render(
      <MemoryRouter>
        <RegistrationTab settings={withoutMailers()} />
      </MemoryRouter>,
    );
    await act(() => Promise.resolve());
    expect(
      screen.queryByText('Add an email channel in Notifications'),
    ).toBeNull();
    // Those who may not open Notifications read that nothing sends these emails, in the same two places.
    expect(screen.getAllByText('No mail sender is configured')).toHaveLength(2);
    denied.unmount();

    permission.check = () => Promise.resolve(true);
    show(<RegistrationTab settings={withoutMailers()} />);
    // Under email verification and on the invitation emails row.
    const links = await screen.findAllByRole('link', {
      name: 'Add an email channel in Notifications',
    });
    expect(links).toHaveLength(2);
    for (const link of links)
      expect(link).toHaveAttribute('href', '/settings/notifications?add=email');
    // The link alone explains it: no badge or label beside it.
    expect(screen.queryByText('No mail sender is configured')).toBeNull();
    permission.check = undefined;
  });

  it('offers the default mailer to follow first, and every other mailer by name once', async () => {
    i18n.resource = zhCN;
    permission.check = () => Promise.resolve(true);
    show(<PasswordTab settings={editable()} />);
    const select = screen.getByRole('combobox', { name: '发件服务' });
    expect(select).toHaveTextContent('默认发件服务（system）');
    fireEvent.click(select);
    const options = (await screen.findAllByRole('option')).map(
      (option) => option.textContent,
    );
    expect(options).toEqual(['默认发件服务（system）', 'marketing']);
    expect(
      screen.queryByRole('link', { name: '去「通知」添加邮件渠道' }),
    ).toBeNull();
    permission.check = undefined;
  });

  it('shows only the link to adding an email channel in the mailer row when there is no mailer', async () => {
    i18n.resource = zhCN;
    permission.check = () => Promise.resolve(true);
    show(<PasswordTab settings={withoutMailers()} />);
    expect(
      await screen.findByRole('link', { name: '去「通知」添加邮件渠道' }),
    ).toHaveAttribute('href', '/settings/notifications?add=email');
    expect(screen.queryByRole('combobox')).toBeNull();
    permission.check = undefined;
  });

  it('shows the sender the deployment sets instead of the link, without any mailer', async () => {
    i18n.resource = enUS;
    permission.check = () => Promise.resolve(true);
    const open = withoutMailers();
    show(
      <PasswordTab
        settings={{
          ...open,
          passwordReset: {
            ...open.passwordReset,
            fallback: { kind: 'inline', provider: 'smtp' },
          },
        }}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Mailer' })).toHaveTextContent(
      'Uses auth.email (smtp)',
    );
    await act(() => Promise.resolve());
    expect(
      screen.queryByRole('link', {
        name: 'Add an email channel in Notifications',
      }),
    ).toBeNull();
    permission.check = undefined;
  });

  it('refuses turning recovery on at once while nothing sends the email', async () => {
    i18n.resource = enUS;
    api.request = vi.fn();
    permission.check = () => Promise.resolve(true);
    const open = withoutMailers();
    show(
      <PasswordTab
        settings={{
          ...open,
          passwordReset: {
            ...open.passwordReset,
            enabled: { ...open.passwordReset.enabled, value: false },
          },
        }}
      />,
    );
    const recovery = screen.getByRole('switch', { name: 'Recover by email' });
    fireEvent.click(recovery);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'No mailer can send reset emails yet.',
    );
    expect(recovery).toHaveAttribute('aria-invalid', 'true');
    // The way to fix it is the link in the mailer row below.
    expect(
      await screen.findByRole('link', {
        name: 'Add an email channel in Notifications',
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(api.request).not.toHaveBeenCalled();
    permission.check = undefined;
  });
});

describe('the password section', () => {
  // jsdom lays nothing out; the form scrolls to the input it focuses.
  Element.prototype.scrollIntoView ??= () => undefined;

  it('keeps the minimum length within the maximum before saving', () => {
    i18n.resource = enUS;
    api.request = vi.fn();
    show(<PasswordTab settings={editable()} />);
    const minimum = screen.getByRole('textbox', { name: 'Minimum length' });
    fireEvent.change(minimum, { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(api.request).not.toHaveBeenCalled();
    expect(minimum).toHaveAttribute('aria-invalid', 'true');
    expect(minimum).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The minimum length can’t be greater than the maximum length.',
    );
  });

  it('shows the reason the server refused a value under it, and one no input holds in the save bar', async () => {
    i18n.resource = enUS;
    api.request = () =>
      Promise.reject(
        new ApiClientError(
          'CONFIG_INVALID' as never,
          {
            error: {
              metadata: {
                paths: [
                  {
                    path: 'auth.emailAndPassword.minPasswordLength',
                    reason: 'invalid',
                    message: 'must be at least what the policy requires.',
                  },
                  {
                    path: 'mailers.default',
                    reason: 'invalid',
                    message: 'Referenced mailer is missing or disabled.',
                  },
                ],
              },
            },
          } as never,
        ),
      );
    show(<PasswordTab settings={editable()} />);
    const minimum = screen.getByRole('textbox', { name: 'Minimum length' });
    fireEvent.change(minimum, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await act(() => Promise.resolve());
    expect(minimum).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getByText('must be at least what the policy requires.'),
    ).toBeInTheDocument();
    expect(saveBar()).toHaveTextContent(
      'mailers.default: Referenced mailer is missing or disabled.',
    );
  });

  it('loads the newer settings and keeps the input when someone else saved first', async () => {
    i18n.resource = enUS;
    api.request = () =>
      Promise.reject(
        new ApiClientError('CONFIG_REVISION_CONFLICT' as never, {} as never),
      );
    const onReload = vi.fn();
    show(<PasswordTab onReload={onReload} settings={editable()} />);
    const minimum = screen.getByRole('textbox', { name: 'Minimum length' });
    fireEvent.change(minimum, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await act(() => Promise.resolve());
    expect(onReload).toHaveBeenCalled();
    expect(minimum).toHaveValue('12');
    expect(saveBar()).toHaveTextContent('Someone else changed these settings');
  });

  it('tells, in the reader’s language, where to change settings an application cannot save', () => {
    i18n.resource = zhCN;
    show(<PasswordTab settings={settings} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(
      screen.getByText(
        '应用运行时不能修改这些设置。请在 config.yml 中修改并重启。',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('最短长度')).toBeInTheDocument();
  });
});

/** The Sessions & security tab's settings, with the accounts that cannot sign in counted as given. */
function sessionSettings(
  blockedAccounts: AuthenticationSettings['security']['blockedAccounts'] = null,
): AuthenticationSettings {
  return {
    ...editable(),
    session: {
      ...editable().session,
      cookie: {
        secure: true,
        sameSite: 'lax',
        httpOnly: true,
        origin: fromFile('auth.session.cookie'),
      },
    },
    security: {
      ...settings.security,
      signingKeys: {
        kind: 'authSecret',
        origin: fromFile('auth.secret'),
        versions: [],
        currentVersion: null,
        legacySecret: false,
      },
      encryptOAuthTokens: {
        value: false,
        origin: fromFile('auth.encryptOAuthTokens'),
      },
      blockedAccounts,
    },
  } as AuthenticationSettings;
}

/** The value of the row named `label` in the card of accounts that cannot sign in. */
const blockedRow = (label: string) =>
  screen.getByText(label).closest('[data-setting]')!;

describe('the accounts that cannot sign in', () => {
  it('says there are none, muted, instead of repeating that they cannot sign in', () => {
    i18n.resource = zhCN;
    show(
      <SessionTab
        settings={sessionSettings({ disabledUsers: 0, serviceAccounts: 0 })}
      />,
    );
    for (const label of ['已停用的用户', '服务账号']) {
      const none = within(blockedRow(label)).getByText('暂无');
      expect(none).toHaveClass('text-muted-foreground');
    }
    expect(screen.queryByText('不能登录')).toBeNull();
  });

  it('counts them, linking disabled people to the filtered user list for those who may open it', async () => {
    i18n.resource = zhCN;
    permission.check = () => Promise.resolve(true);
    show(
      <SessionTab
        settings={sessionSettings({ disabledUsers: 3, serviceAccounts: 1 })}
      />,
    );
    expect(
      await within(blockedRow('已停用的用户')).findByRole('link', {
        name: '3 个',
      }),
    ).toHaveAttribute('href', '/settings/users?status=disabled');
    // The user list shows no service accounts to filter by, so their count is text.
    expect(
      within(blockedRow('服务账号')).getByText('1 个'),
    ).toBeInTheDocument();
    expect(within(blockedRow('服务账号')).queryByRole('link')).toBeNull();
    permission.check = undefined;
  });

  it('shows the count as text to those who may not open User management', async () => {
    i18n.resource = enUS;
    permission.check = () => Promise.resolve(false);
    show(
      <SessionTab
        settings={sessionSettings({ disabledUsers: 3, serviceAccounts: 2 })}
      />,
    );
    await act(() => Promise.resolve());
    expect(
      within(blockedRow('Disabled users')).getByText('3 accounts'),
    ).toBeInTheDocument();
    expect(
      within(blockedRow('Service accounts')).getByText('2 accounts'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /account/u })).toBeNull();
    permission.check = undefined;
  });
});

describe('the session section', () => {
  Element.prototype.scrollIntoView ??= () => undefined;

  it('states the allowed range of a duration as lengths of time', () => {
    i18n.resource = enUS;
    api.request = vi.fn();
    show(
      <SessionTab
        settings={{
          ...editable(),
          session: {
            ...editable().session,
            cookie: {
              secure: true,
              sameSite: 'lax',
              httpOnly: true,
              origin: fromFile('auth.session.cookie'),
            },
          },
          security: {
            ...settings.security,
            signingKeys: {
              kind: 'authSecret',
              origin: fromFile('auth.secret'),
              versions: [],
              currentVersion: null,
              legacySecret: false,
            },
            encryptOAuthTokens: {
              value: false,
              origin: fromFile('auth.encryptOAuthTokens'),
            },
          },
        }}
      />,
    );
    const expiresIn = screen.getByRole('textbox', {
      name: 'Stay signed in for',
    });
    fireEvent.change(expiresIn, { target: { value: '400' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(api.request).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      /^Enter a length of time from 5 minutes to 365 days\.$/u,
    );
  });
});
