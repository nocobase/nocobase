import {
  ClientApplicationContext,
  type ClientApplication,
} from '@nocobase/app-client';
import authentication, {
  AuthenticationProvider,
  authenticationClientToken,
} from '@nocobase/app-plugin-authentication/client';
import { renderWithApp } from '@nocobase/app-testing/client';
import { resolveLocalesContribution } from '@nocobase/i18n';
import { I18nProvider } from '@nocobase/i18n/client';
import { createTestI18nRuntime } from '@nocobase/i18n/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import authLdap, {
  AUTH_LDAP_NAMESPACE,
  useLdapLogin,
  useLdapSignInMethod,
} from '../../client/index.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';

/** The method's part of an application's sign-in page: the tab name and a user name and password form. */
function LdapLogin(): ReactElement {
  const method = useLdapSignInMethod();
  const login = useLdapLogin();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  return (
    <form
      aria-label={method.label}
      onSubmit={(event) => {
        event.preventDefault();
        void login.submit({ username, password });
      }}
    >
      <input
        aria-label='User name'
        value={username}
        onChange={(event) => setUsername(event.target.value)}
      />
      <input
        aria-label='Password'
        type='password'
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button type='submit' disabled={login.isPending}>
        Sign in
      </button>
      {login.error ? <p role='alert'>{login.error.message}</p> : null}
    </form>
  );
}

function setup(answer: () => Promise<unknown>, locale = 'en-US') {
  const $fetch = vi.fn(answer);
  const getSession = vi.fn(async () => ({ data: null }));
  return {
    $fetch,
    getSession,
    render: async () => {
      // The authentication plugin's provider and translations, with a stand-in for its Better Auth client.
      const auth = authentication();
      return renderWithApp(
        <AuthenticationProvider>
          <LdapLogin />
        </AuthenticationProvider>,
        {
          plugins: [authLdap()],
          namespaces: {
            [auth.packageName]: await resolveLocalesContribution(auth.locales!),
          },
          locale,
          services: (app) =>
            app.container.instance(authenticationClientToken, {
              $fetch,
              getSession,
            } as never),
        },
      );
    },
  };
}

