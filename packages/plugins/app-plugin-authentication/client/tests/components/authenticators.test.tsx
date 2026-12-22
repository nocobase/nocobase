/** Authenticators through the real client runtime: the sign-in page's hooks, the account page and the admin panel. */
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import type { ClientApplication } from '@nocobase/app-client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthentication } from '../../auth-provider.js';
import type { ClientAuthenticatorType } from '../../authenticators.js';
import {
  useAuthenticatorSignInButtons,
  useAuthenticatorSignInMethods,
} from '../../authenticator-sign-in.js';
import { AuthenticatorSecurityPanels } from '../../authenticator-security-panels.js';
import { AuthenticatorsPanel } from '../../pages/authenticators-panel.js';
import authentication from '../../plugin.js';
import type {
  AuthenticatorListMeta,
  AuthenticatorView,
  SignInEntryView,
} from '../../../shared/authenticators.js';
import { clientAuthenticatorTypesToken } from '../../tokens.js';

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
};
/** What `GET /get-session` answers, and what else the page's Better Auth client sent. */
let session: unknown;
let authCalls: { readonly path: string; readonly body: unknown }[];

beforeEach(() => {
  session = null;
  authCalls = [];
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
      return Promise.resolve(
        Response.json({ message: 'Refused', code: 'REFUSED' }, { status: 400 }),
      );
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** A plugin that adds an authenticator type to the browser, as another package does. */
function typePlugin(type: ClientAuthenticatorType) {
  return defineClientPlugin({
    packageName: '@example/authenticator',
    serviceProviders: [
      class extends ServiceProvider<ClientApplication> {
        public readonly name: string = '@example/authenticator';
        public override boot(): void {
          this.app.container
            .resolve(clientAuthenticatorTypesToken)
            .register(type);
        }
      },
    ],
  })();
}

const fill = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });

function SignInPage(): ReactElement {
  const methods = useAuthenticatorSignInMethods([
    { id: 'password', label: 'Password', content: <p>Password form</p> },
  ]);
  const buttons = useAuthenticatorSignInButtons();
  const { signedOut } = useAuthentication();
  return (
    <>
      {methods.map(({ id, label, content }) => (
        <section key={id} aria-label={String(label)}>
          {content}
        </section>
      ))}
      {buttons.map(({ id, label, disabled, onClick }) => (
        <button key={id} type='button' disabled={disabled} onClick={onClick}>
          {label}
        </button>
      ))}
      <button type='button' onClick={signedOut}>
        Sign out
      </button>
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
      path === 'authentication/signIn' ? { data: entries } : undefined,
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
  ])('says why a provider answered %s', async (error, text) => {
    const page = await renderSignIn([oidc], undefined, `/login?error=${error}`);
    await waitFor(() =>
      expect(page.toasts().map(({ title }) => title)).toEqual([
        expect.stringMatching(text),
      ]),
    );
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

describe('managing authenticators', () => {
  const field = {
    type: 'string',
    required: false,
    secret: false,
  } as const;
  const types: AuthenticatorListMeta['authenticatorTypes'][number][] = [
    {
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
        { ...field, path: 'scopes', type: 'array', label: 'Scopes' },
        {
          ...field,
          path: 'advanced.timeout',
          type: 'number',
          label: 'Timeout',
        },
      ],
    },
  ];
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

  async function setup({
    items = [corp],
    configuration = {},
    answer = () => ({ data: { takesEffect: 'now', shadowed: [] } }),
  }: {
    readonly items?: readonly AuthenticatorView[];
    readonly configuration?: Partial<AuthenticatorListMeta['configuration']>;
    readonly answer?: (call: ApiCall) => unknown;
  } = {}) {
    const writes: ApiCall[] = [];
    const onChanged = vi.fn();
    const page = await renderWithApp(
      <AuthenticatorsPanel
        authBase='https://app.example.com/api/auth'
        onChanged={onChanged}
      />,
      {
        plugins: [authentication()],
        namespaces,
        fetch: answerApi((call) => {
          if (call.method === 'GET')
            return {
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
            };
          writes.push(call);
          return answer(call) as object;
        }),
      },
    );
    await screen.findByText('Authenticators');
    return { page, writes, onChanged };
  }
  const press = (name: string | RegExp, within_: HTMLElement = document.body) =>
    fireEvent.click(within(within_).getByRole('button', { name }));

  it('shows the address of a social sign-in only once its provider is chosen', async () => {
    types.push({
      type: 'social',
      label: 'Social sign-in',
      multiple: true,
      addable: true,
      testable: false,
      identityFields: ['provider'],
      fields: [{ ...field, path: 'provider', label: 'Provider' }],
    });
    try {
      await setup({
        items: [{ ...corp, name: 'code', type: 'social', values: {} }],
      });
      press('Edit code');
      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).queryByText('Callback URL')).toBeNull();
      fill(within(dialog).getByLabelText('Provider'), 'github');
      expect(
        within(dialog).getByText(
          'https://app.example.com/api/auth/callback/github',
        ),
      ).toBeVisible();
    } finally {
      types.pop();
    }
  });

  it('adds one from the fields of its type, sending only what was filled in', async () => {
    const { writes, onChanged, page } = await setup();
    press('Add');
    const dialog = await screen.findByRole('dialog');
    // The suggested name avoids the ones in use and shows in the address to register.
    const name = within(dialog).getByLabelText(/^Name/u);
    expect(name).toHaveValue('oidc');
    press('Save', dialog);
    expect(within(dialog).getAllByRole('alert')).toHaveLength(2);
    expect(writes).toEqual([]);
    fill(name, 'corp');
    expect(within(dialog).getByText('This name is taken.')).toBeVisible();
    fill(name, 'corp-eu');
    expect(
      within(dialog).getByText(
        'https://app.example.com/api/auth/callback/corp-eu',
      ),
    ).toBeVisible();
    fill(within(dialog).getByLabelText(/^Issuer/u), ' https://eu.example.com ');
    fill(within(dialog).getByLabelText(/^Client secret/u), 's3cret');
    fill(within(dialog).getByLabelText('Scopes'), 'openid\nemail\n');
    fill(within(dialog).getByLabelText('Timeout'), '30');
    press('Save', dialog);
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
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
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(page.toasts()).toMatchObject([{ title: 'corp-eu was saved' }]);
  });

  it('keeps a secret left empty and asks before the accounts are recognized differently', async () => {
    const { writes } = await setup({
      answer: ({ json }) =>
        (json as { confirmIdentityChange?: boolean }).confirmIdentityChange
          ? { data: { takesEffect: 'now', shadowed: [] } }
          : refusal(
              'AUTHENTICATION_IDENTITY_CHANGE_CONFIRM_REQUIRED',
              'Confirm it.',
              { linkedAccountCount: 3 },
            ),
    });
    press('Edit corp');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Client secret')).toHaveValue('');
    const issuer = within(dialog).getByLabelText(/^Issuer/u);
    fill(issuer, 'https://new.example.com');
    press('Save', dialog);
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent('Accounts linked to corp: 3');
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

  it('tests the draft without saving it, and keeps it when someone else saved first', async () => {
    const { writes } = await setup({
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
    press('Edit corp');
    const dialog = await screen.findByRole('dialog');
    const issuer = within(dialog).getByLabelText(/^Issuer/u);
    fill(issuer, 'https://new.example.com');
    press('Test connection', dialog);
    expect(
      await within(dialog).findByText('The provider could not be reached.'),
    ).toBeVisible();
    expect(writes).toMatchObject([
      {
        path: 'authentication/settings/authenticators/corp/test',
        json: { type: 'oidc', values: { issuer: 'https://new.example.com' } },
      },
    ]);
    press('Save', dialog);
    expect(
      await within(dialog).findByText('Someone else changed it first.'),
    ).toBeVisible();
    expect(issuer).toHaveValue('https://new.example.com');
    // Closing asks first.
    press('Cancel', dialog);
    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'Discard unsaved changes?',
    );
  });

  it('deletes one after asking, but not while something names it', async () => {
    const { writes } = await setup({
      items: [
        corp,
        {
          ...corp,
          name: 'chat',
          usedBy: [
            {
              section: 'notification.channels',
              name: 'team',
              label: 'Notification channel: team',
            },
          ],
        },
      ],
    });
    expect(screen.getByRole('button', { name: 'Delete chat?' })).toBeDisabled();
    expect(
      screen.getByText('Used by Notification channel: team'),
    ).toBeVisible();
    press('Delete corp?');
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent('can no longer sign in with it: 3.');
    press('Delete', confirm);
    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          method: 'DELETE',
          path: 'authentication/settings/authenticators/corp',
        },
      ]),
    );
  });

  it.each([
    [{ canConfigure: false }, /Configure permission/u],
    [{ storeEnabled: false }, /keeps no configuration store/u],
  ])('only shows them with %j', async (configuration, reason) => {
    await setup({
      configuration,
      items: [{ ...corp, status: 'error', diagnostic: 'Bad address.' }],
    });
    expect(screen.getByText(reason)).toBeVisible();
    expect(screen.getByText('Bad address.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete corp?' })).toBeNull();
    press('View corp');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Issuer')).toBeDisabled();
    expect(within(dialog).queryByRole('button', { name: 'Save' })).toBeNull();
  });
});
