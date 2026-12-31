export { default } from './plugin.js';
export * from './auth.js';
export type {
  AuthAccountKey,
  AuthAccountRecord,
  AuthTransaction,
  AuthUserChanges,
  AuthUserRecord,
  NewAuthUser,
} from './auth-transaction.js';
export * from './auth-storage.js';
export {
  AUTH_PUBLIC_PATHS,
  BETTER_AUTH_SECRETS_PURPOSE,
  defineAuthConfig,
  resolveAuthSecret,
  resolveAuthSecrets,
  validateAuthConfig,
  type AuthSecretsSource,
  type ResolvedAuthSecrets,
} from './config.js';
export * from './better-auth/database-adapter.js';
export {
  AuthenticationProvider,
  createCookiePrefix,
  resolvePublicPath,
  toPublicRequest,
  type AuthenticationProviderConfig,
} from './providers/authentication.js';
export * from './tokens.js';
export type * from './authenticators/types.js';
export {
  defineAuthenticatorVariant,
  type AuthenticatorVariantDefinition,
} from './authenticators/conflicts.js';
export { isPlaceholderEmail } from './placeholder-email.js';
export * from './user-administration.js';
export type {
  DirectoryPerson,
  PersonName,
  PersonFilter,
  PersonPage,
  ListPeopleInput,
} from './person-directory.js';

export type { AuthConfig, AuthEmailConfig } from './config.js';
export type { PasswordResetDiagnosis } from './password-reset.js';
export * from './sign-in-methods.js';
export type {
  AuthenticationProviderSummary,
  AuthenticationSettings,
  AuthenticationSettingsIssue,
  AuthenticationSignInMethod,
  ConfigOrigin,
  ConfigSource,
  PasswordResetSenderDescription,
  SettingValue,
  SignInEntryLabel,
  SignInMethodText,
} from '../shared/settings.js';
export {
  authenticationSettingsServiceToken,
  type AuthenticationSettingsService,
} from './settings-service.js';
export { matchingEmailChannel, sendTemplateMail } from './template-mail.js';
