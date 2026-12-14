// Store writes and node status read through the application itself: the runtime is loaded and its providers are
// registered, but no server starts. A write announces itself through the application's notifier, so running instances
// with a shared notifier apply it at once and the others at their next poll.
import type { Application } from '@nocobase/app-server';
import {
  AppConfig,
  AppConfigInvalidError,
  AppConfigRevisionConflictError,
  configNodeStatusReaderToken,
  configStoreHints,
  dynamicEntryOf,
  configStoreRegistryToken,
  resolveConfigStoreType,
  type ConfigStoreHints,
  configNotifierToken,
  summarizeConfigNodes,
  type AppConfigItem,
  type AppConfigUpdateResult,
  type ConfigClusterStatus,
} from '@nocobase/app-server/config';
import { prepareRuntimeDatabaseDrivers } from '@nocobase/app-server/runtime';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import {
  Config,
  checkConfigStorePath,
  configStoreValue,
  ConfigStoreError,
  type ConfigChange,
  type ConfigMap,
} from '@nocobase/config';

import { CommandError, type CommandSuggestion } from '../command/errors.ts';
import { nocobaseCommand } from '../command/invocation.ts';
import { withAppInstance } from '../command/lifecycle.ts';
import type { AppCommandContext } from '../context.ts';
import { valueAt, isMapping } from './config-edit.ts';

type Context = Pick<AppCommandContext, 'loadRuntime' | 'createApp'>;

/** Applications built from a runtime carry the layered configuration with every operation. */
function configOf(app: Application): AppConfig {
  return app.config as AppConfig;
}

/** Errors that describe the request rather than the application, which exit 2 like other input errors. */
const INPUT_CODES = new Set([
  'CONFIG_PATH_NOT_WRITABLE',
  'CONFIG_PATH_INVALID',
  'CONFIG_TYPE_MISMATCH',
  'CONFIG_VALUE_NOT_LEAF',
  'CONFIG_VALUE_TOO_LARGE',
  'CONFIG_SECRET_REQUIRES_SEALED_STORE',
  'CONFIG_INVALID',
  'CONFIG_REVISION_CONFLICT',
  'CONFIG_EXPORT_INVALID',
]);

const HINTS: Readonly<Record<string, string>> = {
  CONFIG_TYPE_MISMATCH: 'Keep the type the current value has.',
  CONFIG_INVALID: 'Correct the value; --dry-run validates without writing.',
  CONFIG_REVISION_CONFLICT:
    'Read revisions.store with config get --json and retry with --if-revision set to it.',
  CONFIG_SECRET_REQUIRES_SEALED_STORE:
    'Configure secrets.keys or switch to a configuration store that supports sealing secrets.',
  CONFIG_PATH_INVALID:
    'Pass a dotted path that config get lists, such as logging.level.',
  CONFIG_VALUE_NOT_LEAF:
    'Set each leaf below the path separately; config get <path> lists them.',
  CONFIG_VALUE_TOO_LARGE:
    'Store a smaller value, or keep large values in the deployment file with --target file.',
  CONFIG_STORE_FULL:
    'Remove stored values you no longer need with config store clear --path <path>, or move them to the deployment file.',
};

const FILE_HINT = 'Pass --target file to write config.yml offline.';

function storeHintsOf(app: Application): ConfigStoreHints {
  return configStoreHints(
    app.config,
    app.container.resolveIfCreated(configStoreRegistryToken),
  );
}

/** What to try for a store error the CLI has no specific advice for. */
const GENERIC_HINT =
  'Run config status to check the configuration store, and config get <path> --explain to see how the path resolves.';

/**
 * Exit codes follow the CLI convention: 2 for what the caller asked, 1 for what the application could not do.
 * `showPath` names each reported path the way the command may show it, such as a key below a sensitive name by its
 * public parent; the original error is then not kept as the cause, since it carries the full paths.
 */
