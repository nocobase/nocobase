import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type {
  AuthenticatorPlaceholderRegistry,
  ClientAuthenticatorTypeRegistry,
} from './authenticators.js';

export const authenticationClientToken: ServiceToken<unknown> =
  createServiceToken<unknown>('@nocobase/authentication/client');

/** What the application tells the authentication plugin's pages about itself, from `authentication({ ... })`. */
export interface AuthenticationClientSettings {
  /**
   * The providers the application's sign-in page shows a button for, by provider id; `undefined` when the application
   * declares none, which leaves it to the hooks that show every authenticator in use.
   */
  readonly signInButtons?: readonly string[];
  /**
   * The sign-in methods other plugins add whose entry the application's sign-in page renders, by method id, such as
   * `ldap`; `undefined` when the application declares none.
   */
  readonly signInMethods?: readonly string[];
}

export const authenticationClientSettingsToken: ServiceToken<AuthenticationClientSettings> =
  createServiceToken<AuthenticationClientSettings>(
    '@nocobase/authentication/client-settings',
  );

/**
 * What each authenticator type adds to the browser. A plugin registers its type at boot with
 * `container.resolve(clientAuthenticatorTypesToken).register({...})`. The application's Better Auth client is created
 * after every plugin has booted, so the order of `client/plugins.ts` does not matter.
 */
export const clientAuthenticatorTypesToken: ServiceToken<ClientAuthenticatorTypeRegistry> =
  createServiceToken<ClientAuthenticatorTypeRegistry>(
    '@nocobase/authentication/client/authenticator-types',
  );

/**
 * Authenticator types the application could offer once somebody activates them, such as those of a plugin that is
 * installed but not registered. Empty unless the application or a plugin registers one at boot with
 * `container.resolve(authenticatorPlaceholdersToken).register({...})`.
 */
export const authenticatorPlaceholdersToken: ServiceToken<AuthenticatorPlaceholderRegistry> =
  createServiceToken<AuthenticatorPlaceholderRegistry>(
    '@nocobase/authentication/client/authenticator-placeholders',
  );

/** A permission the signed-in person may hold, in the shape client routes declare in `authz`. */
export interface AuthenticationPermissionRequirement {
  readonly resource: { readonly type: string; readonly id: string };
  readonly action: string;
}

/** Whether the signed-in person holds a permission. */
export type AuthenticationPermissionCheck = (
  requirement: AuthenticationPermissionRequirement,
) => Promise<boolean>;

/**
 * How this plugin's pages ask whether the signed-in person holds a permission, such as reading users before linking to
 * User management. The authorization plugin binds it, since this plugin cannot depend on that one; without a binding
 * the pages treat every permission as missing and leave out what depends on one.
 */
export const authenticationPermissionCheckToken: ServiceToken<AuthenticationPermissionCheck> =
  createServiceToken<AuthenticationPermissionCheck>(
    '@nocobase/authentication/client-permission-check',
  );
