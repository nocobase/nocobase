import {
  namedEntryGroups,
  type ConfigNamedEntryGroup,
} from './named-entries.js';
import type { ConfigMap } from '@nocobase/config';

import {
  configValueAt,
  containsFunction,
  isConfigMapping,
  isSecret,
  isSecretName,
  own,
  type ConfigRules,
} from './config-rules.js';
import { redactConnection } from './credentials.js';
import { configEntries } from './declaration-issues.js';
import {
  isVisibleConfigLeaf,
  normalizeAppConfigRules,
  type AppConfigRules,
  type AppConfigField,
} from './define-app-config.js';

export interface ConfigManifestPath extends Omit<
  AppConfigField,
  'type' | 'secret' | 'public' | 'writable' | 'readonly' | 'apply' | 'env'
> {
  /** Dotted path relative to its section. */
  readonly path: string;
  readonly type:
    | 'string'
    | 'number'
    | 'boolean'
    | 'null'
    | 'array'
    | 'object'
    | 'function'
    | 'unknown';
  readonly default?: unknown;
  readonly env?: readonly {
    readonly name: string;
    readonly description?: string;
  }[];
}

export interface ConfigManifestSection extends ConfigRules {
  readonly namedEntries?: readonly Omit<
    ConfigNamedEntryGroup,
    'readonlyReason'
  >[];
  readonly public: readonly string[];
  readonly knownPaths: readonly ConfigManifestPath[];
}

export interface ConfigManifest {
  readonly schemaVersion: 1;
  readonly sections: Readonly<Record<string, ConfigManifestSection>>;
}

