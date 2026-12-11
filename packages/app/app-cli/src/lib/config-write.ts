import { resolveConfigStoreType } from '@nocobase/app-server/config';
import { configStoreValue, type ConfigChange } from '@nocobase/config';

import { CommandError, type CommandSuggestion } from '../command/errors.ts';
import { nocobaseCommand } from '../command/invocation.ts';
import type { AppCommandContext, AppCommandRuntime } from '../context.ts';
import {
  readConfigFileFromRuntime,
  tryLoadRuntime,
  variableFor,
  type ConfigFile,
  type ConfigFileOptions,
  type ConfigFileWriteOutcome,
  type ConfigSnapshot,
  type ConfigWriteOptions,
  type ConfigWriteTarget,
  type ShadowedPath,
} from './config-edit.ts';
import {
  configStoreCommandError,
  writeConfigStore,
  withConfigStore,
  type ConfigStoreWriteResult,
} from './config-runtime.ts';

import type { ConfigSetResult } from './config-set.ts';
import type { ConfigUnsetResult } from './config-unset.ts';

interface RoutedWriteOptions extends Pick<
  ConfigWriteOptions,
  'dryRun' | 'ifRevision'
> {
  readonly target: ConfigWriteTarget;
  readonly entry?: boolean;
  readonly failOnShadowed?: boolean;
}

/** Route from deployment policy before opening any backend. Both targets reuse the same loaded runtime. */
export async function runConfigWrite<
  T extends ConfigSetResult | ConfigUnsetResult,
>(
  context: AppCommandContext,
  changes: readonly ConfigChange[],
  options: RoutedWriteOptions,
  writeFile: (
    file: ConfigFile,
    runtime: AppCommandRuntime | undefined,
    storeName: string,
  ) => Promise<T>,
  checkInput?: (runtime: AppCommandRuntime | undefined) => void,
): Promise<T | ConfigStoreWriteResult> {
  const fileOptions: ConfigFileOptions = {
    ...context,
    loadRuntime: () => context.loadRuntime({ prepareDatabaseDrivers: false }),
  };
  const runtime = await tryLoadRuntime(fileOptions.loadRuntime);
  let storeOwnsRuntime = false;
  try {
    checkInput?.(runtime);
    const storeName = runtime ? resolveConfigStoreType(runtime.config) : 'none';
    const target =
      options.target === 'auto'
        ? resolveTarget(runtime, storeName, changes)
        : options.target;
    if (target === 'file') {
      // A lock blocks new store writes but leaves existing overrides in effect.
      const probeStore =
        options.target === 'file' ||
        (storeName !== 'none' &&
          runtime?.config
            .items()
            .some(
              ({ path, readonlyReason }) =>
                readonlyReason === 'locked' &&
                changes.some((change) => pathsOverlap(path, change.path)),
            ) === true);
      const file = await readConfigFileFromRuntime(
        fileOptions,
        true,
        runtime,
        probeStore,
      );
      const result = await writeFile(
        file,
        runtime,
        file.config?.storeRevision !== undefined
          ? file.config.store.name
          : storeName,
      );
      if (options.failOnShadowed && result.takesEffect === 'shadowed')
        throw shadowedError(result, options.dryRun);
      return result;
    }
    if (options.entry)
      throw new CommandError(
        '--entry applies only to the configuration file; the store holds leaf values only.',
        { code: 'CONFIG_INVALID_FLAGS', exit: 2 },
      );
    try {
      for (const change of changes) {
        if (change.op === 'set') configStoreValue(change.value);
      }
    } catch (error) {
      throw configStoreCommandError(error);
    }
    storeOwnsRuntime = true;
    const result = await withConfigStore(
      {
        ...context,
        loadRuntime: () =>
          runtime ? Promise.resolve(runtime) : context.loadRuntime(),
      },
      (app) => writeConfigStore(app, changes, options),
      { prepareDatabaseDrivers: true },
    );
    const unset = changes.every(({ op }) => op === 'unset');
    let outcome = result;
    if (options.target === 'auto' && unset && !result.changed) {
      const explanation =
        result.takesEffect === 'shadowed'
          ? result.hint
          : 'The store has no override to remove.';
      const fileSuggestion =
        'Pass --target file to remove the config.yml baseline.';
      outcome = {
        ...result,
        hint: `${explanation} ${fileSuggestion}`,
        suggestions: [
          ...(result.takesEffect === 'shadowed'
            ? [{ message: result.hint }]
            : []),
          { message: fileSuggestion },
        ],
      };
    }
    if (options.failOnShadowed && outcome.takesEffect === 'shadowed')
      throw shadowedError(outcome, options.dryRun);
    return outcome;
  } finally {
    if (!storeOwnsRuntime) await runtime?.scope.destroy();
  }
}

