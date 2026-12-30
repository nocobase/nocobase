import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import {
  applyConfigStoreChanges,
  Config,
  ConfigRevisionConflictError,
  ConfigStoreError,
  ConfigStoreUnavailableError,
  configStoreValue,
  type ConfigChange,
  type ConfigMap,
  type ConfigStore,
  type ConfigStoreSnapshot,
  type ConfigStoreUnsealableReason,
  type ConfigValue,
} from '@nocobase/config';
import { jsonParser } from '@nocobase/config/parsers/json';
import { tomlParser } from '@nocobase/config/parsers/toml';
import { yamlParser } from '@nocobase/config/parsers/yaml';
import type { Logger } from '@nocobase/logging';
import { fileProvider } from '@nocobase/config/providers/file';
import {
  environmentProvider,
  isSecretPath,
  type EnvironmentMapping,
} from '@nocobase/config/providers/env';

import type {
  ConfigSensitivityContext,
  AppConfigAuditEvent,
  AppConfigBaseSource,
  AppConfigBeforeChangeListener,
  AppConfigChangeOutcome,
  AppConfigChangeSettled,
  AppConfigUpcomingChange,
  AppConfigItem,
  AppConfigRevisions,
  AppConfigTakesEffect,
  AppConfigChangeListener,
  AppConfigFileOptions,
  ResolvedAppConfigLayers,
  AppConfigPathRefusal,
  AppConfigPreview,
  AppConfigProvenance,
  AppConfigRuntimeHooks,
  AppConfigStatus,
  AppConfigUpdateOptions,
  AppConfigUpdateResult,
  AppConfigWarning,
  AppConfigReloadResult,
  AppConfigSource,
} from './app-config-types.js';
import type { ApiError } from '../router/api-error.js';
import type { AppPaths } from './types.js';
import {
  ConfigRestartError,
  type ConfigRestartRequest,
  type ConfigRestartResult,
} from './restart.js';
import { diffConfig, type ConfigDiff } from './config-diff.js';
import {
  configFieldFor,
  isVisibleConfigLeaf,
  mergeAppConfigRules,
  normalizeAppConfigRules,
  type AppConfigRuleInput,
  type AppConfigRules,
} from './define-app-config.js';
import {
  mergeScopedVariant,
  type NormalizedConfigVariant,
} from './config-variants.js';
import { missingSubscriptionIssues } from './declaration-issues.js';
import { buildConfigManifest, type ConfigManifest } from './config-manifest.js';
import {
  configValueAt,
  containsFunction,
  scopedVariantOf,
  entryWritable,
  dynamicEntryOf,
  isConfigMapping,
  isFixedPath,
  isSecret,
  isSecretName,
  acceptsVariantField,
  matchApply,
  matchesConfigPath,
  overlapsSecret,
  own,
  prefixes,
  readonlyReason,
  variantOf,
  type ConfigReadonlyReason,
  type ConfigVariantRule,
} from './config-rules.js';
import {
  deploymentFile,
  leafEntries,
  loadConfigSources,
  mergedConfig,
  provenanceFor,
  type LoadedConfigSources,
} from './config-sources.js';
import {
  namedEntryGroups,
  type ConfigNamedEntryGroup,
  type ConfigSectionMeta,
} from './named-entries.js';
import { acceptsEntryLeaf, expandEntryChanges } from './dynamic-entries.js';
import { normalizeNotificationChannelAliases } from './channel-type.js';
import { redactConnection } from './credentials.js';
import {
  AppConfigInvalidError,
  isBlockingIssue,
  toleratedIssues,
  collectPublicConfig,
  listPublicPaths,
  validateConfigSections,
  type ConfigIssue,
} from './validation.js';

const emptyStore: ConfigStoreSnapshot = { revision: '0', entries: {} };

/** A write based on an older store revision. `current` is the revision the store holds, read while refusing it. */
/**
 * The store operations an item allows a caller who may (or may not) update the configuration: `set` writes a value and
 * `reset` removes the stored one. The appearance settings and the CLI share these operations.
 */
export function configItemActions(
  item: Pick<AppConfigItem, 'storeWritable' | 'stored'>,
  canUpdate = true,
): ('set' | 'reset')[] {
  if (!canUpdate || !item.storeWritable) return [];
  return item.stored ? ['set', 'reset'] : ['set'];
}

export class AppConfigRevisionConflictError extends ConfigRevisionConflictError {
  public constructor(public readonly current: string) {
    super();
  }
}
const noRules = normalizeAppConfigRules();
const unsealableReasons: Record<ConfigStoreUnsealableReason, string> = {
  keyMismatch:
    'Could not decrypt the stored value (sealed with another secrets key)',
  corrupted: 'Could not decrypt the stored value (damaged sealed data)',
  plaintext:
    'Ignored a stored value kept unencrypted for a setting that must be encrypted',
};
const redacted = '[redacted]';
/** How a secret value is matched in diagnostic text, from the widest match to the narrowest. */
type SecretMatch = 'anywhere' | 'number' | 'word';
const secretMatchRank: Record<SecretMatch, number> = {
  word: 0,
  number: 1,
  anywhere: 2,
};
/** Secrets at least this long are masked even inside longer text; shorter ones only as whole values. */
const minimumEmbeddedSecret = 4;
/** The configuration whose subscribers are running, inside its serialized configuration queue. */
const notifying = new AsyncLocalStorage<object>();

interface ConfigCandidate {
  readonly sources: LoadedConfigSources;
  readonly known: Config;
  readonly store: Config;
  readonly desired: Config;
  readonly warnings: readonly AppConfigWarning[];
}

export class AppConfig {
  private readonly sources: AppConfigSource[] = [];
  private readonly listeners = new Map<
    string,
    Set<AppConfigChangeListener<unknown>>
  >();
  private readonly beforeChangeListeners =
    new Set<AppConfigBeforeChangeListener>();
  private current: Config | undefined;
  private defaults = new Config();
  private readonly runtimeOverrides = new Map<string, ConfigMap[string]>();
  private candidate!: ConfigCandidate;
  private snapshot = emptyStore;
  /** The latest store revision read, which can be ahead of `snapshot` after a refused reload. */
  private observedRevision?: string;
  private store?: ConfigStore;
  private attached = false;
  private startupEnv: ConfigMap = {};
  private hooks: AppConfigRuntimeHooks = {};
  private readonly earlyReads = new Set<string>();
  private warnings: readonly AppConfigWarning[] = [];
  private issues: readonly ConfigIssue[] = [];
  private pendingRestart: readonly string[] = [];
  private pendingRestartAll: readonly string[] = [];
  private queue: Promise<unknown> = Promise.resolve();
  private readonly sections = new Map<string, AppConfigRules>();
  private reloadPromise: Promise<AppConfigReloadResult> | undefined;
  private logger?: Pick<Logger, 'debug'> &
    Partial<Pick<Logger, 'warn' | 'info'>>;
  private loadDurationMs?: number;
  private loadedVariables: readonly string[] = [];
  /** Secret values copied anywhere in the configuration, computed once per composed and running configuration. */
  private copiesCache?: {
    readonly candidate: ConfigCandidate;
    readonly current: Config;
    readonly copies: ReadonlySet<string>;
  };

  /** Attach diagnostics after the logging configuration has been resolved. */
  public setLogger(
    logger: Pick<Logger, 'debug'> & Partial<Pick<Logger, 'warn' | 'info'>>,
  ): void {
    this.logger = logger;
    if (this.loadDurationMs !== undefined) {
      logger.debug(
        { durationMs: this.loadDurationMs },
        'App configuration loaded',
      );
      this.loadDurationMs = undefined;
    }
  }

  public load(
    provider: AppConfigSource['provider'],
    parser?: AppConfigSource['parser'],
    options?: AppConfigSource['options'],
  ): this {
    if (this.current) {
      throw new Error('Config sources cannot be added after loading.');
    }
    this.sources.push({ provider, parser, options });
    return this;
  }

  public loadDeployment(
    deployment: NonNullable<AppConfigSource['deployment']>,
    provider: AppConfigSource['provider'],
    parser?: AppConfigSource['parser'],
    options?: AppConfigSource['options'],
  ): this {
    this.load(provider, parser, options);
    this.sources[this.sources.length - 1] = {
      provider,
      parser,
      options,
      deployment,
    };
    return this;
  }

  public loadFile(filePath: string, options: AppConfigFileOptions = {}): this {
    if (this.current)
      throw new Error('Config sources cannot be added after loading.');
    this.sources.push(configFileSource(filePath, options));
    return this;
  }

  public async loadAll(): Promise<void> {
    if (this.attached) {
      await this.reload();
      return;
    }
    const startedAt = Date.now();
    this.initialize(await loadConfigSources(this.sources));
    this.loadDurationMs = Date.now() - startedAt;
    if (this.logger) this.setLogger(this.logger);
  }

  public get<TValue = unknown>(key: string): TValue | undefined {
    const section = key.split('.')[0];
    if (!this.attached && this.sections.get(section)?.writable.length) {
      this.earlyReads.add(section);
    }
    return this.requireCurrent().get(key) as TValue | undefined;
  }

  public mergeDefaults(values: ConfigMap): void {
    this.requireCurrent();
    this.defaults.merge(new Config({}, values));
    if (this.attached) {
      this.candidate = this.compose(this.candidate.sources, this.snapshot);
    } else {
      this.initialize(this.candidate.sources);
    }
  }

  /**
   * Replaces values for this process only, above every layer, without editing their sources or the store.
   * Call it before the configuration store is attached, which happens when the application starts. Startup, reload,
   * default merges and store writes keep the replacements and validate the effective values.
   */
  public overrideRuntimeValues(values: ConfigMap): void {
    this.requireCurrent();
    if (this.attached) {
      throw new Error(
        'Runtime configuration replacements must be set before the application starts.',
      );
    }
    for (const [key, value] of Object.entries(values)) {
      this.runtimeOverrides.set(key, value);
    }
    this.initialize(this.candidate.sources);
  }

