/** Authenticators through the real client runtime: the sign-in page's hooks, the account page and the settings page. */
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import type { ClientApplication } from '@nocobase/app-client';
import { useLocale } from '@nocobase/i18n/client';
import {
  act as reactAct,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { ReactElement } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePasswordLogin } from '../../actions/use-password-login.js';
import { useAuthentication } from '../../auth-provider.js';
import {
  AuthenticatorError,
  type AuthenticatorPlaceholder,
  type AuthenticatorSettingsFormProps,
  type ClientAuthenticatorType,
} from '../../authenticators.js';
import {
  useAuthenticatorSignInButtons,
  useAuthenticatorSignInMethods,
} from '../../authenticator-sign-in.js';
import { AuthenticatorSecurityPanels } from '../../authenticator-security-panels.js';
import AuthenticationSettingsPage from '../../pages/authentication-settings-page.js';
import authentication from '../../plugin.js';
import {
  useAuthenticationProviders,
  type AuthenticationSettings,
  type AuthenticationSignInMethod,
} from '../../settings/data.js';
import type {
  AuthenticatorListMeta,
  AuthenticatorView,
  SignInEntryView,
} from '../../../shared/authenticators.js';
import {
  authenticatorPlaceholdersToken,
  clientAuthenticatorTypesToken,
} from '../../tokens.js';
import { editable } from '../settings-fixture.js';

const user = {
  id: 'u1',
  name: 'Ann',
  email: 'ann@example.com',
  emailVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};
/** The labels of the shared components, which the application's own translations carry. */
const namespaces = {
  '@nocobase/i18n': {
    status: { loading: 'Loading' },
    actions: { close: 'Close' },
  },
  '@example/authenticator': {
    signIn: 'Sign in with a touch',
    failed: 'Nothing was touched',
  },
};
/** What `GET /get-session` answers, and what else the page's Better Auth client sent. */
let session: unknown;
let authCalls: { readonly path: string; readonly body: unknown }[];
/** What the server answers those by path, `[status, body]`; refused when absent. */
let authAnswers: Record<string, readonly [number, unknown]>;

beforeEach(() => {
  session = null;
  authCalls = [];
  authAnswers = {};
  sessionStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const path = new URL(
        input instanceof Request ? input.url : String(input),
      ).pathname.replace(/^.*\/auth\//u, '');
      if (path === 'get-session')
        return Promise.resolve(Response.json(session));
      authCalls.push({
        path,
        body: JSON.parse(String(init?.body ?? 'null')) as unknown,
      });
      const [status, body] = authAnswers[path] ?? [
        400,
        { message: 'Refused', code: 'REFUSED' },
      ];
      return Promise.resolve(Response.json(body, { status }));
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** A plugin that adds something to the browser at boot, as another package does. */
function bootPlugin(boot: (app: ClientApplication) => void) {
  return defineClientPlugin({
    packageName: '@example/authenticator',
    serviceProviders: [
      class extends ServiceProvider<ClientApplication> {
        public readonly name: string = '@example/authenticator';
        public override boot(): void {
          boot(this.app);
        }
      },
    ],
  })();
}

const typePlugin = (type: ClientAuthenticatorType) =>
  bootPlugin(({ container }) => {
    container.resolve(clientAuthenticatorTypesToken).register(type);
  });
const placeholderPlugin = (placeholder: AuthenticatorPlaceholder) =>
  bootPlugin(({ container }) => {
    container.resolve(authenticatorPlaceholdersToken).register(placeholder);
  });

const fill = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });

function SignInPage(): ReactElement {
  const methods = useAuthenticatorSignInMethods([
    { id: 'password', label: 'Password', content: <p>Password form</p> },
  ]);
  const buttons = useAuthenticatorSignInButtons();
  const { signedOut } = useAuthentication();
  const login = usePasswordLogin();
  return (
    <>
      {methods.map(({ id, label, content }) => (
        <section key={id} aria-label={String(label)}>
          {content}
        </section>
      ))}
      {buttons.map(({ id, label, text, disabled, onClick }) => (
        <button key={id} type='button' disabled={disabled} onClick={onClick}>
          {text ?? label}
        </button>
      ))}
      <button
        type='button'
        onClick={() =>
          void login.submit({ identifier: 'ann@example.com', password: 'pw' })
        }
      >
        Sign in as Ann
      </button>
      <button type='button' onClick={signedOut}>
        Sign out
      </button>
      <output>{useLocation().pathname}</output>
      <Link to='/register'>Sign up</Link>
      <Link to='/login'>Sign in</Link>
    </>
  );
}

const oidc: SignInEntryView = {
  name: 'corp',
  type: 'oidc',
  label: 'Contoso',
  mode: 'button',
};
const directory: SignInEntryView = {
  name: 'directory',
  type: 'directory',
  label: 'Contoso AD',
  mode: 'form',
};

function renderSignIn(
  entries: readonly SignInEntryView[],
  type?: ClientAuthenticatorType,
  route = '/login?redirect=%2Forders',
) {
  return renderWithApp(<SignInPage />, {
    plugins: [authentication(), ...(type ? [typePlugin(type)] : [])],
    route,
    namespaces,
    fetch: answerApi(({ path }) =>
      path === 'authentication/signIn'
        ? { data: entries }
        : path === 'authentication/capabilities'
          ? {
              data: {
                passwordResetAvailable: false,
                passwordSignInAvailable: true,
                trustDeviceDays: 7,
              },
            }
          : undefined,
    ),
  });
}

describe('the sign-in page', () => {
  it('adds a button for each authenticator in use and says when a sign-in could not start', async () => {
    const page = await renderSignIn([oidc]);
    fireEvent.click(await screen.findByRole('button', { name: 'Contoso' }));
    await waitFor(() => expect(page.toasts()).toHaveLength(1));
    expect(authCalls).toEqual([
      {
        path: 'sign-in/social',
        body: expect.objectContaining({
          provider: 'corp',
          callbackURL: expect.stringMatching(/\/orders$/u) as string,
          errorCallbackURL: expect.stringMatching(
            /\/login\?redirect=%2Forders$/u,
          ) as string,
        }) as unknown,
      },
    ]);
    // It can be tried again.
    expect(screen.getByRole('button', { name: 'Contoso' })).toBeEnabled();
  });

  it('shows the button text a type brings, and why its own sign-in failed', async () => {
    const text = (key: string, defaultValue: string) => ({
      ns: '@example/authenticator',
      key,
      defaultValue,
    });
    const page = await renderSignIn([{ ...oidc, type: 'touch' }], {
      type: 'touch',
      signInText: text('signIn', 'Sign in with a touch'),
      onSignInClick: () => {
        throw new AuthenticatorError(text('failed', 'Nothing was touched'));
      },
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Sign in with a touch' }),
    );
    await waitFor(() =>
      expect(page.toasts()).toMatchObject([{ title: 'Nothing was touched' }]),
    );
  });

  it('loads a form when it is shown, and keeps the password form when that fails', async () => {
    const Form = ({
      authenticator,
    }: {
      readonly authenticator: SignInEntryView;
    }) => <p>Directory form of {authenticator.name}</p>;
    const signInForm = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ default: Form });
    // React reports the failed load, which the page answers itself.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await renderSignIn([directory], { type: 'directory', signInForm });
    const form = await screen.findByRole('region', { name: 'Contoso AD' });
    expect(screen.getByText('Password form')).toBeVisible();
    fireEvent.click(await within(form).findByRole('button', { name: 'Retry' }));
    expect(
      await within(form).findByText('Directory form of directory'),
    ).toBeVisible();
    expect(signInForm).toHaveBeenCalledTimes(2);
  });

  it('does not load the form of a type no authenticator uses', async () => {
    const signInForm = vi.fn();
    await renderSignIn([oidc], { type: 'directory', signInForm });
    await screen.findByRole('button', { name: 'Contoso' });
    expect(signInForm).not.toHaveBeenCalled();
  });

  it.each([
    ['account_not_linked', /not linked to a user yet/u],
    ['signup_disabled', /No user belongs to this account/u],
    ['something_else', /Could not sign in/u],
    ['TOKEN_EXPIRED', /verification link is invalid or has expired/u],
    ['USER_NOT_FOUND', /verification link is invalid or has expired/u],
  ])(
    'says why a provider or a verification link answered %s',
    async (error, text) => {
      const page = await renderSignIn(
        [oidc],
        undefined,
        `/login?error=${error}`,
      );
      await waitFor(() =>
        expect(page.toasts().map(({ title }) => title)).toEqual([
          expect.stringMatching(text),
        ]),
      );
    },
  );

  describe('once a password was accepted that needs a second factor', () => {
    const start = async () => {
      authAnswers['sign-in/email'] = [
        200,
        { twoFactorRedirect: true, twoFactorMethods: ['totp'] },
      ];
      const page = await renderSignIn([oidc]);
      await screen.findByRole('button', { name: 'Contoso' });
      fireEvent.click(screen.getByRole('button', { name: 'Sign in as Ann' }));
      return page;
    };
    const signedIn = () => {
      session = { user, session: { id: 's1', userId: 'u1' } };
    };

    it('asks for nothing but the code, and signs in with it', async () => {
      await start();
      const code = await screen.findByLabelText('Verification code');
      expect(screen.queryByText('Password form')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Contoso' })).toBeNull();
      const verify = screen.getByRole('button', { name: 'Verify' });
      // As the app shows it, with a space.
      fill(code, '12 34');
      expect(verify).toBeDisabled();
      fill(code, '123 456');
      expect(code).toHaveValue('123456');
      authAnswers['two-factor/verify-totp'] = [401, { code: 'INVALID_CODE' }];
      fireEvent.click(verify);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        /^Incorrect code/u,
      );

      authAnswers['two-factor/verify-totp'] = [200, { token: 't' }];
      signedIn();
      fireEvent.click(
        await screen.findByRole('checkbox', {
          name: 'Trust this device for 7 days',
        }),
      );
      fireEvent.click(verify);
      // Signed in: the step is over, and the real page then leaves for the application.
      expect(await screen.findByText('Password form')).toBeVisible();
      expect(authCalls.slice(1)).toEqual([
        { path: 'two-factor/verify-totp', body: { code: '123456' } },
        {
          path: 'two-factor/verify-totp',
          body: { code: '123456', trustDevice: true },
        },
      ]);
    });

    it('takes a backup code instead', async () => {
      await start();
      fireEvent.click(
        await screen.findByRole('button', { name: 'Use a backup code' }),
      );
      fill(screen.getByLabelText('Backup code'), ' aB3dE-fG4hI ');
      authAnswers['two-factor/verify-backup-code'] = [200, { token: 't' }];
      signedIn();
      fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
      expect(await screen.findByText('Password form')).toBeVisible();
      expect(authCalls.at(-1)).toEqual({
        path: 'two-factor/verify-backup-code',
        body: { code: 'aB3dE-fG4hI' },
      });
    });

    it('goes back to the password when asked to, and when the server waits no longer', async () => {
      const page = await start();
      fireEvent.click(
        await screen.findByRole('button', { name: 'Back to sign-in' }),
      );
      expect(screen.getByText('Password form')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Contoso' })).toBeVisible();

      fireEvent.click(screen.getByRole('button', { name: 'Sign in as Ann' }));
      fill(await screen.findByLabelText('Verification code'), '123456');
      authAnswers['two-factor/verify-totp'] = [
        401,
        { code: 'INVALID_TWO_FACTOR_COOKIE' },
      ];
      fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
      expect(await screen.findByText('Password form')).toBeVisible();
      expect(page.toasts().map(({ title }) => title)).toEqual([
        'Too much time has passed. Sign in with your password again.',
      ]);
    });

    it('is over once the person leaves for another page, and stays over when they come back', async () => {
      await start();
      await screen.findByLabelText('Verification code');
      fireEvent.click(screen.getByRole('link', { name: 'Sign up' }));
      expect(await screen.findByText('Password form')).toBeVisible();
      fireEvent.click(screen.getByRole('link', { name: 'Sign in' }));
      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent(/^\/login$/u),
      );
      expect(screen.queryByLabelText('Verification code')).toBeNull();
      expect(screen.getByRole('button', { name: 'Contoso' })).toBeVisible();
    });
  });

  describe('inside an identity provider’s own app', () => {
    const inApp = { ...oidc, type: 'im', inApp: { enabled: true } };
    const adapter = (match = true) => {
      const signIn = vi.fn(() => Promise.resolve());
      return {
        signIn,
        type: { type: 'im', inApp: { match: () => match, signIn } },
      };
    };

    it('signs in once without a click', async () => {
      const { signIn, type } = adapter();
      const page = await renderSignIn([inApp], type);
      await waitFor(() => expect(signIn).toHaveBeenCalledTimes(1));
      // The provider sent the person back without a session: loading the page again must not start over.
      page.unmount();
      await renderSignIn([inApp], type);
      await screen.findByRole('button', { name: 'Contoso' });
      expect(signIn).toHaveBeenCalledTimes(1);
    });

    it('waits for a click after the person signed out, until they have signed in again', async () => {
      const { signIn, type } = adapter(false);
      const first = await renderSignIn([inApp], type);
      fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
      first.unmount();
      const second = adapter();
      const page = await renderSignIn([inApp], second.type);
      await screen.findByRole('button', { name: 'Contoso' });
      expect(second.signIn).not.toHaveBeenCalled();
      expect(signIn).not.toHaveBeenCalled();
      page.unmount();

      session = { user, session: { id: 's1', userId: 'u1' } };
      const signedIn = await renderSignIn([inApp], second.type);
      await screen.findByRole('button', { name: 'Contoso' });
      signedIn.unmount();
      session = null;
      await renderSignIn([inApp], second.type);
      await waitFor(() => expect(second.signIn).toHaveBeenCalledTimes(1));
    });

    it('waits while the server has it off or the page runs elsewhere', async () => {
      const { signIn, type } = adapter();
      const off = await renderSignIn(
        [{ ...inApp, inApp: { enabled: false } }],
        type,
      );
      await screen.findByRole('button', { name: 'Contoso' });
      off.unmount();
      const elsewhere = adapter(false);
      await renderSignIn([inApp], elsewhere.type);
      await screen.findByRole('button', { name: 'Contoso' });
      expect(signIn).not.toHaveBeenCalled();
      expect(elsewhere.signIn).not.toHaveBeenCalled();
    });
  });
});

