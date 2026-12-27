import path from 'node:path';
import { defineConfigVariant } from '../config/config-variants.js';

import type {
  AppServerPlugin,
  AppServerPluginConfigEntry,
  AppServerPluginDefinition,
  AppServerPlugins,
  AppServerRegisteredPluginConfigEntry,
} from './types.js';

const PACKAGE_NAME_PATTERN = /^@[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
const CONFIG_SECTION_PATTERN = /^[a-z][A-Za-z0-9]*$/u;
const RESERVED_BOOTSTRAP_SECTIONS: ReadonlySet<string> = new Set([
  'config',
  'database',
  'secrets',
  'server',
  'snowflake',
]);

export function defineServerPlugin<TConfig = object>(
  definition: AppServerPluginDefinition<TConfig>,
): AppServerPlugin<TConfig> {
  const packageName = normalizePackageName(definition.packageName);

  if (
    typeof definition.baseDir !== 'string' ||
    !path.isAbsolute(definition.baseDir)
  ) {
    throw new Error(
      `Server plugin "${packageName}" requires an absolute baseDir. Set baseDir relative to the declaring module with import.meta.dirname.`,
    );
  }

  const config = normalizeServerPluginConfig(packageName, definition.config);

  return Object.freeze({
    packageName,
    baseDir: path.normalize(definition.baseDir),
    ...(config === undefined ? {} : { config }),
    ...(definition.configVariants && {
      configVariants: Object.freeze(
        definition.configVariants.map((variant) => {
          if (!Array.isArray(variant.validators))
            throw new TypeError(
              'Use defineConfigVariant to declare plugin variants.',
            );
          return defineConfigVariant({
            ...variant,
            validate: variant.validators,
          });
        }),
      ),
    }),
    ...(definition.requiredConfigSections
      ? {
          requiredConfigSections: Object.freeze([
            ...definition.requiredConfigSections,
          ]),
        }
      : {}),
    serviceProviders: Object.freeze([...(definition.serviceProviders ?? [])]),
    routes: Object.freeze([...(definition.routes ?? [])]),
    database: definition.database
      ? Object.freeze({
          ...definition.database,
          ...(definition.database.connections
            ? {
                connections: Object.freeze(
                  Object.fromEntries(
                    Object.entries(definition.database.connections).map(
                      ([name, config]) => [name, Object.freeze({ ...config })],
                    ),
                  ),
                ),
              }
            : {}),
        })
      : undefined,
    queue: definition.queue
      ? Object.freeze({
          ...definition.queue,
          jobs: definition.queue.jobs
            ? Object.freeze([...definition.queue.jobs])
            : undefined,
        })
      : undefined,
    locales: definition.locales,
  });
}

export function defineServerPlugins(
  plugins: readonly AppServerPlugin[],
): AppServerPlugins {
  const seen = new Set<string>();
  for (const plugin of plugins) {
    if (seen.has(plugin.packageName)) {
      throw new Error(
        `Server plugin "${plugin.packageName}" is registered more than once.`,
      );
    }
    seen.add(plugin.packageName);
  }

  return Object.freeze({ plugins: Object.freeze([...plugins]) });
}

function normalizePackageName(packageName: string): string {
  const normalized = packageName.trim();
  if (!PACKAGE_NAME_PATTERN.test(normalized)) {
    throw new Error(
      `Server plugin package name "${packageName}" must be a valid scoped package name.`,
    );
  }
  return normalized;
}

function normalizeServerPluginConfig(
  packageName: string,
  config: Readonly<Record<string, AppServerPluginConfigEntry>> | undefined,
): Readonly<Record<string, AppServerRegisteredPluginConfigEntry>> | undefined {
  if (config === undefined) return undefined;
  const entries = Object.entries(config);
  if (entries.length === 0) {
    throw new Error(
      `Server plugin "${packageName}" config must declare at least one section.`,
    );
  }
  const normalized: Record<string, AppServerRegisteredPluginConfigEntry> = {};
  for (const [section, entry] of entries) {
    if (!CONFIG_SECTION_PATTERN.test(section)) {
      throw new Error(
        `Server plugin "${packageName}" config section "${section}" must be a camelCase identifier.`,
      );
    }
    if (RESERVED_BOOTSTRAP_SECTIONS.has(section)) {
      throw new Error(
        `Server plugin "${packageName}" cannot declare reserved bootstrap configuration section "${section}".`,
      );
    }
    if (typeof entry === 'function') {
      normalized[section] = Object.freeze({ factory: entry });
      continue;
    }
    if (
      typeof entry !== 'object' ||
      entry === null ||
      typeof entry.factory !== 'function'
    ) {
      throw new TypeError(
        `Server plugin "${packageName}" config section "${section}" must be an AppConfigFactory or { factory, replaces }.`,
      );
    }
    const replaces =
      entry.replaces === undefined
        ? undefined
        : normalizePackageName(entry.replaces);
    if (replaces === packageName) {
      throw new Error(
        `Server plugin "${packageName}" config section "${section}" cannot replace itself.`,
      );
    }
    normalized[section] = Object.freeze({
      factory: entry.factory,
      ...(replaces === undefined ? {} : { replaces }),
    });
  }
  return Object.freeze(normalized);
}