  /** Registers declared rules. Repeated registrations keep all validators and merge the section's metadata. */
  public defineSections(
    sections: ReadonlyMap<string, AppConfigRuleInput>,
  ): void {
    for (const [section, rules] of sections) {
      const existing = this.sections.get(section);
      this.sections.set(
        section,
        existing
          ? mergeAppConfigRules(existing, rules)
          : normalizeAppConfigRules(rules),
      );
    }
  }

  private get hasScopedVariants(): boolean {
    return [...this.sections.values()].some((rules) => rules.scopedVariants);
  }

  public registerConfigVariants(
    variants: readonly NormalizedConfigVariant[],
  ): void {
    for (const variant of variants) {
      const rules = this.sections.get(variant.section);
      if (rules)
        this.sections.set(variant.section, mergeScopedVariant(rules, variant));
    }
  }

  /** Whether a field declares both values' scalar types (`types`), so a write may change one into the other. */
  private acceptsTypes(
    path: string,
    desired: unknown,
    original: unknown,
    value: unknown,
  ): boolean {
    const [section = '', ...parts] = path.split('.');
    const types: readonly string[] | undefined = configFieldFor(
      this.sections.get(section) ?? noRules,
      parts.join('.'),
      configValueAt(desired, section),
    )?.types;
    return (
      types !== undefined &&
      types.includes(typeof original) &&
      types.includes(typeof value)
    );
  }

  public sectionRules(): ReadonlyMap<string, AppConfigRules> {
    return new Map(this.sections);
  }

  /** Subscription diagnostics become available once the application's providers are ready. */
  public subscriptionIssues(): readonly ConfigIssue[] {
    if (this.sections.size === 0) return [];
    return missingSubscriptionIssues(
      this.requireCurrent().raw(),
      this.sections,
      (section) => (this.listeners.get(section)?.size ?? 0) > 0,
    );
  }

  /**
   * Adds the environment variables sections declare, as one more source above everything already loaded, and
   * recomputes the configuration. Called once the sections are known, which is after the application's own sources
   * were loaded; a variable an application also maps itself to the same field is harmless.
   */
  public async loadSectionEnvironment(
    environment: Readonly<Record<string, string | undefined>>,
  ): Promise<void> {
    const mappings: Record<string, EnvironmentMapping> = {};
    for (const [section, rules] of this.sections) {
      for (const [variable, mapping] of Object.entries(rules.env ?? {})) {
        const absolute = { ...mapping, path: `${section}.${mapping.path}` };
        const existing = mappings[variable];
        if (existing && existing.path !== absolute.path) {
          throw new Error(
            `Environment variable ${variable} is declared for both ${existing.path} and ${absolute.path}.`,
          );
        }
        mappings[variable] = absolute;
      }
    }
    if (Object.keys(mappings).length === 0) return;
    this.loadedVariables = Object.keys(mappings).filter(
      (variable) => environment[variable] !== undefined,
    );
    this.sources.push({
      provider: environmentProvider(environment, {
        name: 'section-environment',
        mappings,
      }),
    });
    this.initialize(await loadConfigSources(this.sources));
  }

  /**
   * The declared section variables that were set in the environment the configuration was loaded from, which is the
   * application's own environment (its `scope.env`) rather than the host process's.
   */
  public loadedEnvironmentVariables(): readonly string[] {
    return this.loadedVariables;
  }

  /** Every environment variable the sections declare, with the absolute path it sets, such as `{ AUTH_SECRET: 'auth.secret' }`. */
  public sectionEnvironmentVariables(): Readonly<Record<string, string>> {
    const paths: Record<string, string> = {};
    for (const [variable, mapping] of Object.entries(
      this.environmentVariableMappings(),
    ))
      paths[variable] = mapping.path;
    return paths;
  }

  /**
   * Every environment variable the sections declare, with its mapping and the path made absolute, such as
   * `{ AUTH_SECRET: { path: 'auth.secret', type: 'string', generate: 'secret' } }`.
   */
  public environmentVariableMappings(): Readonly<
    Record<string, EnvironmentMapping>
  > {
    const variables: Record<string, EnvironmentMapping> = {};
    for (const [section, rules] of this.sections) {
      for (const [variable, mapping] of Object.entries(rules.env ?? {})) {
        variables[variable] = {
          ...mapping,
          path: `${section}.${mapping.path}`,
        };
      }
    }
    return variables;
  }

  /**
   * Every issue the declared rules find in the desired configuration, warnings included. Before the store is attached,
   * `storeIndependent` keeps only errors in bootstrap sections, because a stored value may still correct any other
   * section; attaching the store validates the complete configuration and reports its warnings.
   */
  public async validate({
    storeIndependent = false,
  }: { readonly storeIndependent?: boolean } = {}): Promise<
    readonly ConfigIssue[]
  > {
    const issues = await this.validateCandidate(this.candidate);
    if (!storeIndependent || this.attached) return issues;
    // A validator may read other sections, including writable ones, so only bootstrap settings, which start the
    // database and select the store, are checked before the store is read.
    return issues.filter(
      (issue) =>
        issue.level === 'error' &&
        this.sections.get(issue.path.split('.')[0])?.bootstrap === true,
    );
  }

  /** The values sections publish to the browser, nested under their section names. */
  public publicValues(): ConfigMap {
    return collectPublicConfig(this.requireCurrent().raw(), this.sections);
  }

  public publicPaths(): readonly string[] {
    return listPublicPaths(this.sections);
  }

  /** Trusted application code uses this snapshot to run services. */
  public raw(): ConfigMap {
    return this.requireCurrent().raw();
  }

  public layers({
    redacted: mask = true,
  }: { readonly redacted?: boolean } = {}): ResolvedAppConfigLayers {
    const { sources, store } = this.candidate;
    const expose = (values: ConfigMap): ConfigMap =>
      mask ? this.redact(values) : new Config({}, values).raw();
    return {
      defaults: expose(this.defaults.raw()),
      file: expose(sources.file),
      deployment: sources.deployment.map((source) => ({
        ...source,
        values: expose(source.values),
      })),
      store: mask
        ? this.redact(store.raw(), this.candidate.desired.raw())
        : expose(store.raw()),
      env: expose(sources.env),
      overrides: expose(
        mergedConfig(new Config(), sources.deployed, sources.env).raw(),
      ),
    };
  }

  public desired(): ConfigMap {
    return this.redact(this.candidate.desired.raw());
  }

  public isStored(path: string): boolean {
    return this.candidate.store.has(path);
  }

  public provenance(key: string): AppConfigProvenance | undefined;
  public provenance(): Readonly<Record<string, AppConfigProvenance>>;
  public provenance(
    key?: string,
  ):
    | AppConfigProvenance
    | Readonly<Record<string, AppConfigProvenance>>
    | undefined {
    const { desired, sources, store } = this.candidate;
    const stored = store.raw();
    if (key !== undefined) {
      return desired.get(key) === undefined
        ? undefined
        : this.provenanceOf(key, sources, stored);
    }
    // A key below a secret-looking mapping can itself be a credential, so it is reported by its public parent.
    return Object.fromEntries(
      [
        ...new Set(
          leafEntries(desired.raw()).map(([path]) => this.publicPath(path)),
        ),
      ].map((path) => [path, this.provenanceOf(path, sources, stored)]),
    );
  }

  private provenanceOf(
    key: string,
    sources: LoadedConfigSources,
    stored: ConfigMap,
  ): AppConfigProvenance {
    return this.runtimeOverrideFor(key) === undefined
      ? provenanceFor(key, sources, stored)
      : { source: 'runtime' };
  }

  /** The replaced path that covers `key`, if any: `queue` covers `queue.adapter`. */
  private runtimeOverrideFor(key: string): string | undefined {
    for (const replaced of this.runtimeOverrides.keys()) {
      if (key === replaced || key.startsWith(`${replaced}.`)) return replaced;
    }
    return undefined;
  }

  public status(): AppConfigStatus {
    return {
      revision: this.observedRevision ?? this.snapshot.revision,
      store: {
        name: this.store?.name ?? 'none',
        shared: this.store?.shared ?? false,
      },
      pendingRestart: [...this.pendingRestart],
      pendingRestartAll: [...this.pendingRestartAll],
      errors: [...this.issues],
      warnings: [...this.warnings],
    };
  }

  public sectionMetadata(): readonly ConfigSectionMeta[] {
    const names = new Set([
      ...Object.keys(this.defaults.raw()),
      ...this.sections.keys(),
    ]);
    return [...names].map((section) => ({
      section,
      bootstrap: this.sections.get(section)?.bootstrap ?? false,
    }));
  }

  public namedEntries(): readonly ConfigNamedEntryGroup[] {
    const known = this.candidate.known.raw();
    return [...this.sections].flatMap(([section, rules]) =>
      namedEntryGroups(
        section,
        rules,
        Boolean(this.store),
        (path) => this.isLocked(path, known),
        (path, value, variant) => {
          const match = scopedVariantOf(rules, path.slice(section.length + 1));
          const context = match
            ? {
                entries: {
                  [[section, match.entryPath, match.by].join('.')]: variant,
                },
              }
            : undefined;
          return (
            this.isSensitive(path, value, context) || this.concealsValue(value)
          );
        },
      ),
    );
  }

  public manifest(
    example: ConfigMap = this.candidate.known.raw(),
    sections?: readonly string[],
  ): ConfigManifest {
    return buildConfigManifest(
      this.sections,
      this.defaults.raw(),
      example,
      sections,
      (_path, value) => this.concealsValue(value),
    );
  }