describe('the sign-in page method', () => {
  it('posts the directory credentials to the LDAP endpoint and refreshes the session', async () => {
    const probe = setup(async () => ({ token: 't', user: { id: 'u1' } }));
    await probe.render();
    const calls = probe.getSession.mock.calls.length;
    await userEvent.type(screen.getByLabelText('User name'), 'CORP\\alice');
    await userEvent.type(screen.getByLabelText('Password'), 'p@ss word');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await vi.waitFor(() =>
      expect(probe.getSession.mock.calls.length).toBeGreaterThan(calls),
    );
    expect(probe.$fetch).toHaveBeenCalledExactlyOnceWith('/sign-in/ldap', {
      method: 'POST',
      body: { username: 'CORP\\alice', password: 'p@ss word' },
      throw: true,
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['LDAP_UNAVAILABLE', 503, 'en-US', enUS.errors.LDAP_UNAVAILABLE],
    [
      'LDAP_USER_NOT_PROVISIONED',
      403,
      'zh-CN',
      zhCN.errors.LDAP_USER_NOT_PROVISIONED,
    ],
    [
      'INVALID_USERNAME_OR_PASSWORD',
      401,
      'en-US',
      'Incorrect username or password.',
    ],
    [
      'ACCOUNT_DISABLED',
      403,
      'en-US',
      'This account is disabled. Contact your administrator.',
    ],
    [
      undefined,
      429,
      'en-US',
      'Too many attempts. Please wait a moment and try again.',
    ],
  ])(
    'shows %s (%i) in the person’s language without refreshing',
    async (code, status, locale, message) => {
      const probe = setup(
        () =>
          Promise.reject(
            Object.assign(new Error('failed'), {
              status,
              error: code ? { code, message: 'English server text' } : {},
            }),
          ),
        locale,
      );
      await probe.render();
      const calls = probe.getSession.mock.calls.length;
      await userEvent.type(screen.getByLabelText('User name'), 'alice');
      await userEvent.type(screen.getByLabelText('Password'), 'wrong');
      await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.queryByText('English server text')).not.toBeInTheDocument();
      expect(probe.getSession.mock.calls.length).toBe(calls);
    },
  );
});

describe('whether the sign-in page offers the method', () => {
  async function method(
    values: Record<string, unknown>,
    locale = 'en-US',
  ): Promise<ReturnType<typeof useLdapSignInMethod>> {
    const seen: ReturnType<typeof useLdapSignInMethod>[] = [];
    function Capture(): null {
      seen.push(useLdapSignInMethod());
      return null;
    }
    const app = {
      config: {
        public: {
          has: (path: string) => path in values,
          get: (path: string) => values[path],
        },
      },
    } as unknown as ClientApplication;
    render(
      <I18nProvider
        runtime={await createTestI18nRuntime({
          locale,
          namespaces: { [AUTH_LDAP_NAMESPACE]: enUS },
        })}
      >
        <ClientApplicationContext.Provider value={app}>
          <Capture />
        </ClientApplicationContext.Provider>
      </I18nProvider>,
    );
    return seen[seen.length - 1]!;
  }

  it.each([
    [
      {},
      {
        available: false,
        label: 'LDAP',
        usernameLabel: 'Directory user name',
        usernamePlaceholder: 'name, name@domain or DOMAIN\\name',
      },
    ],
    [
      { 'ldap.enabled': false },
      {
        available: false,
        label: 'LDAP',
        usernameLabel: 'Directory user name',
        usernamePlaceholder: 'name, name@domain or DOMAIN\\name',
      },
    ],
    [
      { 'ldap.enabled': true },
      {
        available: true,
        label: 'LDAP',
        usernameLabel: 'Directory user name',
        usernamePlaceholder: 'name, name@domain or DOMAIN\\name',
      },
    ],
    [
      { 'ldap.enabled': true, 'ldap.label': 'Company account' },
      {
        available: true,
        label: 'Company account',
        usernameLabel: 'Directory user name',
        usernamePlaceholder: 'name, name@domain or DOMAIN\\name',
      },
    ],
    // The examples follow the directory: OpenLDAP's default filter finds the uid, without a domain.
    [
      { 'ldap.enabled': true, 'ldap.directoryType': 'openldap' },
      {
        available: true,
        label: 'LDAP',
        usernameLabel: 'Directory user name',
        usernamePlaceholder: 'user ID (uid)',
      },
    ],
  ])('reads %j as %j', async (values, expected) => {
    expect(await method(values)).toEqual(expected);
  });
});

describe('the name of the method', () => {
  async function labelOf(
    configured: { label?: string; labels?: Record<string, string> },
    locale: string,
  ): Promise<string> {
    const seen: string[] = [];
    function Capture(): null {
      seen.push(useLdapSignInMethod().label);
      return null;
    }
    const values: Record<string, unknown> = {
      'ldap.enabled': true,
      ...(configured.label === undefined
        ? {}
        : { 'ldap.label': configured.label }),
      ...(configured.labels === undefined
        ? {}
        : { 'ldap.labels': configured.labels }),
    };
    const app = {
      config: {
        public: {
          has: (path: string) => path in values,
          get: (path: string) => values[path],
        },
      },
    } as unknown as ClientApplication;
    render(
      <I18nProvider
        runtime={await createTestI18nRuntime({
          locale,
          namespaces: { [AUTH_LDAP_NAMESPACE]: enUS },
        })}
      >
        <ClientApplicationContext.Provider value={app}>
          <Capture />
        </ClientApplicationContext.Provider>
      </I18nProvider>,
    );
    return seen[seen.length - 1]!;
  }
  const labels = { 'zh-CN': 'Contoso AD 登录', 'en-US': 'Contoso AD' };

  it.each([
    ['one name for everybody', { label: 'Contoso AD' }, 'zh-CN', 'Contoso AD'],
    ['the viewer’s locale', { labels }, 'zh-CN', 'Contoso AD 登录'],
    [
      'label before en-US for a locale labels lacks',
      { label: 'OpenLDAP', labels },
      'ja-JP',
      'OpenLDAP',
    ],
    ['en-US for a locale labels lacks', { labels }, 'ja-JP', 'Contoso AD'],
    [
      'the default rather than another language, whatever the order',
      { labels: { 'fr-FR': 'Annuaire Contoso', 'zh-CN': 'Contoso 目录' } },
      'en-US',
      'LDAP',
    ],
    [
      'the same language in another region',
      { labels: { 'pt-BR': 'Contoso' } },
      'pt-PT',
      'Contoso',
    ],
    [
      'not across Chinese scripts',
      { labels: { 'zh-CN': 'Contoso 目录' } },
      'zh-TW',
      'LDAP',
    ],
    [
      'past a blank label',
      { label: '   ', labels: { 'en-US': 'Contoso AD' } },
      'ja-JP',
      'Contoso AD',
    ],
    ['the translated default without any', {}, 'en-US', 'LDAP'],
  ])('resolves %s', async (_case, configured, locale, expected) => {
    expect(await labelOf(configured, locale)).toBe(expected);
  });
});
