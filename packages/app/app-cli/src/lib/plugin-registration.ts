// Registers and unregisters a plugin in an application.
//
// The same explicit edits happen wherever an application lives: the manifest gains a dependency,
// while the client and server composition roots gain imports and entries for the
// surfaces the package exports, and a plugin that declares a configuration section gains its file under
// `server/config/`. Only plugin lookup and the recorded dependency range differ between this repository
// and a generated application, so those are parameters and everything else is shared.
//
// The plan/apply split exists so `--dry-run` reports exactly what a real run would write, and so a caller that has to
// roll back knows which files to snapshot before writing.
import type { PluginRegistrationSurface } from '@nocobase/app-server/plugins';
import {
  planConfigRegistration,
  planConfigUnregistration,
  type ConfigRegistration,
} from '@nocobase/app-server/plugins/config-registration';
import { isPluginPackageName } from './plugin-package-name.ts';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  clientPluginsPath,
  createClientPluginsEditor,
  formatClientPlugins,
  readClientPlugins,
  writeClientPlugins,
} from './client-plugins.ts';
import {
  cliPluginsPath,
  createCliPluginsEditor,
  formatCliPlugins,
  readCliPlugins,
  writeCliPlugins,
} from './cli-plugins.ts';
import {
  applyPluginConfigPlan,
  pluginConfigPlan,
  type PluginConfigPlan,
} from './plugin-config.ts';
import {
  createServerPluginsEditor,
  formatServerPlugins,
  readServerPlugins,
  serverPluginsPath,
  writeServerPlugins,
} from './server-plugins.ts';
import {
  planPackageSkillRemovals,
  removePackageSkills,
} from './skills-sync.ts';

const PACKAGE_SCOPE = '@nocobase/';
const PLUGIN_PREFIX = `${PACKAGE_SCOPE}app-plugin-`;
const SHORT_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export interface PluginRegistrationPlan extends PluginConfigPlan {
  /** Whether anything would change; a re-registration of an unchanged plugin is a no-op. */
  readonly changed: boolean;
  readonly cliPluginsChanged: boolean;
  readonly cliPluginsPath: string;
  /** The updated `cli/plugins.ts`, absent when that file needs no change. */
  readonly cliPluginsText?: string;
  readonly clientPluginsChanged: boolean;
  readonly clientPluginsPath: string;
  /** The updated `client/plugins.ts`, absent when that file needs no change. */
  readonly clientPluginsText?: string;
  readonly enabled: boolean;
  readonly manifestChanged: boolean;
  readonly manifestPath: string;
  /** The updated `package.json`, absent when the manifest needs no change. */
  readonly manifestText?: string;
  readonly packageName: string;
  /** Why the client entry was skipped, for commands that report it. */
  readonly skippedClientEntry?: 'disabled' | 'no-client-entry' | 'deprecated';
  readonly serverPluginsChanged: boolean;
  readonly serverPluginsPath: string;
  /** The updated `server/plugins.ts`, absent when that file needs no change. */
  readonly serverPluginsText?: string;
  /** Why the server entry was skipped, for commands that report it. */
  readonly skippedServerEntry?: 'disabled' | 'no-server-entry' | 'deprecated';
  /** Why the CLI entry was skipped, for commands that report it. */
  readonly skippedCliEntry?: 'disabled' | 'no-cli-entry' | 'deprecated';
  /** Why no configuration section was added, for commands that report it. */
  readonly skippedConfig?: ConfigRegistration['skipped'];
  /** The configuration section the plugin declares. */
  readonly configSection?: string;
  /** The file that registers it, or that would. */
  readonly configFile?: string;
  /** The template to register by hand, when the section could not be added. */
  readonly configTemplateText?: string;
}

