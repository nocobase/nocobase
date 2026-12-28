import type { BetterAuthClientPlugin } from 'better-auth';
import type { ComponentType } from 'react';

import type {
  ActiveAuthenticatorView,
  AuthenticatorFieldView,
  AuthenticatorTypeView,
  AuthenticatorView,
  SignInEntryView,
} from '../shared/authenticators.js';
import type { SignInMethodText } from '../shared/settings.js';
import type { AuthClient } from './auth-client.js';

/** One entry of `authenticators` in `client/config/auth.ts`: browser-side options of an authenticator type. */
export interface ClientAuthenticatorEntry {
  readonly type: string;
  /** `false` leaves the type's client plugin out of the browser. */
  readonly enabled?: boolean;
  readonly [key: string]: unknown;
}

/** Loads a component only when it is shown, such as `() => import('./components/sign-in-form.js')`. */
export type LazyComponentLoader<P = object> = () => Promise<{
  readonly default: ComponentType<P>;
}>;

/**
 * An authenticator as the sign-in page knows it, from `GET /api/authentication/signIn`: its name in
 * `auth.authenticators`, its type and its label in the person's language. Never holds a secret.
 */
export type AuthenticatorReference = SignInEntryView;

/** One of the person's accounts, as Better Auth's `listAccounts` returns it. */
export interface AuthenticatorAccount {
  readonly id: string;
  readonly providerId: string;
  readonly accountId: string;
}

export interface AuthenticatorSignInFormProps {
  readonly authenticator: AuthenticatorReference;
  /** Call once the person is signed in. */
  readonly onSuccess: () => void;
}

export interface AuthenticatorButtonContext {
  readonly authenticator: AuthenticatorReference;
  readonly client: AuthClient;
  /** Call once the person is signed in. */
  readonly onSuccess: () => void;
}

/** Signs a person in without a click inside the identity provider's own app. */
export interface AuthenticatorInAppAdapter {
  /**
   * Whether the page runs inside that app. Asked on the sign-in page, and only while the server has `inApp.enabled` for
   * the authenticator; it must stay cheap.
   */
  readonly match: () => boolean;
  readonly signIn: (context: AuthenticatorButtonContext) => Promise<void>;
}

export interface AccountSecurityPanelProps {
  readonly authenticator: ActiveAuthenticatorView;
  readonly client: AuthClient;
  /** The signed-in person, with the fields the application's Better Auth plugins add. */
  readonly user: AuthenticatedUser;
  /** The person's accounts; `undefined` until they are read. */
  readonly accounts?: readonly AuthenticatorAccount[];
}

export type AuthenticatedUser = AuthClient['$Infer']['Session']['user'];

export interface AuthenticatorSettingsFormProps {
  /** The authenticator's name; empty while a new one has none yet. */
  readonly name: string;
  /** The settings without `type` and `enabled`. A secret is empty; leaving it empty keeps the saved one. */
  readonly value: Readonly<Record<string, unknown>>;
  readonly disabled?: boolean;
  readonly onChange: (value: Readonly<Record<string, unknown>>) => void;
  /** Whether an authenticator is being added rather than changed. */
  readonly isCreate?: boolean;
  /** Whether the reader may only look; `disabled` is also `true` while a save runs. */
  readonly readOnly?: boolean;
  /** The authenticator as saved; absent while one is added. */
  readonly authenticator?: AuthenticatorView;
  /** The type as the server describes it. */
  readonly typeMeta?: AuthenticatorTypeView;
  /** The type's fields as the server describes them, with their labels in the reader's language. */
  readonly fields?: readonly AuthenticatorFieldView[];
  /** Whether each secret is saved, by field path; never its value. */
  readonly secrets?: Readonly<Record<string, boolean>>;
  /** What is wrong with a field, by field path, once saving or testing was tried. */
  readonly problems?: Readonly<Record<string, string>>;
  /**
   * The address to register with the identity provider. While an authenticator is added it is Better Auth's callback for
   * the name as it is typed, absent while the name cannot be used. The page shows it only for `oidc` and `social`, so a
   * form of another type shows it itself when its provider needs one. While one is changed it is the first of the type's
   * `callbackHints`, which the page already shows above the form: do not show it again.
   */
  readonly callbackUrl?: string;
  /** Better Auth's public address, such as `https://app.example.com/api/auth`. */
  readonly authBase?: string;
}

/** What an authenticator type adds to the browser. */
export interface ClientAuthenticatorType<
  T extends ClientAuthenticatorEntry = ClientAuthenticatorEntry,
> {
  /** The same `type` the server registers. */
  readonly type: string;
  readonly title?: SignInMethodText;
  /**
   * What the type does, below its name in the settings; `{{link}}` in the text becomes a link to Account and security,
   * where each person manages their part of it. The type's name unless set.
   */
  readonly description?: SignInMethodText;
  /**
   * The whole text of the type's button on the sign-in page, such as "Sign in with a passkey", for a type whose name does
   * not read well in the page's own "Continue with …".
   */
  readonly signInText?: SignInMethodText;
  /** A small inline SVG, drawn at once so that the sign-in button does not flicker. */
  readonly icon?: ComponentType<{ readonly className?: string }>;
  /**
   * The Better Auth client plugins the type needs, added to the application's client. `entry` is the type's entry in
   * `client/config/auth.ts`, when there is one. Leave it out for a type that needs none.
   */
  readonly clientPlugin?: (
    entry?: T,
  ) => BetterAuthClientPlugin | readonly BetterAuthClientPlugin[] | null;
  /** The type's form on the sign-in page. */
  readonly signInForm?: LazyComponentLoader<AuthenticatorSignInFormProps>;
  /** What the type's button on the sign-in page does; `signIn.social` unless set. */
  readonly onSignInClick?: (
    context: AuthenticatorButtonContext,
  ) => Promise<void> | void;
  readonly inApp?: AuthenticatorInAppAdapter;
  /** The type's section on the person's Account and security page. */
  readonly accountSecurityPanel?: LazyComponentLoader<AccountSecurityPanelProps>;
  /**
   * What empty fields of the generated settings form show, by path, for a value that follows from the other settings as
   * they are typed. It replaces what the server gives for the field; an empty text shows nothing. It is never saved.
   */
  readonly settingPlaceholders?: (
    values: Readonly<Record<string, unknown>>,
  ) => Readonly<Record<string, string>>;
  /** Replaces the type's generated settings form. */
  readonly settingsForm?: LazyComponentLoader<AuthenticatorSettingsFormProps>;
}

