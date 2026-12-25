import { useClientApplication } from '@nocobase/app-client';

import { usePasswordResetCapability } from './password-reset-capability.js';

declare module '@nocobase/app-client' {
  /** The `auth` fields `defineAuthConfig` publishes; keep in step with `AUTH_PUBLIC_PATHS` on the server. */
  interface PublicAppConfig {
    auth: {
      emailAndPassword?: { enabled?: boolean; disableSignUp?: boolean };
    };
  }
}

/**
 * Whether the server accepts password sign-in, by email address or username; a sign-in page leaves its password form out
 * otherwise. Until the server has answered, the `auth` fields published when the page loaded tell, where a missing one
 * reads as Better Auth's default, which allows it. An administrator may have turned it on or off since.
 */
export function usePasswordSignInAvailable(): boolean {
  const now = usePasswordResetCapability().data?.passwordSignInAvailable;
  const config = useClientApplication().config.public;
  // `has` first, so an application that does not publish the field does not warn on every render.
  return (
    now ??
    (!config.has('auth.emailAndPassword.enabled') ||
      config.get('auth.emailAndPassword.enabled') !== false)
  );
}

/**
 * Whether the server accepts password sign-up, from the `auth` fields it publishes.
 *
 * Both have to allow it: password authentication enabled and sign-up not disabled. A field the server does not publish
 * reads as Better Auth's default, which allows sign-up, so an application that has not declared its `auth` section
 * with `defineAuthConfig` keeps showing registration.
 */
export function useSignUpAvailable(): boolean {
  const enabled = usePasswordSignInAvailable();
  const config = useClientApplication().config.public;
  const disableSignUp = config.has('auth.emailAndPassword.disableSignUp')
    ? config.get('auth.emailAndPassword.disableSignUp')
    : undefined;
  return enabled && disableSignUp !== true;
}
