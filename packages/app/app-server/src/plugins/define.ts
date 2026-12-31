import path from 'node:path';
import { normalizePluginConfigSections } from '@nocobase/config/plugin-sections';
import { defineConfigVariant } from '../config/config-variants.js';

import type {
  AppServerPlugin,
  AppServerPluginDefinition,
  AppServerPlugins,
} from './types.js';

const PACKAGE_NAME_PATTERN = /^@[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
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

  const config = normalizePluginConfigSections(definition.config, {
    side: 'Server',
    packageName,
    factoryDescription: 'an AppConfigFactory',
    normalizePackageName,
    reservedSections: RESERVED_BOOTSTRAP_SECTIONS,
  });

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
