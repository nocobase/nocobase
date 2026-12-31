/**
 * How a plugin stands in an application, decided from facts alone. `plugin inspect` gathers the facts from the
 * application's files and the App Foundation plugins page from the running application; both classify them here, so
 * the command line and the page never disagree about a plugin.
 */

/** The three places a plugin can be wired into an application. */
export interface PluginRegistrationSurfaces {
  readonly client: boolean;
  readonly server: boolean;
  readonly cli: boolean;
}

export interface PluginRegistrationFacts {
  /** Where the application declares the plugin, if it does. */
  readonly dependencyField?: 'dependencies' | 'devDependencies';
  /** Whether the plugin package resolves from the application. */
  readonly installed: boolean;
  /** The entries the plugin package exports (`./client`, `./server`, `./cli`). */
  readonly entries: PluginRegistrationSurfaces;
  /** The composition roots that register the plugin. */
  readonly registered: PluginRegistrationSurfaces;
  /**
   * The exported entries the plugin declares deprecated (`nocobase.deprecatedEntries`): kept only so that applications
   * that still register them keep building, and never required for the plugin to count as fully registered.
   */
  readonly deprecatedEntries?: readonly PluginRegistrationSurface[];
}

export type PluginRegistrationIssueCode =
  | 'PLUGIN_NOT_INSTALLED'
  | 'DEPENDENCY_MISSING'
  | 'REGISTERED_DEV_DEPENDENCY'
  | 'PARTIALLY_REGISTERED'
  | 'CLIENT_ENTRY_UNEXPECTED'
  | 'SERVER_ENTRY_UNEXPECTED'
  | 'CLI_ENTRY_UNEXPECTED';

export interface PluginRegistrationIssue {
  readonly code: PluginRegistrationIssueCode;
  /** Only errors make the registration `inconsistent`. */
  readonly severity: 'error' | 'warning';
}

/** One of the places a plugin can be wired into an application. */
export type PluginRegistrationSurface = keyof PluginRegistrationSurfaces;

export type PluginRegistrationStateName =
  'absent' | 'preinstalled' | 'registered' | 'unregistered' | 'inconsistent';

export interface PluginRegistrationState {
  readonly state: PluginRegistrationStateName;
  /** Whether any composition root registers the plugin. */
  readonly enabled: boolean;
  /**
   * The plugin exports no client, server or CLI entry: it ships only Agent Skills, so nothing ever registers it and
   * the application uses it by declaring it in `dependencies`.
   */
  readonly skillsOnly: boolean;
  readonly issues: readonly PluginRegistrationIssue[];
  /**
   * For a plugin registered in some of its places but not all (`PARTIALLY_REGISTERED`), the entries it exports that no
   * composition root registers; empty otherwise.
   */
  readonly unregisteredEntries: readonly PluginRegistrationSurface[];
}

const SURFACES: readonly PluginRegistrationSurface[] = [
  'client',
  'server',
  'cli',
];

/**
 * The entries a plugin's `package.json` declares deprecated in `nocobase.deprecatedEntries`, such as `["cli"]`. An
 * entry listed there stays exported so that applications registering it keep building, but nothing requires it: the
 * registration check does not report it missing and `plugin register` does not write it. Unknown values are ignored.
 */
export function deprecatedPluginEntries(
  manifest: unknown,
): PluginRegistrationSurface[] {
  const nocobase =
    manifest && typeof manifest === 'object'
      ? (manifest as { nocobase?: unknown }).nocobase
      : undefined;
  const declared =
    nocobase && typeof nocobase === 'object'
      ? (nocobase as { deprecatedEntries?: unknown }).deprecatedEntries
      : undefined;
  if (!Array.isArray(declared)) return [];
  return SURFACES.filter((surface) => declared.includes(surface));
}

export function classifyPluginRegistration(
  facts: PluginRegistrationFacts,
): PluginRegistrationState {
  const { dependencyField, installed, entries, registered } = facts;
  const deprecated = new Set(facts.deprecatedEntries ?? []);
  const enabled = registered.client || registered.server || registered.cli;
  const skillsOnly =
    installed && !entries.client && !entries.server && !entries.cli;
  const issues: PluginRegistrationIssue[] = [];
  const error = (code: PluginRegistrationIssueCode) =>
    issues.push({ code, severity: 'error' });

  if (!installed) error('PLUGIN_NOT_INSTALLED');
  if (!dependencyField) error('DEPENDENCY_MISSING');
  if (enabled && dependencyField === 'devDependencies')
    error('REGISTERED_DEV_DEPENDENCY');
  // A plugin registered in some of the places it exports an entry for but not all: the page opens but its data never
  // loads, the API serves nobody, or its commands are missing. Registering it again writes the missing places. A
  // deprecated entry is never missing: registering it again does not write it either.
  const unregisteredEntries = enabled
    ? SURFACES.filter(
        (surface) =>
          entries[surface] && !registered[surface] && !deprecated.has(surface),
      )
    : [];
  if (unregisteredEntries.length > 0) error('PARTIALLY_REGISTERED');
  if (registered.client && !entries.client) error('CLIENT_ENTRY_UNEXPECTED');
  if (registered.server && !entries.server) error('SERVER_ENTRY_UNEXPECTED');
  if (registered.cli && !entries.cli) error('CLI_ENTRY_UNEXPECTED');

  const state: PluginRegistrationStateName =
    !installed && !dependencyField && !enabled
      ? 'absent'
      : issues.some((issue) => issue.severity === 'error')
        ? 'inconsistent'
        : enabled || (skillsOnly && dependencyField === 'dependencies')
          ? 'registered'
          : dependencyField === 'devDependencies'
            ? 'preinstalled'
            : 'unregistered';
  return { state, enabled, skillsOnly, issues, unregisteredEntries };
}