  public async preview(
    filePath: string,
    text?: string,
  ): Promise<AppConfigPreview> {
    let replacement = configFileSource(filePath);
    if (text !== undefined) {
      replacement = {
        ...replacement,
        provider: {
          ...replacement.provider,
          read: async () => ({ kind: 'bytes', value: Buffer.from(text) }),
        },
      };
    }
    const sources = [...this.sources];
    const replacementPath = path.resolve(replacement.filePath);
    const matchingFile = sources.findIndex(
      ({ filePath }) =>
        filePath !== undefined && path.resolve(filePath) === replacementPath,
    );
    const replaceAt =
      matchingFile === -1
        ? sources.findIndex(({ filePath }) => filePath !== undefined)
        : matchingFile;
    if (replaceAt === -1) sources.push(replacement);
    else sources.splice(replaceAt, 1, replacement);
    const candidate = this.compose(
      await loadConfigSources(sources),
      this.snapshot,
    );
    const diff = this.diff(candidate);
    const stored = candidate.store.raw();
    const shadowed = leafEntries(this.redact(candidate.sources.file)).flatMap(
      ([key]) => {
        const origin = provenanceFor(key, candidate.sources, stored);
        return origin.source === 'store' || origin.source === 'env'
          ? [
              {
                path: key,
                by: origin.source,
                ...('variable' in origin && origin.variable
                  ? { variable: origin.variable }
                  : {}),
              },
            ]
          : [];
      },
    );
    return {
      desired: this.redact(candidate.desired.raw()),
      issues: [
        ...candidate.warnings,
        ...(await this.refusableIssues(
          await this.validateTransition(candidate, diff),
        )),
      ],
      applied: diff.applied,
      pendingRestart: diff.pendingRestart,
      pendingRestartAll: diff.pendingRestartAll,
      shadowed,
    };
  }

  public isSensitive(
    key: string,
    value?: unknown,
    context?: ConfigSensitivityContext,
  ): boolean {
    const [section, ...parts] = key.split('.');
    const rules = this.sections.get(section) ?? noRules;
    const relative = parts.join('.');
    const match = scopedVariantOf(rules, relative);
    const selector = match && [section, match.entryPath, match.by].join('.');
    const selected = selector
      ? (context?.entries?.[selector] ?? this.candidate?.desired.get(selector))
      : undefined;
    // A known value is judged by the secret paths that name it and, for a list or mapping, by its actual children.
    // Asking whether a pattern could match somewhere below it would mark every value a globstar pattern such as
    // `channels.*.**.secret` passes through, such as a channel's `templates` or a list of recipients. Only a path
    // whose value is unknown is sensitive when a secret could be below it.
    // A declared scalar, such as `mailers.default`, holds nothing below it, so a secret pattern under a sibling
    // wildcard (`*.apiKey`) never reaches it even while it has no value.
    const scalar = ['string', 'number', 'boolean'].includes(
      configFieldFor(rules, relative, selected)?.type ?? '',
    );
    if (
      value === undefined && !scalar
        ? overlapsSecret(rules, relative, selected)
        : isSecret(rules, relative, selected)
    )
      return true;
    if (
      !Array.isArray(value) &&
      !isConfigMapping(value) &&
      isVisibleConfigLeaf(rules, relative, selected)
    )
      return false;
    if (isSecretName(rules, key, isConfigMapping(value))) return true;
    if (Array.isArray(value) || isConfigMapping(value))
      return Object.entries(value).some(
        ([part, child]) =>
          child !== undefined &&
          this.isSensitive(`${key}.${part}`, child, context),
      );
    return prefixes(key, false).some((parent) =>
      isSecretName(rules, parent, true),
    );
  }

  /** Whether a public or secret pattern of the section names `key`'s last part literally, as `keys.*.key` does. */
  private namesField(key: string, sectionValue: unknown): boolean {
    const [section, ...parts] = key.split('.');
    const rules = this.sections.get(section);
    if (!rules || parts.length === 0) return false;
    const relative = parts.join('.');
    const match = scopedVariantOf(rules, relative, sectionValue);
    if (
      match?.scoped &&
      (match.scoped.secret.includes(match.field) ||
        match.scoped.visibleLeaves.includes(match.field))
    )
      return true;
    return [...rules.public, ...rules.secret].some(
      (pattern) =>
        pattern.split('.').at(-1) === parts.at(-1) &&
        matchesConfigPath(pattern, relative),
    );
  }

  private isVisibleLeaf(key: string, sectionValue: unknown): boolean {
    const [section, ...parts] = key.split('.');
    return isVisibleConfigLeaf(
      this.sections.get(section) ?? noRules,
      parts.join('.'),
      sectionValue,
    );
  }

  /**
   * The part of `key` that may be shown: the path up to the nearest parent that is secret, such as `provider.apiKeys`
   * for `provider.apiKeys.sk-…`, because a key below it can itself be a credential. A published leaf, a secret leaf and
   * an ordinary path keep their full path. Diffs, status, update results, audit records, provenance and validation
   * issues name paths this way, as the items do.
   */
  public publicPath(key: string): string {
    return this.shownPath(key, this.candidate?.desired.get(key.split('.')[0]));
  }
  private shownPath(key: string, sectionValue: unknown): string {
    const parts = key.split('.');
    const rules = this.sections.get(parts[0]);
    const relative = parts.slice(1).join('.');
    // A contradictory public declaration must still name the offending field in diagnostics.
    if (
      rules &&
      (rules.public.includes(relative) ||
        isVisibleConfigLeaf(rules, relative, sectionValue))
    )
      return key;
    for (let length = 1; length < parts.length; length += 1) {
      const prefix = parts.slice(0, length).join('.');
      if (
        isSecretName(rules, prefix, true) ||
        (rules !== undefined &&
          length > 1 &&
          isSecret(rules, parts.slice(1, length).join('.'), sectionValue))
      )
        return prefix;
    }
    return key;
  }

  private foldPaths(paths: readonly string[]): string[] {
    return [...new Set(paths.map((path) => this.publicPath(path)))];
  }

  /**
   * Whether a stored value must be sealed: a sensitive path, or a value holding a connection string with a credential,
   * such as `redis://:secret@host`. Stores seal on write and expect a sealed value on read by this same judgment, so a
   * value is never written in plain text and read back as plain text where a sealed one belongs. Unlike `conceals`, it
   * leaves out copies of secrets held elsewhere, which change when other values change.
   */
  public requiresSealing(
    key: string,
    value?: unknown,
    context?: ConfigSensitivityContext,
  ): boolean {
    return this.isSensitive(key, value, context) || carriesCredential(value);
  }

  /**
   * Whether a value must not leave the application in plain text: a sensitive path, a connection string carrying a
   * credential, or a copy of a secret held elsewhere in the configuration. `app.config.items()`, `config get` and
   * store exports share this judgment.
   */
  public conceals(key: string, value: unknown): boolean {
    return this.isSensitive(key, value) || this.concealsValue(value);
  }

  private concealsValue(value: unknown): boolean {
    if (carriesCredential(value)) return true;
    const copies = this.secretCopies();
    const visit = (entry: unknown): boolean =>
      typeof entry === 'string'
        ? copies.has(entry)
        : Array.isArray(entry) || isConfigMapping(entry)
          ? Object.values(entry).some(visit)
          : false;
    return visit(value);
  }

  /** Secrets long enough to be distinctive, from every layer, so a copy of one in an ordinary field stays hidden. */
  private secretCopies(): ReadonlySet<string> {
    const { candidate } = this;
    const current = this.requireCurrent();
    if (
      this.copiesCache?.candidate === candidate &&
      this.copiesCache.current === current
    )
      return this.copiesCache.copies;
    const copies = new Set<string>();
    const remember = (value: string): void => {
      if (value.length >= minimumEmbeddedSecret) copies.add(value);
    };
    const scan = (
      key: string,
      value: unknown,
      context: ConfigSensitivityContext,
    ): void => {
      if (Array.isArray(value)) {
        value.forEach((entry, index) => {
          if (!containsFunction(entry)) scan(`${key}.${index}`, entry, context);
        });
        return;
      }
      if (isConfigMapping(value)) {
        for (const [part, entry] of Object.entries(value))
          scan(`${key}.${part}`, entry, context);
        return;
      }
      if (typeof value !== 'string') return;
      if (this.isSensitive(key, value, context)) remember(value);
      redactConnection(value, remember);
    };
    for (const layer of [
      candidate.desired.raw(),
      current.raw(),
      candidate.store.raw(),
      mergedConfig(this.defaults, candidate.sources.deployed).raw(),
    ]) {
      const leaves = leafEntries(layer);
      const context = this.hasScopedVariants
        ? { entries: Object.fromEntries(leaves) }
        : {};
      for (const [key, value] of leaves) scan(key, value, context);
    }
    this.copiesCache = { candidate, current, copies };
    return copies;
  }

  public setRuntimeHooks(hooks: AppConfigRuntimeHooks): void {
    this.hooks = { ...this.hooks, ...hooks };
  }

  /** The standard `/api` error for an error `update()` or `requestRestart()` threw, or `undefined` for any other. */
  public async toApiError(error: unknown): Promise<ApiError | undefined> {
    return this.hooks.toApiError?.(error);
  }

  /** Asks the registered restart orchestrator to restart for the settings online instances wait for. */
  public async requestRestart(
    request: ConfigRestartRequest,
  ): Promise<ConfigRestartResult> {
    if (!this.hooks.requestRestart)
      throw new ConfigRestartError(
        'CONFIG_RESTART_UNAVAILABLE',
        'No application runs this configuration. Restart the application instances by hand.',
      );
    return this.hooks.requestRestart(request);
  }

