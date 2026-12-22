// Decides what `plugin register` and `plugin unregister` change in an application's `server/config/`.
//
// Registering copies the plugin's template and adds the section to `server/config/index.ts`; unregistering undoes both,
// but deletes a file only while it holds nothing the application wrote. The check for imports an unregistration would
// leave behind (`source-references.ts`) reads the same plan, so the command line and the plugins page never disagree.
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

import {
  addConfigSection,
  CONFIG_ROOT_FILE,
  configSectionImport,
  configTemplateFile,
  hasDefaultExport,
  isForwardingConfigFile,
  isSameConfigSource,
  listConfigSections,
  listDefaultImports,
  readPluginAppConfig,
  removeConfigSection,
  type PluginAppConfig,
} from './config-entries.js';
import {
  listPluginSourceEntries,
  SERVER_PLUGIN_SOURCE,
} from './source-entries.js';
import { sourceFiles } from './source-files.js';

const CONFIG_DIRECTORY = path.posix.dirname(CONFIG_ROOT_FILE);

/** One file a plan writes or, with `sourceText: null`, deletes. */
export interface ConfigFileEdit {
  /** Relative to the application's root, with forward slashes. */
  readonly path: string;
  readonly sourceText: string | null;
}

/** Why registering left the application's configuration as it is. */
export type SkippedConfigReason =
  | 'disabled'
  /** The plugin declares no configuration section. */
  | 'no-config'
  /** It declares one, but the installed version ships no template for it. */
  | 'no-template'
  | 'section-exists'
  /** The section it takes over from another plugin was changed by the application. */
  | 'section-customized'
  | 'unsupported-config-root';

export interface ConfigRegistration {
  /** The writes, in the order to apply them. */
  readonly edits: readonly ConfigFileEdit[];
  readonly skipped?: SkippedConfigReason;
  readonly section?: string;
  /** The file that registers the section, or that would. */
  readonly configFile?: string;
  /** The template's text, for telling a person what to add by hand. */
  readonly templateText?: string;
}

/** A file importing the plugin that unregistering keeps, because deleting it could lose something. */
export interface RetainedConfigFile {
  readonly path: string;
  readonly reason: 'customized' | 'referenced';
  /** The files that use it, for `referenced`. */
  readonly referencedBy?: readonly string[];
}

export interface ConfigUnregistration {
  readonly edits: readonly ConfigFileEdit[];
  readonly retained: readonly RetainedConfigFile[];
}

/** The application's `server/config/*.ts`, by file name. */
type ConfigSources = ReadonlyMap<string, string>;

async function readConfigSources(appRoot: string): Promise<ConfigSources> {
  const directory = path.join(appRoot, CONFIG_DIRECTORY);
  if (!existsSync(directory)) return new Map();
  const names = (await readdir(directory, { withFileTypes: true }))
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith('.ts') &&
        !entry.name.endsWith('.d.ts'),
    )
    .map(({ name }) => name)
    .sort();
  return new Map(
    await Promise.all(
      names.map(
        async (name) =>
          [name, await readFile(path.join(directory, name), 'utf8')] as const,
      ),
    ),
  );
}

interface InstalledConfig {
  /** Whether the package could be read; a plugin that cannot is judged by the application's files alone. */
  readonly installed: boolean;
  readonly config?: PluginAppConfig;
  readonly templateText?: string;
}

async function readInstalledConfig(
  directory: string,
): Promise<InstalledConfig> {
  let manifest: unknown;
  try {
    manifest = JSON.parse(
      await readFile(path.join(directory, 'package.json'), 'utf8'),
    );
  } catch {
    return { installed: false };
  }
  const config = readPluginAppConfig(manifest);
  if (!config) return { installed: true };
  const template = path.join(directory, configTemplateFile(config));
  return {
    installed: true,
    config,
    ...(existsSync(template)
      ? { templateText: await readFile(template, 'utf8') }
      : {}),
  };
}

function installedDirectory(appRoot: string, packageName: string): string {
  return path.join(appRoot, 'node_modules', packageName);
}

/** Like `readInstalledConfig`, reading a malformed declaration as none: only registering reports it. */
async function readDeclaredConfig(
  appRoot: string,
  packageName: string,
): Promise<InstalledConfig> {
  try {
    return await readInstalledConfig(installedDirectory(appRoot, packageName));
  } catch {
    return { installed: true };
  }
}

/**
 * Whether a file under `server/config/` is what registering `packageName` creates: the installed plugin's template
 * apart from formatting, or, when that is gone or has changed since, a file that only passes on the plugin's factory.
 * An installed plugin that declares no section never owns one: registering it again would not bring the file back.
 */
function isManagedConfigFile(
  sourceText: string,
  packageName: string,
  { installed, config, templateText }: InstalledConfig,
): boolean {
  if (installed && !config) return false;
  return (
    (templateText !== undefined &&
      isSameConfigSource(sourceText, templateText)) ||
    isForwardingConfigFile(sourceText, packageName)
  );
}

