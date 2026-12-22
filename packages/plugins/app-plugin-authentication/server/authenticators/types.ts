import type { AppIdentityConfig } from '@nocobase/app-server/config';
import type { BetterAuthOptions, BetterAuthPlugin } from 'better-auth';
import type { GenericOAuthConfig } from 'better-auth/plugins';

import type { SignInMethodText } from '../../shared/settings.js';

/** One entry of `auth.authenticators`, as the configuration holds it: plain data, no functions. */
export interface AuthenticatorEntry {
  readonly type: string;
  /** Every authenticator is on unless this is `false`. */
  readonly enabled?: boolean;
  readonly [key: string]: unknown;
}

/** What a type's `build()` may write to. Never pass it a secret. */
export interface AuthenticatorLogger {
  info(details: object, message: string): void;
  warn(details: object, message: string): void;
  error(details: object, message: string): void;
}

export interface AuthenticatorBuildContext {
  /** The entry's name; an OAuth, OIDC or instant-messaging authenticator uses it as Better Auth's `providerId`. */
  readonly name: string;
  readonly app: Pick<
    AppIdentityConfig,
    'name' | 'publicOrigin' | 'publicBasePath'
  >;
  /** Better Auth's shared secondary storage. Absent while the application's cache is not shared between instances. */
  readonly secondaryStorage?: BetterAuthOptions['secondaryStorage'];
  readonly logger?: AuthenticatorLogger;
}

/** What a sign-in page may show about an authenticator to someone who has not signed in. Never holds a secret. */
export interface AuthenticatorPublicSignInInfo {
  /** The entry point the sign-in page draws; `button` unless set. */
  readonly kind?: 'button' | 'form';
  readonly label?: SignInMethodText;
  /** Public values the client needs, such as an application id. */
  readonly options?: Readonly<Record<string, unknown>>;
}

export interface AuthenticatorBuildResult {
  /** Better Auth plugins, such as `username()` or `deviceAuthorization()`. */
  readonly plugins?: readonly BetterAuthPlugin[];
  /** One provider of the application's single `genericOAuth()` plugin. */
  readonly oauth?: GenericOAuthConfig;
  /** One of Better Auth's built-in social providers, under `socialProviders[id]`. */
  readonly social?: {
    readonly id: string;
    readonly options: Readonly<Record<string, unknown>>;
  };
  readonly publicSignIn?: AuthenticatorPublicSignInInfo;
}

/** A field of the settings form of an authenticator type. */
export interface AuthenticatorSettingField {
  /** The field's path inside the entry, such as `clientId`. */
  readonly path: string;
  readonly type: 'string' | 'number' | 'boolean' | 'array';
  readonly label: SignInMethodText;
  readonly description?: SignInMethodText;
  readonly required?: boolean;
  readonly secret?: boolean;
  readonly options?: readonly string[];
}

/** A value the administrator registers with the identity provider, such as the callback URL. */
export interface AuthenticatorCallbackHint {
  readonly label: SignInMethodText;
  readonly value: string;
}

export interface AuthenticatorTestResult {
  readonly ok: boolean;
  readonly message?: string;
}

/** How an entry of `auth.authenticators` with a given `type` becomes Better Auth options. */
export interface AuthenticatorType<
  T extends AuthenticatorEntry = AuthenticatorEntry,
> {
  readonly type: string;
  /**
   * Whether several enabled entries may have this type. Off by default: a second enabled entry is refused. Declare the
   * same value, and the same `validateAll`, in `defineAuthenticatorVariant()` so that `config check` reports it too.
   */
  readonly multiple?: boolean;
  /** Turns one entry into Better Auth options. Throw to refuse the entry; only that entry is then left out. */
  build(entry: T, context: AuthenticatorBuildContext): AuthenticatorBuildResult;
  /** Checks the enabled entries of this type together; returns why they conflict, or `null`. */
  validateAll?(entries: ReadonlyMap<string, T>): string | null;

  /** The type's name in the settings. */
  readonly label?: SignInMethodText;
  /** The settings form's fields. */
  readonly fields?: readonly AuthenticatorSettingField[];
  /** Fields that decide which external account a person is; changing one can orphan linked accounts. */
  readonly identityFields?: readonly string[];
  /** Values to register with the identity provider. */
  callbackHints?(
    entry: T,
    context: AuthenticatorBuildContext,
  ): readonly AuthenticatorCallbackHint[];
  /** Tries the connection an entry describes. */
  test?(
    entry: T,
    context: AuthenticatorBuildContext,
  ): Promise<AuthenticatorTestResult>;
}

/** The registry behind `authenticatorTypesToken`: plugins add their authenticator types to it at boot. */
export interface AuthenticatorTypeRegistry {
  /** Adds a type and returns a function that removes it. A second type of the same name is refused. */
  register<T extends AuthenticatorEntry = AuthenticatorEntry>(
    definition: AuthenticatorType<T>,
  ): () => void;
  get(type: string): AuthenticatorType | undefined;
  list(): readonly AuthenticatorType[];
}