it('shows the section of each authenticator in use on the account page', async () => {
  await renderWithApp(
    <AuthenticatorSecurityPanels
      client={{} as never}
      user={user as never}
      accounts={{ items: [] }}
    />,
    {
      plugins: [
        authentication(),
        typePlugin({
          type: 'twoFactor',
          accountSecurityPanel: () =>
            Promise.resolve({
              default: ({ authenticator, user: person }) => (
                <p>
                  {authenticator.label} of {person.name}
                </p>
              ),
            }),
        }),
      ],
      namespaces,
      fetch: answerApi(({ path }) =>
        path === 'authentication/providers'
          ? {
              data: [],
              meta: {
                total: 0,
                authenticators: [
                  { name: 'otp', type: 'twoFactor', label: 'One-time codes' },
                  { name: 'corp', type: 'oidc', label: 'Contoso' },
                ],
              },
            }
          : undefined,
      ),
    },
  );
  expect(await screen.findByText('One-time codes of Ann')).toBeVisible();
});

describe('two-factor authentication on the account page', () => {
  const totpURI =
    'otpauth://totp/Acme:ann%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Acme';
  const open = async (
    person: object,
    accounts: readonly object[] = [
      { id: 'a1', providerId: 'credential', accountId: 'u1' },
    ],
  ) => {
    session = { user: person, session: { id: 's1', userId: 'u1', token: 't' } };
    function AccountPage(): ReactElement {
      const { client, session: current } = useAuthentication();
      return (
        <AuthenticatorSecurityPanels
          // The authorization plugin starts the page over with another session.
          key={current?.session.id}
          client={client}
          user={current?.user}
          accounts={{ items: accounts as never }}
        />
      );
    }
    const page = await renderWithApp(<AccountPage />, {
      plugins: [authentication()],
      namespaces,
      fetch: answerApi(({ path }) =>
        path === 'authentication/providers'
          ? {
              data: [],
              meta: {
                total: 0,
                authenticators: [
                  {
                    name: 'two-factor',
                    type: 'two-factor',
                    label: 'Two-factor authentication',
                  },
                ],
              },
            }
          : undefined,
      ),
    });
    await screen.findByRole('heading', { name: 'Two-factor authentication' });
    return page;
  };
  const press = (name: string) =>
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name }),
    );
  const enterPassword = (value = 'secret-password') =>
    fill(screen.getByLabelText(/^Current password/u), value);

  it('is set up with the password, a scanned key and a first code, and then shows the backup codes', async () => {
    const page = await open(user);
    fireEvent.click(screen.getByRole('button', { name: 'Set up' }));
    enterPassword();
    authAnswers['two-factor/enable'] = [400, { code: 'INVALID_PASSWORD' }];
    press('Continue');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Incorrect password.',
    );
    authAnswers['two-factor/enable'] = [
      200,
      { method: 'totp', totpURI, backupCodes: ['aaaaa-bbbbb', 'ccccc-ddddd'] },
    ];
    press('Continue');
    expect(
      await screen.findByRole('img', {
        name: 'QR code for your authenticator app',
      }),
    ).toBeVisible();
    expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeVisible();
    // The codes are of no use before the setup is complete.
    expect(screen.queryByText('aaaaa-bbbbb')).toBeNull();

    fill(screen.getByLabelText(/^Six-digit code/u), '123456');
    authAnswers['two-factor/verify-totp'] = [200, { token: 't' }];
    session = {
      user: { ...user, twoFactorEnabled: true },
      session: { id: 's2', userId: 'u1', token: 't2' },
    };
    press('Verify and turn on');
    expect(await screen.findByText('aaaaa-bbbbb')).toBeVisible();
    // Only saying they are saved closes them.
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.getByText('ccccc-ddddd')).toBeVisible();
    press('I have saved them');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      await screen.findByRole('button', { name: 'Turn off' }),
    ).toBeVisible();
    expect(page.toasts().map(({ title }) => title)).toEqual([
      'Two-factor authentication is on',
    ]);
  });

  it('gives new backup codes and is turned off, each with the password', async () => {
    const page = await open({ ...user, twoFactorEnabled: true });
    fireEvent.click(screen.getByRole('button', { name: 'New backup codes' }));
    enterPassword();
    authAnswers['two-factor/generate-backup-codes'] = [
      200,
      { status: true, backupCodes: ['eeeee-fffff'] },
    ];
    press('Create new codes');
    expect(await screen.findByText('eeeee-fffff')).toBeVisible();
    press('I have saved them');

    fireEvent.click(await screen.findByRole('button', { name: 'Turn off' }));
    enterPassword();
    authAnswers['two-factor/disable'] = [200, { status: true }];
    session = {
      user: { ...user, twoFactorEnabled: false },
      session: { id: 's3', userId: 'u1', token: 't3' },
    };
    press('Turn off');
    expect(await screen.findByRole('button', { name: 'Set up' })).toBeVisible();
    expect(page.toasts().map(({ title }) => title)).toEqual([
      'Two-factor authentication is off',
    ]);
    expect(authCalls.map(({ body }) => body)).toEqual([
      { password: 'secret-password' },
      { password: 'secret-password' },
    ]);
  });

  it('is not offered to somebody without a password', async () => {
    await open(user, [{ id: 'a2', providerId: 'corp', accountId: 'x' }]);
    expect(screen.getByText(/has no password/u)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Set up' })).toBeNull();
  });
});