  /**
   * Reads the store and makes its values part of the configuration. An invalid result refuses to attach, as startup
   * must; `allowInvalid` attaches it anyway and reports the errors in `status()`, so a command that never starts the
   * application can still repair the store, clear it or report its status.
   */
  public attachStore(
    store?: ConfigStore,
    {
      previewRestart = false,
      allowInvalid = false,
      availableStores,
    }: {
      readonly previewRestart?: boolean;
      readonly allowInvalid?: boolean;
      readonly availableStores?: readonly string[];
    } = {},
  ): Promise<void> {
    return this.enqueue(async () => {
      if (this.attached) return;
      const snapshot = store ? await this.readStore(store) : emptyStore;
      const candidate = this.compose(this.candidate.sources, snapshot);
      const issues = toleratedIssues(await this.validateCandidate(candidate));
      this.issues = issues.filter(isBlockingIssue);
      if (this.issues.length && !allowInvalid)
        throw new AppConfigInvalidError(issues);
      const startupWarnings: AppConfigWarning[] = [];
      // Warn when deployment or environment explicitly requests a non-`none` store without a registered backend.
      const selected = mergedConfig(
        new Config(),
        candidate.sources.deployed,
        candidate.sources.env,
      ).get('config.store.type');
      if (!store && typeof selected === 'string' && selected !== 'none') {
        const available =
          availableStores && availableStores.length > 0
            ? ` (registered: ${availableStores.join(', ')})`
            : '';
        startupWarnings.push(
          warning(
            'CONFIG_STORE_DISABLED',
            'config.store.type',
            `Configuration store "${selected}" is not registered${available}. Runtime writes are disabled.`,
          ),
        );
      }
      // Without a store an early read cannot miss a stored value.
      for (const section of store ? this.earlyReads : []) {
        startupWarnings.push(
          warning(
            'CONFIG_READ_BEFORE_STORE',
            section,
            'A writable section was read before the configuration store was attached.',
          ),
        );
      }
      if (previewRestart) {
        const diff = this.diff(candidate);
        this.pendingRestart = diff.pendingRestart;
        this.pendingRestartAll = diff.pendingRestartAll;
      }
      this.store = store;
      this.attached = true;
      this.snapshot = snapshot;
      this.candidate = candidate;
      this.current = candidate.desired;
      this.startupEnv = candidate.sources.env;
      this.warnings = [
        ...startupWarnings,
        ...candidate.warnings,
        ...warningsOf(issues),
      ];
      this.reportWarnings(this.warnings);
    });
  }

  public async update(
    changes: readonly ConfigChange[],
    options: AppConfigUpdateOptions,
  ): Promise<AppConfigUpdateResult> {
    const result = await this.enqueue(() =>
      this.performUpdate(changes, options),
    );
    // Every committed write passes here, whoever calls update, so other instances hear of it and node status follows.
    if (!result.dryRun && this.hooks.afterUpdate) {
      try {
        await this.hooks.afterUpdate({
          revision: result.revision,
          changed: result.changed,
        });
      } catch {
        this.reportWarnings([
          warning(
            'CONFIG_NOTIFY_FAILED',
            'config',
            'Could not announce a configuration change; other instances apply it at their next poll.',
          ),
        ]);
      }
    }
    return result;
  }

  public subscribe<TValue>(
    namespace: string,
    listener: AppConfigChangeListener<TValue>,
  ): () => void {
    const listeners = this.listeners.get(namespace) ?? new Set();
    listeners.add(listener as AppConfigChangeListener<unknown>);
    this.listeners.set(namespace, listeners);
    return (): void => {
      listeners.delete(listener as AppConfigChangeListener<unknown>);
    };
  }

  public beforeChange(listener: AppConfigBeforeChangeListener): () => void {
    this.beforeChangeListeners.add(listener);
    return (): void => {
      this.beforeChangeListeners.delete(listener);
    };
  }

  public reload(): Promise<AppConfigReloadResult> {
    // Checked before the shared pending reload is reused, which may already be queued behind the notifying operation.
    // The refusal is never cached, so later reloads from outside a subscriber still run.
    if (notifying.getStore() === this)
      return Promise.reject(subscriberReentry());
    this.reloadPromise ??= this.enqueue(async () => {
      // A request arriving during this read gets one trailing pass.
      this.reloadPromise = undefined;
      const startedAt = Date.now();
      const sources = await loadConfigSources(this.sources);
      const snapshot = this.store
        ? await this.readStore(this.store)
        : this.snapshot;
      try {
        const { changedNamespaces } = await this.reconcile(sources, snapshot);
        this.logger?.debug(
          { changedNamespaces, durationMs: Date.now() - startedAt },
          'App configuration reloaded',
        );
        return { changedNamespaces };
      } finally {
        if (this.hooks.afterReload) {
          try {
            await this.hooks.afterReload();
          } catch {
            this.logger?.warn?.('Could not run the configuration reload hook.');
          }
        }
      }
    });
    return this.reloadPromise;
  }