/**
 * Why something an authenticator type does in the browser failed, in the type's own words. Thrown from `onSignInClick`
 * or `inApp.signIn`, the sign-in page shows it; `useAuthenticationErrorResolver()` resolves it like any other error.
 */
export class AuthenticatorError extends Error {
  public override readonly name: string = 'AuthenticatorError';

  public constructor(
    public readonly text: SignInMethodText,
    public readonly code?: string,
  ) {
    super(text.defaultValue);
  }
}

/** An authenticator type the application could offer once somebody activates it. */
export type AuthenticatorPlaceholder = {
  /** The `type` the server registers once it is active, from when on the placeholder is no longer shown. */
  readonly type: string;
  /** The type's name; as text, or a key of a client locale. */
  readonly title: SignInMethodText | string;
  readonly icon?: ComponentType<{ readonly className?: string }>;
} & (
  | {
      /** One line to give a development agent, which activates the type; shown with a button that copies it. */
      readonly activationPrompt: SignInMethodText | string;
      readonly activation?: undefined;
    }
  | {
      /** What to show instead of the line, loaded when somebody chooses the type. */
      readonly activation: LazyComponentLoader<AuthenticatorActivationProps>;
      readonly activationPrompt?: undefined;
    }
);

export interface AuthenticatorActivationProps {
  readonly type: string;
}

/** The registry behind `authenticatorPlaceholdersToken`. */
export interface AuthenticatorPlaceholderRegistry {
  /** Adds a placeholder and returns a function that removes it. A second one for the same type is refused. */
  register(placeholder: AuthenticatorPlaceholder): () => void;
  list(): readonly AuthenticatorPlaceholder[];
}

export function createAuthenticatorPlaceholderRegistry(): AuthenticatorPlaceholderRegistry {
  const placeholders = new Map<string, AuthenticatorPlaceholder>();
  return {
    register(placeholder) {
      const { type } = placeholder;
      if (placeholders.has(type))
        throw new Error(
          `A placeholder for the authenticator type "${type}" is already registered.`,
        );
      placeholders.set(type, placeholder);
      return () => {
        if (placeholders.get(type) === placeholder) placeholders.delete(type);
      };
    },
    list: () => [...placeholders.values()],
  };
}

/** The registry behind `clientAuthenticatorTypesToken`: plugins add their authenticator types to it at boot. */
export interface ClientAuthenticatorTypeRegistry {
  /** Adds a type and returns a function that removes it. A second type of the same name is refused. */
  register<T extends ClientAuthenticatorEntry = ClientAuthenticatorEntry>(
    definition: ClientAuthenticatorType<T>,
  ): () => void;
  get(type: string): ClientAuthenticatorType | undefined;
  list(): readonly ClientAuthenticatorType[];
}

export function createClientAuthenticatorTypeRegistry(): ClientAuthenticatorTypeRegistry {
  const types = new Map<string, ClientAuthenticatorType>();
  return {
    register<T extends ClientAuthenticatorEntry>(
      definition: ClientAuthenticatorType<T>,
    ) {
      const { type } = definition;
      if (types.has(type))
        throw new Error(`Authenticator type "${type}" is already registered.`);
      const registered = definition as unknown as ClientAuthenticatorType;
      types.set(type, registered);
      return () => {
        if (types.get(type) === registered) types.delete(type);
      };
    },
    get: (type) => types.get(type),
    list: () => [...types.values()],
  };
}

/**
 * The plugins of the application's Better Auth client: those `client/config/auth.ts` lists itself, then those of every
 * registered authenticator type whose id it does not list. A type is left out only when `authenticators` there turns it
 * off, not when the server has it off: an administrator can turn it on without a new build of the browser code.
 */
export function clientAuthenticatorPlugins(
  registry: Pick<ClientAuthenticatorTypeRegistry, 'list'>,
  explicit: readonly BetterAuthClientPlugin[] = [],
  authenticators: Readonly<Record<string, ClientAuthenticatorEntry>> = {},
): BetterAuthClientPlugin[] {
  const plugins = [...explicit];
  const ids = new Set(plugins.map(({ id }) => id));
  for (const { type, clientPlugin } of registry.list()) {
    if (!clientPlugin) continue;
    const entries = Object.values(authenticators).filter(
      (entry) => entry.type === type,
    );
    const entry = entries.find(({ enabled }) => enabled !== false);
    if (entries.length && !entry) continue;
    for (const plugin of [clientPlugin(entry) ?? []].flat()) {
      if (ids.has(plugin.id)) continue;
      ids.add(plugin.id);
      plugins.push(plugin);
    }
  }
  return plugins;
}
