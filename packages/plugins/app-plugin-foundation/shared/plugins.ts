import type {
  PluginRegistrationIssueCode,
  PluginRegistrationStateName,
  PluginRegistrationSurface,
  PluginSource,
} from '@nocobase/app-server/plugins';

/**
 * Text a plugin declares in its `package.json` under `nocobase`: one string, or one per locale
 * (`{ "en-US": "Mail", "zh-CN": "邮件" }`).
 */
export type FoundationLocalizedText = string | Readonly<Record<string, string>>;

/** The lowest commercial edition a plugin needs, as its `nocobase.edition` declares; a Community plugin declares none. */
export type FoundationPluginEdition = 'pro' | 'enterprise';

export const FOUNDATION_PLUGIN_EDITIONS: readonly FoundationPluginEdition[] = [
  'pro',
  'enterprise',
];

/** How an edition's application template installs a plugin, as its `nocobase.pluginPolicy` declares. */
export type FoundationPluginPolicy =
  | 'preinstall-and-enable'
  | 'preinstall-only'
  | 'do-not-preinstall'
  | 'deprecated';

export const FOUNDATION_PLUGIN_POLICIES: readonly FoundationPluginPolicy[] = [
  'preinstall-and-enable',
  'preinstall-only',
  'do-not-preinstall',
  'deprecated',
];

/** What a plugin's `package.json` declares under `nocobase` for people to read. */
export interface FoundationPluginMetadata {
  readonly title?: FoundationLocalizedText;
  readonly description?: FoundationLocalizedText;
  /** Only `http:` and `https:` addresses; any other is left out. */
  readonly docs?: FoundationLocalizedText;
  readonly edition?: FoundationPluginEdition;
  readonly pluginPolicy?: FoundationPluginPolicy;
}

/** The command line an application runs its `nocobase` script with. */
export type FoundationPackageManager = 'pnpm' | 'npm' | 'yarn';

/** One plugin the application declares or registers, as `GET /api/foundation/plugins` returns it. */
export interface FoundationPluginView extends FoundationPluginMetadata {
  readonly packageName: string;
  /** The name `pnpm nocobase plugin …` takes: the short name of an official plugin, the package name otherwise. */
  readonly name: string;
  /** The installed version in the source project or deployment, when available. */
  readonly version?: string;
  /**
   * Where it comes from, as `pnpm nocobase plugin inspect` reports it: `custom` for the application's own source,
   * `unknown` only in a deployment whose build did not record it.
   */
  readonly source: PluginSource;
  readonly dependencyField?: 'dependencies' | 'devDependencies';
  /** Whether the running application registers it. */
  readonly enabled: boolean;
  /** The same state `pnpm nocobase plugin inspect` reports. */
  readonly state: PluginRegistrationStateName;
  readonly skillsOnly: boolean;
  /**
   * Only the application's CLI could register it, and this deployment was built before `pnpm build` recorded what
   * the CLI registers, so whether it is enabled cannot be told until the application is rebuilt.
   */
  readonly registrationUnknown: boolean;
  readonly issues: readonly PluginRegistrationIssueCode[];
  /**
   * For a plugin only partly registered (`PARTIALLY_REGISTERED`), the places it exports an entry for that the
   * application does not register it in; empty otherwise.
   */
  readonly unregisteredEntries: readonly PluginRegistrationSurface[];
  /**
   * The plugins this one builds on: the `app-plugin-*` and `app-portal-*` packages among its `dependencies` and
   * `peerDependencies`.
   */
  readonly requires: readonly string[];
  /** Those of `requires` its manifest marks optional peers: it starts without them and loses only the features that need them. */
  readonly optionalRequires: readonly string[];
  /**
   * Those of `requires` it cannot work without that the application has not enabled; the optional ones are never
   * counted. One whose registration cannot be told (`registrationUnknown`) is not counted as missing either.
   */
  readonly missingRequires: readonly string[];
  /**
   * The application's own source files, relative to its root, that would still import this plugin once
   * `plugin unregister` removed its registrations: unregistering it would leave them importing a plugin that is gone.
   * Always empty in a deployment, which has no source; the command line checks when the command is run.
   */
  readonly referencedBy: readonly string[];
}

export interface FoundationPluginsMeta {
  readonly total: number;
  /** The application runs from a build (`pnpm build`), which installs only `dependencies`. */
  readonly deployed: boolean;
  /** The package manager the application's commands run with, from its `packageManager` field or lockfile. */
  readonly packageManager: FoundationPackageManager;
}

/**
 * Whether a name is an application plugin or portal package, official or third-party: the same rule
 * `pnpm nocobase plugin` applies (`isPluginPackageName` in `@nocobase/app-cli`), so the page lists exactly the packages
 * the command line accepts.
 */
export function isPluginPackageName(packageName: string): boolean {
  return /^@[a-z0-9][a-z0-9-]*\/app-(?:plugin|portal)-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(
    packageName,
  );
}

const OFFICIAL_PREFIX = '@nocobase/app-plugin-';

/** The name `pnpm nocobase plugin register` accepts, the same short name `plugin inspect` uses. */
export function pluginCommandName(packageName: string): string {
  return packageName.startsWith(OFFICIAL_PREFIX)
    ? packageName.slice(OFFICIAL_PREFIX.length)
    : packageName;
}
