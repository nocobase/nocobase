import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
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
  useLocale: () => ({ locale: 'en-US' }),
}));
vi.mock('@nocobase/app-client', () => {
  const services = {
    has: (token: unknown) =>
      token !== authenticationPermissionCheckToken ||
      permission.check !== undefined,
    resolve: (token: unknown) =>
      token === authenticationClientSettingsToken
        ? { signInButtons: ['acme-sso'] }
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
  },
} as unknown as AuthenticationSettings;

function show(element: ReactElement): void {
  render(<MemoryRouter>{element}</MemoryRouter>);
}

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
});
