import type { ConfigMap } from '@nocobase/config';

import { configValueAt, type ConfigRules } from './config-rules.js';
import { configEntries } from './declaration-issues.js';
import {
  normalizeAppConfigRules,
  type AppConfigRules,
} from './define-app-config.js';

export interface ConfigManifestPath {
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
}

export interface ConfigManifestSection extends ConfigRules {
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
): ConfigManifest {
  const sections = new Set([
    ...Object.keys(defaults),
    ...Object.keys(example),
    ...rulesBySection.keys(),
  ]);
  const emptyRules = normalizeAppConfigRules();
  return {
    schemaVersion: 1,
    sections: Object.fromEntries(
      [...sections].sort().map((section) => {
        const rules = rulesBySection.get(section) ?? emptyRules;
        const paths = new Map<string, ConfigManifestPath['type']>();
        for (const [path, value] of configEntries(
          configValueAt(defaults, section),
        )) {
          paths.set(path, typeOf(value));
        }
        for (const [path, value] of configEntries(
          configValueAt(example, section),
        )) {
          if (!paths.has(path)) paths.set(path, typeOf(value));
        }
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
            public: publicPaths,
            knownPaths: [...paths]
              .sort(([left], [right]) => left.localeCompare(right, 'en'))
              .map(([path, type]) => ({ path, type })),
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
