/** A connection as the settings API answers it. Secrets are never answered: `secretsSet` names the fields that hold one. */
export interface ConnectionView {
  readonly id: string;
  readonly integration: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly settings: Readonly<Record<string, unknown>>;
  readonly identity: Readonly<Record<string, unknown>> | null;
  /** What it is switched on for, of what its integration declares, such as `issues` or `code`. */
  readonly capabilities: readonly string[];
  /** What the last test found of each capability; null before a test checked them. */
  readonly capabilityChecks: Readonly<
    Record<string, ConnectionCapabilityCheckView>
  > | null;
  readonly state: 'off' | 'ok' | 'error';
  readonly lastError: string | null;
  readonly checkedAt: string | null;
  readonly failures: number;
  readonly pausedUntil: string | null;
  readonly secretsSet: readonly string[];
  readonly integrationRegistered: boolean;
  /** How many records depend on it, for an integration that counts them; null otherwise. */
  readonly usage: number | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** What a test found of one capability: `missing` names the permissions the credentials lack. */
export interface ConnectionCapabilityCheckView {
  readonly state: 'ok' | 'missing' | 'unverified';
  readonly missing?: readonly string[];
}

/** Something an integration's connection can be switched on for, and whether a new one is. */
export interface ConnectionCapabilityView {
  readonly id: string;
  readonly default: boolean;
}

export interface ConnectionRunView {
  readonly id: string;
  readonly kind: string;
  readonly state: 'running' | 'succeeded' | 'failed' | 'skipped';
  readonly startedAt: string;
  readonly finishedAt: string | null;
  readonly error: string | null;
  readonly counts: Readonly<Record<string, number>> | null;
}

export interface IntegrationView {
  readonly id: string;
  /** The external service whose card and page it shares with the rest of its family, such as `google`. */
  readonly family: string | null;
  readonly secretFields: readonly string[];
  readonly capabilities: readonly ConnectionCapabilityView[];
  readonly webhook: boolean;
  readonly longLived: boolean;
  /** Whether its connections can be tested; one that cannot shows as configured once saved. */
  readonly testable: boolean;
  /** What its settings form needs from the server, such as an OAuth callback address. */
  readonly context: Readonly<Record<string, unknown>> | null;
  /** Where it keeps its connections in the application configuration; null for one that keeps them to itself. */
  readonly config: IntegrationConfigView | null;
}

export interface IntegrationConfigView {
  readonly path: string;
  readonly entries: 'single' | 'named';
  readonly defaultName: string | null;
  /** Whether a saved connection reaches the running configuration at once. */
  readonly applied: boolean;
  /** Entries the configuration files or code hold, shown read-only. */
  readonly staticEntries: readonly IntegrationStaticEntryView[];
  /** Fields below `path` an environment variable sets. */
  readonly environmentLocks: readonly {
    readonly variable: string;
    readonly path: string;
  }[];
}

/** An entry of the configuration files (`config`) or code defaults (`code`); its secret fields are named, never sent. */
export interface IntegrationStaticEntryView {
  readonly name: string;
  readonly source: 'config' | 'code';
  readonly enabled: boolean;
  readonly settings: Readonly<Record<string, unknown>>;
  readonly secretsSet: readonly string[];
  readonly usage: number | null;
}

/** Text a manifest declares: one string, or one per locale. */
export type LocalizedText = string | Readonly<Record<string, string>>;

/** An integration card a plugin manifest declares (`nocobase.integrations`), as the catalog answers it. */
export interface IntegrationCatalogEntryView {
  readonly id: string;
  readonly packageName: string;
  readonly title: LocalizedText;
  readonly description: LocalizedText | null;
  /** An SVG document, shown as an image. */
  readonly icon: string | null;
  readonly purposes: readonly string[];
  readonly enabled: boolean;
  readonly registrationUnknown: boolean;
  /** The packages to register, the plugins it needs first; empty once enabled. */
  readonly register: readonly string[];
  /** The prompt for a development agent, by locale. */
  readonly prompt: Readonly<Record<string, string>> | null;
}

export interface IntegrationCatalogMetaView {
  readonly deployed: boolean;
  readonly publicOrigin: string | null;
  readonly publicBasePath: string;
}
