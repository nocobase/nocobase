import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  open,
  readFile,
  realpath,
  rename,
  stat,
  unlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

import type { ConfigChange, ConfigMap, ConfigValue } from '@nocobase/config';
import {
  dynamicEntryOf,
  isSecret,
  isVisibleConfigLeaf,
  resolveConfigStoreType,
  type ConfigNamedEntryGroup,
  type AppConfigRules,
  type AppConfigItem,
  type AppConfigProvenance,
  type AppConfigWarning,
  type ResolvedAppConfigLayers,
} from '@nocobase/app-server/config';
import { isSecretPath } from '@nocobase/config/providers/env';
import {
  applyConfigChanges,
  ConfigEditError,
  configTextRevision,
} from '@nocobase/config/yaml-editor';
import { Flags, type Interfaces } from '@oclif/core';

import {
  CommandError,
  isCommandError,
  type CommandSuggestion,
} from '../command/errors.ts';
import { nocobaseCommand } from '../command/invocation.ts';
import type { AppCommandContext, AppCommandRuntime } from '../context.ts';
import { inspectConfigStore } from './config-store.ts';
import {
  ConfigInitError,
  configErrorCode,
  detectConfigInitMode,
  resolveDeploymentRootDir,
} from './config-init.ts';
import { activeConfigFile } from './config-keys.ts';

type ConfigFileErrorReason =
  | 'invalid-assignment'
  | 'unknown-key'
  | 'environment-variable-missing'
  | 'invalid-path'
  | 'not-a-leaf'
  | 'not-configured'
  | 'unsupported-format'
  | 'not-a-section'
  | 'revision-conflict'
  | 'config-file-locked'
  | 'config-not-loadable';

export class ConfigFileError extends Error {
  constructor(
    readonly reason: ConfigFileErrorReason,
    message: string,
    readonly suggestion?: CommandSuggestion,
    readonly details?: Readonly<Record<string, unknown>>,
  ) {
    super(message);
    this.name = 'ConfigFileError';
  }
}

const INPUT_REASONS: ReadonlySet<ConfigFileErrorReason> = new Set([
  'invalid-assignment',
  'unknown-key',
  'environment-variable-missing',
  'invalid-path',
  'not-a-leaf',
  'not-a-section',
]);

export function configFileCommandError(
  error: unknown,
  operation: 'set' | 'unset' | 'get',
): CommandError {
  if (isCommandError(error)) return error;
  if (error instanceof ConfigFileError) {
    return new CommandError(error.message, {
      code: configErrorCode(error.reason),
      exit: INPUT_REASONS.has(error.reason) ? 2 : 1,
      suggestions: error.suggestion ? [error.suggestion] : [],
      details: error.details,
    });
  }
  if (error instanceof ConfigInitError) {
    return new CommandError(error.message, {
      code: configErrorCode(error.reason),
    });
  }
  return new CommandError('Could not access the configuration file.', {
    code: `CONFIG_${operation.toUpperCase()}_FAILED`,
  });
}

export interface ConfigFileOptions {
  readonly rootDir: string;
  readonly loadRuntime: () => Promise<AppCommandRuntime>;
  readonly createApp?: AppCommandContext['createApp'];
  readonly environment?: NodeJS.ProcessEnv;
}

export interface ConfigWriteOptions extends ConfigFileOptions {
  readonly dryRun?: boolean;
  readonly ifRevision?: string;
}

export interface ConfigFileWriteOutcome {
  readonly target: 'file';
  readonly storeName: string;
  readonly takesEffect: 'restart' | 'shadowed' | 'unchanged';
  readonly suggestions: readonly CommandSuggestion[];
}

export type ConfigWriteTarget = 'auto' | 'file' | 'store';

export type ConfigWriteFlags = {
  'dry-run': Interfaces.BooleanFlag<boolean>;
  'if-revision': Interfaces.OptionFlag<string | undefined>;
  target: Interfaces.OptionFlag<ConfigWriteTarget>;
  'fail-on-shadowed': Interfaces.BooleanFlag<boolean>;
};

export const configWriteFlags: ConfigWriteFlags = {
  'dry-run': Flags.boolean({
    description: 'Preview changes without writing.',
  }),
  'if-revision': Flags.string({
    description:
      'Write only if the resolved target still has this revision. Read revisions.file or revisions.store with config get --json.',
  }),
  'fail-on-shadowed': Flags.boolean({
    description: 'Exit 2 if a higher configuration layer overrides the edit.',
  }),
  target: Flags.option({
    options: ['auto', 'file', 'store'] as const,
    default: 'auto' as const,
    description:
      'auto routes by path policy and rejects mixed targets. file edits the deployment YAML. store edits runtime overrides.',
  })(),
};