function configPath(name: string): string {
  return `${CONFIG_DIRECTORY}/${name}`;
}

/** The specifier `server/config/index.ts` imports a file beside it by. */
function specifierOf(name: string): string {
  return `./${name.replace(/\.ts$/u, '.js')}`;
}

/** The file beside a configuration root a relative specifier names. */
function fileOf(specifier: string): string | undefined {
  const match = /^\.\/([^/]+?)(?:\.[jt]s)?$/u.exec(specifier);
  return match ? `${match[1]}.ts` : undefined;
}

/** Computes what registering a plugin adds to the application's configuration, without writing it. */
export async function planConfigRegistration(
  appRoot: string,
  packageName: string,
  pluginDirectory: string = installedDirectory(appRoot, packageName),
): Promise<ConfigRegistration> {
  const { config, templateText } = await readInstalledConfig(pluginDirectory);
  if (!config) return { edits: [], skipped: 'no-config' };
  const plan = { section: config.namespace, configFile: config.configFile };
  if (templateText === undefined)
    return { ...plan, edits: [], skipped: 'no-template' };

  const sources = await readConfigSources(appRoot);
  const name = path.posix.basename(config.configFile);
  for (const [rootName, source] of sources) {
    if (!listConfigSections(source)?.includes(config.namespace)) continue;
    const specifier = configSectionImport(source, config.namespace);
    const bound = specifier === undefined ? undefined : fileOf(specifier);
    const boundSource = bound === undefined ? undefined : sources.get(bound);
    if (
      config.replaces === undefined ||
      importsPackage(boundSource ?? source, packageName)
    )
      return { ...plan, edits: [], skipped: 'section-exists' };
    const configFile = configPath(bound ?? rootName);
    if (
      bound !== undefined &&
      boundSource !== undefined &&
      isManagedConfigFile(
        boundSource,
        config.replaces,
        await readDeclaredConfig(appRoot, config.replaces),
      )
    )
      return {
        ...plan,
        configFile,
        edits: [{ path: configFile, sourceText: templateText }],
      };
    return {
      ...plan,
      configFile,
      templateText,
      edits: [],
      skipped: 'section-customized',
    };
  }

  const root = sources.get(path.posix.basename(CONFIG_ROOT_FILE));
  const edit =
    root === undefined
      ? undefined
      : addConfigSection(root, config.namespace, specifierOf(name));
  if (!edit) {
    // The root is written in a way that cannot be read, so an import is the only sign of a section added by hand.
    const wired =
      root !== undefined &&
      (importsPackage(root, packageName) ||
        listDefaultImports(root).some((item) => fileOf(item) === name));
    return wired
      ? { ...plan, edits: [], skipped: 'section-exists' }
      : {
          ...plan,
          templateText,
          edits: [],
          skipped: 'unsupported-config-root',
        };
  }
  const existing = sources.get(name);
  if (existing !== undefined && !hasDefaultExport(existing))
    throw new Error(
      `${config.configFile} already exists without a default export; register the "${config.namespace}" configuration section by hand.`,
    );
  return {
    ...plan,
    edits: [
      ...(existing === undefined
        ? [{ path: config.configFile, sourceText: templateText }]
        : []),
      { path: CONFIG_ROOT_FILE, sourceText: edit.sourceText },
    ],
  };
}

