import {
  findAppConfigInvalid,
  type AppConfigAccessor,
} from '@nocobase/app-server/config';

import { ConnectionsError, errorMessage } from '../errors.js';
import type {
  ConnectionInput,
  ConnectionRecord,
  IntegrationConfigIssue,
  IntegrationConfigStore,
  IntegrationDefinition,
  IntegrationRegistry,
  OpenConnection,
} from '../tokens.js';
import {
  integrationsConfigOverlayOf,
  mergeTrees,
  readTree,
  writeTree,
  type ConfigTree,
  type IntegrationsConfigOverlay,
} from './config-overlay.js';

/** A configuration key segment: what a named entry may be called. */
export const CONFIG_NAME: RegExp = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/u;

/** A configuration entry the page did not save, which it shows read-only. */
export interface StaticConfigEntry {
  readonly name: string;
  /** `config`: the configuration files, such as `config.yml`. `code`: the defaults the application declares. */
  readonly source: 'config' | 'code';
  readonly value: Readonly<Record<string, unknown>>;
}

/** A field an environment variable sets, which wins over anything the page saves. */
export interface EnvironmentLock {
  readonly variable: string;
  /** The path below the integration's configuration key, such as `google.clientId`, or `clientId` for a single entry. */
  readonly path: string;
}

export interface IntegrationsConfigLogger {
  info(message: string, details?: unknown): void;
  warn(message: string, details?: unknown): void;
  error(message: string, details?: unknown): void;
}

export interface IntegrationsConfigServiceOptions {
  readonly store: IntegrationConfigStore;
  readonly integrations: IntegrationRegistry;
  readonly config: AppConfigAccessor;
  readonly logger?: IntegrationsConfigLogger;
}

type UpdateInput = Partial<Omit<ConnectionInput, 'integration' | 'id'>>;

