import type { SignInEntryLabel, SignInMethodText } from '../shared/settings.js';

/** What a sign-in method reports about itself, read each time the settings page asks. */
export interface SignInMethodState {
  readonly status: 'enabled' | 'notConfigured';
  /** The configuration path that turns it on, such as `auth.plugins`; the page shows where its value comes from. */
  readonly configPath?: string;
  /**
   * The name the application configured for the method's entry on the sign-in page, such as LDAP's `ldap.label`; the
   * settings page lists the entry under it instead of the method's title.
   */
  readonly entryLabel?: SignInEntryLabel;
}

/**
 * A way to sign in or to call the API that another plugin adds to the Authentication settings page.
 * Its `describe()` must return no secret: it only says whether the method is on and where that comes from.
 */
export interface SignInMethodDefinition {
  /** Unique across the application, such as `api-key`. */
  readonly id: string;
  readonly title: SignInMethodText;
  readonly description?: SignInMethodText;
  /** The configuration that turns it on, as code or a configuration path, such as `auth.authenticators.api-key`. */
  readonly config?: string;
  /**
   * The type of the authenticator that turns the method on, such as `api-key`, when it allows one entry. The settings
   * page then edits that entry from the method's row, and tells an entry that is off or left out from none.
   */
  readonly authenticatorType?: string;
  /**
   * Whether the method has an entry on the sign-in page, such as a tab or a button. The application's sign-in page
   * renders it, and declares so with `authentication({ signInMethods: [id] })` on the client; the settings page then
   * lists it as shown, and as enabled but not shown while the application declares other methods only.
   */
  readonly signInEntry?: boolean;
  /**
   * The name of the method's entry on the sign-in page while the application configures none (`entryLabel`), as the
   * sign-in page shows it, such as LDAP's translated "LDAP"; the settings page uses `title` without it.
   */
  readonly entryTitle?: SignInMethodText;
  /** An application path where the method is managed, such as `/me/api-keys`. */
  readonly detailsPath?: string;
  describe(): SignInMethodState;
}

/** The registry behind `signInMethodsToken`: other plugins add their sign-in methods to it at boot. */
export interface SignInMethodRegistry {
  /** Adds a method and returns a function that removes it. A second method with the same id is refused. */
  add(method: SignInMethodDefinition): () => void;
  list(): readonly SignInMethodDefinition[];
  /**
   * Marks a single sign-on or social provider as internal to the plugin that configures it, such as a platform's own
   * `genericOAuth()` provider: the settings page and `GET /api/authentication/providers` leave it out, so it is neither
   * counted as a provider the application configures nor offered for linking. The plugin describes it with its own
   * row through `add()` instead. Returns a function that shows it again.
   */
  hideProvider(providerId: string): () => void;
  /** The provider ids `hideProvider()` marked. */
  hiddenProviders(): ReadonlySet<string>;
}

export function createSignInMethodRegistry(): SignInMethodRegistry {
  const methods = new Map<string, SignInMethodDefinition>();
  const hidden = new Map<string, number>();
  const builtins = new Set([
    'password',
    'device',
    'sso',
    'social',
    'twoFactor',
    'passkey',
  ]);
  return {
    hideProvider(providerId) {
      hidden.set(providerId, (hidden.get(providerId) ?? 0) + 1);
      let released = false;
      return () => {
        if (released) return;
        released = true;
        const remaining = hidden.get(providerId)! - 1;
        if (remaining) hidden.set(providerId, remaining);
        else hidden.delete(providerId);
      };
    },
    hiddenProviders() {
      return new Set(hidden.keys());
    },
    add(method) {
      if (builtins.has(method.id) || methods.has(method.id))
        throw new Error(`Sign-in method "${method.id}" is already registered.`);
      methods.set(method.id, method);
      return () => {
        if (methods.get(method.id) === method) methods.delete(method.id);
      };
    },
    list() {
      return [...methods.values()];
    },
  };
}