export interface PluginUnregistrationPlan extends PluginConfigPlan {
  readonly changed: boolean;
  readonly cliPluginsChanged: boolean;
  readonly cliPluginsPath: string;
  readonly cliPluginsText?: string;
  readonly clientPluginsChanged: boolean;
  readonly clientPluginsPath: string;
  readonly clientPluginsText?: string;
  readonly manifestChanged: boolean;
  readonly manifestPath: string;
  readonly manifestText?: string;
  readonly packageName: string;
  /** Which parts of the application the plugin was removed from, for reporting. */
  readonly removedFrom: readonly string[];
  readonly serverPluginsChanged: boolean;
  readonly serverPluginsPath: string;
  readonly serverPluginsText?: string;
}

/**
 * Expands what a user typed into a full package name. Short names are the common case, but a full name has to keep
 * working because that is what the manifest and every error message show.
 */
export function pluginPackageName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '') {
    throw new Error('A plugin name is required.');
  }
  if (isPluginPackageName(trimmed)) return trimmed;
  if (trimmed.startsWith(PLUGIN_PREFIX)) {
    const shortName = trimmed.slice(PLUGIN_PREFIX.length);
    if (!SHORT_NAME_PATTERN.test(shortName)) {
      throw new Error(
        `Plugin name "${trimmed}" must be lower-case kebab-case, for example ${PLUGIN_PREFIX}audit-log.`,
      );
    }
    return trimmed;
  }
  if (trimmed.includes('/') || trimmed.startsWith('@')) {
    throw new Error(
      `Plugin "${trimmed}" must be a short name such as audit-log, or a full scoped app-plugin-* or app-portal-* package name.`,
    );
  }
  if (!SHORT_NAME_PATTERN.test(trimmed)) {
    throw new Error(
      `Plugin name "${trimmed}" must be lower-case kebab-case, for example audit-log.`,
    );
  }
  return `${PLUGIN_PREFIX}${trimmed}`;
}

/** The short name a package name carries, for messages and directory lookups. */
export function pluginShortName(packageName: string): string {
  const match = /^@[a-z0-9][a-z0-9-]*\/app-(?:plugin|portal)-(.+)$/u.exec(
    packageName,
  );
  return match?.[1] ?? packageName;
}

/**
 * Whether a plugin actually contributes to the client. A server-only plugin has neither client export, and writing an
 * import for one produces an application that fails to resolve at build time, so the client entry is skipped rather
 * than written blind.
 *
 * The registered import is `<package>/client`, so that is what must exist. `./client/plugin` alone is not enough: a
 * plugin published before the barrel gained its default export has the descriptor but no `./client` to import it
 * from. Requiring the entry that actually gets written keeps such a plugin out of client/plugins.ts instead of
 * wiring an import the app cannot resolve.
 */