function isTree(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Whether a configuration value carries an integration's fixed values, such as `type: gmail`. */
function matchesFixed(
  value: Readonly<Record<string, unknown>>,
  fixed: Readonly<Record<string, unknown>> | undefined,
): boolean {
  return Object.entries(fixed ?? {}).every(
    ([key, expected]) =>
      JSON.stringify(value[key]) === JSON.stringify(expected),
  );
}

/**
 * Keeps the connections of integrations with a `config` in the application configuration: every one is laid over the
 * configuration files through the overlay `attachIntegrationsConfig()` added, a disabled one as its whole entry with
 * `enabled: false` so it keeps its settings and secrets, and every change reloads the
 * configuration, so whatever reads `app.config` sees it at once. A change the configuration's rules refuse is put back
 * and answered with the problems by field.
 */
export class IntegrationsConfigService {
  private readonly overlay: IntegrationsConfigOverlay | undefined;
  /** Set while this service writes, so the change it causes does not rebuild the overlay a second time. */
  private writing = 0;
  /** Changes and refreshes run one at a time, so a reload never reads an overlay another change is still building. */
  private queue: Promise<unknown> = Promise.resolve();

  public constructor(
    private readonly options: IntegrationsConfigServiceOptions,
  ) {
    this.overlay = integrationsConfigOverlayOf(options.config);
  }

  /** Whether the application added the overlay to its configuration (`attachIntegrationsConfig`). */
  public get attached(): boolean {
    return this.overlay !== undefined;
  }

  public definitionOf(id: string): IntegrationDefinition | undefined {
    return this.options.integrations.get(id);
  }

  /** Fills the overlay from the store and reloads the configuration; on application start and after outside changes. */
  public refresh(): Promise<void> {
    return this.exclusive(() => this.rebuild());
  }

  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    const result = this.queue.then(work, work);
    this.queue = result.catch(() => undefined);
    return result;
  }

  private async rebuild(): Promise<void> {
    if (!this.overlay) {
      if (this.configIntegrations().length > 0)
        this.options.logger?.warn(
          'Integrations that keep their settings in the application configuration are registered, but server/config.ts does not call attachIntegrationsConfig(config) from @nocobase/app-plugin-integrations/server, so what the Integrations page saves is stored and not applied to app.config.',
        );
      return;
    }
    this.overlay.set(await this.build());
    try {
      await this.options.config.reload();
      this.warnPendingRestart();
    } catch (error) {
      this.options.logger?.error(
        'The configuration the Integrations page saved was refused; the application keeps running on its configuration files.',
        { error: errorMessage(error) },
      );
    }
  }

  /** Called when a connection changed outside this service, such as from server code through `connectionsToken`. */
  public changed(integration: string): void {
    if (this.writing > 0 || !this.definitionOf(integration)?.config) return;
    void this.refresh();
  }

  public create(input: ConnectionInput): Promise<ConnectionRecord> {
    return this.exclusive(() => this.createNow(input));
  }

  public update(id: string, input: UpdateInput): Promise<ConnectionRecord> {
    return this.exclusive(() => this.updateNow(id, input));
  }

  public remove(id: string): Promise<boolean> {
    return this.exclusive(() => this.removeNow(id));
  }

  private async createNow(input: ConnectionInput): Promise<ConnectionRecord> {
    const definition = this.definitionOf(input.integration);
    if (!definition?.config) return this.options.store.create(input);
    const name = await this.newName(definition, input.name);
    return this.write(async () => {
      const record = await this.options.store.create({ ...input, name });
      return {
        record,
        undo: async () => {
          await this.options.store.remove(record.id);
        },
      };
    });
  }

  private async updateNow(
    id: string,
    input: UpdateInput,
  ): Promise<ConnectionRecord> {
    const current = await this.options.store.get(id);
    const definition = current && this.definitionOf(current.integration);
    if (!current || !definition?.config)
      return this.options.store.update(id, input);
    if (input.name !== undefined && input.name !== current.name)
      throw new ConnectionsError(
        'NAME_IMMUTABLE',
        `The name of a configuration entry is kept once it is created; "${current.name}" cannot become "${input.name}".`,
        { field: 'name' },
      );
    const undo = await this.options.store.checkpoint(id);
    return this.write(async () => ({
      record: await this.options.store.update(id, input),
      undo,
    }));
  }

  private async removeNow(id: string): Promise<boolean> {
    const current = await this.options.store.get(id);
    const definition = current && this.definitionOf(current.integration);
    if (!current || !definition?.config || !this.overlay)
      return this.options.store.remove(id);
    // The configuration without it is checked before it is deleted, so a refusal leaves nothing to put back.
    this.writing += 1;
    try {
      await this.apply(await this.build(id));
      return await this.options.store.remove(id);
    } finally {
      this.writing -= 1;
    }
  }

  /**
   * What a connection holds for its integration's configuration: its fixed values, its settings and its secrets. What
   * `validateConfig` checks, enabled or not.
   */
  public entryOf(
    definition: IntegrationDefinition,
    connection: Pick<OpenConnection, 'settings' | 'secrets'>,
  ): Record<string, unknown> {
    return {
      ...definition.config?.fixed,
      ...connection.settings,
      ...connection.secrets,
    };
  }

  /**
   * The configuration value a connection becomes: its entry and whether it is enabled, always written, so a disabled
   * one keeps its entry as `enabled: false`. The connection's switch wins over an `enabled` among its settings.
   */
  public valueOf(
    definition: IntegrationDefinition,
    connection: Pick<OpenConnection, 'settings' | 'secrets' | 'enabled'>,
  ): Record<string, unknown> {
    return {
      ...this.entryOf(definition, connection),
      enabled: connection.enabled,
    };
  }

  /** Where a connection's value is, such as `mail.providers.google`. */
  public pathOf(
    definition: IntegrationDefinition,
    name: string,
  ): string | undefined {
    const config = definition.config;
    if (!config) return undefined;
    return config.entries === 'named' ? `${config.path}.${name}` : config.path;
  }

  /**
   * The entries of an integration the configuration holds without the page: from the configuration files and the
   * defaults the application declares, those carrying the integration's fixed values.
   */
  public staticEntries(
    definition: IntegrationDefinition,
  ): readonly StaticConfigEntry[] {
    const config = definition.config;
    if (!config) return [];
    const layers = this.options.config.layers?.();
    const files = this.overlay
      ? this.overlay.files()
      : ((layers?.overrides as ConfigTree | undefined) ?? {});
    const defaults = (layers?.defaults as ConfigTree | undefined) ?? {};
    const entries: StaticConfigEntry[] = [];
    const seen = new Set<string>();
    for (const [source, tree] of [
      ['config', files],
      ['code', defaults],
    ] as const) {
      const value = readTree(tree, config.path);
      if (config.entries === 'named') {
        if (!isTree(value)) continue;
        for (const [name, entry] of Object.entries(value)) {
          if (seen.has(name) || !isTree(entry)) continue;
          seen.add(name);
          if (matchesFixed(entry, config.fixed))
            entries.push({ name, source, value: entry });
        }
      } else if (
        !seen.has('') &&
        isTree(value) &&
        Object.keys(value).length > 0 &&
        matchesFixed(value, config.fixed)
      ) {
        seen.add('');
        entries.push({
          name: config.defaultName ?? definition.id,
          source,
          value,
        });
      }
    }
    return entries;
  }

  /** The fields below an integration's configuration key an environment variable sets, which the page cannot change. */
  public environmentLocks(
    definition: IntegrationDefinition,
  ): readonly EnvironmentLock[] {
    const path = definition.config?.path;
    if (!path) return [];
    const loaded = new Set(
      this.options.config.loadedEnvironmentVariables?.() ?? [],
    );
    const mappings = this.options.config.environmentVariableMappings?.() ?? {};
    return Object.entries(mappings)
      .filter(
        ([variable, mapping]) =>
          loaded.has(variable) && mapping.path.startsWith(`${path}.`),
      )
      .map(([variable, mapping]) => ({
        variable,
        path: mapping.path.slice(path.length + 1),
      }));
  }

  /** How many records depend on each entry, as the integration counts them; nothing when it does not or cannot. */
  public async usage(
    definition: IntegrationDefinition,
    names: readonly string[],
  ): Promise<Readonly<Record<string, number>>> {
    if (!definition.usage || names.length === 0) return {};
    try {
      return await definition.usage(names);
    } catch (error) {
      this.options.logger?.warn(
        `Could not count what depends on the ${definition.id} configuration.`,
        { error: errorMessage(error) },
      );
      return {};
    }
  }

  private configIntegrations(): readonly IntegrationDefinition[] {
    return this.options.integrations
      .list()
      .filter((definition) => definition.config);
  }

  /** The integrations sharing a configuration key with this one, such as every mail service type under `mail.providers`. */
  private sharing(
    definition: IntegrationDefinition,
  ): readonly IntegrationDefinition[] {
    return this.configIntegrations().filter(
      (other) => other.config?.path === definition.config?.path,
    );
  }

  private async newName(
    definition: IntegrationDefinition,
    requested: string | undefined,
  ): Promise<string> {
    const config = definition.config!;
    const name =
      config.entries === 'named'
        ? (requested?.trim() ?? config.defaultName ?? definition.id)
        : (config.defaultName ?? definition.id);
    if (config.entries === 'named' && !CONFIG_NAME.test(name))
      throw new ConnectionsError(
        'INVALID_NAME',
        `"${name}" is not a valid name: use letters, digits, "_" and "-", starting with a letter or digit, at most 64 characters.`,
        { field: 'name' },
      );
    const sharing = this.sharing(definition);
    const taken = new Set<string>();
    for (const other of sharing) {
      for (const connection of await this.options.store.list(other.id))
        taken.add(other.config?.entries === 'named' ? connection.name : '');
      for (const entry of this.staticEntries({
        ...other,
        config: { ...other.config!, fixed: undefined },
      }))
        taken.add(other.config?.entries === 'named' ? entry.name : '');
    }
    const key = config.entries === 'named' ? name : '';
    if (taken.has(key))
      throw new ConnectionsError(
        'NAME_TAKEN',
        config.entries === 'named'
          ? `${config.path} already has an entry named "${name}".`
          : `${config.path} is already configured.`,
        { field: 'name', name },
      );
    return name;
  }

  /** The overlay: every connection of an integration with a `config`, disabled ones included, its value at its path. */
  private async build(without?: string): Promise<ConfigTree> {
    const tree: Record<string, unknown> = {};
    for (const definition of this.configIntegrations()) {
      for (const record of await this.options.store.list(definition.id)) {
        if (record.id === without) continue;
        let connection: OpenConnection | undefined;
        try {
          connection = await this.options.store.open(record.id);
        } catch (error) {
          this.options.logger?.error(
            `The ${definition.id} connection "${record.name}" cannot be opened, so it is left out of the configuration.`,
            { error: errorMessage(error) },
          );
          continue;
        }
        if (!connection) continue;
        const path = this.pathOf(definition, record.name)!;
        const existing = readTree(tree, path);
        writeTree(
          tree,
          path,
          isTree(existing)
            ? mergeTrees(existing, this.valueOf(definition, connection))
            : this.valueOf(definition, connection),
        );
      }
    }
    return tree;
  }

  /** Lays `tree` over the configuration and reloads it; a refusal puts the previous overlay back and says by field why. */
  private async apply(tree: ConfigTree, entryPath?: string): Promise<void> {
    if (!this.overlay) return;
    const previous = this.overlay.snapshot();
    this.overlay.set(tree);
    try {
      await this.options.config.reload();
      this.warnPendingRestart();
    } catch (error) {
      this.overlay.set(previous);
      const invalid = findAppConfigInvalid(error);
      if (!invalid) throw error;
      const issues = invalid.issues
        .filter((issue) => issue.level === 'error')
        .map((issue) => ({
          path:
            entryPath && issue.path.startsWith(`${entryPath}.`)
              ? issue.path.slice(entryPath.length + 1)
              : '',
          message: issue.message,
        }));
      throw new ConnectionsError(
        'INVALID_CONFIG',
        'The application configuration refuses these settings.',
        { issues },
      );
    }
  }

  /**
   * Says when what the page saved waits for a restart: the configuration applies a change at once only where the
   * section's rules declare it live (`apply`), as Mail does for `providers.**`.
   */
  private warnPendingRestart(): void {
    const status = this.options.config.status?.();
    if (!status) return;
    const paths = [
      ...new Set(
        this.configIntegrations().map((definition) => definition.config!.path),
      ),
    ];
    const held = [...status.pendingRestart, ...status.pendingRestartAll].filter(
      (key) => paths.some((path) => key === path || key.startsWith(`${path}.`)),
    );
    if (held.length === 0) return;
    this.options.logger?.warn(
      'What the Integrations page saved takes effect only after a restart: the application configuration does not apply these paths live. Declare them live in their section, such as apply: { "providers.**": "live" } for mail.providers.',
      { paths: held },
    );
  }

  private async write(
    work: () => Promise<{
      readonly record: ConnectionRecord;
      readonly undo: () => Promise<void>;
    }>,
  ): Promise<ConnectionRecord> {
    this.writing += 1;
    try {
      const { record, undo } = await work();
      const definition = this.definitionOf(record.integration)!;
      try {
        const issues = await this.validate(definition, record.id);
        if (issues.length > 0)
          throw new ConnectionsError(
            'INVALID_CONFIG',
            `The settings are not valid for ${definition.id}.`,
            { issues },
          );
        await this.apply(
          await this.build(),
          this.pathOf(definition, record.name),
        );
      } catch (error) {
        await undo();
        throw error;
      }
      return (await this.options.store.get(record.id)) ?? record;
    } finally {
      this.writing -= 1;
    }
  }

  private async validate(
    definition: IntegrationDefinition,
    id: string,
  ): Promise<readonly IntegrationConfigIssue[]> {
    if (!definition.validateConfig) return [];
    const connection = await this.options.store.open(id);
    if (!connection) return [];
    return definition.validateConfig(this.entryOf(definition, connection));
  }
}