export function configStoreCommandError(
  error: unknown,
  showPath?: (path: string) => string,
  hints: ConfigStoreHints = configStoreHints(),
): CommandError {
  if (error instanceof CommandError) return error;
  const code =
    error instanceof AppConfigInvalidError
      ? 'CONFIG_INVALID'
      : error instanceof ConfigStoreError
        ? error.code
        : undefined;
  if (code === 'CONFIG_STORE_UNAVAILABLE')
    return new CommandError('Could not access the configuration store.', {
      code: 'CONFIG_STORE_UNAVAILABLE',
      suggestions: [hints.unavailable, FILE_HINT],
    });
  if (!code) {
    // Unexpected exceptions may quote arbitrary config values. Keep their
    // call sites for debug output without copying the exception text.
    const cause = new Error('Unexpected configuration store exception.');
    if (error instanceof Error && error.stack) {
      const heading = Error.prototype.toString.call(error) + '\n';
      if (error.stack.startsWith(heading)) {
        const frames = error.stack
          .slice(heading.length)
          .split('\n')
          .filter((line) => /^\s+at /u.test(line));
        cause.stack = [cause.message, ...frames].join('\n');
      }
    }
    return new CommandError(
      'The configuration store operation failed unexpectedly.',
      {
        code: 'CONFIG_STORE_FAILED',
        suggestions: [GENERIC_HINT],
        cause,
      },
    );
  }
  const details =
    error instanceof AppConfigInvalidError
      ? {
          paths: error.issues
            .filter((issue) => issue.level === 'error')
            .map(({ path, message, fix }) => ({
              path,
              reason: 'invalid',
              message,
              ...(fix === undefined ? {} : { fix }),
            })),
        }
      : error instanceof AppConfigRevisionConflictError
        ? { current: error.current }
        : error instanceof ConfigStoreError && error.details
          ? { paths: [error.details].flat() }
          : undefined;
  if (showPath && details?.paths) {
    const seen = new Set<string>();
    details.paths = (
      details.paths as {
        path: string;
        reason?: string;
        message?: string;
        fix?: string;
      }[]
    ).flatMap((entry) => {
      const shown = { ...entry, path: showPath(entry.path) };
      const key = JSON.stringify(shown);
      if (seen.has(key)) return [];
      seen.add(key);
      return [shown];
    });
  }
  const refusals = details?.paths as
    { path: string; reason?: string }[] | undefined;
  const suggestions =
    code === 'CONFIG_STORE_DISABLED'
      ? [FILE_HINT, hints.disabled]
      : code === 'CONFIG_PATH_NOT_WRITABLE'
        ? refusals?.length
          ? refusals.map(
              ({ path, reason }) =>
                `Path ${path} is not writable in the runtime store${reason ? ` (${reason})` : ''}. ${FILE_HINT}`,
            )
          : [GENERIC_HINT, FILE_HINT]
        : [HINTS[code] ?? GENERIC_HINT];
  return new CommandError(
    error instanceof AppConfigInvalidError
      ? 'The changed configuration does not pass its validation.'
      : (error as Error).message,
    {
      code,
      exit: INPUT_CODES.has(code) ? 2 : 1,
      suggestions,
      details,
      ...(showPath ? {} : { cause: error }),
    },
  );
}

function storeDisabled(hints: ConfigStoreHints): CommandError {
  return new CommandError(
    'The application has no configuration store to write: config.store.type is none, or the store plugin is not registered.',
    {
      code: 'CONFIG_STORE_DISABLED',
      exit: 2,
      suggestions: [
        // A command holding a placeholder would not run as given, so the message names it instead.
        {
          message:
            'Write the deployment configuration file instead: config set <path>=<value> --target file. Its options:',
          run: nocobaseCommand(['config', 'set', '--help']),
        },
        hints.disabled,
      ],
    },
  );
}

/**
 * Loads the application, attaches its configuration store and runs `fn`; the application is never started. An invalid
 * configuration still attaches, so a store write, `config store clear` or `config status` can repair it or report it;
 * a write is still refused when the configuration it leaves does not pass validation. Every path an error reports is
 * named by its public part, as the configuration API names it.
 */
