import type { BetterAuthClientPlugin, User } from 'better-auth';
import type { ComponentType } from 'react';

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

/** An authenticator as the sign-in page and the account pages know it. Never holds a secret. */
export interface AuthenticatorReference {
  /** The entry's name in `auth.authenticators`. */
  readonly name: string;
  readonly type: string;
  readonly label?: SignInMethodText;
  readonly options?: Readonly<Record<string, unknown>>;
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
  /** Whether the page runs inside that app. Runs on every sign-in page, so it must stay cheap. */
  readonly match: () => boolean;
  readonly signIn: (context: AuthenticatorButtonContext) => Promise<void>;
}

export interface AccountSecurityPanelProps {
  readonly authenticator: AuthenticatorReference;
  readonly client: AuthClient;
  readonly user: User;
}

export interface AuthenticatorSettingsFormProps {
  readonly name: string;
  readonly value: Readonly<Record<string, unknown>>;
  readonly disabled?: boolean;
  readonly onChange: (value: Readonly<Record<string, unknown>>) => void;
}

/** What an authenticator type adds to the browser. */
export interface ClientAuthenticatorType<
  T extends ClientAuthenticatorEntry = ClientAuthenticatorEntry,
> {
  /** The same `type` the server registers. */
  readonly type: string;
  readonly title?: SignInMethodText;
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
  /** Replaces the type's generated settings form. */
  readonly settingsForm?: LazyComponentLoader<AuthenticatorSettingsFormProps>;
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