it('reads the names of the providers again when the person changes the language', async () => {
  let label = 'Feishu';
  function Providers(): ReactElement {
    const { data } = useAuthenticationProviders();
    const { setLocale } = useLocale();
    return (
      <>
        <p>{data?.[0]?.label}</p>
        <button
          type='button'
          onClick={() => {
            label = '飞书';
            void setLocale('zh-CN');
          }}
        >
          中文
        </button>
      </>
    );
  }
  await renderWithApp(<Providers />, {
    plugins: [authentication()],
    namespaces,
    fetch: answerApi(({ path }) =>
      path === 'authentication/providers'
        ? {
            data: [{ id: 'feishu', name: 'Feishu', type: 'oidc', label }],
            meta: { total: 1, authenticators: [] },
          }
        : undefined,
    ),
  });
  expect(await screen.findByText('Feishu')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: '中文' }));
  expect(await screen.findByText('飞书')).toBeVisible();
});

describe('managing authenticators', () => {
  const field = {
    type: 'string',
    required: false,
    secret: false,
  } as const;
  const oidcType: AuthenticatorListMeta['authenticatorTypes'][number] = {
    type: 'oidc',
    label: 'Single sign-on',
    multiple: true,
    addable: true,
    testable: true,
    identityFields: ['issuer'],
    fields: [
      { ...field, path: 'issuer', label: 'Issuer', required: true },
      {
        ...field,
        path: 'clientSecret',
        label: 'Client secret',
        required: true,
        secret: true,
      },
      {
        ...field,
        path: 'signUp',
        label: 'Unknown accounts',
        default: 'create',
        options: [
          { value: 'create', label: 'Create a user' },
          { value: 'existing', label: 'Existing users only' },
        ],
      },
      {
        ...field,
        path: 'scopes',
        type: 'array',
        label: 'Scopes',
        advanced: true,
      },
      {
        ...field,
        path: 'advanced.timeout',
        type: 'number',
        label: 'Timeout',
        advanced: true,
      },
    ],
  };
  const types = [oidcType];
  const corp: AuthenticatorView = {
    name: 'corp',
    type: 'oidc',
    typeLabel: 'Single sign-on',
    enabled: true,
    status: 'active',
    diagnostic: null,
    source: 'store',
    deletable: true,
    restorable: false,
    values: { issuer: 'https://id.example.com', signUp: 'create' },
    secrets: { clientSecret: true },
    readonlyFields: [],
    callbackHints: [
      { label: 'Callback URL', value: 'https://app.example.com/cb/corp' },
    ],
    linkedAccountCount: 3,
    usedBy: [],
    testable: true,
  };
  const refusal = (
    reason: string,
    message: string,
    metadata: Record<string, unknown> = {},
    status = 400,
  ) =>
    Response.json(
      {
        error: {
          code: status,
          reason,
          message,
          localizedMessage: { message },
          metadata,
        },
      },
      { status },
    );

  const list = (
    items: readonly AuthenticatorView[],
    configuration: Partial<AuthenticatorListMeta['configuration']> = {},
  ) => ({
    data: items,
    meta: {
      total: items.length,
      authenticatorTypes: types,
      configuration: {
        revision: 'r1',
        storeEnabled: true,
        canConfigure: true,
        ...configuration,
      },
    },
  });

  const named = (
    name: string,
    type: string,
    typeLabel: string,
  ): AuthenticatorView => ({
    ...corp,
    name,
    type,
    typeLabel,
    source: 'code',
    deletable: false,
    values: {},
    secrets: {},
    callbackHints: [],
    linkedAccountCount: 0,
    testable: false,
  });
  const builtin = (
    type: string,
    label: string,
    fields: AuthenticatorListMeta['authenticatorTypes'][number]['fields'] = [],
  ): AuthenticatorListMeta['authenticatorTypes'][number] => ({
    type,
    label,
    multiple: false,
    addable: false,
    testable: false,
    identityFields: [],
    fields,
  });
  const method = (
    id: string,
    more: Partial<AuthenticationSignInMethod> = {},
  ): AuthenticationSignInMethod => ({
    id,
    title: {
      key: `settings.methods.${id}.title`,
      ns: '@nocobase/app-plugin-authentication',
      defaultValue: id,
    },
    status: 'enabled',
    signInEntry: false,
    providers: [],
    ...more,
  });
  const done = { data: { takesEffect: 'now', shadowed: [] } };

  beforeEach(() => {
    // jsdom lays nothing out; the page scrolls to what it moves to.
    Element.prototype.scrollIntoView ??= () => undefined;
    types.push(
      builtin('username', 'Username sign-in'),
      builtin('device-authorization', 'Command line sign-in', [
        { ...field, path: 'interval', label: 'Interval' },
      ]),
      builtin('bearer', 'Bearer token'),
      builtin('two-factor', 'Two-factor authentication', [
        { ...field, path: 'issuer', label: 'Issuer' },
        { ...field, path: 'trustDeviceDays', label: 'Days', type: 'number' },
      ]),
    );
  });
  afterEach(() => {
    types.splice(1);
  });

  const deviceItems = [
    named('username', 'username', 'Username sign-in'),
    named('device', 'device-authorization', 'Command line sign-in'),
    named('bearer', 'bearer', 'Bearer token'),
  ];
  const twoFactor: AuthenticatorView = {
    ...named('two-factor', 'two-factor', 'Two-factor authentication'),
    enabled: false,
    status: 'disabled',
    values: { issuer: 'NocoBase', trustDeviceDays: 30 },
  };

  interface ServerState {
    items: readonly AuthenticatorView[];
    revision: string;
    /** The minimum password length, once saved. */
    minLength?: number;
  }
  const current = (
    { revision, minLength }: ServerState,
    configuration: Partial<AuthenticatorListMeta['configuration']> = {},
  ): AuthenticationSettings => {
    const settings = editable([], { ...configuration, revision });
    const { password } = settings;
    return minLength === undefined
      ? settings
      : {
          ...settings,
          password: {
            ...password,
            minLength: { ...password.minLength, value: minLength },
          },
        };
  };

  /** The page over a server that keeps its authenticators in `server.items`, as `answer` changes them. */
  async function open({
    items = [...deviceItems, corp],
    at,
    configuration = {},
    settings: more = {},
    answer = () => done,
    listed,
    plugins = [],
    options,
    ui = <AuthenticationSettingsPage />,
    route = `/settings/authentication${at ? `?${at}` : ''}`,
    ready = () => screen.findByRole('complementary'),
  }: {
    readonly items?: readonly AuthenticatorView[];
    /** The query of the page's address. */
    readonly at?: string;
    readonly configuration?: Partial<AuthenticatorListMeta['configuration']>;
    readonly settings?: Partial<AuthenticationSettings>;
    readonly answer?: (call: ApiCall) => unknown;
    readonly listed?: () => unknown;
    readonly plugins?: readonly ReturnType<typeof typePlugin>[];
    readonly options?: Parameters<typeof authentication>[0];
    /** What to render instead of the page alone, where it starts and what tells it is there. */
    readonly ui?: ReactElement;
    readonly route?: string;
    readonly ready?: () => Promise<HTMLElement>;
  } = {}) {
    const server: ServerState = { items, revision: 'r1' };
    const writes: ApiCall[] = [];
    const settings = (): AuthenticationSettings => ({
      ...current(server, configuration),
      methods: [
        method('password'),
        method('device'),
        method('sso'),
        method('social'),
        method('twoFactor'),
        method('passkey', { status: 'notConfigured' }),
      ],
      ...more,
    });
    const page = await renderWithApp(ui, {
      plugins: [authentication(options), ...plugins],
      route,
      namespaces: {
        ...namespaces,
        '@example/ldap': { title: 'Company directory' },
      },
      fetch: answerApi((call) => {
        if (call.method !== 'GET') {
          writes.push(call);
          return answer(call) as object;
        }
        switch (call.path) {
          case 'authentication/settings':
            return { data: settings() };
          case 'authentication/settings/authenticators':
            return (listed?.() ??
              list(server.items, {
                ...configuration,
                revision: server.revision,
              })) as object;
          case 'authentication/signIn':
            return { data: [oidc] };
          default:
            return undefined;
        }
      }),
    });
    await ready();
    return { page, writes, server };
  }
  /** The list beside the settings; on a phone a select replaces it. */
  const sidebar = () => within(screen.getByRole('navigation'));
  const choose = (name: string | RegExp) =>
    fireEvent.click(sidebar().getByRole('link', { name }));
  const pane = (name: string) => screen.findByRole('region', { name });
  const press = (name: string | RegExp, within_: HTMLElement = document.body) =>
    fireEvent.click(within(within_).getByRole('button', { name }));
  const act = async (item: string, action: string) => {
    fireEvent.click(
      sidebar().getByRole('button', { name: `Actions for ${item}` }),
    );
    return screen.findByRole('menuitem', {
      name: new RegExp(`^${action}`, 'u'),
    });
  };

  it('lists every way to sign in once, with two-factor authentication after the password, and no passkeys', async () => {
    await open({
      items: [
        ...deviceItems,
        twoFactor,
        { ...corp, values: { ...corp.values, label: 'Contoso' } },
        { ...corp, name: 'old', enabled: false, status: 'disabled' },
      ],
    });
    expect(
      sidebar()
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Email & passwordOn',
      'Two-factor authenticationOff',
      'Command line sign-inOn',
      'ContosoOn',
      'oldOff',
    ]);
    expect(await pane('Email & password')).toBeVisible();
    expect(screen.queryByText(/passkey/iu)).toBeNull();
  });

  it('turns two-factor authentication on at once and saves its settings with the form', async () => {
    const { writes, page } = await open({ items: [...deviceItems, twoFactor] });
    choose(/^Two-factor/u);
    const settings = within(await pane('Two-factor authentication'));
    expect(settings.getByText(/Nobody has to use it/u)).toHaveTextContent(
      /set it up for themselves in Account & security\.$/u,
    );
    expect(
      settings.getByRole('link', { name: 'Account & security' }),
    ).toHaveAttribute('href', '/me/security');
    fireEvent.click(
      settings.getByRole('switch', { name: 'Use Two-factor authentication' }),
    );
    await waitFor(() =>
      expect(page.toasts().map(({ title }) => title)).toEqual([
        'Two-factor authentication is on',
      ]),
    );
    await waitFor(() => expect(settings.getByLabelText('Days')).toBeEnabled());
    fill(settings.getByLabelText('Days'), '0');
    fireEvent.click(settings.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(writes).toHaveLength(2));
    expect(writes.map(({ path, json }) => ({ path, body: json }))).toEqual([
      {
        path: 'authentication/settings/authenticators/two-factor',
        body: { revision: 'r1', enabled: true },
      },
      {
        path: 'authentication/settings/authenticators/two-factor',
        body: { revision: 'r1', values: { trustDeviceDays: 0 } },
      },
    ]);
  });

  it('does not say where an authenticator comes from, whatever its type', async () => {
    const { password } = editable();
    await open({
      items: [
        ...deviceItems,
        corp,
        { ...corp, name: 'deployed', source: 'file', restorable: true },
        { ...corp, name: 'coded', source: 'code', linkedAccountCount: 0 },
      ],
      settings: {
        password: {
          ...password,
          enabled: { ...password.enabled, editable: false },
        },
      },
    });
    for (const name of [
      'Email & password',
      'Command line sign-in',
      'corp',
      'deployed',
      'coded',
    ]) {
      choose(new RegExp(`^${name}`, 'u'));
      const shown = await pane(name);
      expect(shown).not.toHaveTextContent(
        /Source|Saved here|config\.yml|set by/u,
      );
      // The facts beside it stay, and leave no empty line without one.
      expect(within(shown).queryAllByText('Linked accounts')).toHaveLength(
        ['corp', 'deployed'].includes(name) ? 1 : 0,
      );
    }
  });

  it('adds one in place from the fields of its type and shows it', async () => {
    const { writes, page, server } = await open({
      answer: ({ json }) => {
        const { name } = json as { name: string };
        server.items = [...server.items, { ...corp, name }];
        server.revision = 'r2';
        return done;
      },
    });
    press('Add an authenticator');
    const form = await pane('Add an authenticator');
    // The suggested name avoids the ones in use and shows in the address to register.
    const name = within(form).getByLabelText(/^Name/u);
    expect(name).toHaveValue('oidc');
    press('Add and turn on', form);
    expect(within(form).getAllByRole('alert')).toHaveLength(2);
    expect(writes).toEqual([]);
    fill(name, 'corp');
    expect(within(form).getByText('This name is taken.')).toBeVisible();
    fill(name, 'corp-eu');
    expect(
      within(form).getByText(
        'https://crm.example.com/api/auth/callback/corp-eu',
      ),
    ).toBeVisible();
    fill(within(form).getByLabelText(/^Issuer/u), ' https://eu.example.com ');
    fill(within(form).getByLabelText(/^Client secret/u), 's3cret');
    // The settings most providers do not need stay out of sight.
    expect(within(form).getByLabelText('Scopes')).not.toBeVisible();
    fill(within(form).getByLabelText('Scopes'), 'openid\nemail\n');
    fill(within(form).getByLabelText('Timeout'), '30');
    press('Add and turn on', form);
    const added = await pane('corp-eu');
    expect(within(added).getByRole('switch')).toBeChecked();
    expect(writes).toMatchObject([
      {
        method: 'POST',
        path: 'authentication/settings/authenticators',
        json: {
          revision: 'r1',
          name: 'corp-eu',
          type: 'oidc',
          enabled: true,
          values: {
            issuer: 'https://eu.example.com',
            clientSecret: 's3cret',
            scopes: ['openid', 'email'],
            advanced: { timeout: 30 },
          },
        },
      },
    ]);
    expect(writes[0].json).not.toHaveProperty('values.signUp');
    expect(page.toasts()).toMatchObject([{ title: 'corp-eu was added' }]);
  });

  it('shows the address of a social sign-in only once its provider is chosen', async () => {
    types.push({
      ...builtin('social', 'Social sign-in'),
      multiple: true,
      fields: [{ ...field, path: 'provider', label: 'Provider' }],
    });
    await open({
      items: [{ ...corp, name: 'code', type: 'social', values: {} }],
      at: 'item=authenticator:code',
    });
    const form = await pane('code');
    expect(within(form).queryByText('Callback URL')).toBeNull();
    fill(within(form).getByLabelText('Provider'), 'github');
    expect(
      within(form).getByText(
        'https://crm.example.com/api/auth/callback/github',
      ),
    ).toBeVisible();
  });

  /** A social sign-in whose tenant only Microsoft uses. */
  const social = {
    ...builtin('social', 'Social sign-in'),
    multiple: true,
    addable: true,
    fields: [
      {
        ...field,
        path: 'provider',
        label: 'Provider',
        required: true,
      },
      { ...field, path: 'tenantId', label: 'Tenant ID' },
    ],
  };
  const entra = {
    ...corp,
    name: 'entra',
    type: 'social',
    values: { provider: 'microsoft', tenantId: 'contoso' },
    secrets: {},
  };

  it('shows the tenant for Microsoft alone, and removes it when another provider is saved', async () => {
    types.push(social);
    const { writes } = await open({
      items: [entra],
      at: 'item=authenticator:entra',
    });
    const form = await pane('entra');
    const provider = within(form).getByLabelText(/^Provider/u);
    const tenant = () => within(form).queryByLabelText('Tenant ID');
    expect(tenant()).toHaveValue('contoso');
    fill(provider, 'github');
    expect(tenant()).toBeNull();
    // Taken back before it is saved, nothing changed.
    fill(provider, 'microsoft');
    expect(tenant()).toHaveValue('contoso');
    expect(within(form).queryByRole('button', { name: 'Save' })).toBeNull();
    fill(provider, 'github');
    press('Save', form);
    await waitFor(() =>
      expect(writes.map(({ json }) => json)).toEqual([
        { revision: 'r1', values: { provider: 'github', tenantId: null } },
      ]),
    );
  });

  it('calls a social sign-in by the name it was given, not by its provider', async () => {
    types.push({
      ...social,
      fields: [
        {
          ...field,
          path: 'provider',
          type: 'select',
          label: 'Provider',
          options: [{ value: 'gitlab', label: 'GitLab' }],
        },
      ],
    });
    await open({
      items: [
        ...deviceItems,
        { ...entra, name: 'staff', values: { provider: 'gitlab' } },
        { ...corp, values: { ...corp.values, label: 'Contoso' } },
      ],
      at: 'item=authenticator:staff',
    });
    expect(sidebar().getByRole('link', { name: /^staff/u })).toBeVisible();
    // The name stands once above the settings when it is the title, and beside a title that differs.
    expect(within(await pane('staff')).getAllByText('staff')).toHaveLength(1);
    choose(/^Contoso/u);
    expect(within(await pane('Contoso')).getByText('corp')).toBeVisible();
    choose(/^Command line/u);
    expect(
      within(await pane('Command line sign-in')).getByText('device'),
    ).toBeVisible();
  });

  it('leaves alone a tenant another provider never used until something is saved, and one the deployment sets', async () => {
    types.push(social);
    const { writes } = await open({
      items: [
        { ...entra, values: { provider: 'github', tenantId: 'contoso' } },
        { ...entra, name: 'fixed', readonlyFields: ['tenantId'] },
      ],
      at: 'item=authenticator:entra',
    });
    const form = await pane('entra');
    expect(within(form).queryByLabelText('Tenant ID')).toBeNull();
    expect(within(form).queryByRole('button', { name: 'Save' })).toBeNull();
    choose(/^fixed/u);
    const fixed = await pane('fixed');
    fill(within(fixed).getByLabelText(/^Provider/u), 'google');
    press('Save', fixed);
    await waitFor(() =>
      expect(writes.map(({ json }) => json)).toEqual([
        { revision: 'r1', values: { provider: 'google' } },
      ]),
    );
  });

  /** The form that adds a social sign-in. */
  const addSocial = async (type = social) => {
    types.push(type);
    const opened = await open({ at: 'item=new' });
    fireEvent.click(await screen.findByRole('combobox', { name: 'Type' }));
    const option = await screen.findByRole('option', {
      name: 'Social sign-in',
    });
    fireEvent.pointerDown(option, { pointerType: 'mouse' });
    fireEvent.pointerUp(option, { pointerType: 'mouse' });
    fireEvent.click(option);
    const form = await pane('Add an authenticator');
    const provider = await within(form).findByLabelText(/^Provider/u);
    return { ...opened, form, provider };
  };

  /** A social sign-in as the server describes it: its providers by name, and the name on the sign-in page. */
  const labeled = {
    ...social,
    fields: [
      {
        ...field,
        path: 'provider',
        label: 'Provider',
        options: [
          { value: 'github', label: 'GitHub' },
          { value: 'gitlab', label: 'GitLab' },
          { value: 'discord', label: 'Discord' },
        ],
      },
      { ...field, path: 'label', label: 'Name on the sign-in page' },
    ],
  };
  const chooseOption = async (select: HTMLElement, name: string) => {
    fireEvent.click(select);
    const option = await screen.findByRole('option', { name });
    fireEvent.pointerDown(option, { pointerType: 'mouse' });
    fireEvent.pointerUp(option, { pointerType: 'mouse' });
    fireEvent.click(option);
  };

  it('names a new social sign-in after its provider, except for what was typed', async () => {
    const { writes, form, provider } = await addSocial(labeled);
    const name = within(form).getByLabelText(/^Name(?! on)/u);
    const label = within(form).getByLabelText('Name on the sign-in page');
    await chooseOption(provider, 'GitHub');
    expect(name).toHaveValue('github');
    expect(label).toHaveValue('GitHub');
    fill(name, 'staff');
    await chooseOption(provider, 'GitLab');
    expect(name).toHaveValue('staff');
    expect(label).toHaveValue('GitLab');
    // An emptied name is suggested again, while a name on the sign-in page may stay empty.
    fill(name, '');
    fill(label, '');
    await chooseOption(provider, 'Discord');
    expect(name).toHaveValue('discord');
    expect(label).toHaveValue('');
    fill(label, 'Community');
    await chooseOption(provider, 'GitHub');
    expect(name).toHaveValue('github');
    expect(label).toHaveValue('Community');
    press('Add and turn on', form);
    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          json: {
            name: 'github',
            values: { provider: 'github', label: 'Community' },
          },
        },
      ]),
    );
  });

  it('keeps an empty name on the sign-in page empty when a saved social sign-in changes its provider', async () => {
    types.push(labeled);
    const { writes } = await open({
      items: [
        { ...entra, name: 'old', values: { provider: 'github' } },
        {
          ...entra,
          name: 'named',
          values: { provider: 'github', label: 'GitHub' },
        },
      ],
      at: 'item=authenticator:old',
    });
    const old = await pane('old');
    await chooseOption(within(old).getByLabelText(/^Provider/u), 'GitLab');
    press('Save', old);
    await waitFor(() => expect(writes).toHaveLength(1));
    choose(/^GitHub/u);
    const named = await pane('GitHub');
    await chooseOption(within(named).getByLabelText(/^Provider/u), 'GitLab');
    press('Save', named);
    await waitFor(() => expect(writes).toHaveLength(2));
    expect(
      writes.map(({ json }) => (json as { values: unknown }).values),
    ).toEqual([
      { provider: 'gitlab' },
      { provider: 'gitlab', label: 'GitLab' },
    ]);
  });

  it('adds a social sign-in without the tenant typed for Microsoft before', async () => {
    const { writes, form, provider } = await addSocial();
    expect(within(form).queryByLabelText('Tenant ID')).toBeNull();
    fill(provider, 'microsoft');
    fill(within(form).getByLabelText('Tenant ID'), 'contoso');
    fill(provider, 'github');
    press('Add and turn on', form);
    await waitFor(() =>
      expect(writes).toMatchObject([
        { method: 'POST', json: { values: { provider: 'github' } } },
      ]),
    );
    expect(writes[0].json).not.toHaveProperty('values.tenantId');
  });

  it('completes an address the server knows only the path of', async () => {
    await open({
      items: [
        {
          ...corp,
          callbackHints: [
            { label: 'Callback URL', value: '/api/auth/callback/corp' },
          ],
        },
      ],
      at: 'item=authenticator:corp',
    });
    expect(
      within(await pane('corp')).getByText(
        `${window.location.origin}/api/auth/callback/corp`,
      ),
    ).toBeVisible();
  });

  it('keeps a secret left empty and asks before the accounts are recognized differently', async () => {
    const { writes } = await open({
      at: 'item=authenticator:corp',
      answer: ({ json }) =>
        (json as { confirmIdentityChange?: boolean }).confirmIdentityChange
          ? done
          : refusal(
              'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED',
              'Confirm it.',
              { linkedAccountCount: 3 },
            ),
    });
    const form = await pane('corp');
    expect(within(form).getByLabelText('Client secret')).toHaveValue('');
    fill(within(form).getByLabelText(/^Issuer/u), 'https://new.example.com');
    press('Save', form);
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent('Accounts linked to corp: 3');
    expect(confirm).not.toHaveTextContent('This authenticator is used by');
    press('Change anyway', confirm);
    await waitFor(() => expect(writes).toHaveLength(2));
    expect(writes.map(({ json }) => json)).toEqual([
      { revision: 'r1', values: { issuer: 'https://new.example.com' } },
      {
        revision: 'r1',
        values: { issuer: 'https://new.example.com' },
        confirmIdentityChange: true,
      },
    ]);
  });

  it.each([
    {
      total: 0,
      sources: ['Head office'],
      says: [/^This authenticator is used by "Head office"\./u],
    },
    {
      total: 2,
      sources: ['Head office'],
      says: [
        /^Accounts linked to corp: 2\./u,
        /^This authenticator is used by "Head office"\./u,
      ],
    },
  ])(
    'says what a change of $total linked accounts and a sync source reaches, and keeps the draft when it is not made',
    async ({ total, sources, says }) => {
      const { writes } = await open({
        at: 'item=authenticator:corp',
        answer: () =>
          refusal(
            'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED',
            'Confirm it.',
            {
              linkedAccountCount: total,
              usedBy: sources.map((label) => ({
                section: 'userSync.sources',
                name: 'k3f9',
                label,
              })),
            },
          ),
      });
      const form = await pane('corp');
      const issuer = within(form).getByLabelText(/^Issuer/u);
      fill(issuer, 'https://new.example.com');
      press('Save', form);
      const confirm = await screen.findByRole('alertdialog');
      const sentences = [
        ...confirm.querySelectorAll(
          '[data-slot="alert-dialog-description"] > *',
        ),
      ].map((element) => element.textContent);
      expect(sentences).toHaveLength(says.length);
      says.forEach((sentence, index) =>
        expect(sentences[index]).toMatch(sentence),
      );
      press('Cancel', confirm);
      await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
      );
      expect(writes).toHaveLength(1);
      expect(issuer).toHaveValue('https://new.example.com');
    },
  );

  it('tests the draft without saving it, keeps it when someone else saved first, and asks before leaving it', async () => {
    const { page, writes } = await open({
      at: 'item=authenticator:corp',
      answer: ({ path }) =>
        path.endsWith('/test')
          ? {
              data: {
                ok: false,
                code: 'UNREACHABLE',
                message: 'The provider could not be reached.',
              },
            }
          : refusal(
              'CONFIG_REVISION_CONFLICT',
              'Someone else changed it first.',
              {},
              409,
            ),
    });
    const titles = () => page.toasts().map(({ title }) => title);
    const form = await pane('corp');
    const issuer = within(form).getByLabelText(/^Issuer/u);
    fill(issuer, 'https://new.example.com');
    // Above the settings, right before the switch.
    const test = within(form).getByRole('button', { name: 'Test connection' });
    expect(test.closest('header')).toContainElement(
      within(form).getByRole('switch', { name: 'Use corp' }),
    );
    fireEvent.click(test);
    expect(test).toBeDisabled();
    await waitFor(() =>
      expect(titles()).toContain('The provider could not be reached.'),
    );
    expect(test).toBeEnabled();
    expect(writes).toMatchObject([
      {
        path: 'authentication/settings/authenticators/corp/test',
        json: { type: 'oidc', values: { issuer: 'https://new.example.com' } },
      },
    ]);
    press('Save', form);
    await waitFor(() =>
      expect(titles()).toContain('Someone else changed it first.'),
    );
    expect(issuer).toHaveValue('https://new.example.com');

    choose(/^Command line/u);
    press('Keep editing', await screen.findByRole('alertdialog'));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(issuer).toHaveValue('https://new.example.com');
    press('Add an authenticator');
    press(
      'Discard changes',
      await screen.findByRole('alertdialog', {
        name: 'Discard unsaved changes?',
      }),
    );
    expect(await pane('Add an authenticator')).toBeVisible();
  });

  it.each([
    [{ canConfigure: false }, /Configure permission/u],
    [{ storeEnabled: false }, /keeps no configuration store/u],
  ])('only shows them with %j', async (configuration, reason) => {
    await open({
      at: 'item=authenticator:corp',
      configuration,
      items: [
        {
          ...corp,
          status: 'error',
          diagnostic: 'Bad address.',
        },
      ],
    });
    const form = await pane('corp');
    expect(screen.getByText(reason)).toBeVisible();
    expect(within(form).getByText('Bad address.')).toBeVisible();
    expect(within(form).getByLabelText('Issuer')).toBeDisabled();
    expect(within(form).getByRole('switch')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    for (const name of ['Save', 'Add an authenticator', 'Actions for corp'])
      expect(screen.queryByRole('button', { name })).toBeNull();
  });

  it('turns one off at once and keeps what is being changed, which is then saved over the new revision', async () => {
    const { writes, page, server } = await open({
      at: 'item=authenticator:corp',
      answer: ({ json }) => {
        const { enabled } = json as { enabled?: boolean };
        if (enabled !== undefined)
          server.items = [{ ...corp, enabled, status: 'disabled' }];
        server.revision = 'r2';
        return done;
      },
    });
    const form = await pane('corp');
    fill(within(form).getByLabelText(/^Issuer/u), 'https://new.example.com');
    fireEvent.click(within(form).getByRole('switch', { name: 'Use corp' }));
    await waitFor(() =>
      expect(page.toasts()).toMatchObject([{ title: 'corp is off' }]),
    );
    await waitFor(() => expect(form).toHaveTextContent('Off'));
    expect(within(form).getByLabelText(/^Issuer/u)).toHaveValue(
      'https://new.example.com',
    );
    const save = within(form).getByRole('button', { name: 'Save' });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(writes).toHaveLength(2));
    expect(writes.map(({ json }) => json)).toEqual([
      { revision: 'r1', enabled: false },
      { revision: 'r2', values: { issuer: 'https://new.example.com' } },
    ]);
  });

  it('turns password sign-in off apart from its form, and says why the last way to sign in stays', async () => {
    const { writes, page } = await open({
      answer: () =>
        refusal(
          'AUTHENTICATION_LAST_SIGN_IN_METHOD',
          'This is the last way to sign in.',
        ),
    });
    const form = await pane('Email & password');
    fill(within(form).getByLabelText('Minimum length'), '12');
    fireEvent.click(
      within(form).getByRole('switch', { name: 'Use Email & password' }),
    );
    await waitFor(() =>
      expect(page.toasts()).toMatchObject([
        { type: 'error', title: 'This is the last way to sign in.' },
      ]),
    );
    expect(writes).toMatchObject([
      {
        method: 'PATCH',
        path: 'authentication/settings',
        json: { revision: 'r1', passwordSignIn: false },
      },
    ]);
    expect(within(form).getByLabelText('Minimum length')).toHaveValue('12');
  });

  /** A server that keeps the switch of an authenticator and the minimum length, and moves its revision on with every change. */
  const keeping =
    (server: () => ServerState) =>
    ({ path, json }: ApiCall) => {
      const state = server();
      const { enabled, minPasswordLength } = json as {
        enabled?: boolean;
        minPasswordLength?: number;
      };
      state.minLength = minPasswordLength ?? state.minLength;
      state.revision = `r${Number(state.revision.slice(1)) + 1}`;
      if (enabled !== undefined)
        state.items = state.items.map((item) =>
          path.endsWith(`/${item.name}`) ? { ...item, enabled } : item,
        );
      return path === 'authentication/settings'
        ? {
            data: {
              settings: current(state),
              change: { takesEffect: 'now', shadowed: [] },
            },
          }
        : done;
    };

  it.each([
    [
      undefined,
      'Email & password',
      'Sign-in with a username',
      'username',
      'Minimum length',
      'authentication/settings',
      { minPasswordLength: 12 },
    ],
    [
      'item=command-line',
      'Command line sign-in',
      'Bearer token access',
      'bearer',
      'Interval',
      'authentication/settings/authenticators/device',
      { values: { interval: '12' } },
    ],
  ])(
    'saves what belongs to a method with its form, or discards both (%s)',
    async (at, title, label, name, input, path, change) => {
      const opened = await open({
        at,
        answer: (call) => keeping(() => opened.server)(call),
      });
      const { writes, page } = opened;
      const form = await pane(title);
      const toggle = within(form).getByRole('switch', { name: label });
      const value = within(form).getByLabelText(input);
      const before = (value as HTMLInputElement).value;
      expect(within(form).queryByRole('button', { name: 'Save' })).toBeNull();

      fireEvent.click(toggle);
      expect(toggle).not.toBeChecked();
      expect(form).toHaveTextContent('Unsaved changes');
      fill(value, '12');
      press('Discard changes', form);
      expect(toggle).toBeChecked();
      expect(value).toHaveValue(before);
      expect(within(form).queryByRole('button', { name: 'Save' })).toBeNull();
      expect(writes).toEqual([]);

      fireEvent.click(toggle);
      fill(value, '12');
      press('Save', form);
      await waitFor(() => expect(page.toasts()).toHaveLength(1));
      expect(page.toasts()).toMatchObject([{ type: 'success' }]);
      // The second save goes over the revision the first one led to.
      expect(writes.map(({ path, json }) => ({ path, json }))).toEqual([
        { path, json: { revision: 'r1', ...change } },
        {
          path: `authentication/settings/authenticators/${name}`,
          json: { revision: 'r2', enabled: false },
        },
      ]);
      await waitFor(() =>
        expect(within(form).queryByRole('button', { name: 'Save' })).toBeNull(),
      );
      expect(toggle).not.toBeChecked();
    },
  );

  it.each([
    [
      undefined,
      'Email & password',
      'Sign-in with a username',
      'username',
      'Minimum length',
    ],
    [
      'item=command-line',
      'Command line sign-in',
      'Bearer token access',
      'bearer',
      'Interval',
    ],
  ])(
    'says when only a part was saved and keeps the rest to save again (%s)',
    async (at, title, label, name, input) => {
      let refused = true;
      const opened = await open({
        at,
        answer: (call) =>
          refused && call.path.endsWith(`/${name}`)
            ? refusal('CONFIG_INVALID', 'It was refused.')
            : keeping(() => opened.server)(call),
      });
      const { writes, page } = opened;
      const form = await pane(title);
      const toggle = within(form).getByRole('switch', { name: label });
      fireEvent.click(toggle);
      fill(within(form).getByLabelText(input), '12');
      press('Save', form);
      const said = () =>
        `${form.textContent} ${JSON.stringify(page.toasts())}`.replace(
          /\s+/gu,
          ' ',
        );
      await waitFor(() =>
        expect(said()).toContain('Only some of the changes were saved.'),
      );
      expect(said()).toContain('It was refused.');
      expect(page.toasts()).not.toContainEqual(
        expect.objectContaining({ type: 'success' }),
      );
      expect(toggle).not.toBeChecked();

      // Saving again sends only what is left.
      refused = false;
      writes.length = 0;
      const save = within(form).getByRole('button', { name: 'Save' });
      await waitFor(() => expect(save).toBeEnabled());
      fireEvent.click(save);
      await waitFor(() => expect(writes).toHaveLength(1));
      expect(writes[0]).toMatchObject({
        path: `authentication/settings/authenticators/${name}`,
        json: { revision: 'r2', enabled: false },
      });
    },
  );

  it('asks before leaving a switch that was changed and not saved', async () => {
    await open({ at: 'item=command-line' });
    const form = await pane('Command line sign-in');
    fireEvent.click(
      within(form).getByRole('switch', { name: 'Bearer token access' }),
    );
    choose(/^corp/u);
    press('Keep editing', await screen.findByRole('alertdialog'));
    expect(form).toHaveTextContent('Unsaved changes');
  });

  describe('with an unsaved password setting', () => {
    /** The page at its own address, with the ways out of it the application draws around it. */
    function Shell(): ReactElement {
      const navigate = useNavigate();
      return (
        <>
          <Link to='/settings/appearance'>Appearance</Link>
          <Link replace to='/settings'>
            Back to settings
          </Link>
          <Link to='/settings/authentication/ldap'>LDAP details</Link>
          <button type='button' onClick={() => navigate(-1)}>
            Browser back
          </button>
          <output>{useLocation().pathname}</output>
          <Routes>
            <Route
              path='/settings/authentication'
              element={<AuthenticationSettingsPage />}
            />
            <Route
              path='*'
              element={
                <Link to='/settings/authentication'>Authentication</Link>
              }
            />
          </Routes>
        </>
      );
    }
    const address = () => document.querySelector('output')?.textContent;
    const follow = (name: string) =>
      fireEvent.click(screen.getByRole('link', { name }));
    const minimum = () => screen.getByLabelText('Minimum length');

    /** Opens the page from another one, as history then holds it, and changes the minimum length. */
    async function change() {
      await open({
        ui: <Shell />,
        route: '/settings/users',
        ready: () => screen.findByRole('link', { name: 'Authentication' }),
      });
      follow('Authentication');
      await pane('Email & password');
      fill(minimum(), '10');
    }

    it.each([
      [
        'a link to another page',
        () => follow('Appearance'),
        '/settings/appearance',
      ],
      [
        'the back arrow of a phone',
        () => follow('Back to settings'),
        '/settings',
      ],
      [
        'a link to a page with an address below it',
        () => follow('LDAP details'),
        '/settings/authentication/ldap',
      ],
      ['the browser’s Back', () => press('Browser back'), '/settings/users'],
    ])('asks before %s leaves the page', async (_, leave, destination) => {
      await change();
      leave();
      press('Keep editing', await screen.findByRole('alertdialog'));
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(address()).toBe('/settings/authentication');
      expect(minimum()).toHaveValue('10');

      // A refused Back puts the history entry back in a task of its own.
      await reactAct(() => new Promise((done) => setTimeout(done)));
      leave();
      press('Discard changes', await screen.findByRole('alertdialog'));
      await waitFor(() => expect(address()).toBe(destination));
    });

    it('keeps it without asking on another part of the item, and asks on another item', async () => {
      await change();
      const form = await pane('Email & password');
      const section = (name: string) =>
        fireEvent.click(within(form).getByRole('tab', { name }));
      section('Registration & invitations');
      await waitFor(() =>
        expect(screen.queryByLabelText('Minimum length')).toBeNull(),
      );
      expect(screen.queryByRole('alertdialog')).toBeNull();
      section('Sign-in & password');
      await waitFor(() => expect(minimum()).toHaveValue('10'));

      choose(/^corp/u);
      press('Discard changes', await screen.findByRole('alertdialog'));
      expect(await pane('corp')).toBeVisible();
    });
  });

  it('offers the bearer switch by itself while the code configures the command line sign-in', async () => {
    const { writes } = await open({
      at: 'item=command-line',
      items: [named('bearer', 'bearer', 'Bearer token')],
    });
    const form = await pane('Command line sign-in');
    expect(form).toHaveTextContent('configures this in auth.plugins');
    fireEvent.click(
      within(form).getByRole('switch', { name: 'Bearer token access' }),
    );
    press('Save', form);
    await waitFor(() =>
      expect(writes.map(({ json }) => json)).toEqual([
        { revision: 'r1', enabled: false },
      ]),
    );
  });

  it('raises the save bar only while the end of its form is out of sight', async () => {
    let seen: (visible: boolean) => void = () => undefined;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        public constructor(callback: (entries: object[]) => void) {
          seen = (isIntersecting) => callback([{ isIntersecting }]);
        }
        public observe(): void {}
        public disconnect(): void {}
      },
    );
    await open({ at: 'item=authenticator:corp' });
    const form = await pane('corp');
    // Nothing to save and nothing else to do with it: no bar.
    expect(
      form.querySelector('[data-slot="authentication-settings-save-bar"]'),
    ).toBeNull();
    fill(within(form).getByLabelText(/^Issuer/u), 'https://new.example.com');
    const bar = within(form)
      .getByRole('button', { name: 'Save' })
      .closest('[data-slot="authentication-settings-save-bar"]')!;
    expect(bar).not.toHaveClass('shadow-sm');
    reactAct(() => seen(false));
    expect(bar).toHaveClass('shadow-sm', 'border-border');
    reactAct(() => seen(true));
    expect(bar).not.toHaveClass('shadow-sm');
  });

  it('deletes one from its menu after asking, unless something uses it', async () => {
    const { writes, page, server } = await open({
      at: 'item=authenticator:corp',
      items: [
        corp,
        {
          ...corp,
          name: 'feishu',
          usedBy: [{ section: 'im', name: 'bot', label: 'Feishu bot' }],
        },
      ],
      answer: () => {
        server.items = server.items.filter(({ name }) => name !== 'corp');
        return done;
      },
    });
    const refused = await act('feishu', 'Delete');
    expect(refused).toHaveAttribute('aria-disabled', 'true');
    expect(refused).toHaveTextContent('Used by Feishu bot');
    fireEvent.keyDown(refused, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull());

    // Only the menu deletes it, not its settings.
    expect(
      within(await pane('corp')).queryByRole('button', { name: 'Delete' }),
    ).toBeNull();
    fireEvent.click(await act('corp', 'Delete'));
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Delete corp?',
    });
    expect(confirm).toHaveTextContent('Linked accounts: 3.');
    expect(writes).toEqual([]);
    press('Delete', confirm);
    // What the address names is gone, so the first one is shown.
    expect(await pane('Email & password')).toBeVisible();
    expect(writes).toMatchObject([
      {
        method: 'DELETE',
        path: 'authentication/settings/authenticators/corp',
      },
    ]);
    expect(page.toasts()).toMatchObject([{ title: 'corp was deleted' }]);
  });

  it('opens the part of the password settings an address from before names, without a list of problems', async () => {
    await open({
      at: 'tab=registration',
      settings: {
        issues: [
          { code: 'passwordResetUnavailable', path: 'auth.passwordReset' },
        ],
      },
    });
    const form = await pane('Email & password');
    const selected = () =>
      within(form).getByRole('tab', { selected: true }).textContent;
    expect(selected()).toBe('Registration & invitations');
    expect(screen.queryByText(/needs attention/u)).toBeNull();
    fireEvent.click(
      within(form).getByRole('tab', { name: 'Password recovery' }),
    );
    await waitFor(() => expect(selected()).toBe('Password recovery'));
    expect(
      within(form).getByRole('switch', { name: 'Recover by email' }),
    ).toBeVisible();
    expect(within(form).queryByText(/Forgot password/u)).toBeNull();
  });

  it('shows a provider the application’s code configures without a way to change it', async () => {
    await open({
      items: [],
      at: 'item=provider:github',
      settings: {
        methods: [
          method('social', {
            providers: ['github'],
            codeProviders: [{ id: 'github', name: 'GitHub' }],
            incompleteProviders: [{ id: 'github', missing: ['clientSecret'] }],
          }),
        ],
      },
    });
    const shown = await pane('GitHub');
    expect(shown).toHaveTextContent('github is missing clientSecret');
    expect(shown).toHaveTextContent('configures this in auth.socialProviders');
    expect(
      within(shown).getByText(
        'https://crm.example.com/api/auth/callback/github',
      ),
    ).toBeVisible();
    expect(within(shown).queryByRole('switch')).toBeNull();
  });

  it('offers to read the authenticators again when that failed', async () => {
    const listed = vi
      .fn()
      .mockReturnValueOnce(refusal('INTERNAL', 'Failed.', {}, 500));
    await open({ listed });
    expect(await pane('Email & password')).toBeVisible();
    press('Retry');
    expect(await sidebar().findByRole('link', { name: /corp/u })).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  describe('of a type another plugin adds', () => {
    const ldap = {
      ...method('ldap', {
        title: {
          key: 'title',
          ns: '@example/ldap',
          defaultValue: 'Company directory',
        },
        signInEntry: true,
      }),
    };

    it.each([
      ['without a declaration', undefined, false],
      ['declaring it', { signInMethods: ['ldap'] }, false],
      ['declaring none', { signInMethods: [] }, true],
    ])(
      'says when the sign-in page leaves it out, %s',
      async (_case, options, left) => {
        await open({
          items: [],
          at: 'item=method:ldap',
          settings: { methods: [ldap] },
          options,
        });
        const shown = await pane('Company directory');
        expect(shown.textContent?.includes('your sign-in page')).toBe(left);
      },
    );

    it('links only to a page in this application', async () => {
      const { page } = await open({
        items: [],
        at: 'item=method:ldap',
        settings: {
          methods: [{ ...ldap, detailsPath: '/settings/authentication/ldap' }],
        },
      });
      expect(
        within(await pane('Company directory')).getByRole('button', {
          name: 'Open settings',
        }),
      ).toHaveAttribute(
        'href',
        expect.stringMatching(/\/settings\/authentication\/ldap$/u),
      );
      page.unmount();
      await open({
        items: [],
        at: 'item=method:ldap',
        settings: { methods: [{ ...ldap, detailsPath: '/\t/evil.example' }] },
      });
      expect(
        within(await pane('Company directory')).queryByRole('button'),
      ).toBeNull();
    });

    it('gives its own form what the form is about', async () => {
      const received = vi.fn();
      await open({
        at: 'item=authenticator:corp',
        plugins: [
          typePlugin({
            type: 'oidc',
            settingsForm: () =>
              Promise.resolve({
                default: (props: AuthenticatorSettingsFormProps) => {
                  received(props);
                  return (
                    <button
                      type='button'
                      onClick={() =>
                        props.onChange({ ...props.value, issuer: 'changed' })
                      }
                    >
                      Own form
                    </button>
                  );
                },
              }),
          }),
        ],
      });
      const form = await pane('corp');
      fireEvent.click(
        await within(form).findByRole('button', { name: 'Own form' }),
      );
      expect(received).toHaveBeenLastCalledWith(
        expect.objectContaining({
          name: 'corp',
          value: expect.objectContaining({ issuer: 'changed' }) as unknown,
          disabled: false,
          isCreate: false,
          readOnly: false,
          authenticator: corp,
          typeMeta: types[0],
          fields: types[0].fields,
          secrets: { clientSecret: true },
          problems: {},
          callbackUrl: 'https://app.example.com/cb/corp',
          authBase: 'https://crm.example.com/api/auth',
        }),
      );
      expect(within(form).queryByLabelText(/^Issuer/u)).toBeNull();
    });

    it('gives its own form the callback address of the name as it is typed', async () => {
      types.splice(0, types.length, {
        ...builtin('acme', 'Acme'),
        multiple: true,
        addable: true,
      });
      await open({
        at: 'item=new',
        items: [],
        plugins: [
          typePlugin({
            type: 'acme',
            settingsForm: () =>
              Promise.resolve({
                default: ({ callbackUrl }: AuthenticatorSettingsFormProps) => (
                  <p data-testid='callback'>{callbackUrl ?? 'none'}</p>
                ),
              }),
          }),
        ],
      });
      const form = await pane('Add an authenticator');
      const address = await within(form).findByTestId('callback');
      const base = 'https://crm.example.com/api/auth/callback';
      expect(address).toHaveTextContent(`${base}/acme`);
      fill(within(form).getByLabelText(/^Name/u), 'acme-eu');
      expect(address).toHaveTextContent(`${base}/acme-eu`);
      fill(within(form).getByLabelText(/^Name/u), 'Not valid');
      expect(address).toHaveTextContent('none');
    });

    const placeholder = {
      type: 'directory',
      title: 'Company directory',
      activationPrompt: 'Activate @example/directory',
    };

    it('says how to activate one that is not running, and offers its form once it is', async () => {
      const { page } = await open({
        at: 'item=new',
        plugins: [placeholderPlugin(placeholder)],
      });
      const pick = async () => {
        const form = await pane('Add an authenticator');
        fireEvent.click(within(form).getByRole('combobox', { name: 'Type' }));
        const option = await screen.findByRole('option', {
          name: 'Company directory',
        });
        fireEvent.pointerDown(option, { pointerType: 'mouse' });
        fireEvent.pointerUp(option, { pointerType: 'mouse' });
        fireEvent.click(option);
        return form;
      };
      const form = await pick();
      expect(
        await within(form).findByText('Activate @example/directory'),
      ).toBeVisible();
      expect(
        within(form)
          .getAllByRole('button')
          .map((button) => button.getAttribute('aria-label')),
      ).toEqual(['Copy Company directory']);
      page.unmount();

      types.push({
        ...builtin('directory', 'Company directory', [
          { ...field, path: 'url', label: 'Server' },
        ]),
        addable: true,
      });
      await open({ at: 'item=new', plugins: [placeholderPlugin(placeholder)] });
      const running = await pick();
      expect(await within(running).findByLabelText('Server')).toBeEnabled();
      expect(
        within(running).queryByText('Activate @example/directory'),
      ).toBeNull();
    });

    it('shows the component a placeholder brings instead', async () => {
      types.splice(0, types.length, ...types.filter(({ addable }) => !addable));
      try {
        await open({
          at: 'item=new',
          items: [],
          plugins: [
            placeholderPlugin({
              type: 'directory',
              title: 'Company directory',
              activation: () =>
                Promise.resolve({
                  default: ({ type }: { readonly type: string }) => (
                    <p>How to get {type}</p>
                  ),
                }),
            }),
          ],
        });
        expect(await screen.findByText('How to get directory')).toBeVisible();
      } finally {
        types.unshift(oidcType);
      }
    });
  });
});
