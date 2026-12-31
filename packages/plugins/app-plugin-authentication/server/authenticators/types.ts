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
  /** What the sign-in page draws: a button, or a form of its own; `button` unless set. */
  readonly mode?: 'button' | 'form';
  /** The entry's name on the sign-in page, as text or a key of a server locale; the type's `label` unless set. */
  readonly label?: SignInMethodText | string;
  /** The provider a sign-in or a link names, when it is not the entry's name, such as `github`. */
  readonly provider?: string;
  /**
   * Whether the entry alone lets people into the application; yes unless `false`. Set `false` for one that only helps
   * somebody who already has another way in, such as a passkey they registered while signed in: the last method that
   * counts cannot be turned off.
   */
  readonly countsAsFallbackSignIn?: boolean;
  /** Public values for signing in without a click inside the provider's own app, such as its application id. */
  readonly inApp?: Readonly<Record<string, unknown>> & {
    readonly enabled: boolean;
  };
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
  /** The values to choose from; a value without a label is shown as it is. */
  readonly options?: readonly (
    | string
    | { readonly value: string; readonly label: SignInMethodText | string }
  )[];
  /**
   * What the empty field shows, or a function that takes it from the application, for a value the type derives while the
   * setting is empty. Return `undefined` when it cannot be known. It is never saved.
   */
  readonly placeholder?:
    string | ((app: AuthenticatorBuildContext['app']) => string | undefined);
  /** Shown below the other fields, under a collapsed "Advanced settings"; for what most providers do not need. */
  readonly advanced?: boolean;
  /**
   * Why a value somebody typed cannot be used, or `null`; `{{label}}` in the text stands for the field's label. Checked
   * before a change is saved and before a test, so the answer is in their language. `build()` must still refuse a value
   * it cannot use, because the deployment's own entries are not checked here.
   */
  readonly validate?: (value: unknown) => SignInMethodText | null;
}

/** A value the administrator registers with the identity provider, such as the callback URL. */
export interface AuthenticatorCallbackHint {
  readonly label: SignInMethodText;
  readonly value: string;
}

export interface AuthenticatorTestResult {
  readonly ok: boolean;
  /** What failed, as a stable code such as `UNREACHABLE`. */
  readonly code?: string;
  readonly message?: SignInMethodText | string;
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
  /** The provider id the accounts of an entry are linked under, when it is not the entry's name. */
  providerId?(entry: T, name: string): string | undefined;
  /** Values to register with the identity provider. */
  callbackHints?(
    entry: T,
    context: AuthenticatorBuildContext,
  ): readonly AuthenticatorCallbackHint[];
  /** Tries the connection an entry describes. */
  test?(
    entry: T,
    context: AuthenticatorBuildContext & {
      readonly restrictDiscovery?: boolean;
    },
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
