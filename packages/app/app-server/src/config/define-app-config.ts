import { isDeepStrictEqual } from 'node:util';

import type { ConfigVariantField } from './config-variants.js';
import type { EnvironmentMapping } from '@nocobase/config/providers/env';

import type { AppRuntimeContext } from '../runtime/definition.js';
import {
  scopedVariantOf,
  dynamicEntryOf,
  isSecret,
  matchesConfigPath,
  own,
  type ConfigRuleDeclarations,
  type ConfigRules,
  type ConfigVariantRule,
} from './config-rules.js';

/** A problem a validator found, with its path relative to the section it validated. */
export interface ConfigValidationContext {
  /** Read another section from the same validation snapshot, without resolving services. */
  get?(path: string): unknown;
  error(path: string, message: string, options?: ConfigIssueOptions): void;
  warning(path: string, message: string, options?: ConfigIssueOptions): void;
  /** Whether the value at `path` came from a configuration file or the environment rather than code defaults. */
  isUserProvided(path: string): boolean;
  /** Whether a runtime store override contributes to this path. */
  isStored?(path: string): boolean;
  /**
   * The value at `path` from the configuration files and the environment alone, before a store override or a code
   * default applies, for checking what the deployment itself sets.
   */
  deployed?(path: string): unknown;
}

export interface ConfigIssueOptions {
  /** A command or change that resolves the issue, written so it can be applied as is. */
  readonly fix?: string;
}

/**
 * Checks one section's final value — code defaults merged with the configuration file and the environment.
 *
 * It runs at startup, on every reload and in `config check`, so it may read local files but must not reach the
 * network or write anything. The value is typed as the section, but it came from user input: check it as untrusted.
 */
export type ConfigValidator<T> = (
  value: T,
  context: ConfigValidationContext,
) => void | Promise<void>;

/** Documentation for a section-relative path, e.g. providers.*.imap.port. */
export interface AppConfigField {
  /** Exempt this exact scalar from name-based masking for administrators. Explicit secret rules still win. */
  readonly secret?: false;
  /** Editor type for a scalar without a default value. Validation still belongs to the section. */
  readonly type?: 'string' | 'number' | 'boolean' | 'array' | 'object';
  /**
   * Every scalar type the value may have, for a field that took another type in an earlier version, such as a switch
   * that became an image address. A runtime write may change the value between these types; any other field keeps the
   * type its current value has. Validation still belongs to the section.
   */
  readonly types?: readonly ('string' | 'number' | 'boolean')[];
  readonly required?: boolean;
  readonly default?: unknown;
  readonly advanced?: boolean;
  /** Absolute path of the named entries this value selects. */
  readonly references?: string;
  readonly description?: string;
  readonly enum?: readonly unknown[];
  readonly examples?: readonly unknown[];
}

export interface AppConfigDefinition<
  T extends object,
> extends ConfigRuleDeclarations {
  readonly defaults: T | ((runtime: AppRuntimeContext) => T);
  readonly fields?: Readonly<Record<string, AppConfigField>>;
  readonly validate?: ConfigValidator<T> | readonly ConfigValidator<T>[];
  /**
   * Leaf paths, relative to the section, that the browser may read through `config.public`. Anything not listed is
   * never sent.
   */
  readonly public?: readonly string[];
  /**
   * Environment variables that set fields of this section, with paths relative to it, such as
   * `{ AUTH_SECRET: envString('secret') }`. The owner of the section declares them here so that whoever reads a
   * setting also maps it. `pnpm nocobase config env` lists every declared variable.
   */
  readonly env?: Readonly<Record<string, EnvironmentMapping>>;
}

/** What a section declares beyond its defaults, as the runtime reads it. */
export interface AppConfigRules extends ConfigRules {
  readonly fields?: Readonly<Record<string, AppConfigField>>;
  readonly validators: readonly ConfigValidator<never>[];
  readonly variantConflicts: readonly string[];
  /** Groups of named entries a plugin adds a variant to, while the section does not declare the group. */
  readonly missingVariantGroups?: readonly string[];
  readonly public: readonly string[];
  readonly env?: Readonly<Record<string, EnvironmentMapping>>;
}

export function configFieldFor(
  rules: AppConfigRules,
  path: string,
  sectionValue?: unknown,
): ConfigVariantField | undefined {
  const match = scopedVariantOf(rules, path, sectionValue);
  if (match?.scoped) return own(match.scoped.fields, match.field);
  if (!rules.fields) return undefined;
  const exact = own(rules.fields, path);
  if (exact) return exact;
  const entry = dynamicEntryOf(rules, path);
  if (!entry?.valid || !entry.field) return undefined;
  const pattern = [
    ...entry.path.split('.').slice(0, -1),
    '*',
    entry.field,
  ].join('.');
  return own(rules.fields, pattern);
}

