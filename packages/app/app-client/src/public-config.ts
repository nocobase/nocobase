/**
 * The values the server publishes, by section, as the browser reads them through `config.public`.
 *
 * Each section's owner augments it with the fields it lists in `public` on the server, so that a mistyped path or a
 * wrong value type fails `typecheck` rather than reading `undefined` at runtime:
 *
 * ```ts
 * declare module '@nocobase/app-client' {
 *   interface PublicAppConfig {
 *     billing: { currency?: string; trialDays?: number };
 *   }
 * }
 * ```
 *
 * Every field is optional: a field the server has no value for is not sent.
 */
/** The NocoBase product edition an application runs as, resolved by the server from `package.json`. */
export type AppProductEdition = 'ce' | 'pro' | 'ee';

export interface PublicAppConfig {
  i18n: { defaultLocale?: string };
  /** The application's own `package.json`, published by the runtime rather than baked into the build. */
  app: {
    displayName?: string;
    version?: string;
    edition?: AppProductEdition;
    templateVersion?: string;
  };
}

type PublicLeaf =
  | string
  | number
  | boolean
  | null
  | readonly (string | number | boolean | null)[];

/** Every leaf path of {@link PublicAppConfig}, such as `i18n.defaultLocale`. */
export type PublicConfigPath<T = PublicAppConfig> = {
  [K in keyof T & string]: NonNullable<T[K]> extends PublicLeaf
    ? K
    : NonNullable<T[K]> extends object
      ? `${K}.${PublicConfigPath<NonNullable<T[K]>>}`
      : never;
}[keyof T & string];

/** The value type at a {@link PublicConfigPath}. */
export type PublicConfigValue<
  P extends string,
  T = PublicAppConfig,
> = P extends `${infer Head}.${infer Rest}`
  ? Head extends keyof T
    ? PublicConfigValue<Rest, NonNullable<T[Head]>>
    : never
  : P extends keyof T
    ? NonNullable<T[P]>
    : never;

/**
 * Client-owned configuration declared by the application or client plugins, read through `app.config.get()`.
 *
 * Unlike {@link PublicAppConfig}, client configuration may hold non-JSON values such as formatting callbacks,
 * instances, or client plugin arrays. Augment this interface from a plugin's client entry or the application's
 * `client/config/` modules to get path completion and typed return values.
 */
export interface ClientAppConfig {
  api: { readonly baseURL?: string };
  app: {
    readonly basePath?: string;
    readonly title?: string;
    readonly logo?: string | Readonly<Record<string, string | undefined>>;
    readonly favicon?: string;
    readonly watermark?: string | boolean;
  };
  layout: {
    readonly sidebarFooter?: unknown;
    readonly sidebarVariant?: string;
  };
  systemSettings: {
    readonly entry?: string;
    readonly enabled?: boolean;
  };
  personalSettings: {
    readonly openMode?: string;
  };
}

type ClientConfigLeaf =
  | string
  | number
  | boolean
  | null
  | ((...args: never[]) => unknown)
  | readonly unknown[];

/** Every section, intermediate object, and leaf path of {@link ClientAppConfig}. */
export type ClientConfigPath<T = ClientAppConfig> = {
  [K in keyof T & string]: NonNullable<T[K]> extends ClientConfigLeaf
    ? K
    : NonNullable<T[K]> extends object
      ? string extends keyof NonNullable<T[K]>
        ? K
        : K | `${K}.${ClientConfigPath<NonNullable<T[K]>>}`
      : K;
}[keyof T & string];

/** The value type at a {@link ClientConfigPath}. */
export type ClientConfigValue<
  P extends string,
  T = ClientAppConfig,
> = P extends `${infer Head}.${infer Rest}`
  ? Head extends keyof T
    ? ClientConfigValue<Rest, NonNullable<T[Head]>>
    : never
  : P extends keyof T
    ? NonNullable<T[P]>
    : never;