export interface ConfigSnapshot {
  readonly namedEntries?: readonly ConfigNamedEntryGroup[];
  readonly store: ReturnType<AppCommandRuntime['config']['status']>['store'];
  readonly storeRevision?: string;
  readonly defaults: ConfigMap;
  readonly overrides: ConfigMap;
  readonly effective: ConfigMap;
  readonly variables: ReadonlyMap<string, string>;
  readonly rules: ReadonlyMap<string, AppConfigRules>;
  readonly provenance?: Readonly<Record<string, AppConfigProvenance>>;
  readonly warnings?: readonly AppConfigWarning[];
  /** Each leaf with its default, status and store details, redacted. */
  readonly items?: readonly AppConfigItem[];
  /** The redacted layers, for explaining how one path resolves. */
  readonly layers?: ResolvedAppConfigLayers;
  /**
   * The unredacted layers an effective value can hide, such as a stored secret an environment variable overrides. They
   * are only scanned for secrets, so a copy of one is concealed wherever it shows; they are never shown.
   */
  readonly hiddenLayers?: readonly ConfigMap[];
}

export interface ShadowedPath {
  readonly path: string;
  readonly by?: 'store';
  readonly variable?: string;
}

export interface PlannedChange {
  readonly path: string;
  readonly op: ConfigChange['op'];
  readonly created: boolean;
}

export interface ConfigFile {
  readonly configFile: string;
  readonly deploymentRootDir: string;
  readonly text: string;
  readonly revision: string;
  readonly config: ConfigSnapshot | undefined;
}

export async function readConfigFile(
  options: ConfigFileOptions,
  yamlOnly: boolean,
): Promise<ConfigFile> {
  const runtime = await tryLoadRuntime(options.loadRuntime);
  try {
    return await readConfigFileFromRuntime(options, yamlOnly, runtime, true);
  } finally {
    await runtime?.scope.destroy();
  }
}

export async function readConfigFileFromRuntime(
  options: ConfigFileOptions,
  yamlOnly: boolean,
  runtime: AppCommandRuntime | undefined,
  probeStore: boolean,
): Promise<ConfigFile> {
  const rootDir = path.resolve(options.rootDir);
  const deploymentRootDir =
    runtime?.paths.deploymentRootDir ??
    resolveDeploymentRootDir(rootDir, await detectConfigInitMode(rootDir));
  const environment =
    options.environment ??
    runtime?.env ??
    (await loadFileEnvironment(rootDir, deploymentRootDir));
  const configuredPath =
    runtime?.scope.configPath ?? environment.APP_CONFIG_FILE;
  const configFile = configuredPath
    ? configuredConfigFile(rootDir, configuredPath)
    : activeConfigFile(rootDir, deploymentRootDir, runtime, environment);
  const config = runtime
    ? snapshot(
        runtime,
        probeStore ? await inspectConfigStore(runtime, options.createApp) : [],
      )
    : undefined;
  let text: string;
  try {
    text = await readFile(configFile, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    throw new ConfigFileError(
      'not-configured',
      'This application has no configuration file.',
      {
        message: 'Write one first:',
        run: nocobaseCommand(['config', 'init']),
      },
    );
  }
  if (yamlOnly && !/\.ya?ml$/iu.test(configFile)) {
    throw new ConfigFileError(
      'unsupported-format',
      `${path.basename(configFile)} is not YAML; edit it directly.`,
      undefined,
      { configFile },
    );
  }
  const configuredStore = runtime
    ? resolveConfigStoreType(runtime.config)
    : 'none';
  const storeNotAttached =
    probeStore &&
    config &&
    configuredStore !== 'none' &&
    config.store.name === 'none' &&
    !config.warnings?.length;
  return {
    configFile,
    deploymentRootDir,
    text,
    revision: configTextRevision(text),
    config: storeNotAttached
      ? {
          ...config,
          warnings: [
            {
              level: 'warning',
              code: 'CONFIG_STORE_UNAVAILABLE',
              path: 'config.store.type',
              message: `The configured "${configuredStore}" store was not attached. Auto writes to eligible paths still target the store. Pass --target file to edit the deployment baseline.`,
            },
          ],
        }
      : config,
  };
}

function configuredConfigFile(rootDir: string, configuredPath: string): string {
  const file = path.resolve(rootDir, configuredPath);
  if (path.extname(file)) return file;
  return (
    ['.yml', '.yaml', '.toml', '.json']
      .map((extension) => file + extension)
      .find((candidate) => existsSync(candidate)) ?? `${file}.yml`
  );
}

async function loadFileEnvironment(
  rootDir: string,
  deploymentRootDir: string,
): Promise<NodeJS.ProcessEnv> {
  const { loadStandaloneAppEnv } = await import('@nocobase/app-server/node');
  return loadStandaloneAppEnv({
    rootDir: deploymentRootDir,
    files: [
      ...(rootDir === deploymentRootDir ? [] : [path.join(rootDir, '.env')]),
      path.join(deploymentRootDir, '.env'),
      path.join(deploymentRootDir, '.env.local'),
    ],
  });
}

export async function tryLoadRuntime(
  loadRuntime: ConfigFileOptions['loadRuntime'],
): Promise<AppCommandRuntime | undefined> {
  try {
    return await loadRuntime();
  } catch {
    // Runtime errors can contain YAML source and environment values. config check owns their diagnostics.
    return undefined;
  }
}

function snapshot(
  { config }: AppCommandRuntime,
  warnings: readonly AppConfigWarning[],
): ConfigSnapshot {
  const { defaults, overrides, deployment, store, env } = config.layers({
    redacted: false,
  });
  const variables = new Map<string, string>();
  const loaded = new Set(config.loadedEnvironmentVariables());
  for (const [name, mapping] of Object.entries(
    config.environmentVariableMappings(),
  )) {
    if (loaded.has(name)) variables.set(mapping.path, name);
  }
  const { store: activeStore, revision } = config.status();
  return {
    store: activeStore,
    ...(activeStore.name !== 'none' ? { storeRevision: revision } : {}),
    defaults,
    overrides,
    effective: config.raw(),
    variables,
    rules: config.sectionRules(),
    provenance: config.provenance(),
    warnings,
    items: config.items(),
    namedEntries: config.namedEntries(),
    layers: config.layers(),
    hiddenLayers: [...deployment.map(({ values }) => values), store, env],
  };
}

export function isMapping(value: unknown): value is ConfigMap {
  return (
    !!value &&
    typeof value === 'object' &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null)
  );
}