export async function withConfigStore<T>(
  context: Context,
  fn: (app: Application) => Promise<T>,
  options?: { readonly prepareDatabaseDrivers?: boolean },
): Promise<T> {
  let showPath: ((path: string) => string) | undefined;
  let hints: ConfigStoreHints | undefined;
  try {
    return await withAppInstance(context, async (app, runtime) => {
      showPath = (path) => publicStorePath(app, path);
      app.registerProviders();
      hints = storeHintsOf(app);
      if (options?.prepareDatabaseDrivers) {
        const registry = app.container.resolveIfCreated(
          configStoreRegistryToken,
        );
        const type = resolveConfigStoreType(app.config);
        if (registry?.optionsOf(type)?.requiresDatabase)
          await prepareRuntimeDatabaseDrivers(runtime.config);
      }
      await app.attachConfigStore({ allowInvalid: true });
      if (configOf(app).status().store.name === 'none')
        throw storeDisabled(hints);
      return fn(app);
    });
  } catch (error) {
    throw configStoreCommandError(error, showPath, hints);
  }
}

/** Announces a committed write to running instances. Polling still delivers it when the announcement fails. */
async function announce(app: Application, revision: string): Promise<boolean> {
  if (!app.container.has(configNotifierToken)) return false;
  try {
    const notifier = app.container.resolve(configNotifierToken);
    // A notifier that reaches only this process reaches no running instance.
    if (notifier.sharing === 'local') return false;
    await notifier.publish({ revision, nodeId: `cli:${process.pid}` });
    return true;
  } catch {
    return false;
  }
}

/** The update result `PATCH /api/config` returns, for a store write from the command line. */
export interface ConfigStoreWriteResult extends Omit<
  AppConfigUpdateResult,
  'changed' | 'takesEffect'
> {
  /** Whether the store changed; `false` keeps the revision and announces nothing. */
  readonly changed: boolean;
  readonly changedPaths: readonly string[];
  readonly target: 'store';
  readonly storeName: string;
  readonly takesEffect: AppConfigUpdateResult['takesEffect'] | 'unchanged';
  readonly suggestions?: readonly CommandSuggestion[];
  /** Whether running instances were told at once; otherwise they apply the change at their next poll. */
  readonly announced: boolean;
}

export async function writeConfigStore(
  app: Application,
  changes: readonly ConfigChange[],
  options: { readonly dryRun?: boolean; readonly ifRevision?: string },
): Promise<ConfigStoreWriteResult> {
  const before = configOf(app).status().revision;
  let result: AppConfigUpdateResult;
  try {
    result = await configOf(app).update(changes, {
      expectedRevision: options.ifRevision ?? before,
      dryRun: options.dryRun,
      actor: 'cli',
    });
  } catch (error) {
    // A refused import must not print the keys its sealed groups hold: report them by their public parent too.
    throw configStoreCommandError(
      error,
      (path) => publicStorePath(app, path),
      storeHintsOf(app),
    );
  }
  const { changed, ...rest } = result;
  const announced =
    !result.dryRun && changed.length > 0
      ? await announce(app, result.revision)
      : false;
  // This command is not one of the running instances, so "now" means each running instance applies it on notice.
  const hint =
    result.takesEffect === 'now' && changed.length > 0
      ? announced
        ? 'Running instances apply the new values as they receive the change notice, or at their next poll; an instance that starts later reads them at startup.'
        : 'Running instances apply the new values at their next poll; an instance that starts later reads them at startup.'
      : result.hint;
  // A write can come from a sealed import or a clear of paths nobody typed: report a key below a sensitive name only
  // by its public parent, as the export does.
  const hidden = new Map(
    changes
      .map(({ path }) => [path, publicStorePath(app, path)] as const)
      .filter(([path, shown]) => path !== shown),
  );
  const show = (paths: readonly string[]) => [
    ...new Set(paths.map((path) => hidden.get(path) ?? path)),
  ];
  const ordered = [...hidden.keys()].sort((a, b) => b.length - a.length);
  const text = (value: string) =>
    ordered.reduce(
      (current, path) => current.split(path).join(hidden.get(path)),
      value,
    );
  const unchanged = changed.length === 0 && rest.takesEffect !== 'shadowed';
  return {
    ...rest,
    applied: show(rest.applied),
    pendingRestart: show(rest.pendingRestart),
    pendingRestartAll: show(rest.pendingRestartAll),
    shadowed: rest.shadowed.map((entry) => ({
      ...entry,
      path: hidden.get(entry.path) ?? entry.path,
    })),
    warnings: rest.warnings.map((warning) => ({
      ...warning,
      path: text(warning.path),
      message: text(warning.message),
    })),
    changed: changed.length > 0,
    changedPaths: show(changed),
    hint: unchanged ? 'The stored configuration is unchanged.' : text(hint),
    takesEffect: unchanged ? 'unchanged' : rest.takesEffect,
    target: 'store',
    storeName: configOf(app).status().store.name,
    announced,
  };
}