function resolveTarget(
  runtime: AppCommandRuntime | undefined,
  store: string,
  changes: readonly ConfigChange[],
): 'file' | 'store' {
  if (!runtime || store === 'none') return 'file';
  const groups = { file: [] as string[], store: [] as string[] };
  for (const { path } of changes) {
    const target = runtime.config.canWriteToStore(path) ? 'store' : 'file';
    groups[target].push(runtime.config.publicPath(path));
  }
  if (!groups.store.length) return 'file';
  if (!groups.file.length) return 'store';
  throw new CommandError(
    'This batch would write to both config.yml and the configuration store.',
    {
      code: 'CONFIG_MIXED_TARGET',
      exit: 2,
      details: {
        filePaths: [...new Set(groups.file)],
        storePaths: [...new Set(groups.store)],
      },
      suggestions: [
        'Split the batch by target, or pass --target file to write all paths to config.yml.',
      ],
    },
  );
}

function shadowedError(
  result: ConfigSetResult | ConfigUnsetResult | ConfigStoreWriteResult,
  dryRun: boolean | undefined,
): CommandError {
  const changed =
    result.target === 'store'
      ? result.changed
      : ('removed' in result ? result.removed : result.changed).length > 0;
  return new CommandError(
    dryRun
      ? 'The proposed edit would be shadowed.'
      : changed
        ? 'The edit was saved but is shadowed.'
        : 'No change was saved. The value is still shadowed.',
    {
      code: 'CONFIG_SHADOWED',
      exit: 2,
      details: result,
      suggestions:
        result.suggestions ?? ('hint' in result ? [result.hint] : []),
    },
  );
}

function pathsOverlap(path: string, other: string): boolean {
  return (
    path === other ||
    path.startsWith(other + '.') ||
    other.startsWith(path + '.')
  );
}

export function fileShadows(
  config: ConfigSnapshot | undefined,
  path: string,
): readonly ShadowedPath[] {
  const variable = variableFor(config, path, true);
  const shadows: ShadowedPath[] = variable ? [{ path, variable }] : [];
  for (const [key, origin] of Object.entries(config?.provenance ?? {})) {
    if (!pathsOverlap(key, path)) continue;
    if (origin.source === 'env' && !variable) shadows.push({ path });
    if (origin.source === 'store') shadows.push({ path: key, by: 'store' });
  }
  return shadows;
}

export function fileWriteOutcome(
  changed: readonly string[],
  shadowed: readonly ShadowedPath[],
  storeName: string,
  operation: 'set' | 'unset',
  dryRun: boolean | undefined,
  config: ConfigSnapshot | undefined,
  storeAssignments?: ReadonlyMap<string, string>,
): ConfigFileWriteOutcome {
  const suggestions = shadowed.flatMap<CommandSuggestion>(
    ({ path, by, variable }) => {
      const timing = dryRun
        ? 'would be changed'
        : changed.some((key) => key === path || path.startsWith(key + '.'))
          ? 'was changed'
          : 'has a value';
      if (by === 'store') {
        const message = `${path} ${timing} in config.yml, but the active store (${storeName}) overrides it.`;
        if (
          config?.items?.some(
            (item) => item.path === path && item.readonlyReason === 'locked',
          )
        ) {
          return [
            {
              message: `${message} Remove the matching lock from config.locked before updating or resetting the runtime override.`,
            },
          ];
        }
        const assignment = storeAssignments?.get(path);
        return [
          operation === 'unset'
            ? { message }
            : assignment === undefined
              ? {
                  message: `${message} To update the runtime value, use pnpm nocobase config set ${path}=<value> --target store with the intended value.`,
                }
              : {
                  message,
                  run: nocobaseCommand([
                    'config',
                    'set',
                    assignment,
                    '--json-value',
                    '--target',
                    'store',
                  ]),
                },
          {
            message:
              'Clear the runtime override to follow config.yml or the code default:',
            run: nocobaseCommand([
              'config',
              'unset',
              path,
              '--target',
              'store',
            ]),
          },
        ];
      }
      return [
        {
          message: variable
            ? `${path} ${timing} in config.yml, but environment variable ${variable} overrides it at runtime. Update or unset ${variable} to let the file value take effect.`
            : `${path} is still supplied by another configuration source. Use config get --explain to see its source.`,
        },
      ];
    },
  );
  return {
    target: 'file',
    storeName,
    takesEffect: shadowed.length
      ? 'shadowed'
      : changed.length
        ? 'restart'
        : 'unchanged',
    suggestions,
  };
}