async function readPluginManifest(
  pluginDirectory: string,
): Promise<Record<string, unknown> | undefined> {
  try {
    return JSON.parse(
      await readFile(path.join(pluginDirectory, 'package.json'), 'utf8'),
    ) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

async function hasPluginExport(
  pluginDirectory: string,
  exportName: './client' | './server' | './cli',
): Promise<boolean> {
  const manifest = await readPluginManifest(pluginDirectory);
  if (!manifest) return false;
  const exports = manifest.exports;
  if (!isRecord(exports)) {
    return false;
  }
  return exports[exportName] !== undefined;
}

export async function hasClientPluginEntry(
  pluginDirectory: string,
): Promise<boolean> {
  return hasPluginExport(pluginDirectory, './client');
}

export async function hasServerPluginEntry(
  pluginDirectory: string,
): Promise<boolean> {
  return hasPluginExport(pluginDirectory, './server');
}

export async function hasCliPluginEntry(
  pluginDirectory: string,
): Promise<boolean> {
  return hasPluginExport(pluginDirectory, './cli');
}

const SURFACES: readonly PluginRegistrationSurface[] = [
  'client',
  'server',
  'cli',
];

/**
 * The exported entries the plugin declares deprecated in `nocobase.deprecatedEntries`, read the way
 * `deprecatedPluginEntries` from `@nocobase/app-server/plugins` reads them. It is read here without importing that
 * package because this module also runs from source under plain Node, where the server sources do not resolve.
 */
export async function readDeprecatedPluginEntries(
  pluginDirectory: string,
): Promise<PluginRegistrationSurface[]> {
  const nocobase = (await readPluginManifest(pluginDirectory))?.nocobase;
  const declared = isRecord(nocobase) ? nocobase.deprecatedEntries : undefined;
  return Array.isArray(declared)
    ? SURFACES.filter((surface) => declared.includes(surface))
    : [];
}

/**
 * Computes the registration without writing it. `pluginDirectory` is where the plugin package can be read from, which
 * is a workspace directory in this repository and an installed dependency in a generated application.
 */
export async function planPluginRegistration({
  appRoot,
  dependencyRange,
  enabled = true,
  packageName,
  pluginDirectory,
}: {
  appRoot: string;
  dependencyRange: string;
  enabled?: boolean;
  packageName: string;
  pluginDirectory: string;
}): Promise<PluginRegistrationPlan> {
  const manifestPath = path.join(appRoot, 'package.json');
  const originalManifest = await readFile(manifestPath, 'utf8');
  const manifest = parseJson(originalManifest, manifestPath);

  const manifestChanged = registerInManifest({
    enabled,
    dependencyRange,
    manifest,
    manifestPath,
    packageName,
  });

  // A disabled registration installs the dependency without wiring the client entry, and a server-only plugin has no
  // client entry to wire, so both leave client/plugins.ts untouched. A deprecated entry stays exported only for
  // applications that already register it, so it is never written again; an existing registration of it stays.
  const deprecatedEntries = await readDeprecatedPluginEntries(pluginDirectory);
  const shipsClientEntry = await hasClientPluginEntry(pluginDirectory);
  const skippedClientEntry = !enabled
    ? 'disabled'
    : !shipsClientEntry
      ? 'no-client-entry'
      : deprecatedEntries.includes('client')
        ? 'deprecated'
        : undefined;

  const client =
    skippedClientEntry === undefined
      ? await planClientAddition(appRoot, packageName)
      : { changed: false, filePath: clientPluginsPath(appRoot) };

  const shipsServerEntry = await hasServerPluginEntry(pluginDirectory);
  const skippedServerEntry = !enabled
    ? 'disabled'
    : !shipsServerEntry
      ? 'no-server-entry'
      : deprecatedEntries.includes('server')
        ? 'deprecated'
        : undefined;
  const server =
    skippedServerEntry === undefined
      ? await planServerAddition(appRoot, packageName)
      : { changed: false, filePath: serverPluginsPath(appRoot) };

  const shipsCliEntry = await hasCliPluginEntry(pluginDirectory);
  const skippedCliEntry = !enabled
    ? 'disabled'
    : !shipsCliEntry
      ? 'no-cli-entry'
      : deprecatedEntries.includes('cli')
        ? 'deprecated'
        : undefined;
  const cli =
    skippedCliEntry === undefined
      ? await planCliAddition(appRoot, packageName)
      : { changed: false, filePath: cliPluginsPath(appRoot) };

  const config: ConfigRegistration = enabled
    ? await planConfigRegistration(appRoot, packageName, pluginDirectory)
    : { edits: [], skipped: 'disabled' };
  const configPlan = await pluginConfigPlan(appRoot, config.edits);

  return {
    ...configPlan,
    ...(config.skipped === undefined ? {} : { skippedConfig: config.skipped }),
    ...(config.section === undefined ? {} : { configSection: config.section }),
    ...(config.configFile === undefined
      ? {}
      : { configFile: config.configFile }),
    ...(config.templateText === undefined
      ? {}
      : { configTemplateText: config.templateText }),
    changed:
      manifestChanged ||
      client.changed ||
      server.changed ||
      cli.changed ||
      configPlan.configChanged,
    cliPluginsChanged: cli.changed,
    cliPluginsPath: cli.filePath,
    ...(cli.sourceText === undefined ? {} : { cliPluginsText: cli.sourceText }),
    clientPluginsChanged: client.changed,
    clientPluginsPath: client.filePath,
    ...(client.sourceText === undefined
      ? {}
      : { clientPluginsText: client.sourceText }),
    enabled,
    manifestChanged,
    manifestPath,
    ...(manifestChanged
      ? { manifestText: `${JSON.stringify(manifest, null, 2)}\n` }
      : {}),
    packageName,
    ...(skippedClientEntry === undefined ? {} : { skippedClientEntry }),
    ...(skippedCliEntry === undefined ? {} : { skippedCliEntry }),
    serverPluginsChanged: server.changed,
    serverPluginsPath: server.filePath,
    ...(server.sourceText === undefined
      ? {}
      : { serverPluginsText: server.sourceText }),
    ...(skippedServerEntry === undefined ? {} : { skippedServerEntry }),
  };
}

/** Computes the removal of a registration without writing it. */
export async function planPluginUnregistration({
  appRoot,
  packageName,
  retainRange,
}: {
  appRoot: string;
  packageName: string;
  retainRange?: string;
}): Promise<PluginUnregistrationPlan> {
  const manifestPath = path.join(appRoot, 'package.json');
  const originalManifest = await readFile(manifestPath, 'utf8');
  const manifest = parseJson(originalManifest, manifestPath);

  const removedFrom = unregisterInManifest(manifest, manifestPath, packageName);
  if (retainRange !== undefined) {
    insertSorted(
      ensureRecord(manifest, 'devDependencies', manifestPath),
      packageName,
      retainRange,
    );
    const index = removedFrom.indexOf('devDependencies');
    if (index >= 0) removedFrom.splice(index, 1);
  }
  const client = await planClientRemoval(appRoot, packageName);
  if (client.changed) {
    removedFrom.push('client/plugins.ts');
  }
  const server = await planServerRemoval(appRoot, packageName);
  if (server.changed) {
    removedFrom.push('server/plugins.ts');
  }
  const cli = await planCliRemoval(appRoot, packageName);
  if (cli.changed) {
    removedFrom.push('cli/plugins.ts');
  }
  const config = await planConfigUnregistration(appRoot, packageName);
  const configPlan = await pluginConfigPlan(appRoot, config.edits);
  removedFrom.push(...configPlan.configFiles);
  const compositionRoots = new Set([
    ...configPlan.configFiles,
    'client/plugins.ts',
    'server/plugins.ts',
    'cli/plugins.ts',
  ]);
  const manifestChanged = removedFrom.some(
    (entry) => !compositionRoots.has(entry),
  );

  return {
    ...configPlan,
    changed: removedFrom.length > 0,
    cliPluginsChanged: cli.changed,
    cliPluginsPath: cli.filePath,
    ...(cli.sourceText === undefined ? {} : { cliPluginsText: cli.sourceText }),
    clientPluginsChanged: client.changed,
    clientPluginsPath: client.filePath,
    ...(client.sourceText === undefined
      ? {}
      : { clientPluginsText: client.sourceText }),
    manifestChanged,
    manifestPath,
    ...(manifestChanged
      ? { manifestText: `${JSON.stringify(manifest, null, 2)}\n` }
      : {}),
    packageName,
    removedFrom,
    serverPluginsChanged: server.changed,
    serverPluginsPath: server.filePath,
    ...(server.sourceText === undefined
      ? {}
      : { serverPluginsText: server.sourceText }),
  };
}

/** Writes a plan produced by either planner. */
export async function applyPluginRegistration(
  appRoot: string,
  plan: PluginRegistrationPlan | PluginUnregistrationPlan,
): Promise<void> {
  if (plan.manifestText !== undefined) {
    await writeFile(plan.manifestPath, plan.manifestText);
  }
  if (plan.clientPluginsText !== undefined) {
    await writeClientPlugins(appRoot, plan.clientPluginsText);
  }
  if (plan.serverPluginsText !== undefined) {
    await writeServerPlugins(appRoot, plan.serverPluginsText);
  }
  if (plan.cliPluginsText !== undefined) {
    await writeCliPlugins(appRoot, plan.cliPluginsText);
  }
  await applyPluginConfigPlan(appRoot, plan);
}

/** Deletes a plugin's synchronized skill directories and ownership records. */
export async function removePluginSkills(
  appRoot: string,
  packageName: string,
): Promise<string[]> {
  return removePackageSkills(appRoot, packageName);
}

/** Lists synchronized Skill directories an unregistration would remove. */
export async function planPluginSkillRemovals(
  appRoot: string,
  packageName: string,
): Promise<string[]> {
  return planPackageSkillRemovals(appRoot, packageName);
}

interface ClientEditPlan {
  readonly changed: boolean;
  readonly filePath: string;
  readonly sourceText?: string;
}

async function planClientAddition(
  appRoot: string,
  packageName: string,
): Promise<ClientEditPlan> {
  const { filePath, sourceText } = await readClientPlugins(appRoot);
  const editor = createClientPluginsEditor();
  const added = editor.add(sourceText, packageName);
  if (!added.changed) {
    return { changed: false, filePath };
  }
  return {
    changed: true,
    filePath,
    sourceText: await formatClientPlugins(appRoot, added.sourceText, filePath),
  };
}

async function planClientRemoval(
  appRoot: string,
  packageName: string,
): Promise<ClientEditPlan> {
  const { exists, filePath, sourceText } = await readClientPlugins(appRoot);
  if (!exists) {
    return { changed: false, filePath };
  }
  const editor = createClientPluginsEditor();
  const removed = editor.remove(sourceText, packageName);
  if (!removed.changed) {
    return { changed: false, filePath };
  }
  return {
    changed: true,
    filePath,
    sourceText: await formatClientPlugins(
      appRoot,
      removed.sourceText,
      filePath,
    ),
  };
}

async function planServerAddition(
  appRoot: string,
  packageName: string,
): Promise<ClientEditPlan> {
  const { filePath, sourceText } = await readServerPlugins(appRoot);
  const editor = createServerPluginsEditor();
  const added = editor.add(sourceText, packageName);
  if (!added.changed) {
    return { changed: false, filePath };
  }
  return {
    changed: true,
    filePath,
    sourceText: await formatServerPlugins(appRoot, added.sourceText, filePath),
  };
}

async function planServerRemoval(
  appRoot: string,
  packageName: string,
): Promise<ClientEditPlan> {
  const { exists, filePath, sourceText } = await readServerPlugins(appRoot);
  if (!exists) {
    return { changed: false, filePath };
  }
  const editor = createServerPluginsEditor();
  const removed = editor.remove(sourceText, packageName);
  if (!removed.changed) {
    return { changed: false, filePath };
  }
  return {
    changed: true,
    filePath,
    sourceText: await formatServerPlugins(
      appRoot,
      removed.sourceText,
      filePath,
    ),
  };
}

async function planCliAddition(
  appRoot: string,
  packageName: string,
): Promise<ClientEditPlan> {
  const { filePath, sourceText } = await readCliPlugins(appRoot);
  const editor = createCliPluginsEditor();
  const added = editor.add(sourceText, packageName);
  if (!added.changed) {
    return { changed: false, filePath };
  }
  return {
    changed: true,
    filePath,
    sourceText: await formatCliPlugins(appRoot, added.sourceText, filePath),
  };
}

async function planCliRemoval(
  appRoot: string,
  packageName: string,
): Promise<ClientEditPlan> {
  const { exists, filePath, sourceText } = await readCliPlugins(appRoot);
  if (!exists) {
    return { changed: false, filePath };
  }
  const editor = createCliPluginsEditor();
  const removed = editor.remove(sourceText, packageName);
  if (!removed.changed) {
    return { changed: false, filePath };
  }
  return {
    changed: true,
    filePath,
    sourceText: await formatCliPlugins(appRoot, removed.sourceText, filePath),
  };
}

function registerInManifest({
  enabled,
  dependencyRange,
  manifest,
  manifestPath,
  packageName,
}: {
  dependencyRange: string;
  manifest: Record<string, unknown>;
  manifestPath: string;
  packageName: string;
  enabled: boolean;
}): boolean {
  const target = enabled ? 'dependencies' : 'devDependencies';
  const other = enabled ? 'devDependencies' : 'dependencies';
  const dependencies = ensureRecord(manifest, target, manifestPath);
  const devDependencies =
    manifest[other] === undefined
      ? undefined
      : ensureRecord(manifest, other, manifestPath);
  // Preserve the declared runtime range when cleaning up a duplicate development declaration.
  const existingDependency =
    dependencies[packageName] ?? devDependencies?.[packageName];
  if (
    existingDependency !== undefined &&
    existingDependency !== dependencyRange
  ) {
    // A malformed manifest can hold a non-string here, so render it as JSON rather than letting an object stringify
    // to `[object Object]` in the very message meant to identify it.
    throw new Error(
      `${manifestPath} already declares ${packageName} as ${JSON.stringify(existingDependency)}; refusing to overwrite it.`,
    );
  }

  let changed = false;
  if (dependencies[packageName] === undefined) {
    insertSorted(dependencies, packageName, dependencyRange);
    changed = true;
  }
  if (devDependencies && Object.hasOwn(devDependencies, packageName)) {
    delete devDependencies[packageName];
    changed = true;
  }
  return changed;
}

function unregisterInManifest(
  manifest: Record<string, unknown>,
  manifestPath: string,
  packageName: string,
): string[] {
  const removedFrom: string[] = [];

  for (const field of ['dependencies', 'devDependencies'] as const) {
    const dependencies = manifest[field];
    if (dependencies === undefined) {
      continue;
    }
    if (!isRecord(dependencies)) {
      throw new Error(`${manifestPath} must define ${field} as an object.`);
    }
    if (Object.prototype.hasOwnProperty.call(dependencies, packageName)) {
      delete dependencies[packageName];
      removedFrom.push(field);
    }
  }

  const nocobase = manifest.nocobase;
  if (nocobase !== undefined && !isRecord(nocobase)) {
    throw new Error(`${manifestPath} must define nocobase as an object.`);
  }
  const plugins = nocobase?.plugins;
  if (plugins !== undefined && !isRecord(plugins)) {
    throw new Error(
      `${manifestPath} must define nocobase.plugins as an object.`,
    );
  }
  if (
    plugins !== undefined &&
    Object.prototype.hasOwnProperty.call(plugins, packageName)
  ) {
    delete plugins[packageName];
    removedFrom.push('nocobase.plugins');
  }

  return removedFrom;
}

function ensureRecord(
  parent: Record<string, unknown>,
  key: string,
  file: string,
): Record<string, unknown> {
  const value = parent[key];
  if (value === undefined) {
    const created: Record<string, unknown> = {};
    parent[key] = created;
    return created;
  }
  if (!isRecord(value)) {
    throw new Error(`${file} must define ${key} as an object.`);
  }
  return value;
}

/** Inserts in key order, so a registration produces the same diff wherever it runs. */
function insertSorted(
  record: Record<string, unknown>,
  key: string,
  value: unknown,
): void {
  const entries = Object.entries(record);
  const nextEntryIndex = entries.findIndex(
    ([existingKey]) => existingKey > key,
  );
  if (nextEntryIndex === -1) {
    record[key] = value;
    return;
  }

  const nextEntries: [string, unknown][] = [
    ...entries.slice(0, nextEntryIndex),
    [key, value],
    ...entries.slice(nextEntryIndex),
  ];
  for (const existingKey of Object.keys(record)) {
    delete record[existingKey];
  }
  for (const [entryKey, entryValue] of nextEntries) {
    record[entryKey] = entryValue;
  }
}

function parseJson(contents: string, file: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(contents);
  } catch (error) {
    throw new Error(`Invalid JSON in ${file}.`, { cause: error });
  }
  if (!isRecord(value)) {
    throw new Error(`${file} must contain a JSON object.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
