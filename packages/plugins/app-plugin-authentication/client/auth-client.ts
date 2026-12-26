import { createAuthClient } from 'better-auth/client';
import type {
  twoFactorClient,
  usernameClient,
} from 'better-auth/client/plugins';

import type { ClientAuthenticatorEntry } from './authenticators.js';

export { createAuthClient };
export type AuthConfig = import('better-auth').BetterAuthClientOptions & {
  /**
   * Browser-side options of the authenticator types plugins register, or `enabled: false` to leave one out. Usually
   * empty: the server's `auth.authenticators` decides what people can sign in with. Never passed to Better Auth.
   */
  readonly authenticators?: Readonly<Record<string, ClientAuthenticatorEntry>>;
};

/**
 * The Better Auth client plugins an application registers, by plugin id.
 *
 * The client is created here, from the application's config, so its type
 * cannot be inferred from the plugins the application actually passes. A
 * plugin package that adds a Better Auth client plugin augments this
 * interface instead, and `AuthClient` picks it up:
 *
 * ```ts
 * declare module '@nocobase/app-plugin-authentication/client' {
 *   interface AuthClientPluginRegistry {
 *     'api-key': ReturnType<typeof apiKeyClient>;
 *   }
 * }
 * ```
 */
export interface AuthClientPluginRegistry {
  username: ReturnType<typeof usernameClient<{ displayUsername: false }>>;
  'two-factor': ReturnType<typeof twoFactorClient>;
}

export type AuthClient = ReturnType<
  typeof createAuthClient<{
    plugins: AuthClientPluginRegistry[keyof AuthClientPluginRegistry][];
  }>
>;