/** Computes what unregistering a plugin removes from the application's configuration, without writing it. */
export async function planConfigUnregistration(
  appRoot: string,
  packageName: string,
): Promise<ConfigUnregistration> {
  const sources = await readConfigSources(appRoot);
  const importing = [...sources].filter(([, source]) =>
    importsPackage(source, packageName),
  );
  const missing = [...sources.values()]
    .flatMap(listMissingImports(sources))
    .filter((name) => !existsSync(path.join(appRoot, configPath(name))));
  if (importing.length === 0 && missing.length === 0)
    return { edits: [], retained: [] };

  const installed = await readDeclaredConfig(appRoot, packageName);
  const restored = await replacedTemplate(appRoot, installed.config);
  const edits = new Map<string, string | null>();
  const retained: RetainedConfigFile[] = [];
  // Drops the section from every root that registers it, or reports the ones that use the file some other way.
  const unwire = (name: string): string[] => {
    const roots = new Map<string, string>();
    const blocked: string[] = [];
    for (const [rootName, original] of sources) {
      const file = configPath(rootName);
      const source = edits.get(file) ?? original;
      const specifier = listDefaultImports(source).find(
        (item) => fileOf(item) === name,
      );
      if (rootName === name || specifier === undefined) continue;
      const edit = removeConfigSection(source, specifier);
      if (edit && !quotedPaths(edit.sourceText).includes(specifier))
        roots.set(file, edit.sourceText);
      else blocked.push(file);
    }
    if (blocked.length === 0)
      for (const [file, source] of roots) edits.set(file, source);
    return blocked;
  };

  for (const [name, source] of importing) {
    const file = configPath(name);
    if (!isManagedConfigFile(source, packageName, installed)) {
      retained.push({ path: file, reason: 'customized' });
      continue;
    }
    // The plugin it took the section over from is still registered, so that plugin's own file goes back.
    if (restored !== undefined) {
      edits.set(file, restored);
      continue;
    }
    const roots = new Set(
      [...sources.keys()]
        .filter((other) => other !== name)
        .filter((other) =>
          listDefaultImports(sources.get(other) ?? '').some(
            (item) => fileOf(item) === name,
          ),
        )
        .map(configPath),
    );
    const others = (await filesNaming(appRoot, file)).filter(
      (other) => !roots.has(other),
    );
    const blocked = others.length > 0 ? others : unwire(name);
    if (blocked.length > 0)
      retained.push({
        path: file,
        reason: 'referenced',
        referencedBy: blocked,
      });
    else edits.set(file, null);
  }

  // The file was deleted by hand, which is how an application gives up one it had changed; its wiring is left.
  const declared = installed.config?.configFile;
  if (
    declared !== undefined &&
    missing.includes(path.posix.basename(declared))
  ) {
    if (restored !== undefined) edits.set(declared, restored);
    else unwire(path.posix.basename(declared));
  }
  return {
    // Files are deleted last, once nothing imports them.
    edits: [...edits]
      .map(([file, sourceText]) => ({ path: file, sourceText }))
      .sort(
        (a, b) => Number(a.sourceText === null) - Number(b.sourceText === null),
      ),
    retained,
  };
}

function listMissingImports(
  sources: ConfigSources,
): (source: string) => string[] {
  return (source) =>
    listConfigSections(source) === undefined
      ? []
      : listDefaultImports(source).flatMap((specifier) => {
          const name = fileOf(specifier);
          return name === undefined || sources.has(name) ? [] : [name];
        });
}

/** The template of the plugin `config` takes its section over from, while the application still registers it. */
async function replacedTemplate(
  appRoot: string,
  config: PluginAppConfig | undefined,
): Promise<string | undefined> {
  if (config?.replaces === undefined) return undefined;
  const plugins = path.join(appRoot, SERVER_PLUGIN_SOURCE.fileLabel);
  if (!existsSync(plugins)) return undefined;
  let registered: boolean;
  try {
    registered = listPluginSourceEntries(
      await readFile(plugins, 'utf8'),
      SERVER_PLUGIN_SOURCE,
    ).some(({ packageName }) => packageName === config.replaces);
  } catch {
    return undefined;
  }
  return registered
    ? (await readDeclaredConfig(appRoot, config.replaces)).templateText
    : undefined;
}

// Only the characters of a path, so an apostrophe in a comment never pairs up with the quote that opens a specifier.
const QUOTED_PATH = /['"`]([\w@./#~+-]+)['"`]/gu;

/** The paths a source quotes, which is every module specifier it holds and more. */
function quotedPaths(source: string): string[] {
  return [...source.matchAll(QUOTED_PATH)].map((match) => match[1]);
}

/** Whether a source names the package or a subpath of it in a string. */
function importsPackage(source: string, packageName: string): boolean {
  return (
    source.includes(packageName) &&
    quotedPaths(source).some(
      (text) => text === packageName || text.startsWith(`${packageName}/`),
    )
  );
}

/** The directories whose files may use a configuration file, beyond the ones that run with the application. */
const REFERENCING_DIRECTORIES = [
  'client',
  'server',
  'cli',
  'database',
  'scripts',
  'tests',
];

/**
 * The application's files that name `file` in a string: an import, a type import, a mock in a test. Deleting a file
 * something names would break it, so any mention counts, whether or not it runs.
 */
async function filesNaming(appRoot: string, file: string): Promise<string[]> {
  const target = withoutExtension(file);
  const base = path.posix.basename(target);
  const found: string[] = [];
  for (const directory of REFERENCING_DIRECTORIES)
    for (const candidate of await sourceFiles(path.join(appRoot, directory))) {
      const relative = path
        .relative(appRoot, candidate)
        .split(path.sep)
        .join('/');
      if (relative === file) continue;
      const source = await readFile(candidate, 'utf8');
      if (!source.includes(base)) continue;
      const names = quotedPaths(source).some((text) => {
        const named = withoutExtension(text);
        return named.startsWith('.')
          ? path.posix.join(path.posix.dirname(relative), named) === target
          : named === target || named.endsWith(`/${target}`);
      });
      if (names) found.push(relative);
    }
  return found;
}

function withoutExtension(file: string): string {
  return file.replace(/\.[cm]?[jt]sx?$/u, '');
}
