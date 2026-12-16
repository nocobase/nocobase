import type { ConfigMap } from '@nocobase/config';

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
  const parts = pattern.split('.');
  const segments = path ? path.split('.') : [];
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

/** Secret patterns also cover the descendants of a matching object or list. */
export function isSecret(
  rules: Pick<ConfigRules, 'secret'>,
  path: string,
): boolean {
  return prefixes(path, true).some((prefix) =>
    rules.secret.some((pattern) => matchesConfigPath(pattern, prefix)),
  );
}

/** Publishing an entire path also exposes any secret list members below it. */
export function overlapsSecret(
  rules: Pick<ConfigRules, 'secret'>,
  path: string,
): boolean {
  return (
    isSecret(rules, path) ||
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
    const canonicalField = variantAliases && own(variantAliases, field);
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
    return {
      path: entry,
      field: parts.slice(depth).join('.'),
      variant,
      valid: new RegExp(rule.keyPattern, 'u').test(name),
      protected: rule.protected?.includes(name) ?? false,
    };
  }
  return undefined;
}

export function isFixedPath(path: string): boolean {
  return path.length > 0 && !path.includes('*');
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
          !(dynamic && variant?.status === 'field')) ||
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
  if (
    !rules.writable.some((pattern) => matchesConfigPath(pattern, path)) ||
    rules.readonly.some((pattern) => matchesConfigPath(pattern, path))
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
