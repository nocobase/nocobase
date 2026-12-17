import { renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MethodsTab } from '../../pages/authentication-settings-page-content.js';
import authentication from '../../plugin.js';
import type {
  AuthenticationSettings,
  AuthenticationSignInMethod,
} from '../../settings/data.js';

// What the sign-in page shows, from the application's own `authentication({ signInMethods })` registration through
// the plugin's client service to the panel: no stand-in for the declaration.
const ldap: AuthenticationSignInMethod = {
  id: 'ldap',
  title: {
    key: 'method.title',
    ns: '@nocobase/app-plugin-auth-ldap',
    defaultValue: 'LDAP / Active Directory',
  },
  status: 'enabled',
  signInEntry: true,
  entryTitle: {
    key: 'login.label',
    ns: '@nocobase/app-plugin-auth-ldap',
    defaultValue: 'LDAP',
  },
  entryLabel: { label: 'Contoso AD' },
  providers: [],
};
const settings = {
  methods: [ldap],
  signInPage: { password: true, signUp: false, forgotPassword: false },
} as unknown as AuthenticationSettings;

describe('the sign-in methods an application declares', () => {
  // The plugin's own Better Auth client asks for the session through the global fetch: nobody is signed in.
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(null))),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['without a declaration', undefined, 'sign-in-page-shown', 'Contoso AD'],
    [
      'declaring it',
      { signInMethods: ['ldap'] },
      'sign-in-page-shown',
      'Contoso AD',
    ],
    [
      'declaring none',
      { signInMethods: [] },
      'sign-in-page-hidden',
      'Contoso AD · enabled, but your sign-in page doesn’t show it · signInMethods: ldap',
    ],
  ])('reports the LDAP tab %s', async (_case, options, group, expected) => {
    await renderWithApp(<MethodsTab settings={settings} />, {
      plugins: [authentication(options)],
      // The method's own texts, which its plugin's locales would carry.
      namespaces: {
        '@nocobase/app-plugin-auth-ldap': {
          method: { title: 'LDAP / Active Directory' },
          login: { label: 'LDAP' },
        },
      },
    });
    const entries = await screen.findByTestId(group);
    expect(
      [...entries.querySelectorAll('[data-testid="sign-in-page-entry"]')].map(
        (entry) => entry.textContent,
      ),
    ).toContain(expected);
  });
});