/** Serialize the declarations and the shape of documented configuration, without reading deployment values. */
export function buildConfigManifest(
  rulesBySection: ReadonlyMap<string, AppConfigRules>,
  defaults: ConfigMap,
  example: ConfigMap = {},
  selectedSections: readonly string[] = [],
  conceals?: (path: string, value: unknown) => boolean,
): ConfigManifest {
  const sections = new Set([
    ...Object.keys(defaults),
    ...Object.keys(example),
    ...rulesBySection.keys(),
  ]);
  const emptyRules = normalizeAppConfigRules();
  const sensitive = (
    section: string,
    path: string,
    value: unknown = configValueAt(defaults, section),
    holdsSettings = false,
  ) => {
    const rules = rulesBySection.get(section) ?? emptyRules;
    return (
      isSecret(rules, path, value) ||
      (isSecretName(rules, `${section}.${path}`, holdsSettings) &&
        !isVisibleConfigLeaf(rules, path, value))
    );
  };
  const copies = new Set<string>();
  const collect = (value: unknown, section: string, path: string): void => {
    if (typeof value === 'string') {
      if (value && sensitive(section, path)) copies.add(value);
      redactConnection(value, (secret) => {
        if (secret) copies.add(secret);
      });
    } else if (Array.isArray(value)) {
      for (const [part, child] of value.entries()) {
        if (!containsFunction(child))
          collect(child, section, path ? `${path}.${part}` : String(part));
      }
    } else if (isConfigMapping(value)) {
      for (const [part, child] of Object.entries(value))
        collect(child, section, path ? `${path}.${part}` : part);
    }
  };
  for (const [section, value] of Object.entries(defaults))
    collect(value, section, '');

  const canShow = (
    value: unknown,
    section: string,
    path: string,
    selector?: string,
  ): boolean => {
    if (sensitive(section, path, selector, isConfigMapping(value)))
      return false;
    if (typeof value === 'string')
      return !copies.has(value) && redactConnection(value) === value;
    if (Array.isArray(value) || isConfigMapping(value))
      return Object.entries(value).every(([part, child]) =>
        canShow(child, section, `${path}.${part}`, selector),
      );
    return (
      value === null ||
      typeof value === 'boolean' ||
      (typeof value === 'number' && Number.isFinite(value))
    );
  };
  return {
    schemaVersion: 1,
    sections: Object.fromEntries(
      [...sections]
        .filter(
          (section) =>
            !selectedSections.length || selectedSections.includes(section),
        )
        .sort()
        .map((section) => {
          const rules = rulesBySection.get(section) ?? emptyRules;
          const namedEntries = namedEntryGroups(
            section,
            rules,
            true,
            () => false,
            (key, value, selector) =>
              !canShow(
                value,
                section,
                key.slice(section.length + 1),
                selector,
              ) || !!conceals?.(key, value),
            true,
          ).map(({ readonlyReason: _reason, ...group }) => group);
          const defaultValues = new Map(
            configEntries(configValueAt(defaults, section)),
          );
          const paths = new Map<string, ConfigManifestPath['type']>();
          for (const [path, value] of defaultValues) {
            paths.set(path, typeOf(value));
          }
          for (const [path, value] of configEntries(
            configValueAt(example, section),
          )) {
            if (!paths.has(path)) paths.set(path, typeOf(value));
          }
          const envByPath = new Map<
            string,
            NonNullable<ConfigManifestPath['env']>[number][]
          >();
          for (const [name, { path, description }] of Object.entries(
            rules.env ?? {},
          )) {
            const entries = envByPath.get(path) ?? [];
            entries.push({
              name,
              ...(description === undefined ? {} : { description }),
            });
            envByPath.set(path, entries);
            if (!paths.has(path)) paths.set(path, 'unknown');
          }
          for (const [path, field] of Object.entries(rules.fields ?? {})) {
            if (!paths.has(path) || paths.get(path) === 'unknown')
              paths.set(path, field.type ?? 'unknown');
          }
          const visiblePath = (path: string) => {
            if (
              isVisibleConfigLeaf(rules, path, configValueAt(defaults, section))
            )
              return true;
            const parts = path.split('.');
            return !parts.slice(1).some((_, index) => {
              const parent = parts.slice(0, index + 1).join('.');
              return (
                isSecretName(rules, `${section}.${parent}`, true) ||
                isSecret(rules, parent, configValueAt(defaults, section))
              );
            });
          };
          const {
            bootstrap,
            writable,
            readonly,
            apply,
            liveMode,
            secret,
            variants,
            public: publicPaths,
          } = rules;
          return [
            section,
            {
              bootstrap,
              writable,
              readonly,
              apply: apply.length > 0 ? apply : [{ '*': 'restart' }],
              liveMode,
              secret,
              variants,
              ...(rules.dynamicEntries
                ? { dynamicEntries: rules.dynamicEntries }
                : {}),
              ...(namedEntries.length && { namedEntries }),
              public: publicPaths,
              knownPaths: [...paths]
                .sort(([left], [right]) => left.localeCompare(right, 'en'))
                .filter(([path]) => visiblePath(path))
                .map(([path, type]) => {
                  const value = defaultValues.get(path);
                  const env = envByPath.get(path);
                  const field = rules.fields && own(rules.fields, path);
                  const safe = (entry: unknown) =>
                    canShow(entry, section, path) &&
                    !conceals?.(`${section}.${path}`, entry);
                  return {
                    path,
                    type,
                    ...(safe(value) ? { default: value } : {}),
                    ...(env ? { env } : {}),
                    ...(field?.references && { references: field.references }),
                    ...(field?.required !== undefined && {
                      required: field.required,
                    }),
                    ...(field?.advanced !== undefined && {
                      advanced: field.advanced,
                    }),
                    ...(field?.description === undefined
                      ? {}
                      : { description: field.description }),
                    ...(field?.enum?.every(safe) ? { enum: field.enum } : {}),
                    ...(field?.examples?.every(safe)
                      ? { examples: field.examples }
                      : {}),
                  };
                }),
            },
          ];
        }),
    ),
  };
}

function typeOf(value: unknown): ConfigManifestPath['type'] {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  const type = typeof value;
  switch (type) {
    case 'object':
    case 'function':
    case 'number':
    case 'boolean':
    case 'string':
      return type;
    default:
      return 'unknown';
  }
}
