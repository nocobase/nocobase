import {
  matchApply,
  matchesConfigPath,
  own,
  type ConfigApplyMode,
  type ConfigReadonlyReason,
} from './config-rules.js';
import type { AppConfigField, AppConfigRules } from './define-app-config.js';

export interface ConfigSectionMeta {
  readonly section: string;
  readonly bootstrap: boolean;
}

export interface ConfigNamedEntryField {
  /** Relative to an entry, including any nested map wildcards. */
  readonly path: string;
  readonly type: NonNullable<AppConfigField['type']>;
  readonly required?: boolean;
  readonly secret?: boolean;
  readonly enum?: readonly unknown[];
  readonly default?: unknown;
  readonly advanced?: boolean;
  readonly references?: string;
}

export interface ConfigNamedEntryVariant {
  readonly hasSecret: boolean;
  readonly fields: readonly ConfigNamedEntryField[];
}

export interface ConfigNamedEntryGroup {
  readonly path: string;
  readonly section: string;
  readonly keyPattern?: string;
  readonly reserved: readonly string[];
  readonly protected: readonly string[];
  readonly discriminator: string;
  readonly writable: boolean;
  readonly readonlyReason?: ConfigReadonlyReason;
  readonly apply: ConfigApplyMode;
  readonly variants: Readonly<Record<string, ConfigNamedEntryVariant>>;
}

/** Describe declarations, including groups with no instances. Never derive field names or defaults from stored values. */
export function namedEntryGroups(
  section: string,
  rules: AppConfigRules,
  hasStore: boolean,
  locked: (path: string) => boolean,
  sensitive: (path: string) => boolean,
  conceals: (path: string, value: unknown) => boolean,
): ConfigNamedEntryGroup[] {
  const groups: ConfigNamedEntryGroup[] = [];
  for (const [pattern, variant] of Object.entries(rules.variants)) {
    if (pattern.split('.').at(-1) !== '*') continue;
    const root = section + '.' + pattern;
    const dynamic = rules.dynamicEntries?.[pattern];
    const selector = pattern + '.' + variant.by;
    const reason = rules.bootstrap
      ? 'bootstrap'
      : !dynamic ||
          !rules.writable.some((p) => matchesConfigPath(p, selector)) ||
          rules.readonly.some((p) => matchesConfigPath(p, selector))
        ? 'notWritable'
        : locked(root) || locked(root + '.' + variant.by)
          ? 'locked'
          : !hasStore
            ? 'storeDisabled'
            : undefined;
    const declared = [
      ...new Set([
        ...Object.keys(rules.fields ?? {}),
        ...rules.writable,
        ...rules.secret,
      ]),
    ]
      .filter((key) => key.startsWith(pattern + '.') && !key.includes('**'))
      .map((key) => key.slice(pattern.length + 1));
    function describe(path: string): ConfigNamedEntryField {
      const field = own(rules.fields ?? {}, pattern + '.' + path);
      const key = root + '.' + path;
      const secret = sensitive(key);
      return {
        path,
        type: field?.type ?? 'string',
        ...(field?.required !== undefined && { required: field.required }),
        ...(secret && { secret: true }),
        ...(!secret &&
          field?.enum?.every((value) => !conceals(key, value)) && {
            enum: field.enum,
          }),
        ...(!secret &&
          field?.default !== undefined &&
          !conceals(key, field.default) && { default: field.default }),
        ...(field?.advanced !== undefined && { advanced: field.advanced }),
        ...(field?.references && { references: field.references }),
      };
    }
    groups.push({
      path: root.slice(0, -2),
      section,
      ...(dynamic && { keyPattern: dynamic.keyPattern }),
      reserved: dynamic?.reserved ?? [],
      protected: dynamic?.protected ?? [],
      discriminator: variant.by,
      writable: !reason,
      ...(reason && { readonlyReason: reason }),
      apply: matchApply(rules, pattern),
      variants: Object.fromEntries(
        Object.entries(variant.fields).map(([name, names]) => {
          const fields = names.flatMap((parent) => {
            const nested = declared.filter((key) =>
              key.startsWith(parent + '.'),
            );
            return (nested.length ? nested : [parent]).map(describe);
          });
          return [
            name,
            { hasSecret: fields.some((field) => field.secret), fields },
          ];
        }),
      ),
    });
  }
  return groups;
}