export interface ConfigStatusResult {
  readonly store: { readonly name: string; readonly shared: boolean };
  /** Validation errors of the configuration with the store applied; an instance would refuse to start with them. */
  readonly errors?: readonly {
    readonly path: string;
    readonly message: string;
  }[];
  /** Shared node status from the store tables; absent when the store plugin is not registered or the store is off. */
  readonly cluster?: ConfigClusterStatus;
  readonly hint?: string;
}

/** Reads the store revision and node table directly, so it works while no instance runs. */
export async function readConfigStatus(
  context: Context,
): Promise<ConfigStatusResult> {
  let showPath: ((path: string) => string) | undefined;
  let hints: ConfigStoreHints | undefined;
  try {
    return await withAppInstance(context, async (app) => {
      showPath = (path) => publicStorePath(app, path);
      app.registerProviders();
      hints = storeHintsOf(app);
      // Status is what an operator reads to repair an invalid configuration, so it reports the errors instead.
      await app.attachConfigStore({ allowInvalid: true });
      const { store, errors: issues } = configOf(app).status();
      // Status summarizes validation errors; writes report the full issue.
      const errors = issues.map(({ path, message }) => ({ path, message }));
      const reported = errors.length ? { errors } : {};
      if (
        store.name === 'none' ||
        !app.container.has(configNodeStatusReaderToken)
      )
        return {
          store,
          ...reported,
          hint:
            store.name === 'none'
              ? `The configuration store is off or its backend plugin is not registered, so there is no shared node status. ${hints.disabled}`
              : `The "${store.name}" configuration store does not provide shared node status.`,
        };
      const reader = app.container.resolve(configNodeStatusReaderToken);
      const notifier = app.container.resolve(configNotifierToken);
      return {
        store,
        ...reported,
        cluster: summarizeConfigNodes({
          storeRevision: await reader.storeRevision(),
          nodes: await reader.nodes(),
          notifier: { adapter: notifier.adapter, sharing: notifier.sharing },
        }),
      };
    });
  } catch (error) {
    throw configStoreCommandError(error, showPath, hints);
  }
}

const SEALED_PURPOSE = '@nocobase/app-cli/config-store-export';

/**
 * A store export: plain values by path, and concealed values sealed with the application's secrets keys. A concealed
 * value is sealed together with its path below the nearest public parent, because a key below a secret-looking mapping,
 * such as `apiKeys['sk-…']`, can itself be a credential.
 */
export interface ConfigStoreExport {
  readonly format: 'nocobase-config-store';
  readonly version: 1;
  readonly revision: string;
  readonly entries: Readonly<Record<string, unknown>>;
  /** By public parent path, a sealed object of the stored paths and values below it. */
  readonly sealed: Readonly<Record<string, string>>;
  /** Public parent paths of concealed values left out because no secrets keys could seal them. */
  readonly omitted: readonly string[];
  /**
   * Public paths of stored entries left out because the store could not open them, such as values sealed with other
   * keys. `config store clear` removes them.
   */
  readonly unsealable: readonly string[];
}

