import { isSecretPath } from '@nocobase/config/providers/env';
import {
  isSecret,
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
  readonly writable?: boolean;
  readonly description?: string;
  readonly examples?: readonly unknown[];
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
  /** The only fields of a protected entry that can change; unset, all that are writable. */
  readonly protectedWritable?: readonly string[];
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
  conceals: (path: string, value: unknown, variant: string) => boolean,
  manifest: boolean = false,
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
    function describe(path: string, name: string): ConfigNamedEntryField {
      const scoped = rules.scopedVariants?.[pattern]?.[name];
      const relative = pattern + '.' + path;
      const field = scoped
        ? own(scoped.fields, path)
        : own(rules.fields ?? {}, relative);
      const key = root + '.' + path;
      const visible = scoped
        ? scoped.visibleLeaves.includes(path)
        : field?.secret === false ||
          rules.public.some((p) => matchesConfigPath(p, relative));
      const secret =
        isSecret(rules, relative, name) ||
        (!visible && key.split('.').some(isSecretPath));
      const safe = (value: unknown) => !secret && !conceals(key, value, name);
      const writable =
        !!dynamic &&
        !rules.bootstrap &&
        reason !== 'notWritable' &&
        !rules.readonly.some((p) => matchesConfigPath(p, relative)) &&
        (scoped
          ? scoped.writable.includes(path)
          : rules.writable.some((p) => matchesConfigPath(p, relative)));
      return {
        path,
        type: field?.type ?? 'string',
        ...(field?.required !== undefined && { required: field.required }),
        ...(scoped || manifest
          ? { secret, writable }
          : secret && { secret: true }),
        ...(field?.description && { description: field.description }),
        ...(field?.examples?.every(safe) && { examples: field.examples }),
        ...(field?.enum?.every(safe) && {
          enum: field.enum,
        }),
        ...(!secret &&
          field?.default !== undefined &&
          safe(field.default) && { default: field.default }),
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
      ...(dynamic?.protectedWritable && {
        protectedWritable: dynamic.protectedWritable,
      }),
      discriminator: variant.by,
      writable: !reason,
      ...(reason && { readonlyReason: reason }),
      apply: matchApply(rules, pattern),
      variants: Object.fromEntries(
        Object.entries(variant.fields).map(([name, names]) => {
          const scoped = rules.scopedVariants?.[pattern]?.[name];
          const fields = scoped
            ? Object.keys(scoped.fields).map((path) => describe(path, name))
            : names.flatMap((parent) => {
                const nested = declared.filter((key) =>
                  key.startsWith(parent + '.'),
                );
                return (nested.length ? nested : [parent]).map((path) =>
                  describe(path, name),
                );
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
