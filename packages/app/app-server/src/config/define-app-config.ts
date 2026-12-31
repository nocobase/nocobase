import { isDeepStrictEqual } from 'node:util';

import type { ConfigVariantField } from './config-variants.js';
import {
  envBoolean,
  envInteger,
  envNumber,
  envString,
  envStrings,
  type EnvironmentMapping,
  type EnvironmentMetadata,
} from '@nocobase/config/providers/env';

import type { AppRuntimeContext } from '../runtime/definition.js';
import {
  scopedVariantOf,
  dynamicEntryOf,
  isConfigMapping,
  isSecret,
  matchesConfigPath,
  own,
  type ConfigApplyMode,
  type ConfigApplyPolicy,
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

export interface AppConfigFieldEnvOptions extends EnvironmentMetadata {
  readonly name: string;
  /** Separator used when `type: 'array'`; defaults to `','`. */
  readonly separator?: string;
  /** For a number, set `true` to parse strictly with `envInteger` instead of `envNumber`. */
  readonly integer?: boolean;
}

export type AppConfigFieldEnv = string | AppConfigFieldEnvOptions;

interface AppConfigFieldBase {
  /**
   * Editor type for a scalar without a default value. Validation still belongs to the section. With a default value,
   * `env` parses the variable as the type of that default.
   */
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
  readonly writable?: boolean;
  readonly readonly?: boolean;
  readonly apply?: ConfigApplyMode;
  readonly env?: AppConfigFieldEnv;
}

/** Documentation and co-located rule metadata for a section-relative path, e.g. `providers.*.imap.port`. */
export type AppConfigField =
  | (AppConfigFieldBase & {
      readonly public?: false;
      /** Mark `true` to conceal and seal at rest, or `false` to exempt from name-based masking. */
      readonly secret?: boolean;
    })
  | (AppConfigFieldBase & {
      readonly public: true;
      readonly secret?: false;
    });

export interface AppConfigDefinition<
  T extends object,
> extends ConfigRuleDeclarations {
  /** Section defaults; may be omitted when defaults live on `fields.*.default` or the section has no defaults. */
  readonly defaults?: T | ((runtime: AppRuntimeContext) => T);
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
  const extracted = extractFieldDeclarations(definition.fields);
  const { defaults } = definition;
  // An object is returned as is when there are no field defaults to merge: defaults may hold functions and instances,
  // such as Better Auth plugins, and merging into the configuration copies what it keeps.
  const factory = (runtime: AppRuntimeContext): T => {
    const explicit =
      defaults === undefined
        ? undefined
        : typeof defaults === 'function'
          ? defaults(runtime)
          : defaults;
    if (!extracted.hasDefaults) return (explicit ?? {}) as T;
    if (explicit === undefined)
      return clonePlainDefaults(extracted.defaults) as T;
    return mergeDefaultObjects(
      clonePlainDefaults(extracted.defaults),
      explicit as Record<string, unknown>,
    ) as T;
  };
  const topApply: ConfigApplyPolicy | undefined =
    typeof definition.apply === 'string'
      ? { '*': definition.apply }
      : definition.apply;
  // Merge top-level and field-level apply policies into one map so specific field paths beat '*'.
  const mergedApply: ConfigApplyPolicy | undefined =
    topApply || extracted.apply
      ? { ...topApply, ...extracted.apply }
      : undefined;
  const mergedEnv: Readonly<Record<string, EnvironmentMapping>> | undefined =
    extracted.env || definition.env
      ? { ...extracted.env, ...definition.env }
      : undefined;
  return Object.assign(factory, {
    rules: normalizeAppConfigRules({
      validators: toArray(definition.validate),
      public: union(definition.public, extracted.public),
      env: mergedEnv,
      fields: definition.fields,
      bootstrap: definition.bootstrap,
      writable: union(
        definition.writable === true
          ? ['**']
          : definition.writable || undefined,
        extracted.writable,
      ),
      readonly: union(definition.readonly, extracted.readonly),
      apply: mergedApply ? [mergedApply] : undefined,
      liveMode: definition.liveMode,
      secret: union(definition.secret, extracted.secret),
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
    liveMode: input?.liveMode ?? 'read-on-use',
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

const FORBIDDEN_DEFAULT_SEGMENTS: ReadonlySet<string> = new Set([
  '__proto__',
  'prototype',
  'constructor',
]);

interface ExtractedFieldDeclarations {
  readonly hasDefaults: boolean;
  readonly defaults: Record<string, unknown>;
  readonly public: readonly string[];
  readonly secret: readonly string[];
  readonly writable: readonly string[];
  readonly readonly: readonly string[];
  readonly apply?: Record<string, ConfigApplyMode>;
  readonly env?: Record<string, EnvironmentMapping>;
}

function extractFieldDeclarations(
  fields: Readonly<Record<string, AppConfigField>> | undefined,
): ExtractedFieldDeclarations {
  const defaults: Record<string, unknown> = {};
  let hasDefaults = false;
  const publicPaths: string[] = [];
  const secretPaths: string[] = [];
  const writablePaths: string[] = [];
  const readonlyPaths: string[] = [];
  let apply: Record<string, ConfigApplyMode> | undefined;
  let env: Record<string, EnvironmentMapping> | undefined;

  if (!fields) {
    return {
      hasDefaults,
      defaults,
      public: publicPaths,
      secret: secretPaths,
      writable: writablePaths,
      readonly: readonlyPaths,
    };
  }

  for (const [path, field] of Object.entries(fields)) {
    const hasWildcard = path.includes('*');
    if (field.default !== undefined && !hasWildcard) {
      setNestedDefault(defaults, path, field.default);
      hasDefaults = true;
    }
    if (field.public === true) publicPaths.push(path);
    if (field.secret === true) secretPaths.push(path);
    if (field.writable === true) writablePaths.push(path);
    if (field.readonly === true) readonlyPaths.push(path);
    if (field.apply !== undefined) {
      apply ??= {};
      apply[path] = field.apply;
    }
    if (field.env !== undefined) {
      env ??= {};
      const { name, mapping } = fieldEnvironment(path, field, field.env);
      if (Object.hasOwn(env, name)) {
        throw new Error(
          `Duplicate environment variable "${name}" declared on field "${path}".`,
        );
      }
      env[name] = mapping;
    }
  }

  return {
    hasDefaults,
    defaults,
    public: publicPaths,
    secret: secretPaths,
    writable: writablePaths,
    readonly: readonlyPaths,
    ...(apply ? { apply } : {}),
    ...(env ? { env } : {}),
  };
}

/** The environment variable a field declares, described by the field where the declaration says nothing itself. */
function fieldEnvironment(
  path: string,
  field: AppConfigField,
  declaration: AppConfigFieldEnv,
): { readonly name: string; readonly mapping: EnvironmentMapping } {
  if (path.includes('*')) {
    throw new Error(
      `Field "${path}" cannot declare an environment variable mapping on a wildcard path.`,
    );
  }
  const {
    name: declaredName,
    separator,
    integer,
    ...explicit
  }: AppConfigFieldEnvOptions = typeof declaration === 'string'
    ? { name: declaration }
    : declaration;
  const name = declaredName.trim();
  if (!name) {
    throw new Error(
      `Field "${path}" declares an empty environment variable name.`,
    );
  }
  const description = explicit.description ?? field.description;
  const secret = explicit.secret ?? field.secret;
  const metadata: EnvironmentMetadata = {
    ...explicit,
    ...(description === undefined ? {} : { description }),
    ...(secret === undefined ? {} : { secret }),
    required:
      explicit.required ??
      (field.required === true && field.default === undefined),
  };
  const mapping = buildFieldEnvMapping(
    path,
    field.type ?? inferFieldType(field, integer === true),
    metadata,
    { separator, integer },
  );
  return { name, mapping };
}

/**
 * The type an environment variable is parsed as when the field declares none. A field that accepts several scalar
 * types stays a string, because the default shows only one of them.
 */
function inferFieldType(
  field: AppConfigField,
  integer: boolean,
): AppConfigField['type'] {
  if (integer) return 'number';
  if (field.types !== undefined && field.types.length > 1) return undefined;
  if (Array.isArray(field.default)) return 'array';
  const type = typeof field.default;
  return type === 'boolean' || type === 'number' ? type : undefined;
}

function buildFieldEnvMapping(
  path: string,
  type: AppConfigField['type'],
  metadata: EnvironmentMetadata,
  options: { readonly separator?: string; readonly integer?: boolean },
): EnvironmentMapping {
  if (type === 'boolean') return envBoolean(path, metadata);
  if (type === 'number') {
    return options.integer === true
      ? envInteger(path, metadata)
      : envNumber(path, metadata);
  }
  if (type === 'array') {
    return envStrings(path, options.separator ?? ',', metadata);
  }
  return envString(path, metadata);
}

function setNestedDefault(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const segments = path.split('.');
  let current = target;
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    if (!segment || FORBIDDEN_DEFAULT_SEGMENTS.has(segment)) {
      throw new Error(`Invalid field path "${path}" in defineAppConfig.`);
    }
    if (i === segments.length - 1) {
      current[segment] = value;
      return;
    }
    const existing = own(current, segment);
    if (!isConfigMapping(existing)) {
      const next: Record<string, unknown> = {};
      current[segment] = next;
      current = next;
    } else {
      current = existing;
    }
  }
}

function cloneFieldDefault(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneFieldDefault);
  return isConfigMapping(value) ? clonePlainDefaults(value) : value;
}

function clonePlainDefaults(
  source: Record<string, unknown>,
): Record<string, unknown> {
  const copy: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    copy[key] = cloneFieldDefault(value);
  }
  return copy;
}

function mergeDefaultObjects(
  base: Record<string, unknown>,
  override: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const current = own(merged, key);
    merged[key] =
      isConfigMapping(current) && isConfigMapping(value)
        ? mergeDefaultObjects(current, value)
        : value;
  }
  return merged;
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