/**
 * The part of a stored path that may be shown: the path up to the nearest secret parent, such as `auth.apiKeys` for
 * `auth.apiKeys.sk-…`, or the whole path when no parent is secret. The configuration API names paths the same way.
 */
export function publicStorePath(app: Application, path: string): string {
  return configOf(app).publicPath(path);
}

function storedEntries(app: Application): [string, unknown][] {
  const stored = configOf(app).layers({ redacted: false }).store;
  const entries: [string, unknown][] = [];
  const visit = (value: unknown, key: string) => {
    if (isMapping(value)) {
      for (const [part, child] of Object.entries(value))
        visit(child, key ? `${key}.${part}` : part);
    } else if (value !== undefined) entries.push([key, value]);
  };
  visit(stored, '');
  return entries;
}

function secretsOf(app: Application) {
  return app.container.has(secretsServiceToken)
    ? app.container.resolve(secretsServiceToken)
    : undefined;
}

export function exportConfigStore(app: Application): ConfigStoreExport {
  const secrets = secretsOf(app);
  const entries: Record<string, unknown> = {};
  const concealed = new Map<string, Record<string, unknown>>();
  for (const [path, value] of storedEntries(app)) {
    // The same judgment as the configuration API: sensitive paths, credentials in connection strings and copies of a
    // secret never appear in plain text, and neither does a key below a sensitive name.
    const parent = publicStorePath(app, path);
    if (parent === path && !configOf(app).conceals(path, value)) {
      entries[path] = value;
      continue;
    }
    const group = concealed.get(parent) ?? {};
    group[path] = value;
    concealed.set(parent, group);
  }
  const sealed: Record<string, string> = {};
  if (secrets?.ready)
    for (const [parent, group] of concealed)
      sealed[parent] = secrets.seal(JSON.stringify(group), {
        purpose: SEALED_PURPOSE,
        aad: [parent],
      });
  return {
    format: 'nocobase-config-store',
    version: 1,
    revision: configOf(app).status().revision,
    entries,
    sealed,
    omitted: secrets?.ready ? [] : [...concealed.keys()],
    unsealable: [
      ...new Set(
        (configOf(app).status().warnings ?? [])
          .filter(({ code }) => code === 'CONFIG_STORE_UNSEALABLE')
          .map(({ path }) => path),
      ),
    ].sort(),
  };
}

export function importChanges(
  app: Application,
  document: unknown,
): ConfigChange[] {
  const invalid = (message: string) =>
    new CommandError(message, {
      code: 'CONFIG_EXPORT_INVALID',
      exit: 2,
      suggestions: [
        'Pass a file written by config store export from an application with the same secrets keys.',
      ],
    });
  if (
    !isMapping(document) ||
    document.format !== 'nocobase-config-store' ||
    document.version !== 1 ||
    !isMapping(document.entries) ||
    (document.sealed !== undefined && !isMapping(document.sealed))
  )
    throw invalid('The file is not a configuration store export.');
  const changes: ConfigChange[] = Object.entries(document.entries).map(
    ([path, value]) => ({ op: 'set', path, value: value as never }),
  );
  const sealed = Object.entries(document.sealed ?? {});
  const secrets = sealed.length ? secretsOf(app) : undefined;
  for (const [parent, text] of sealed) {
    if (!secrets?.ready)
      throw invalid(
        `${parent} is sealed, and this application has no secrets keys to open it.`,
      );
    if (typeof text !== 'string')
      throw invalid('The file is not a configuration store export.');
    let group: unknown;
    try {
      group = JSON.parse(
        secrets.open(text, { purpose: SEALED_PURPOSE, aad: [parent] }),
      );
    } catch {
      throw invalid(
        `${parent} was sealed with different secrets keys and cannot be opened.`,
      );
    }
    if (!isMapping(group))
      throw invalid('The file is not a configuration store export.');
    for (const [path, value] of Object.entries(group)) {
      // A sealed group only holds paths below its own parent, so a tampered file cannot reach other paths unseen.
      if (path !== parent && !path.startsWith(`${parent}.`))
        throw invalid('The file is not a configuration store export.');
      changes.push({ op: 'set', path, value: value as never });
    }
  }
  // A flat export includes the discriminator only for a whole stored entry. Restore those entries atomically.
  const entryOf = namedEntries(app);
  const paths = new Set(changes.map(({ path }) => path));
  const entries = new Map<string, Config>();
  const result: ConfigChange[] = [];
  for (const change of changes) {
    const entry = entryOf(change.path);
    if (
      change.op !== 'set' ||
      !entry?.field ||
      !paths.has(entry.root + '.' + entry.variant.by)
    ) {
      result.push(change);
      continue;
    }
    checkConfigStorePath(change.path);
    const value = entries.get(entry.root) ?? new Config();
    value.set(entry.field, configStoreValue(change.value));
    entries.set(entry.root, value);
  }
  for (const [path, value] of entries)
    result.push({ op: 'set', path, value: value.raw() });
  return result;
}