  private enqueue<T>(run: () => Promise<T>): Promise<T> {
    // A subscriber runs inside the queue, so awaiting another queued operation from it would wait for itself.
    if (notifying.getStore() === this)
      return Promise.reject(subscriberReentry());
    const next = this.queue.then(run);
    this.queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  private initialize(sources: LoadedConfigSources): void {
    this.candidate = this.compose(sources, emptyStore);
    this.current = this.candidate.desired;
    this.startupEnv = sources.env;
  }

  private compose(
    sources: LoadedConfigSources,
    snapshot: ConfigStoreSnapshot,
  ): ConfigCandidate {
    const known = mergedConfig(this.defaults, sources.deployed, sources.env);
    const beforeEnv = mergedConfig(this.defaults, sources.deployed);
    const store = new Config();
    const warnings: AppConfigWarning[] = [];
    // Entries the store writes whole, by root, with their variant rule.
    const replaced = new Map<string, ConfigVariantRule>();
    normalizeNotificationChannelAliases(known);
    const knownValues = known.raw();
    for (const [key, value] of Object.entries(snapshot.entries)) {
      const knownValue = configValueAt(knownValues, key);
      const [section, ...parts] = key.split('.');
      const rules = this.sections.get(section) ?? noRules;
      const relative = parts.join('.');
      const sectionValue = configValueAt(knownValues, section);
      const entry = dynamicEntryOf(rules, relative);
      if (entry) {
        const root = section + '.' + entry.path;
        const selector = root + '.' + entry.variant.by;
        const stored = snapshot.entries[selector];
        if (
          acceptsEntryLeaf(
            rules,
            entry,
            stored ?? configValueAt(knownValues, selector),
          ) &&
          !(entry.protected && entry.field === entry.variant.by)
        ) {
          // A discriminator belongs to a whole entry write. Never merge the old variant's deployment fields into it.
          if (entry.field === entry.variant.by) {
            if (beforeEnv.get(selector) !== value) beforeEnv.delete(root);
            replaced.set(root, entry.variant);
          }
          store.set(key, value);
          continue;
        }
      }
      // Existing overrides survive a deployment lock. An absent leaf needs an explicit declaration.
      if (
        entry ||
        (knownValue === undefined &&
          readonlyReason(rules, relative, { value: sectionValue }) !==
            undefined) ||
        isConfigMapping(knownValue) ||
        typeof knownValue === 'function' ||
        rules.bootstrap ||
        variantOf(rules, sectionValue, relative)?.status === 'selector'
      ) {
        warnings.push(
          warning(
            'CONFIG_STORE_ORPHAN',
            this.publicPath(key),
            'Ignored a configuration store entry without an eligible deployment path.',
          ),
        );
        continue;
      }
      store.set(key, value);
    }
    for (const { path, reason } of snapshot.unsealable ?? []) {
      warnings.push(
        warning(
          'CONFIG_STORE_UNSEALABLE',
          this.publicPath(path),
          `${unsealableReasons[reason]}, so the value below the store applies. Set it again, or unset it to restore the default.`,
        ),
      );
    }
    const desired = mergedConfig(beforeEnv, store.raw(), sources.env);
    // A whole entry write replaces the entry: a field an inherited layer, such as an environment variable mapped for
    // another provider, sets but the effective variant does not accept is left out instead of failing validation.
    // The effective variant is the one after the environment applies, which may select another provider than the store.
    for (const [root, variant] of replaced) {
      const value = desired.get(root);
      if (!isConfigMapping(value)) continue;
      const selected = own(value, variant.by);
      if (typeof selected !== 'string') continue;
      const fields = own(variant.fields, selected);
      if (!fields) continue;
      const aliases = variant.aliases && own(variant.aliases, selected);
      const prune = (mapping: ConfigMap, prefix: string) => {
        for (const [field, child] of Object.entries(mapping)) {
          const relative = prefix + field;
          if (
            relative === variant.by ||
            acceptsVariantField(fields, relative) ||
            (aliases && own(aliases, relative) !== undefined)
          )
            continue;
          if (
            isConfigMapping(child) &&
            fields.some((accepted) => accepted.startsWith(relative + '.'))
          )
            prune(child, relative + '.');
          else desired.delete(root + '.' + relative);
        }
      };
      prune(value, '');
    }
    for (const [key, value] of this.runtimeOverrides) desired.set(key, value);
    normalizeNotificationChannelAliases(desired);
    return { sources, known, store, desired, warnings };
  }

  private async validateCandidate(
    candidate: ConfigCandidate,
  ): Promise<readonly ConfigIssue[]> {
    const { desired, sources, store } = candidate;
    const overrides = mergedConfig(
      new Config(),
      sources.deployed,
      store.raw(),
      sources.env,
    );
    const values = desired.raw();
    // Variant checks also count runtime replacements as explicit fields, so a replaced entry is not compared with
    // inherited defaults. Custom validators still see only source, store and environment fields as user-supplied.
    let explicitValues: ConfigMap | undefined;
    if (this.runtimeOverrides.size) {
      const explicit = overrides.copy();
      for (const [key, value] of this.runtimeOverrides)
        explicit.set(key, value);
      explicitValues = explicit.raw();
    }
    const issues = await validateConfigSections(
      values,
      overrides.raw(),
      this.defaults.raw(),
      this.sections,
      explicitValues,
      store.raw(),
      mergedConfig(new Config(), sources.deployed, sources.env).raw(),
    );
    // Validator messages are developer-authored and may quote values. Never echo a secret in diagnostics.
    const secrets = new Map<string, SecretMatch>();
    const shortSecretPaths = new Set<string>();
    const rememberText = (text: string): void => {
      const mode: SecretMatch =
        text.length >= minimumEmbeddedSecret ? 'anywhere' : 'word';
      const previous = secrets.get(text);
      if (!previous || secretMatchRank[mode] > secretMatchRank[previous])
        secrets.set(text, mode);
    };
    const collect = (
      layer: ConfigMap,
      entry: unknown,
      key: string,
      sensitive = false,
      listItem = false,
    ): void => {
      const [section, ...parts] = key.split('.');
      const declared = this.sections.get(section);
      const sectionValue = configValueAt(layer, section);
      const hidden =
        sensitive ||
        (declared && isSecret(declared, parts.join('.'), sectionValue)) ||
        isSecretName(declared, key, isConfigMapping(entry));
      // A declared non-secret scalar stays readable in messages.
      if (
        !isConfigMapping(entry) &&
        !Array.isArray(entry) &&
        this.isVisibleLeaf(key, sectionValue)
      )
        return;
      if (isConfigMapping(entry) || Array.isArray(entry)) {
        const isList = Array.isArray(entry);
        for (const [part, child] of Object.entries(entry)) {
          if (isList && containsFunction(child)) continue;
          const childKey = key ? `${key}.${part}` : part;
          // A key an issue path folds into its public parent can be a credential itself, such as
          // `apiKeys['sk-…']`, `apiKeys.tenant['sk-…']` or `tokens[0]['sk-…']`, so a message that quotes it is masked
          // too, whatever value it holds. Only a declared field name stays readable: a key the code defaults hold, one
          // a public or secret pattern of the section names, or the numeric `version` that identifies a list item.
          if (
            isConfigMapping(entry) &&
            key !== '' &&
            this.shownPath(childKey, sectionValue) !== childKey &&
            !this.defaults.has(childKey) &&
            !this.namesField(childKey, sectionValue) &&
            !(listItem && part === 'version' && typeof child === 'number')
          )
            rememberText(part);
          collect(layer, child, childKey, hidden, isList);
        }
        return;
      }
      if (
        !hidden ||
        !['string', 'number', 'bigint'].includes(typeof entry) ||
        entry === ''
      )
        return;
      const text = String(entry);
      const match =
        declared && scopedVariantOf(declared, parts.join('.'), sectionValue);
      const ownField =
        match?.scoped?.secret.includes(match.field) ||
        isSecretPath(key) ||
        (declared?.secret.some((pattern) =>
          matchesConfigPath(pattern, parts.join('.')),
        ) ??
          false);
      const declaredParent =
        declared !== undefined &&
        isSecret(declared, parts.join('.'), sectionValue);
      // A number is protected at any length when its own field is a secret, such as a declared `pin`, or when it sits
      // below an object the section declares secret, such as `credentials.code`. A key's `version` there identifies
      // the key rather than protecting it, and a short number below a parent whose name only looks secret is ordinary.
      const numeric = typeof entry !== 'string';
      const protectedValue =
        ownField ||
        (declaredParent && !(numeric && parts.at(-1) === 'version'));
      if (numeric && !protectedValue && text.length < minimumEmbeddedSecret)
        return;
      // A value below an object the section declares secret is as protected as a declared field. A value only below a
      // parent whose name looks secret, such as a flag under `emailAndPassword`, is masked as a whole value and keeps
      // the validator's message.
      const mode: SecretMatch =
        text.length >= minimumEmbeddedSecret || (protectedValue && !numeric)
          ? 'anywhere'
          : protectedValue
            ? 'number'
            : 'word';
      const previous = secrets.get(text);
      if (!previous || secretMatchRank[mode] > secretMatchRank[previous])
        secrets.set(text, mode);
      if (
        protectedValue &&
        !match?.scoped &&
        text.length < minimumEmbeddedSecret
      )
        shortSecretPaths.add(key);
    };
    collect(values, values, '');
    // A secret an environment variable overrides, or one the store hides, can still be quoted from another field.
    const hiddenLayers = [
      store.raw(),
      mergedConfig(this.defaults, sources.deployed).raw(),
    ];
    for (const layer of hiddenLayers) collect(layer, layer, '');
    // Credentials inside connection strings, whichever field holds them.
    for (const layer of [values, ...hiddenLayers])
      eachString(layer, (text) =>
        redactConnection(text, (secret) => {
          if (secret !== '') rememberText(secret);
        }),
      );
    // A key below a secret parent can itself be a credential, so an issue names the public parent instead.
    const shownPath = (issue: ConfigIssue): ConfigIssue => ({
      ...issue,
      path: this.shownPath(
        issue.path,
        configValueAt(values, issue.path.split('.')[0]),
      ),
    });
    if (secrets.size === 0) return issues.map(shownPath);
    const escape = (value: string): string =>
      value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    const ordered = [...secrets.keys()].sort(
      (left, right) => right.length - left.length,
    );
    // A secret that is long enough to be distinctive, or a protected string (a short code, say), is masked wherever it
    // appears, even inside a longer token such as `PIN123`. A short protected number is masked wherever it is not part
    // of a longer number, so `code7` hides the 7 while `version 2` or `17` stay intact. A short value that is only below
    // a secret-looking name, such as a one-letter cookie name, is masked as a whole value so words stay readable.
    const pattern = new RegExp(
      ordered
        .map((value) =>
          secrets.get(value) === 'anywhere'
            ? escape(value)
            : secrets.get(value) === 'number'
              ? `(?<!\\p{N})${escape(value)}(?!\\p{N})`
              : `(?<![\\p{L}\\p{N}])${escape(value)}(?![\\p{L}\\p{N}])`,
        )
        .join('|'),
      'gu',
    );
    const redact = (text: string): string => text.replace(pattern, redacted);
    return issues.map(({ message, fix, ...issue }) =>
      // An issue about a short secret itself could quote it inside other text, so it gets a message without the value.
      shownPath(
        shortSecretPaths.has(issue.path)
          ? { ...issue, message: 'has an invalid value.' }
          : {
              ...issue,
              message: redact(message),
              ...(fix ? { fix: redact(fix) } : {}),
            },
      ),
    );
  }

  private redact(values: ConfigMap, fallback?: ConfigMap): ConfigMap {
    // A store row may override a single field of an entry declared by the deployment.
    const scope = (
      section: string,
      relative: string,
      rules: AppConfigRules | undefined,
    ) => {
      const value = configValueAt(values, section);
      const match = fallback && rules && scopedVariantOf(rules, relative);
      return match &&
        configValueAt(value, match.entryPath + '.' + match.by) === undefined
        ? configValueAt(fallback, section)
        : value;
    };
    /**
     * Only explicitly visible leaves survive a secret-looking parent such as `emailAndPassword`.
     * Other keys may themselves be credentials, as in `apiKeys['sk-…']: true`.
     */
    const visible = (
      value: ConfigValue,
      key: string,
    ): ConfigValue | undefined => {
      const [section, ...parts] = key.split('.');
      const rules = this.sections.get(section);
      if (
        rules &&
        isSecret(rules, parts.join('.'), scope(section, parts.join('.'), rules))
      )
        return undefined;
      if (!isConfigMapping(value))
        return this.isVisibleLeaf(
          key,
          scope(section, parts.join('.'), rules),
        ) && !Array.isArray(value)
          ? mask(value)
          : undefined;
      const entries = Object.entries(value).flatMap(([part, child]) => {
        const shown = visible(child, `${key}.${part}`);
        return shown === undefined ? [] : [[part, shown] as const];
      });
      return entries.length ? Object.fromEntries(entries) : undefined;
    };
    const visit = (value: ConfigValue, key: string): ConfigValue => {
      const [section, ...parts] = key.split('.');
      const rules = this.sections.get(section);
      if (
        key &&
        rules &&
        isSecret(rules, parts.join('.'), scope(section, parts.join('.'), rules))
      )
        return redacted;
      if (isSecretName(rules, key, isConfigMapping(value)))
        return visible(value, key) ?? redacted;
      if (isConfigMapping(value)) {
        return Object.fromEntries(
          Object.entries(value).map(([part, child]) => [
            part,
            visit(child, key ? `${key}.${part}` : part),
          ]),
        );
      }
      if (Array.isArray(value))
        return (value as readonly ConfigValue[]).map((entry, index) =>
          visit(entry, `${key}.${index}`),
        );
      return mask(value);
    };
    const mask = (value: ConfigValue): ConfigValue => {
      // A copy of a secret in an ordinary field stays hidden, and a connection string loses its credentials.
      if (typeof value === 'string')
        return copies().has(value) ? redacted : redactConnection(value);
      return value;
    };
    let secretCopies: ReadonlySet<string> | undefined;
    const copies = () => (secretCopies ??= this.secretCopies());
    return visit(values, '') as ConfigMap;
  }

  private reportWarnings(warnings: readonly AppConfigWarning[]): void {
    for (const issue of warnings) {
      const message = `${issue.code ? issue.code + ': ' : ''}${issue.path} ${issue.message}`;
      if (this.logger?.warn) this.logger.warn(message);
      else console.warn(message);
    }
  }

  private async readStore(store: ConfigStore): Promise<ConfigStoreSnapshot> {
    try {
      return await store.read();
    } catch (error) {
      if (error instanceof ConfigStoreError) throw error;
      throw new ConfigStoreUnavailableError();
    }
  }

  private async performUpdate(
    changes: readonly ConfigChange[],
    options: AppConfigUpdateOptions,
  ): Promise<AppConfigUpdateResult> {
    const { store } = this;
    const sources = await loadConfigSources(this.sources);
    const snapshot = store ? await this.readStore(store) : this.snapshot;
    const previous = this.compose(sources, snapshot);
    const known = previous.known.raw();
    const desired = previous.desired.raw();
    const { changes: requested, expanded } = expandEntryChanges(
      changes,
      this.sections,
      snapshot,
      desired,
      (path, selector) => this.isLocked(path, known, desired, selector),
    );
    // An entry the configuration ignores, or one it could not decrypt, can always be removed, so a store copied from
    // another environment can be cleaned up even where its paths are no longer writable.
    const ignored = new Set([
      ...Object.keys(snapshot.entries).filter(
        (path) => previous.store.get(path) === undefined,
      ),
      ...(snapshot.unsealable ?? []).map(({ path }) => path),
    ]);
    const refusals: AppConfigPathRefusal[] = [];
    const shadowedByEnv = new Map<string, string | undefined>();
    for (const { path, op } of requested) {
      const reason =
        expanded.has(path) || (op === 'unset' && ignored.has(path))
          ? undefined
          : this.refusalFor(path, known, Boolean(store), desired);
      // A refusal echoes the path the caller sent.
      if (reason) refusals.push({ path, reason });
      else if (configValueAt(sources.env, path) !== undefined) {
        const origin = provenanceFor(path, sources, {});
        shadowedByEnv.set(
          path,
          origin.source === 'env' ? origin.variable : undefined,
        );
      }
    }
    if (!store)
      throw new ConfigStoreError(
        'CONFIG_STORE_DISABLED',
        'Runtime configuration writes are disabled.',
        refusals,
      );
    if (refusals.length)
      throw new ConfigStoreError(
        'CONFIG_PATH_NOT_WRITABLE',
        'One or more configuration paths are read-only.',
        refusals,
      );
    const entries = applyConfigStoreChanges(snapshot.entries, requested);
    for (const change of requested) {
      if (change.op === 'unset') continue;
      const value = configStoreValue(change.value);
      const dynamic = this.dynamicPath(change.path);
      const selector =
        dynamic &&
        change.path.split('.')[0] +
          '.' +
          dynamic.path +
          '.' +
          dynamic.variant.by;
      const switching =
        selector &&
        expanded.has(change.path) &&
        entries[selector] !== configValueAt(desired, selector);
      const original = switching
        ? undefined
        : configValueAt(dynamic ? desired : known, change.path);
      if (
        ((original === undefined && Array.isArray(value) && !dynamic) ||
          (original !== undefined &&
            original !== null &&
            (value === null ||
              typeof original !== typeof value ||
              Array.isArray(original) !== Array.isArray(value)))) &&
        !this.acceptsTypes(change.path, desired, original, value)
      ) {
        throw new ConfigStoreError(
          'CONFIG_TYPE_MISMATCH',
          'The configuration value must keep its type.',
          { path: change.path },
        );
      }
      if (
        store.supportsSecrets === false &&
        this.requiresSealing(change.path, value, { entries })
      ) {
        throw new ConfigStoreError(
          'CONFIG_SECRET_REQUIRES_SEALED_STORE',
          'Use a sealed configuration store for sensitive values.',
          { path: change.path },
        );
      }
    }
    // A write replaces or removes an entry the store could not decrypt without opening it.
    const unsealable = new Set(
      snapshot.unsealable?.map(({ path }) => path) ?? [],
    );
    const proposed = this.compose(sources, {
      ...snapshot,
      entries,
      unsealable: snapshot.unsealable?.filter(
        ({ path }) => !requested.some((change) => change.path === path),
      ),
    });
    const preview = this.diff(proposed);
    const issues = await this.refusableIssues(
      await this.validateTransition(proposed, preview),
    );
    if (issues.some((issue) => issue.level === 'error'))
      throw new AppConfigInvalidError(issues);
    const changed = requested
      .map(({ path }) => path)
      .filter(
        (path) =>
          unsealable.has(path) ||
          !isDeepStrictEqual(snapshot.entries[path], entries[path]) ||
          // Switching variants can change how an otherwise identical row must be sealed.
          (expanded.has(path) &&
            entries[path] !== undefined &&
            this.requiresSealing(path, entries[path], {
              entries: snapshot.entries,
            }) !== this.requiresSealing(path, entries[path], { entries })),
      );
    const shadowedEntries = requested.flatMap(({ path }) =>
      shadowedByEnv.has(path)
        ? [
            {
              path: this.publicPath(path),
              ...(shadowedByEnv.get(path)
                ? { variable: shadowedByEnv.get(path) }
                : {}),
            },
          ]
        : this.hostShadows(path)
          ? [{ path, variable: 'hostedPolicy' }]
          : this.runtimeOverrideFor(path) !== undefined
            ? [{ path: this.publicPath(path), variable: 'runtimeOverride' }]
            : [],
    );
    const shadowed = [
      ...new Map(
        shadowedEntries.map((entry) => [JSON.stringify(entry), entry]),
      ).values(),
    ];
    // Results and audit records name each path by its public part, as the items do.
    const shownChanged = this.foldPaths(changed);
    const shownRequested = this.foldPaths(requested.map(({ path }) => path));
    // A stored value equal to the default no longer follows later default changes, which is rarely intended.
    const base = mergedConfig(this.defaults, sources.deployed).raw();
    const baseWarnings = requested.flatMap((change) =>
      change.op === 'set' &&
      isDeepStrictEqual(
        configValueAt(base, change.path),
        configStoreValue(change.value),
      )
        ? [
            warning(
              'CONFIG_STORE_EQUALS_BASE',
              this.publicPath(change.path),
              'The stored value equals the default, but stays stored and no longer follows the default. Run config unset --target store to follow the default.',
            ),
          ]
        : [],
    );
    // A preview against an older revision would describe changes the real write then refuses.
    if (options.expectedRevision !== snapshot.revision)
      throw new AppConfigRevisionConflictError(snapshot.revision);
    if (options.dryRun) {
      const { applied, pendingRestart, pendingRestartAll } = preview;
      return {
        revision: snapshot.revision,
        changed: shownChanged,
        applied,
        pendingRestart,
        pendingRestartAll,
        shadowed,
        warnings: [
          ...proposed.warnings,
          ...warningsOf(issues),
          ...baseWarnings,
        ],
        dryRun: true,
        ...takesEffect(shownRequested, shadowed, preview),
      };
    }
    let committed = snapshot;
    let settle: AppConfigChangeSettled | undefined;
    if (changed.length > 0) {
      const paths = new Set(changed);
      settle = await this.announce('update', snapshot.revision, preview);
      try {
        committed = await store.write(
          requested.filter(({ path }) => paths.has(path)),
          options,
        );
      } catch (error) {
        await settle?.(
          await this.outcomeOfFailure(store, error, snapshot.revision),
        );
        // Another writer won the race: report the revision this store now holds, whichever kind of store it is.
        if (
          error instanceof ConfigRevisionConflictError &&
          !(error instanceof AppConfigRevisionConflictError)
        ) {
          const current = await this.readStore(store).then(
            ({ revision }) => revision,
            () => undefined,
          );
          if (current !== undefined)
            throw new AppConfigRevisionConflictError(current);
        }
        if (error instanceof ConfigStoreError) throw error;
        throw new ConfigStoreUnavailableError();
      }
    }
    let reconciled: ConfigDiff;
    try {
      reconciled = await this.reconcile(sources, committed, changed.length > 0);
    } finally {
      // The store took it, even when the running configuration could not follow.
      await settle?.('committed');
    }
    const { applied, pendingRestart, pendingRestartAll } = reconciled;
    if (changed.length > 0) {
      const ops = new Map(
        requested.map(({ path, op }) => [this.publicPath(path), op]),
      );
      await this.recordAudit({
        action: 'update',
        paths: shownChanged,
        actor: options.actor,
        metadata: {
          ops: Object.fromEntries(
            shownChanged.map((path) => [path, ops.get(path)]),
          ),
          revision: { before: snapshot.revision, after: committed.revision },
        },
      });
    }
    return {
      revision: committed.revision,
      changed: shownChanged,
      applied,
      pendingRestart,
      pendingRestartAll,
      shadowed,
      warnings: [...this.warnings, ...baseWarnings],
      dryRun: false,
      ...takesEffect(shownRequested, shadowed, {
        applied,
        pendingRestart,
        pendingRestartAll,
      }),
    };
  }

  /** Records a configuration operation without values. A failure to record is reported but never fails the operation. */
  public async recordAudit(event: AppConfigAuditEvent): Promise<void> {
    try {
      if (this.hooks.audit) await this.hooks.audit(event);
      else
        this.logger?.info?.(
          { paths: event.paths, ...event.metadata },
          `config.${event.action}`,
        );
    } catch {
      this.reportWarnings([
        warning(
          'CONFIG_AUDIT_FAILED',
          'config',
          `Could not record config.${event.action}.`,
        ),
      ]);
    }
  }

  private dynamicPath(path: string) {
    const [section, ...parts] = path.split('.');
    const rules = this.sections.get(section);
    return rules && dynamicEntryOf(rules, parts.join('.'));
  }

  /** Whether deployment policy permits a store write, without consulting the backend. */
  public canWriteToStore(path: string): boolean {
    const known = this.candidate.known.raw();
    // Auto selection runs before the store opens. Route dynamic edits to the store for authoritative validation.
    const entry = this.dynamicPath(path);
    if (entry)
      return (
        entryWritable(
          this.sections.get(path.split('.')[0])!,
          entry.path,
          entry.variant.by,
        ) && !this.isLocked(path, known)
      );
    return this.refusalFor(path, known, true) === undefined;
  }

  /** Why a store write to `path` is refused, leaving out an environment variable, which only hides the stored value. */
  private refusalFor(
    path: string,
    known: ConfigMap,
    hasStore: boolean,
    desired: ConfigMap = known,
  ): ConfigReadonlyReason | undefined {
    const [section, ...parts] = path.split('.');
    const rules = this.sections.get(section) ?? noRules;
    const relative = parts.join('.');
    const sectionValue = configValueAt(
      dynamicEntryOf(rules, relative) ? desired : known,
      section,
    );
    return (
      readonlyReason(rules, relative, { value: sectionValue }) ??
      (this.isLocked(path, known, desired) ? 'locked' : undefined) ??
      (hasStore ? undefined : 'storeDisabled')
    );
  }

  private isLocked(
    path: string,
    known: ConfigMap,
    desired?: ConfigMap,
    selector?: string,
  ): boolean {
    const lockedPaths = [
      this.requireCurrent().get('config.locked'),
      configValueAt(known, 'config.locked'),
    ].flatMap((paths) =>
      Array.isArray(paths)
        ? paths.filter((entry): entry is string => typeof entry === 'string')
        : [],
    );
    if (!lockedPaths.length) return false;
    const locked = (key: string) =>
      lockedPaths.some(
        (pattern) =>
          matchesConfigPath(pattern, key) ||
          matchesConfigPath(pattern + '.**', key),
      );
    if (locked(path)) return true;
    const [section, ...parts] = path.split('.');
    const rules = this.sections.get(section);
    if (!rules?.scopedVariants) return false;
    // A replacement can select a different variant before the entry exists in the store.
    const match = scopedVariantOf(
      rules,
      parts.join('.'),
      selector ??
        (desired
          ? configValueAt(desired, section)
          : this.candidate.desired.get(section)),
    );
    if (!match?.scoped) return false;
    const canonical = [section, match.entryPath, match.field].join('.');
    return canonical !== path && locked(canonical);
  }

  public revisions(): AppConfigRevisions {
    const { sources } = this.candidate;
    return {
      store: this.status().revision,
      deployment: contentHash(withoutNodeIdentity(sources.deployed)),
      env: contentHash(withoutNodeIdentity(sources.env)),
    };
  }

  public items(): readonly AppConfigItem[] {
    const { desired, sources, store, known } = this.candidate;
    const desiredValues = desired.raw();
    const runningValues = this.requireCurrent().raw();
    const stored = store.raw();
    const knownValues = known.raw();
    const baseValues = mergedConfig(this.defaults, sources.deployed).raw();
    // Paths come from the redacted trees: a key below a secret-looking mapping can itself be a credential.
    const shown = this.redact(desiredValues);
    const shownRunning = this.redact(runningValues);
    const shownStore = this.redact(stored, desiredValues);
    const shownBase = this.redact(baseValues);
    const pending = new Set([
      ...this.pendingRestart,
      ...this.pendingRestartAll,
    ]);
    const copies = this.secretCopies();
    // An entry the store could not decrypt is still stored: a write replaces it and a reset removes it.
    const unsealable = new Set(
      (this.snapshot.unsealable ?? []).map(({ path }) => this.publicPath(path)),
    );
    // A secret copied into an ordinary field stays hidden, and a connection string loses its credentials.
    const mask = (value: unknown): unknown =>
      typeof value === 'string'
        ? copies.has(value)
          ? redacted
          : redactConnection(value)
        : Array.isArray(value)
          ? value.map(mask)
          : isConfigMapping(value)
            ? Object.fromEntries(
                Object.entries(value).map(([key, entry]) => [key, mask(entry)]),
              )
            : value;
    const paths = new Set(
      [...leafEntries(shown), ...leafEntries(shownRunning)].map(
        ([path]) => path,
      ),
    );
    // Only literal declarations can add paths to the redacted trees. Never expand a wildcard from raw keys.
    for (const [section, rules] of this.sections) {
      for (const relative of [
        ...Object.keys(rules.fields ?? {}),
        ...rules.writable,
      ]) {
        if (!isFixedPath(relative)) continue;
        const path = `${section}.${relative}`;
        if (paths.has(path)) continue;
        const variant = variantOf(
          rules,
          configValueAt(knownValues, section),
          relative,
        );
        if (variant && variant.status !== 'field' && variant.status !== 'alias')
          continue;
        // Skip child leaves when a polymorphic parent holds a scalar value (for example `client.app.logo: '/logo.svg'`).
        if (
          prefixes(relative, false).some((parent) => {
            const ancestor = configValueAt(knownValues, `${section}.${parent}`);
            return ancestor !== undefined && !isConfigMapping(ancestor);
          })
        )
          continue;
        const value = configValueAt(desiredValues, path);
        if (
          value === undefined ||
          (rules.writable.includes(relative) &&
            (typeof value === 'boolean' ||
              typeof value === 'number' ||
              typeof value === 'string'))
        )
          paths.add(path);
      }
    }
    return [...paths].map((path): AppConfigItem => {
      const [section, ...parts] = path.split('.');
      const relative = parts.join('.');
      const rules = this.sections.get(section) ?? noRules;
      const field = configFieldFor(
        rules,
        relative,
        configValueAt(desiredValues, section),
      );
      const desiredRaw = configValueAt(desiredValues, path);
      const runningRaw = configValueAt(runningValues, path);
      const raw = desiredRaw === undefined ? runningRaw : desiredRaw;
      const origin = this.provenanceOf(path, sources, stored);
      const variable = this.hostShadows(path)
        ? 'hostedPolicy'
        : origin.source === 'runtime'
          ? 'runtimeOverride'
          : origin.source === 'env'
            ? origin.variable
            : undefined;
      const hidden =
        origin.source === 'env' ||
        origin.source === 'runtime' ||
        variable === 'hostedPolicy';
      const refusal = this.refusalFor(
        path,
        knownValues,
        Boolean(this.store),
        desiredValues,
      );
      const storedValue = configValueAt(stored, path);
      const baseValue = configValueAt(baseValues, path);
      const secret = this.isSensitive(path, raw);
      const reveal = (map: ConfigMap): unknown =>
        secret ? redacted : mask(configValueAt(map, path));
      const baseOrigin = provenanceFor(path, { ...sources, env: {} }, {});
      const reason =
        refusal ??
        (hidden && variable !== 'hostedPolicy' ? 'shadowedByEnv' : undefined);
      // A setting waiting for a restart keeps its running value until then; the value after the restart is separate.
      const waiting =
        pending.has(path) && !isDeepStrictEqual(runningRaw, desiredRaw);
      const allowed =
        !secret &&
        field?.enum?.length &&
        field.enum.every(
          (entry) =>
            (typeof entry === 'string' &&
              !copies.has(entry) &&
              redactConnection(entry) === entry) ||
            typeof entry === 'boolean' ||
            (typeof entry === 'number' && Number.isFinite(entry)),
        )
          ? field.enum
          : undefined;
      return {
        path,
        type:
          raw === undefined
            ? (field?.type ?? 'null')
            : raw === null
              ? 'null'
              : Array.isArray(raw)
                ? 'array'
                : isConfigMapping(raw)
                  ? 'object'
                  : (typeof raw as 'string' | 'number' | 'boolean'),
        value: runningRaw === undefined ? null : reveal(shownRunning),
        ...(waiting
          ? { pendingValue: desiredRaw === undefined ? null : reveal(shown) }
          : {}),
        source: origin.source,
        ...(origin.source === 'deployment'
          ? { sourceName: origin.sourceName }
          : {}),
        ...(variable ? { variable } : {}),
        ...(storedValue !== undefined && hidden
          ? { storeValue: reveal(shownStore), shadowedBy: variable ?? 'env' }
          : {}),
        ...(baseValue !== undefined
          ? {
              baseValue: reveal(shownBase),
              baseSource: (baseOrigin.source === 'deployment'
                ? { source: 'deployment', sourceName: baseOrigin.sourceName }
                : { source: 'defaults' }) satisfies AppConfigBaseSource,
            }
          : {}),
        editable: reason === undefined && variable !== 'hostedPolicy',
        ...(reason ? { readonlyReason: reason } : {}),
        storeWritable: refusal === undefined,
        stored: storedValue !== undefined || unsealable.has(path),
        apply: rules.bootstrap ? 'restart' : matchApply(rules, relative),
        secret,
        ...(allowed ? { enum: allowed } : {}),
        status: refusal
          ? 'readonly'
          : hidden
            ? 'lockedByEnv'
            : pending.has(path)
              ? 'pendingRestart'
              : storedValue !== undefined
                ? 'customized'
                : 'default',
      };
    });
  }

  private hostShadows(key: string): boolean {
    return key === 'logging.level' && this.hooks.hostedLoggingLevel === true;
  }

  /** The difference to the running configuration, naming each changed path by its public part. */
  private diff(candidate: ConfigCandidate): ConfigDiff {
    const diff = diffConfig({
      previous: this.requireCurrent(),
      desired: candidate.desired,
      startupEnv: this.startupEnv,
      desiredEnv: candidate.sources.env,
      sections: this.sections,
      hostShadows: (key) => this.hostShadows(key),
    });
    return {
      current: diff.current,
      applied: this.foldPaths(diff.applied),
      pendingRestart: this.foldPaths(diff.pendingRestart),
      pendingRestartAll: this.foldPaths(diff.pendingRestartAll),
    };
  }

  /**
   * Every path the store holds, including entries the configuration ignores (orphans) and entries it could not
   * decrypt, so a command can remove them.
   */
  public storePaths(): readonly string[] {
    return [
      ...new Set([
        ...Object.keys(this.snapshot.entries),
        ...(this.snapshot.unsealable ?? []).map(({ path }) => path),
      ]),
    ].sort();
  }

  private async validateTransition(
    candidate: ConfigCandidate,
    diff: ConfigDiff,
  ): Promise<readonly ConfigIssue[]> {
    const issues = await this.validateCandidate(candidate);
    if (
      issues.some(isBlockingIssue) ||
      diff.applied.length === 0 ||
      (diff.pendingRestart.length === 0 && diff.pendingRestartAll.length === 0)
    ) {
      return issues;
    }
    // A live setting cannot rely on a restart setting that the running application has yet to load.
    const effectiveIssues = await this.validateCandidate({
      ...candidate,
      desired: diff.current,
    });
    return [
      ...issues,
      ...effectiveIssues.filter((issue) => issue.level === 'error'),
    ];
  }

  /** A change may not break an isolated entry, but one that is already broken does not refuse other changes. */
  private async refusableIssues(
    issues: readonly ConfigIssue[],
  ): Promise<readonly ConfigIssue[]> {
    if (!issues.some((issue) => issue.isolated)) return issues;
    const key = (issue: ConfigIssue): string =>
      JSON.stringify([issue.path, issue.message]);
    const known = new Set(
      (await this.validateCandidate(this.candidate))
        .filter((issue) => issue.isolated)
        .map(key),
    );
    return issues.flatMap((issue) =>
      issue.isolated && known.has(key(issue))
        ? toleratedIssues([issue])
        : [issue],
    );
  }

  /**
   * Lets the listeners of `beforeChange` prepare, and refuses the change when one of them cannot. Returns what tells them
   * its outcome, or `undefined` when nobody wants to know.
   */
  private async announce(
    kind: AppConfigUpcomingChange['kind'],
    revision: string,
    { current, applied }: ConfigDiff,
  ): Promise<AppConfigChangeSettled | undefined> {
    if (this.beforeChangeListeners.size === 0 || applied.length === 0)
      return undefined;
    const valuesOf = (config: Config): AppConfigUpcomingChange['next'] => ({
      get: <TValue>(key: string) => config.get(key) as TValue | undefined,
    });
    const change: AppConfigUpcomingChange = {
      kind,
      revision,
      namespaces: namespacesOf(applied),
      previous: valuesOf(this.requireCurrent()),
      next: valuesOf(current),
    };
    const prepared: AppConfigChangeSettled[] = [];
    const settle: AppConfigChangeSettled = async (outcome) => {
      for (const settled of prepared) {
        try {
          await notifying.run(this, () => settled(outcome));
        } catch {
          this.reportSubscriberFailure(change.namespaces.join(', '));
        }
      }
    };
    for (const listener of [...this.beforeChangeListeners]) {
      try {
        const settled = await notifying.run(this, () => listener(change));
        if (settled) prepared.push(settled);
      } catch {
        await settle('rolledBack');
        throw new ConfigStoreError(
          'CONFIG_CHANGE_REFUSED',
          'A part of the application could not prepare for the configuration change, so nothing was changed. Try again.',
        );
      }
    }
    return prepared.length > 0 ? settle : undefined;
  }

  /** Whether a write that failed was saved nevertheless. */
  private async outcomeOfFailure(
    store: ConfigStore,
    error: unknown,
    revision: string,
  ): Promise<AppConfigChangeOutcome> {
    if (error instanceof ConfigRevisionConflictError) return 'rolledBack';
    return this.readStore(store).then(
      // At another revision, it can be this write or a later one of somebody else.
      (now) => (now.revision === revision ? 'rolledBack' : 'unknown'),
      () => 'unknown',
    );
  }

  private reportSubscriberFailure(namespace: string): void {
    const issue = warning(
      'CONFIG_SUBSCRIBER_FAILED',
      namespace,
      'A configuration subscriber failed.',
    );
    this.warnings = [...this.warnings, issue];
    this.reportWarnings([issue]);
  }

  /** Applies a snapshot. `announced` when the listeners of `beforeChange` know of it already. */
  private async reconcile(
    sources: LoadedConfigSources,
    snapshot: ConfigStoreSnapshot,
    announced = false,
  ): Promise<ConfigDiff & AppConfigReloadResult> {
    const candidate = this.compose(sources, snapshot);
    const diff = this.diff(candidate);
    const issues = toleratedIssues(
      await this.validateTransition(candidate, diff),
    );
    // Before anything is replaced: a refused change leaves the status as it was, so that the next poll tries again.
    const settle =
      announced || issues.some(isBlockingIssue)
        ? undefined
        : await this.announce('reload', snapshot.revision, diff);
    this.issues = issues.filter(isBlockingIssue);
    this.warnings = [...candidate.warnings, ...warningsOf(issues)];
    this.reportWarnings(this.warnings);
    // A refused snapshot never becomes the base for later default merges or previews. Its revision is still reported,
    // so a caller can write a correction against the store's current revision.
    this.observedRevision = snapshot.revision;
    if (this.issues.length > 0) throw new AppConfigInvalidError(issues);
    this.snapshot = snapshot;
    this.observedRevision = undefined;
    const before = this.requireCurrent();
    const changedNamespaces = namespacesOf(diff.applied);
    this.current = diff.current;
    this.candidate = candidate;
    this.pendingRestart = diff.pendingRestart;
    this.pendingRestartAll = diff.pendingRestartAll;
    for (const namespace of changedNamespaces) {
      for (const listener of [...(this.listeners.get(namespace) ?? [])]) {
        try {
          await notifying.run(this, () =>
            listener({
              previous: before.get(namespace),
              current: diff.current.get(namespace),
            }),
          );
        } catch {
          this.reportSubscriberFailure(namespace);
        }
      }
    }
    await settle?.('committed');
    return { ...diff, changedNamespaces };
  }

  private requireCurrent(): Config {
    if (!this.current) {
      throw new Error('Application config has not been initialized.');
    }
    return this.current;
  }
}

/** The sections of some paths, each once. */
function namespacesOf(paths: readonly string[]): string[] {
  return [...new Set(paths.map((path) => path.split('.')[0]))].sort();
}

/** Calls `visit` with every string in a value, inside lists and mappings too. */
function eachString(value: unknown, visit: (text: string) => void): void {
  if (typeof value === 'string') visit(value);
  else if (Array.isArray(value) || isConfigMapping(value))
    for (const entry of Object.values(value)) eachString(entry, visit);
}

/** Whether a value holds a connection string with a credential, anywhere inside it. */
function carriesCredential(value: unknown): boolean {
  let found = false;
  eachString(value, (text) => {
    found ||= redactConnection(text) !== text;
  });
  return found;
}

function subscriberReentry(): Error {
  return new Error(
    'A configuration subscriber cannot reload, update or attach the configuration. Read the change it receives instead.',
  );
}

function warning(
  code: string,
  path: string,
  message: string,
): AppConfigWarning {
  return { level: 'warning', code, path, message };
}

function warningsOf(issues: readonly ConfigIssue[]): AppConfigWarning[] {
  return issues.filter(
    (issue): issue is AppConfigWarning => issue.level === 'warning',
  );
}

function configFileSource(
  filePath: string,
  options: AppConfigFileOptions = {},
): AppConfigSource & { readonly filePath: string } {
  const resolvedPath = resolveConfigFilePath(filePath);
  const extension = path.extname(resolvedPath).toLowerCase();
  const parser =
    extension === '.toml'
      ? tomlParser()
      : extension === '.yml' || extension === '.yaml'
        ? yamlParser()
        : extension === '.json'
          ? jsonParser()
          : undefined;
  if (!parser)
    throw new Error(
      `Unsupported application config file extension "${extension || '(none)'}". Expected .toml, .yml, .yaml, or .json.`,
    );
  return {
    provider: fileProvider(resolvedPath, options),
    parser,
    deployment: deploymentFile(resolvedPath),
    filePath: resolvedPath,
  };
}

function resolveConfigFilePath(filePath: string): string {
  if (path.extname(filePath)) return filePath;
  const candidates = ['.yml', '.yaml', '.toml', '.json'].map(
    (extension) => `${filePath}${extension}`,
  );
  return candidates.find((candidate) => existsSync(candidate)) ?? candidates[0];
}

/** Resolve deployment configuration independently of the compiled code directory. */
export function resolveDefaultAppConfigFile(
  paths: Pick<AppPaths, 'deploymentRootDir'>,
): string {
  const candidate = path.join(paths.deploymentRootDir, 'config');
  const resolved = resolveConfigFilePath(candidate);
  return existsSync(resolved) ? resolved : candidate;
}

function takesEffect(
  paths: readonly string[],
  shadowed: readonly { readonly path: string; readonly variable?: string }[],
  diff: Pick<ConfigDiff, 'applied' | 'pendingRestart' | 'pendingRestartAll'>,
): { takesEffect: AppConfigTakesEffect; hint: string } {
  const requested = new Set(paths);
  const among = (list: readonly string[]) =>
    list.filter((path) => requested.has(path));
  if (shadowed.length > 0) {
    const names = shadowed.map(
      ({ path, variable }) =>
        `${path} (${variable === 'hostedPolicy' ? 'the Host logging policy' : variable === 'runtimeOverride' ? 'a runtime replacement' : variable ? `environment variable ${variable}` : 'the environment'})`,
    );
    return {
      takesEffect: 'shadowed',
      hint: `Saved, but a higher layer keeps the value in use: ${names.join(', ')}. Remove that override for the stored value to apply.`,
    };
  }
  const restartAll = among(diff.pendingRestartAll);
  if (restartAll.length > 0)
    return {
      takesEffect: 'restartAll',
      hint: `Restart every instance for ${restartAll.join(', ')} to take effect.`,
    };
  const restart = among(diff.pendingRestart);
  if (restart.length > 0)
    return {
      takesEffect: 'restart',
      hint: `Restart the application for ${restart.join(', ')} to take effect.`,
    };
  return {
    takesEffect: 'now',
    hint: 'The running instance uses the new values. Other instances apply them when notified, or at their next poll.',
  };
}

/** Each instance names itself in `config.node`, so that setting never counts as a difference between instances. */
function withoutNodeIdentity(values: ConfigMap): ConfigMap {
  const section = values.config;
  if (!isConfigMapping(section) || !Object.hasOwn(section, 'node'))
    return values;
  const { node: _node, ...rest } = section;
  const { config: _config, ...others } = values;
  return Object.keys(rest).length ? { ...others, config: rest } : others;
}

/** A short, stable hash of a configuration layer, so instances can compare layers without sharing values. */
function contentHash(values: ConfigMap): string {
  const stable = (value: unknown): unknown =>
    isConfigMapping(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, stable(value[key])]),
        )
      : Array.isArray(value)
        ? value.map(stable)
        : typeof value === 'function'
          ? null
          : value;
  return createHash('sha256')
    .update(JSON.stringify(stable(values)) ?? '')
    .digest('hex')
    .slice(0, 16);
}
