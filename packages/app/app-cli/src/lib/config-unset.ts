import { isConfigPath } from '@nocobase/config/yaml-editor';

import type { AppCommandRuntime } from '../context.ts';
import {
  ConfigFileError,
  editConfigFile,
  readConfigFileFromRuntime,
  tryLoadRuntime,
  valueAt,
  type ConfigFile,
  type ConfigFileWriteOutcome,
  type ConfigWriteOptions,
  type PlannedChange,
  type ShadowedPath,
} from './config-edit.ts';
import { fileShadows, fileWriteOutcome } from './config-write.ts';

export interface ConfigUnsetOptions extends ConfigWriteOptions {
  readonly paths: readonly string[];
  readonly entry?: boolean;
}

export interface ConfigUnsetResult extends ConfigFileWriteOutcome {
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
  assertUnsetPaths(options.paths);
  const runtime = await tryLoadRuntime(options.loadRuntime);
  try {
    const file = await readConfigFileFromRuntime(options, true, runtime, true);
    return await unsetConfigFile(
      file,
      options,
      runtime,
      file.config?.store.name ?? 'none',
    );
  } finally {
    await runtime?.scope.destroy();
  }
}

export function assertUnsetPaths(paths: readonly string[]): void {
  if (paths.length === 0 || paths.some((key) => !isConfigPath(key))) {
    throw new ConfigFileError(
      'invalid-path',
      'Pass one or more valid dotted configuration paths.',
    );
  }
}

export async function unsetConfigFile(
  file: ConfigFile,
  options: Pick<
    ConfigUnsetOptions,
    'paths' | 'entry' | 'dryRun' | 'ifRevision'
  >,
  runtime: AppCommandRuntime | undefined,
  storeName: string,
): Promise<ConfigUnsetResult> {
  const edit = await editConfigFile(
    file,
    options.paths.map((path) => ({ op: 'unset', path })),
    options,
  );

  const config = file.config;
  const shadowed: ShadowedPath[] = [];
  const fallback: Record<string, 'default' | 'env' | 'none'> = {};
  const unconfirmed: string[] = [];
  for (const key of edit.changed) {
    const shadows = fileShadows(config, key);
    const defaultValue = config && valueAt(config.defaults, key);
    fallback[key] = shadows.some(({ variable }) => variable)
      ? 'env'
      : defaultValue !== undefined
        ? 'default'
        : 'none';
    shadowed.push(
      ...shadows.map((shadow) => ({
        ...shadow,
        path: runtime?.config.publicPath(shadow.path) ?? shadow.path,
      })),
    );
    if (!config) unconfirmed.push(key);
  }
  const outcome = fileWriteOutcome(
    edit.changed,
    shadowed,
    storeName,
    'unset',
    options.dryRun,
    config,
  );
  const warnings = [
    ...(config?.warnings ?? []).map(({ message }) => message),
    ...outcome.suggestions.map(({ message, run }) =>
      run ? message + ' ' + [run.command, ...run.args].join(' ') : message,
    ),
  ];
  if (unconfirmed.length > 0) {
    warnings.push(
      'Some fallback values could not be confirmed. Run pnpm nocobase config check for details.',
    );
  }
  return {
    configFile: file.configFile,
    ...outcome,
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