/** A leaf that may be shown even under a secret-looking name. Only public paths reach anonymous browsers. */
export function isVisibleConfigLeaf(
  rules: AppConfigRules,
  path: string,
  sectionValue?: unknown,
): boolean {
  return (
    (configFieldFor(rules, path, sectionValue)?.secret === false ||
      rules.public.some((pattern) => matchesConfigPath(pattern, path))) &&
    !isSecret(rules, path, sectionValue)
  );
}

/** Older factories can still contribute validation, public paths and environment mappings. */
export type AppConfigRuleInput = Pick<
  AppConfigRules,
  'validators' | 'public' | 'env' | 'fields'
> &
  Partial<
    ConfigRules &
      Pick<AppConfigRules, 'variantConflicts' | 'missingVariantGroups'>
  >;

export interface AppConfigFactory<T extends object = object> {
  (runtime: AppRuntimeContext): T;
  /** Present on a factory made by `defineAppConfig` with an object declaration. */
  readonly rules?: AppConfigRuleInput;
  /** Present on a factory made by `defaultAppConfigs`: the rules of each section it combines, by section name. */
  readonly sections?: ReadonlyMap<string, AppConfigRuleInput>;
}

/**
 * Declares one configuration section.
 *
 * A function is the shorthand for `{ defaults }`, so an existing `defineAppConfig((runtime) => ({ ... }))` keeps
 * working unchanged.
 */
export function defineAppConfig<T extends object>(
  definition: AppConfigDefinition<T> | ((runtime: AppRuntimeContext) => T),
): AppConfigFactory<T> {
  if (typeof definition === 'function') {
    return (runtime) => definition(runtime);
  }
  const { defaults } = definition;
  // An object is returned as is rather than cloned: defaults may hold functions and instances, such as Better Auth
  // plugins, and merging into the configuration copies what it keeps.
  const factory = (runtime: AppRuntimeContext): T =>
    typeof defaults === 'function' ? defaults(runtime) : defaults;
  const { apply, env } = definition;
  return Object.assign(factory, {
    rules: normalizeAppConfigRules({
      validators: toArray(definition.validate),
      public: definition.public ?? [],
      env,
      fields: definition.fields,
      bootstrap: definition.bootstrap,
      writable:
        definition.writable === true ? ['**'] : definition.writable || [],
      readonly: definition.readonly,
      apply:
        typeof apply === 'string' ? [{ '*': apply }] : apply && [{ ...apply }],
      liveMode: definition.liveMode,
      secret: definition.secret,
      variants: definition.variants,
      dynamicEntries: definition.dynamicEntries,
    }),
  });
}

export function normalizeAppConfigRules(
  input?: AppConfigRuleInput,
): AppConfigRules {
  const env = Object.freeze({ ...input?.env });
  return Object.freeze({
    validators: Object.freeze([...(input?.validators ?? [])]),
    public: Object.freeze(union(input?.public)),
    env,
    ...(input?.fields ? { fields: Object.freeze({ ...input.fields }) } : {}),
    bootstrap: input?.bootstrap ?? false,
    writable: Object.freeze(union(input?.writable)),
    readonly: Object.freeze(union(input?.readonly)),
    apply: Object.freeze([...(input?.apply ?? [])]),
    liveMode: input?.liveMode ?? 'subscribe',
    secret: Object.freeze(
      union(
        input?.secret,
        Object.values(env)
          .filter((mapping) => mapping.secret)
          .map((mapping) => mapping.path),
      ),
    ),
    ...(input?.dynamicEntries
      ? { dynamicEntries: Object.freeze({ ...input.dynamicEntries }) }
      : {}),
    ...(input?.scopedVariants && {
      scopedVariants: Object.freeze({ ...input.scopedVariants }),
    }),
    variants: Object.freeze({ ...input?.variants }),
    variantConflicts: Object.freeze(union(input?.variantConflicts)),
    ...(input?.missingVariantGroups?.length && {
      missingVariantGroups: Object.freeze(union(input.missingVariantGroups)),
    }),
  });
}