function namedEntries(app: Application) {
  const sections = configOf(app).sectionRules();
  return (path: string) => {
    const [section, ...parts] = path.split('.');
    const rules = sections.get(section);
    const entry = rules && dynamicEntryOf(rules, parts.join('.'));
    if (entry?.valid && !entry.protected)
      return { ...entry, root: section + '.' + entry.path };
  };
}

/**
 * The stored paths at or below `prefixes`, or all of them, including entries the configuration ignores (orphans) and
 * entries the store could not open, so a store copied from another environment can be cleaned up.
 */
export function storedPaths(
  app: Application,
  prefixes: readonly string[],
): string[] {
  const entryOf = namedEntries(app);
  const selected = (path: string) =>
    !prefixes.length ||
    prefixes.some((prefix) => path === prefix || path.startsWith(prefix + '.'));
  const paths = new Set<string>();
  for (const path of configOf(app).storePaths()) {
    if (!selected(path)) continue;
    const entry = entryOf(path);
    // Selecting only a leaf never clears its siblings or bypasses discriminator protection.
    paths.add(entry && selected(entry.root) ? entry.root : path);
  }
  return [...paths];
}

/** Explains how one path resolves, layer by layer, from items and redacted layers of an attached configuration. */
export interface ConfigExplanation {
  readonly path: string;
  readonly layers: readonly {
    readonly layer: 'defaults' | 'deployment' | 'store' | 'env';
    readonly name?: string;
    readonly value: unknown;
  }[];
  readonly effective: Pick<
    AppConfigItem,
    'value' | 'source' | 'sourceName' | 'variable' | 'status'
  >;
}

export function explainPath(
  layers: {
    readonly defaults: ConfigMap;
    readonly deployment?: readonly { name: string; values: ConfigMap }[];
    readonly store?: ConfigMap;
    readonly env?: ConfigMap;
  },
  item: AppConfigItem,
): ConfigExplanation {
  const present = (value: unknown) => value !== undefined;
  const rows: ConfigExplanation['layers'][number][] = [];
  const defaults = valueAt(layers.defaults, item.path);
  if (present(defaults)) rows.push({ layer: 'defaults', value: defaults });
  for (const source of layers.deployment ?? []) {
    const value = valueAt(source.values, item.path);
    if (present(value))
      rows.push({ layer: 'deployment', name: source.name, value });
  }
  const stored = layers.store && valueAt(layers.store, item.path);
  if (present(stored)) rows.push({ layer: 'store', value: stored });
  const env = layers.env && valueAt(layers.env, item.path);
  if (present(env))
    rows.push({
      layer: 'env',
      ...(item.variable ? { name: item.variable } : {}),
      value: env,
    });
  return {
    path: item.path,
    layers: item.secret
      ? rows.map((row) => ({ ...row, value: '[redacted]' }))
      : rows,
    effective: {
      value: item.value,
      source: item.source,
      ...(item.sourceName ? { sourceName: item.sourceName } : {}),
      ...(item.variable ? { variable: item.variable } : {}),
      status: item.status,
    },
  };
}
