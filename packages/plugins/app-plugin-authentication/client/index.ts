export * from './auth-client.js';
export {
  authenticationClientToken,
  authenticationPermissionCheckToken,
  authenticatorPlaceholdersToken,
  clientAuthenticatorTypesToken,
  type AuthenticationPermissionCheck,
  type AuthenticationPermissionRequirement,
} from './tokens.js';
export type * from './authenticators.js';
export { AuthenticatorError } from './authenticators.js';
export { PasskeyIcon } from './provider-icons.js';
export { passkeyPlaceholder } from './authenticator-placeholders.js';
export * from './types.js';
export * from './actions/index.js';
export {
  useAuthenticatorSignInButtons,
  useAuthenticatorSignInMethods,
  type AuthenticatorSignInButton,
  type AuthenticatorSignInMethod,
} from './authenticator-sign-in.js';
export { AuthenticatorSecurityPanels } from './authenticator-security-panels.js';
export type {
  ActiveAuthenticatorView,
  AuthenticatorFieldView,
  AuthenticatorTypeView,
  AuthenticatorView,
  SignInEntryView,
} from '../shared/authenticators.js';
export { usePasswordSignInAvailable, useSignUpAvailable } from './sign-up.js';
export {
  useTwoFactorChallenge,
  type TwoFactorChallenge,
} from './two-factor-challenge.js';
export { usePasswordResetCapability } from './password-reset-capability.js';

export {
  ACCOUNT_SECURITY_ROUTE_ID,
  AUTHENTICATION_SETTINGS_ROUTE_ID,
} from './routes.js';
export type { AuthenticationClientOptions } from './plugin.js';

// The registration factory an application lists in its client/plugins.ts.
export { default } from './plugin.js';

export {
  AuthenticationProvider,
  useAuthentication,
  useAuthenticationClient,
  useSessionIdentity,
  type AuthenticationContextValue,
} from './auth-provider.js';

export {
  AuthenticationGuard,
  GuestAuthentication,
  RequiredAuthentication,
} from './auth-provider.js';

/** Loads the authentication settings and provider directory for application-owned pages. */
export {
  useAuthenticationSettings,
  useAuthenticationProviders,
} from './settings/data.js';