export function mergeAppConfigRules(
  existing: AppConfigRules,
  input: AppConfigRuleInput,
): AppConfigRules {
  const incoming = normalizeAppConfigRules(input);
  const variants = { ...existing.variants };
  const conflicts = union(existing.variantConflicts, incoming.variantConflicts);
  const dynamicEntries = {
    ...existing.dynamicEntries,
    ...incoming.dynamicEntries,
  };
  for (const [path, rule] of Object.entries(incoming.dynamicEntries ?? {})) {
    const previous =
      existing.dynamicEntries && own(existing.dynamicEntries, path);
    if (previous && !isDeepStrictEqual(previous, rule)) conflicts.push(path);
  }
  for (const [path, variant] of Object.entries(incoming.variants)) {
    const previous = own(variants, path);
    const merged = previous ? mergeVariant(previous, variant) : variant;
    if (merged) {
      Object.defineProperty(variants, path, {
        value: merged,
        enumerable: true,
        configurable: true,
        writable: true,
      });
    } else {
      conflicts.push(path);
    }
  }
  const scopedVariants = { ...existing.scopedVariants };
  for (const [group, additions] of Object.entries(
    incoming.scopedVariants ?? {},
  )) {
    const merged = { ...scopedVariants[group] };
    for (const [name, variant] of Object.entries(additions)) {
      if (own(merged, name) && !isDeepStrictEqual(merged[name], variant))
        conflicts.push(group);
      else merged[name] = variant;
    }
    scopedVariants[group] = Object.freeze(merged);
  }
  return normalizeAppConfigRules({
    ...(Object.keys(scopedVariants).length && { scopedVariants }),
    validators: [...existing.validators, ...incoming.validators],
    public: union(existing.public, incoming.public),
    env: { ...existing.env, ...incoming.env },
    ...(existing.fields || incoming.fields
      ? {
          fields: Object.fromEntries(
            [
              ...new Set([
                ...Object.keys(existing.fields ?? {}),
                ...Object.keys(incoming.fields ?? {}),
              ]),
            ].map((path) => [
              path,
              {
                ...own(existing.fields ?? {}, path),
                ...own(incoming.fields ?? {}, path),
              },
            ]),
          ),
        }
      : {}),
    bootstrap: existing.bootstrap || incoming.bootstrap,
    writable: union(existing.writable, incoming.writable),
    readonly: union(existing.readonly, incoming.readonly),
    apply: [...existing.apply, ...incoming.apply],
    liveMode:
      existing.liveMode === 'subscribe' ? 'subscribe' : incoming.liveMode,
    secret: union(existing.secret, incoming.secret),
    variants,
    ...(Object.keys(dynamicEntries).length ? { dynamicEntries } : {}),
    variantConflicts: conflicts,
    missingVariantGroups: union(
      existing.missingVariantGroups,
      incoming.missingVariantGroups,
    ),
  });
}

function mergeVariant(
  first: ConfigVariantRule,
  next: ConfigVariantRule,
): ConfigVariantRule | undefined {
  if (first.by !== next.by) return undefined;
  // A registration may add a new variant. Overlapping variants must agree on their accepted shape.
  for (const [name, fields] of Object.entries(next.fields)) {
    const previous = own(first.fields, name);
    if (!previous) continue;
    const previousAliases = first.aliases && own(first.aliases, name);
    const nextAliases = next.aliases && own(next.aliases, name);
    if (
      !isDeepStrictEqual(new Set(previous), new Set(fields)) ||
      !isDeepStrictEqual(previousAliases ?? {}, nextAliases ?? {})
    )
      return undefined;
  }
  return {
    by: first.by,
    fields: { ...first.fields, ...next.fields },
    aliases: { ...first.aliases, ...next.aliases },
  };
}

function union(
  first: readonly string[] = [],
  next: readonly string[] = [],
): string[] {
  return [...new Set([...first, ...next])];
}

export function defaultAppConfigs<T extends Record<string, AppConfigFactory>>(
  configs: T,
): AppConfigFactory<{ [K in keyof T]: ReturnType<T[K]> }> {
  const sections = new Map<string, AppConfigRuleInput>();
  for (const [key, configure] of Object.entries(configs)) {
    if (configure.rules) sections.set(key, configure.rules);
  }
  const factory = (
    runtime: AppRuntimeContext,
  ): { [K in keyof T]: ReturnType<T[K]> } =>
    Object.fromEntries(
      Object.entries(configs).map(([key, configure]) => [
        key,
        configure(runtime),
      ]),
    ) as { [K in keyof T]: ReturnType<T[K]> };
  return Object.assign(factory, { sections });
}

function toArray<T>(value: T | readonly T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? [...(value as readonly T[])] : [value as T];
}

export interface AppIdentityConfig {
  readonly name: string;
  readonly publicOrigin?: string;
  readonly publicBasePath: string;
  readonly internalBasePath: string;
  readonly publicApiUrl: string;
  /**
   * Run outstanding sample seeds and `sampleDataToken` registrations, including previously skipped entries.
   * Only successful runs are recorded in seed history.
   * Set with `APP_SAMPLE_DATA`. Leave disabled in production.
   */
  readonly sampleData?: boolean;
}
