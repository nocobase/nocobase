import { isDeepStrictEqual } from 'node:util';

import { isConfigPath } from '@nocobase/config/yaml-editor';

import {
  ConfigFileError,
  editConfigFile,
  loadConfigSnapshot,
  readConfigFile,
  valueAt,
  variableFor,
  type ConfigWriteOptions,
  type PlannedChange,
  type ShadowedPath,
} from './config-edit.ts';

export interface ConfigUnsetOptions extends ConfigWriteOptions {
  readonly paths: readonly string[];
  readonly entry?: boolean;
}

export interface ConfigUnsetResult {
  readonly configFile: string;
  readonly revision: string;
  readonly removed: readonly string[];
  readonly missing: readonly string[];
  readonly fallback: Readonly<Record<string, 'default' | 'env' | 'none'>>;
  readonly shadowed: readonly ShadowedPath[];
  readonly unconfirmed: readonly string[];
  readonly planned?: readonly PlannedChange[];
  readonly warnings: readonly string[];
}

export async function runConfigUnset(
  options: ConfigUnsetOptions,
): Promise<ConfigUnsetResult> {
  if (
    options.paths.length === 0 ||
    options.paths.some((key) => !isConfigPath(key))
  ) {
    throw new ConfigFileError(
      'invalid-path',
      'Pass one or more valid dotted configuration paths.',
    );
  }
  const file = await readConfigFile(options, true);
  const edit = await editConfigFile(
    file,
    options.paths.map((path) => ({ op: 'unset', path })),
    options,
  );

  const wrote = !options.dryRun && edit.changed.length > 0;
  const config = wrote
    ? await loadConfigSnapshot(options.loadRuntime, options.createApp)
    : file.config;
  const shadowed: ShadowedPath[] = [];
  const fallback: Record<string, 'default' | 'env' | 'none'> = {};
  const unconfirmed: string[] = [];
  for (const key of edit.changed) {
    const variable = variableFor(config, key, true);
    const defaults = config?.defaults ?? file.config?.defaults;
    const defaultValue = defaults && valueAt(defaults, key);
    fallback[key] = variable
      ? 'env'
      : defaultValue !== undefined
        ? 'default'
        : 'none';
    if (variable) {
      shadowed.push({ path: key, variable });
    } else if (config?.provenance?.[key]?.source === 'store') {
      // A stored value keeps deciding the path; config unset --target store removes it.
      shadowed.push({ path: key, by: 'store' });
    } else if (
      wrote &&
      config &&
      !isDeepStrictEqual(valueAt(config.effective, key), defaultValue)
    ) {
      shadowed.push({ path: key });
      unconfirmed.push(key);
    } else if (!config) {
      unconfirmed.push(key);
    }
  }
  const warnings = shadowed.map(({ path, by }) =>
    by === 'store'
      ? `${path} is overridden by the application configuration store; config unset ${path} --target store removes the stored value.`
      : `${path} is still supplied by another configuration source.`,
  );
  if (unconfirmed.length > 0) {
    warnings.push(
      'Some fallback values could not be confirmed. Run pnpm nocobase config check for details.',
    );
  }
  return {
    configFile: file.configFile,
    revision: edit.revision,
    removed: edit.changed,
    missing: edit.missing,
    fallback,
    shadowed,
    unconfirmed,
    ...(edit.planned === undefined ? {} : { planned: edit.planned }),
    warnings,
  };
}