export function valueAt(root: ConfigMap, key: string): ConfigValue {
  let value: ConfigValue = root;
  for (const part of key.split('.')) {
    if (!isMapping(value) || !Object.hasOwn(value, part)) return undefined;
    value = value[part];
  }
  return value;
}

const SENSITIVE =
  /(secret|password|passwd|pass|token|apikey|api_key|credential)$/iu;

export function sensitivePath(
  key: string,
  config:
    | (Pick<ConfigSnapshot, 'rules'> &
        Partial<Pick<ConfigSnapshot, 'effective'>>)
    | undefined,
  value?: ConfigValue,
): boolean {
  const [section, ...parts] = key.split('.');
  const rules = config?.rules.get(section);
  const relative = parts.join('.');
  const sectionValue = config?.effective && valueAt(config.effective, section);
  if (rules !== undefined && isSecret(rules, relative, sectionValue))
    return true;
  // A malformed object in a scalar field must never make its raw keys visible.
  if (
    rules &&
    !isMapping(value) &&
    !Array.isArray(value) &&
    isVisibleConfigLeaf(rules, relative, sectionValue)
  )
    return false;
  // Whoever adds a named entry chooses its name, such as `corp-token`; the fields below it decide what is a secret.
  const entry = rules && dynamicEntryOf(rules, relative);
  const entryName =
    entry?.valid && (entry.field || isMapping(value))
      ? entry.path.split('.').length
      : undefined;
  return [section, ...parts].some(
    (part, index) =>
      index !== entryName && (SENSITIVE.test(part) || isSecretPath(part)),
  );
}

export function variableFor(
  config: Partial<Pick<ConfigSnapshot, 'variables'>> | undefined,
  key: string,
  includeDescendants = false,
): string | undefined {
  if (!config?.variables) return undefined;
  for (const [mapped, variable] of config.variables) {
    if (
      mapped === key ||
      key.startsWith(`${mapped}.`) ||
      (includeDescendants && mapped.startsWith(`${key}.`))
    )
      return variable;
  }
  return undefined;
}

