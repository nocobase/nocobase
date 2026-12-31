import type { NormalizedConfigVariant } from './config-variants.js';
import type { ConfigMap } from '@nocobase/config';
import { isSecretPath } from '@nocobase/config/providers/env';

export type ConfigApplyMode = 'live' | 'restart' | 'restart-all';
export type ConfigApplyPolicy = Readonly<Record<string, ConfigApplyMode>>;
export type ConfigLiveMode = 'subscribe' | 'read-on-use';

export interface ConfigVariantRule {
  readonly by: string;
  /** Field names by discriminator value. A field includes any nested settings it contains. */
  readonly fields: Readonly<Record<string, readonly string[]>>;
  /** Accepted alternative names, by discriminator value, mapped to their canonical field. */
  readonly aliases?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

export interface ConfigDynamicEntryRule {
  /** Anchored regular expression for one name segment. */
  readonly keyPattern: string;
  /** Sibling settings that are not entries. */
  readonly reserved?: readonly string[];
  /** Built-in entries that cannot be replaced or removed. */
  readonly protected?: readonly string[];
  /**
   * The only fields of a protected entry that can change at runtime, whatever its variant declares writable. Unset,
   * its fields are as writable as those of any other entry.
   */
  readonly protectedWritable?: readonly string[];
  /**
   * The owner of the section leaves an entry that breaks a rule out and runs without it. Such an error is still
   * reported by `config check` and refuses the change that would introduce it, but an entry that is already broken
   * neither stops the application nor blocks changes to other settings; it is reported as a warning.
   */
  readonly isolated?: boolean;
}

export interface ConfigRuleDeclarations {
  /** Entry patterns share their discriminator and field lists with variants. */
  readonly dynamicEntries?: Readonly<Record<string, ConfigDynamicEntryRule>>;
  readonly bootstrap?: boolean;
  readonly writable?: boolean | readonly string[];
  readonly readonly?: readonly string[];
  readonly apply?: ConfigApplyMode | ConfigApplyPolicy;
  readonly liveMode?: ConfigLiveMode;
  readonly secret?: readonly string[];
  readonly variants?: Readonly<Record<string, ConfigVariantRule>>;
}

export interface ConfigRules {
  readonly scopedVariants?: Readonly<
    Record<string, Readonly<Record<string, NormalizedConfigVariant>>>
  >;
  readonly dynamicEntries?: ConfigRuleDeclarations['dynamicEntries'];
  readonly bootstrap: boolean;
  readonly writable: readonly string[];
  readonly readonly: readonly string[];
  /** Resolve each registration's policy independently, then keep the strictest matching mode. */
  readonly apply: readonly ConfigApplyPolicy[];
  readonly liveMode: ConfigLiveMode;
  readonly secret: readonly string[];
  readonly variants: Readonly<Record<string, ConfigVariantRule>>;
}

export interface ConfigVariantMatch {
  readonly path: string;
  readonly by: string;
  /** A recognized discriminator value. It is absent for an unconfigured or undeclared variant. */
  readonly value?: string;
  readonly field?: string;
  readonly status:
    'entry' | 'selector' | 'field' | 'alias' | 'residual' | 'unknown';
  readonly canonicalField?: string;
}

export type ConfigReadonlyReason =
  | 'bootstrap'
  | 'notWritable'
  | 'locked'
  | 'variantKey'
  | 'unknownPath'
  | 'storeDisabled'
  | 'shadowedByEnv';

export interface ConfigReadonlyContext {
  readonly value: unknown;
  /** Section-relative paths supplied through the environment. */
  readonly environmentPaths?: readonly string[];
}

export function matchesConfigPath(pattern: string, path: string): boolean {
  return matchPath(pattern, path, false);
}

function matchPath(
  pattern: string,
  path: string,
  allowDescendants: boolean,
): boolean {
  if (!allowDescendants && !pattern.includes('*'))
    return path !== '' && pattern === path;
  const parts = pattern.split('.');
  const segments = path ? path.split('.') : [];
  if (!parts.includes('**')) {
    if (
      allowDescendants
        ? segments.length > parts.length
        : segments.length !== parts.length
    )
      return false;
    return segments.every(
      (segment, i) => parts[i] === '*' || parts[i] === segment,
    );
  }
  // Each set contains the lengths of the path prefix matched so far. This also handles multiple globstars.
  let matched = new Set([0]);
  for (const part of parts) {
    if (matched.size === 0) return false;
    if (allowDescendants && matched.has(segments.length)) return true;
    if (part === '**') {
      const start = Math.min(...matched);
      matched = new Set(
        Array.from(
          { length: segments.length - start + 1 },
          (_, index) => start + index,
        ),
      );
    } else {
      matched = new Set(
        [...matched]
          .filter(
            (index) =>
              index < segments.length &&
              (part === '*' || part === segments[index]),
          )
          .map((index) => index + 1),
      );
    }
  }
  return matched.has(segments.length);
}

function specificity(pattern: string): readonly number[] {
  const parts = pattern.split('.');
  return [
    parts.filter((part) => part !== '*' && part !== '**').length,
    -parts.filter((part) => part === '**').length,
    parts.filter((part) => part === '*').length,
  ];
}

function moreSpecific(candidate: string, current: string): boolean {
  const left = specificity(candidate);
  const right = specificity(current);
  const firstDifference = left.findIndex(
    (score, index) => score !== right[index],
  );
  return (
    firstDifference !== -1 && left[firstDifference] > right[firstDifference]
  );
}

const applyRank: Readonly<Record<ConfigApplyMode, number>> = {
  live: 0,
  restart: 1,
  'restart-all': 2,
};

/** Resolve the mode for a path relative to the section. A bare '*' in an apply policy is its fallback. */
export function matchApply(
  rules: Pick<ConfigRules, 'apply'>,
  path: string,
): ConfigApplyMode {
  let strictest: ConfigApplyMode | undefined;
  for (const policy of rules.apply) {
    let best: string | undefined;
    for (const pattern of Object.keys(policy)) {
      if (
        pattern !== '*' &&
        matchesConfigPath(pattern, path) &&
        (best === undefined || moreSpecific(pattern, best))
      ) {
        best = pattern;
      }
    }
    const mode = best === undefined ? own(policy, '*') : policy[best];
    if (
      mode !== undefined &&
      (strictest === undefined || applyRank[mode] > applyRank[strictest])
    )
      strictest = mode;
  }
  return strictest ?? 'restart';
}

type VariantRules = Partial<
  Pick<ConfigRules, 'variants' | 'scopedVariants' | 'dynamicEntries'>
>;
export interface ScopedVariantMatch {
  readonly entryPath: string;
  readonly group: string;
  readonly by: string;
  readonly field: string;
  readonly scoped?: NormalizedConfigVariant;
  readonly selector?: string;
}

export function scopedVariantOf(
  rules: VariantRules,
  relative: string,
  selectorOrSectionValue?: unknown,
): ScopedVariantMatch | undefined {
  if (!rules.scopedVariants || !rules.variants) return;
  const parts = relative.split('.');
  let match: ScopedVariantMatch | undefined;
  for (const [group, variants] of Object.entries(rules.scopedVariants)) {
    const rule = own(rules.variants, group);
    const depth = group.split('.').length;
    const entryPath = parts.slice(0, depth).join('.');
    if (
      !rule ||
      !matchesConfigPath(group, entryPath) ||
      rules.dynamicEntries?.[group]?.reserved?.includes(parts[depth - 1]) ||
      (match && match.entryPath.length >= entryPath.length)
    )
      continue;
    const raw =
      typeof selectorOrSectionValue === 'string'
        ? selectorOrSectionValue
        : configValueAt(selectorOrSectionValue, entryPath + '.' + rule.by);
    const selector =
      typeof raw === 'string' && own(rule.fields, raw) ? raw : undefined;
    const scoped = (selector && own(variants, selector)) || undefined;
    const field = parts.slice(depth).join('.');
    match = {
      entryPath,
      group,
      by: rule.by,
      field: (scoped?.aliases && own(scoped.aliases, field)) || field,
      selector,
      scoped,
    };
  }
  return match;
}

function scopedSecret(
  rules: VariantRules,
  path: string,
  value: unknown,
  overlap = false,
): boolean {
  if (!rules.scopedVariants) return false;
  const match = scopedVariantOf(rules, path, value);
  if (!match)
    return (
      overlap &&
      Object.entries(rules.scopedVariants).some(
        ([group, variants]) =>
          matchPath(group, path, true) &&
          Object.values(variants).some((v) => v.secret.length),
      )
    );
  const candidates = match.scoped
    ? [match.scoped]
    : match.selector
      ? []
      : Object.values(rules.scopedVariants[match.group]);
  return candidates.some((v) => {
    const field = (v.aliases && own(v.aliases, match.field)) || match.field;
    return v.secret.some(
      (key) =>
        field === key ||
        field.startsWith(key + '.') ||
        (overlap && (!field || key.startsWith(field + '.'))),
    );
  });
}

export function entryWritable(
  rules: ConfigRules,
  entryPath: string,
  by: string,
): boolean {
  const selector = entryPath + '.' + by;
  return (
    !rules.bootstrap &&
    rules.writable.some((p) => matchesConfigPath(p, selector)) &&
    !rules.readonly.some((p) => matchesConfigPath(p, selector))
  );
}

/** Secret patterns also cover the descendants of a matching object or list. */
export function isSecret(
  rules: Pick<ConfigRules, 'secret'> & VariantRules,
  path: string,
  selectorOrSectionValue?: unknown,
): boolean {
  if (scopedSecret(rules, path, selectorOrSectionValue)) return true;
  if (!path) return false;
  // Literal rules need only a segment boundary. Keep glob matching and variant
  // selection live so edits never reuse a previous redaction decision.
  let candidates: string[] | undefined;
  return rules.secret.some((pattern) => {
    if (!pattern.includes('*') && pattern)
      return path === pattern || path.startsWith(pattern + '.');
    candidates ??= prefixes(path, true);
    return candidates.some((prefix) => matchesConfigPath(pattern, prefix));
  });
}

/** Publishing an entire path also exposes any secret list members below it. */
export function overlapsSecret(
  rules: Pick<ConfigRules, 'secret'> & VariantRules,
  path: string,
  selectorOrSectionValue?: unknown,
): boolean {
  return (
    isSecret(rules, path, selectorOrSectionValue) ||
    scopedSecret(rules, path, selectorOrSectionValue, true) ||
    rules.secret.some((pattern) => matchPath(pattern, path, true))
  );
}

/** Describe a variant entry or field at a section-relative path, without loading its driver. */
export function variantOf(
  rules: Pick<ConfigRules, 'variants' | 'dynamicEntries'>,
  sectionValue: unknown,
  path: string,
): ConfigVariantMatch | undefined {
  const parts = path.split('.');
  let fallback: ConfigVariantMatch | undefined;
  // A nested configured variant owns its fields before an enclosing variant.
  for (const entryPath of prefixes(path, true).reverse()) {
    let best: string | undefined;
    for (const pattern of Object.keys(rules.variants)) {
      if (
        matchesConfigPath(pattern, entryPath) &&
        (best === undefined || moreSpecific(pattern, best))
      )
        best = pattern;
    }
    if (best === undefined) continue;
    if (
      rules.dynamicEntries?.[best]?.reserved?.includes(
        entryPath.split('.').at(-1)!,
      )
    )
      continue;
    const { by, fields, aliases } = rules.variants[best];
    const entry = configValueAt(sectionValue, entryPath);
    const raw = isConfigMapping(entry) ? own(entry, by) : undefined;
    const accepted = typeof raw === 'string' ? own(fields, raw) : undefined;
    const value = accepted && typeof raw === 'string' ? raw : undefined;
    const field = parts[entryPath.split('.').length];
    const match = { path: entryPath, by, value, field };
    if (raw === undefined) {
      fallback ??= {
        ...match,
        status:
          field === undefined ? 'entry' : field === by ? 'selector' : 'unknown',
      };
      continue;
    }
    if (field === undefined) return { ...match, status: 'entry' };
    if (field === by) return { ...match, status: 'selector' };
    if (value === undefined || !accepted)
      return { ...match, status: 'unknown' };
    const relative = path.slice(entryPath.length + 1);
    if (
      acceptsVariantField(accepted, relative) ||
      accepted.some((key) => key.startsWith(relative + '.'))
    )
      return { ...match, status: 'field' };
    const variantAliases = aliases && own(aliases, value);
    const canonicalField =
      variantAliases &&
      (own(variantAliases, relative) ?? own(variantAliases, field));
    return canonicalField === undefined
      ? { ...match, status: 'residual' }
      : { ...match, status: 'alias', canonicalField };
  }
  return fallback;
}

export function acceptsVariantField(
  fields: readonly string[],
  path: string,
): boolean {
  return fields.some((field) => path === field || path.startsWith(field + '.'));
}

export interface DynamicEntry {
  readonly path: string;
  readonly field: string;
  readonly variant: ConfigVariantRule;
  readonly valid: boolean;
  readonly protected: boolean;
  /** `field` belongs to a protected entry that does not let it change. */
  readonly fixed: boolean;
  readonly isolated: boolean;
}

/** Resolve both an entry and a descendant without consulting the deployment or the store. */
export function dynamicEntryOf(
  rules: ConfigRules,
  path: string,
): DynamicEntry | undefined {
  if (!rules.dynamicEntries) return undefined;
  const parts = path.split('.');
  for (const [pattern, rule] of Object.entries(rules.dynamicEntries)) {
    const depth = pattern.split('.').length;
    const entry = parts.slice(0, depth).join('.');
    if (!matchesConfigPath(pattern, entry)) continue;
    const name = parts[depth - 1];
    if (rule.reserved?.includes(name)) continue;
    const variant = own(rules.variants, pattern);
    if (!variant) continue;
    const field = parts.slice(depth).join('.');
    const isProtected = rule.protected?.includes(name) ?? false;
    return {
      path: entry,
      field,
      variant,
      valid: new RegExp(rule.keyPattern, 'u').test(name),
      protected: isProtected,
      fixed:
        isProtected &&
        rule.protectedWritable !== undefined &&
        !rule.protectedWritable.includes(field),
      isolated: rule.isolated ?? false,
    };
  }
  return undefined;
}

/**
 * Whether a full path reads as a secret by its last segment, as `isSecretPath` judges it. Whoever adds a dynamic entry
 * chooses its name, so a name such as `corp-token` says nothing about the settings below it: the entry's own fields
 * decide. A bare value in an entry's place is still judged by its name, because it may be a credential.
 */
export function isSecretName(
  rules: ConfigRules | undefined,
  key: string,
  holdsSettings: boolean,
): boolean {
  if (!isSecretPath(key)) return false;
  if (!rules || !holdsSettings) return true;
  const entry = dynamicEntryOf(rules, key.split('.').slice(1).join('.'));
  return !entry?.valid || entry.field !== '';
}

export function isFixedPath(path: string): boolean {
  return path.length > 0 && !path.includes('*');
}

export function matchesReadonlyRule(
  rules: ConfigRules,
  path: string,
  match: ScopedVariantMatch | undefined,
): boolean {
  if (dynamicEntryOf(rules, path)?.fixed) return true;
  const canonical = match?.scoped && match.entryPath + '.' + match.field;
  return rules.readonly.some(
    (pattern) =>
      matchesConfigPath(pattern, path) ||
      (canonical &&
        canonical !== path &&
        matchesConfigPath(pattern, canonical)),
  );
}

/** Explain why a configuration leaf cannot be changed through runtime configuration. */
export function readonlyReason(
  rules: ConfigRules,
  path: string,
  context: ConfigReadonlyContext,
): ConfigReadonlyReason | undefined {
  const dynamic = dynamicEntryOf(rules, path);
  if (dynamic && !dynamic.valid) return 'unknownPath';
  const variant = variantOf(rules, context.value, path);
  const value = configValueAt(context.value, path);
  if (
    (value === undefined &&
      (!isFixedPath(path) ||
        (!rules.writable.includes(path) &&
          !(
            dynamic &&
            (variant?.status === 'field' || variant?.status === 'alias')
          )) ||
        variant?.status === 'entry' ||
        prefixes(path, false).some((parent) => {
          const ancestor = configValueAt(context.value, parent);
          return ancestor !== undefined && !isConfigMapping(ancestor);
        }))) ||
    variant?.status === 'unknown' ||
    typeof value === 'function' ||
    isConfigMapping(value) ||
    variant?.status === 'residual'
  )
    return 'unknownPath';
  if (rules.bootstrap) return 'bootstrap';
  if (variant?.status === 'selector') return 'variantKey';
  const scoped = scopedVariantOf(rules, path, context.value);
  if (
    (dynamic && !entryWritable(rules, dynamic.path, dynamic.variant.by)) ||
    (scoped?.scoped
      ? !dynamic || !scoped.scoped.writable.includes(scoped.field)
      : !rules.writable.some((pattern) => matchesConfigPath(pattern, path))) ||
    matchesReadonlyRule(rules, path, scoped)
  )
    return 'notWritable';
  if (
    context.environmentPaths?.some(
      (mapped) => path === mapped || path.startsWith(`${mapped}.`),
    )
  )
    return 'shadowedByEnv';
  return undefined;
}

export function isConfigMapping(value: unknown): value is ConfigMap {
  if (typeof value !== 'object' || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** Runtime code objects (such as Better Auth plugin instances) are not serializable secret values. */
export function containsFunction(
  value: unknown,
  seen: Set<unknown> = new Set(),
): boolean {
  if (typeof value === 'function') return true;
  if (typeof value !== 'object' || value === null || seen.has(value))
    return false;
  seen.add(value);
  if (Array.isArray(value))
    return value.some((entry) => containsFunction(entry, seen));
  if (!isConfigMapping(value)) return false;
  return Object.values(value).some((entry) => containsFunction(entry, seen));
}

export function configValueAt(root: unknown, path: string): unknown {
  let value = root;
  for (const part of path ? path.split('.') : []) {
    if (!isConfigMapping(value)) return undefined;
    value = own(value, part);
  }
  return value;
}

export function prefixes(path: string, includeSelf: boolean): string[] {
  const parts = path ? path.split('.') : [];
  return parts.flatMap((_part, index) =>
    includeSelf || index < parts.length - 1
      ? [parts.slice(0, index + 1).join('.')]
      : [],
  );
}

export function own<T>(
  record: Readonly<Record<string, T>>,
  key: string,
): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}