export function assertRevision(
  expected: string | undefined,
  currentRevision: string,
): void {
  if (expected !== undefined && expected !== currentRevision) {
    throw new ConfigFileError(
      'revision-conflict',
      'The configuration file has changed.',
      {
        message: 'Read its current revision:',
        run: nocobaseCommand(['config', 'get', '--json']),
      },
      { currentRevision },
    );
  }
}

interface ConfigFileEdit extends Omit<
  ReturnType<typeof applyConfigChanges>,
  'text'
> {
  readonly planned?: readonly PlannedChange[];
}

export async function editConfigFile(
  file: ConfigFile,
  changes: readonly ConfigChange[],
  options: Pick<ConfigWriteOptions, 'dryRun' | 'ifRevision'> & {
    readonly entry?: boolean;
    readonly preview?: (text: string) => Promise<void>;
  },
): Promise<ConfigFileEdit> {
  assertRevision(options.ifRevision, file.revision);
  let result: ReturnType<typeof applyConfigChanges>;
  try {
    result = applyConfigChanges(file.text, changes, { entry: options.entry });
  } catch (error) {
    if (!(error instanceof ConfigEditError)) throw error;
    if (error.reason === 'not-a-leaf') {
      throw new ConfigFileError('not-a-leaf', error.message, {
        message: 'Remove the whole entry:',
        run: nocobaseCommand(['config', 'unset', error.path!, '--entry']),
      });
    }
    const reason =
      error.reason === 'not-a-map' || error.reason === 'not-a-mapping'
        ? 'not-a-section'
        : 'invalid-assignment';
    throw new ConfigFileError(
      reason,
      error.message,
      undefined,
      error.path ? { key: error.path } : undefined,
    );
  }

  if (result.changed.length > 0) await options.preview?.(result.text);
  if (!options.dryRun && result.changed.length > 0) {
    await replaceConfigFile(file.configFile, result.text, file.revision);
  }
  const latest = new Map(changes.map(({ path, op }) => [path, op]));
  const planned: PlannedChange[] | undefined = options.dryRun
    ? result.changed.map((key) => ({
        path: key,
        op: latest.get(key)!,
        created: result.created.includes(key),
      }))
    : undefined;
  return {
    changed: result.changed,
    created: result.created,
    unchanged: result.unchanged,
    missing: result.missing,
    revision: options.dryRun ? file.revision : result.revision,
    ...(planned === undefined ? {} : { planned }),
  };
}

async function replaceConfigFile(
  configFile: string,
  text: string,
  revision: string,
): Promise<void> {
  // Resolve symlinks so the configured name still points to the same file after replacing its contents.
  const target = await realpath(configFile);
  const lockPath = `${target}.lock`;
  let lock: Awaited<ReturnType<typeof open>>;
  try {
    lock = await open(lockPath, 'wx', 0o600);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'EEXIST') {
      throw new ConfigFileError(
        'config-file-locked',
        `The configuration file is locked by ${JSON.stringify(lockPath)}.`,
        {
          message:
            'Wait for the current edit to finish. If no edit is running, remove the stale lock file and retry.',
        },
        { lockPath },
      );
    }
    // A deployment can mount a writable config file inside a read-only directory.
    if (code !== 'EACCES' && code !== 'EPERM' && code !== 'EROFS') throw error;
    await replaceMountedConfigFile(target, text, revision);
    return;
  }
  try {
    const temporary = `${target}.${randomUUID()}.tmp`;
    const { mode } = await stat(target);
    try {
      await writeFile(temporary, text, {
        encoding: 'utf8',
        flag: 'wx',
        mode: mode & 0o777,
      });
      // Compare again under the lock, immediately before publishing the complete batch.
      const previous = await readFile(target, 'utf8');
      assertRevision(revision, configTextRevision(previous));
      try {
        await rename(temporary, target);
      } catch (error) {
        // Linux cannot replace a file bind-mounted into a deployment container. Keep editing its mounted inode.
        if ((error as NodeJS.ErrnoException).code !== 'EBUSY') throw error;
        await replaceMountedConfigFile(target, text, revision);
      }
    } finally {
      await unlink(temporary).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
      });
    }
  } finally {
    await lock.close();
    await unlink(lockPath);
  }
}

async function replaceMountedConfigFile(
  target: string,
  text: string,
  revision: string,
): Promise<void> {
  const previous = await readFile(target, 'utf8');
  assertRevision(revision, configTextRevision(previous));
  try {
    await writeFile(target, text, 'utf8');
  } catch (error) {
    // Restore the original if a write failed after truncation.
    await writeFile(target, previous, 'utf8');
    throw error;
  }
}
