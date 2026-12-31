// Decides what `plugin register` and `plugin unregister` change in an application's `server/config/`.
//
// Registering copies the plugin's template and adds the section to `server/config/index.ts`; unregistering undoes both,
// but deletes a file only while it holds nothing the application wrote. The check for imports an unregistration would
// leave behind (`source-references.ts`) reads the same plan, so the command line and the plugins page never disagree.
//
// The command line loads this module with Node's own TypeScript support, which does not resolve a relative `.js`
// specifier to its `.ts` source, so the modules beside it are imported through the package's exports.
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
} from '@nocobase/app-server/plugins/config-entries';
import {
  listPluginSourceEntries,
  SERVER_PLUGIN_SOURCE,
} from '@nocobase/app-server/plugins/source-entries';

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

/** The plugin's configuration file, when unregistering has to keep it because deleting it could lose something. */
export interface RetainedConfigFile {
  readonly path: string;
  readonly reason:
    | 'customized'
    | 'referenced'
    /** The plugin it took the section over from still needs the section and ships no file to put back. */
    | 'shared';
  /** What still uses it: files for `referenced`, the other plugin for `shared`. */
  readonly usedBy?: readonly string[];
}

export interface ConfigUnregistration {
  readonly edits: readonly ConfigFileEdit[];
  /** Why the plugin cannot be unregistered; nothing may be written while this is not empty. */
  readonly retained: readonly RetainedConfigFile[];
}

/** The application's `server/config/*.ts`, by file name. */
type ConfigSources = ReadonlyMap<string, string>;

/** Reads what several plans for one application share, each file once. */
export interface ConfigReader {
  readonly sources: () => Promise<ConfigSources>;
  /** The files a configuration root imports a section from, but that are gone. */
  readonly missing: () => Promise<ReadonlySet<string>>;
  /** Every path the application's sources quote, by the file that quotes it. */
  readonly quotedPaths: () => Promise<ReadonlyMap<string, readonly string[]>>;
}

export function createConfigReader(appRoot: string): ConfigReader {
  const once = <T>(read: () => Promise<T>): (() => Promise<T>) => {
    let result: Promise<T> | undefined;
    return () => (result ??= read());
  };
  const sources = once(() => readConfigSources(appRoot));
  return {
    sources,
    missing: once(async () => {
      const present = await sources();
      const names = [...present.values()].flatMap((source) =>
        listConfigSections(source) === undefined
          ? []
          : listDefaultImports(source).flatMap((item) => fileOf(item) ?? []),
      );
      return new Set(
        names.filter((name) => !present.has(name) && !moduleAt(appRoot, name)),
      );
    }),
    quotedPaths: once(async () => {
      const files = await applicationFiles(appRoot);
      return new Map(
        await Promise.all(
          files.map(
            async (file) =>
              [
                file,
                quotedPaths(
                  (await unlessUnreadable(
                    readFile(path.join(appRoot, file), 'utf8'),
                  )) ?? '',
                ),
              ] as const,
          ),
        ),
      );
    }),
  };
}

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

/** Whatever `./<name>` resolves to beside the root: a source in any form or a directory of its own. */
function moduleAt(appRoot: string, name: string): string | undefined {
  const base = name.replace(/\.ts$/u, '');
  return [
    '.ts',
    '.tsx',
    '.mts',
    '.cts',
    '.js',
    '.jsx',
    '.mjs',
    '.cjs',
    '.json',
    '',
  ]
    .map((extension) => configPath(`${base}${extension}`))
    .find((file) => existsSync(path.join(appRoot, file)));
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
 */
function isManagedConfigFile(
  sourceText: string,
  packageName: string,
  { installed, config, templateText }: InstalledConfig,
): boolean {
  // An installed plugin that declares no section never owns a file: registering it again would not bring it back.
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
  const taken = existing === undefined ? moduleAt(appRoot, name) : undefined;
  if (taken !== undefined)
    throw new Error(
      `${taken} is already there in place of ${config.configFile}; register the "${config.namespace}" configuration section by hand.`,
    );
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
  reader: ConfigReader = createConfigReader(appRoot),
): Promise<ConfigUnregistration> {
  const sources = await reader.sources();
  const missing = await reader.missing();
  const importing = [...sources].filter(([, source]) =>
    importsPackage(source, packageName),
  );
  if (importing.length === 0 && missing.size === 0)
    return { edits: [], retained: [] };

  const installed = await readDeclaredConfig(appRoot, packageName);
  const sectionFiles = pluginSectionFiles(sources, installed.config);
  const replaced = await replacedPlugin(appRoot, installed.config);
  const edits = new Map<string, string | null>();
  const retained: RetainedConfigFile[] = [];

  // Drops the section from every root that registers it, or reports the files that use it some other way.
  const unwire = async (name: string): Promise<string[]> => {
    const file = configPath(name);
    const roots = new Map<string, string>();
    for (const [rootName, original] of sources) {
      const root = configPath(rootName);
      const source = edits.get(root) ?? original;
      const specifier = listDefaultImports(source).find(
        (item) => fileOf(item) === name,
      );
      const edit =
        rootName === name || specifier === undefined
          ? undefined
          : removeConfigSection(source, specifier);
      if (edit) roots.set(root, edit.sourceText);
    }
    const usedBy = [...(await reader.quotedPaths())]
      .filter(([user, quoted]) => {
        const edited = roots.get(user);
        return (
          user !== file &&
          namesFile(
            user,
            edited === undefined ? quoted : quotedPaths(edited),
            file,
          )
        );
      })
      .map(([user]) => user);
    if (usedBy.length === 0)
      for (const [root, source] of roots) edits.set(root, source);
    return usedBy;
  };

  for (const [name, source] of importing) {
    const file = configPath(name);
    const owned = sectionFiles.has(name);
    // Any other file counts through the imports it runs, like the rest of the application: registering the plugin
    // again would not create it.
    if (installed.installed && !owned) continue;
    if (!isManagedConfigFile(source, packageName, installed)) {
      if (owned) retained.push({ path: file, reason: 'customized' });
      continue;
    }
    if (replaced) {
      if (replaced.templateText === undefined)
        retained.push({
          path: file,
          reason: 'shared',
          usedBy: [replaced.packageName],
        });
      else edits.set(file, replaced.templateText);
      continue;
    }
    const usedBy = await unwire(name);
    if (usedBy.length > 0)
      retained.push({ path: file, reason: 'referenced', usedBy });
    else edits.set(file, null);
  }

  // The file was deleted by hand, which is how an application gives up one it had changed; its wiring is left.
  const declared =
    installed.config && path.posix.basename(installed.config.configFile);
  if (declared !== undefined && missing.has(declared)) {
    if (replaced?.templateText !== undefined)
      edits.set(configPath(declared), replaced.templateText);
    else {
      const usedBy = await unwire(declared);
      if (usedBy.length > 0)
        retained.push({
          path: configPath(declared),
          reason: 'referenced',
          usedBy,
        });
    }
  }
  if (retained.length > 0) return { edits: [], retained };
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

/** The files a plugin's section is, or would be, registered from. */
function pluginSectionFiles(
  sources: ConfigSources,
  config: PluginAppConfig | undefined,
): ReadonlySet<string> {
  if (!config) return new Set();
  const bound = [...sources.values()].flatMap((source) => {
    const specifier = configSectionImport(source, config.namespace);
    return specifier === undefined ? [] : (fileOf(specifier) ?? []);
  });
  return new Set(
    bound.length > 0 ? bound : [path.posix.basename(config.configFile)],
  );
}

/** The plugin `config` takes its section over from, while the application still registers it. */
async function replacedPlugin(
  appRoot: string,
  config: PluginAppConfig | undefined,
): Promise<{ packageName: string; templateText?: string } | undefined> {
  if (config?.replaces === undefined) return undefined;
  const { replaces } = config;
  const plugins = path.join(appRoot, SERVER_PLUGIN_SOURCE.fileLabel);
  if (!existsSync(plugins)) return undefined;
  try {
    const registered = listPluginSourceEntries(
      await readFile(plugins, 'utf8'),
      SERVER_PLUGIN_SOURCE,
    ).some(({ packageName }) => packageName === replaces);
    if (!registered) return undefined;
  } catch {
    return undefined;
  }
  const { templateText } = await readDeclaredConfig(appRoot, replaces);
  return {
    packageName: replaces,
    ...(templateText === undefined ? {} : { templateText }),
  };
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

const SOURCE_FILE = /\.[cm]?[jt]sx?$/u;
const DEPENDENCIES_AND_OUTPUT = new Set(['dist', 'node_modules']);
/** What a running application and its tests write at the root; below it, these are names like any other. */
const ROOT_DATA_DIRECTORIES = new Set(['coverage', 'storage']);
/** The directories an application's own sources live in, followed when one is a link. */
const LINKED_DIRECTORIES = new Set([
  'cli',
  'client',
  'database',
  'scripts',
  'server',
  'tests',
]);

/** Every source of the application, its tests, scripts and root-level configuration included. */
async function applicationFiles(appRoot: string): Promise<string[]> {
  const files: string[] = [];
  const visit = async (directory: string): Promise<void> => {
    const atRoot = directory === '';
    const entries = await unlessUnreadable(
      readdir(path.join(appRoot, directory), { withFileTypes: true }),
    );
    for (const entry of entries ?? []) {
      const { name } = entry;
      const file = path.posix.join(directory, name);
      const linked =
        atRoot && entry.isSymbolicLink() && LINKED_DIRECTORIES.has(name);
      if (entry.isDirectory() || linked) {
        if (
          !name.startsWith('.') &&
          !DEPENDENCIES_AND_OUTPUT.has(name) &&
          !(atRoot && ROOT_DATA_DIRECTORIES.has(name))
        )
          await visit(file);
      } else if (entry.isFile() && SOURCE_FILE.test(name)) files.push(file);
    }
  };
  await visit('');
  return files.sort();
}

/**
 * Leaves out what this process may not read or what is gone by now, such as a database's directory that a container
 * mounts at the root. The directories that run with the application are read by `findPluginSourceReferences` as well,
 * which fails for them.
 */
async function unlessUnreadable<T>(read: Promise<T>): Promise<T | undefined> {
  try {
    return await read;
  } catch (error) {
    if (
      ['EACCES', 'ENOENT', 'ENOTDIR', 'EPERM'].includes(
        (error as NodeJS.ErrnoException).code ?? '',
      )
    )
      return undefined;
    throw error;
  }
}

/**
 * Whether one of the paths `user` quotes is `file`: an import, a type import, a mock in a test. Deleting a file
 * something names would break it, so any mention counts, whether or not it runs.
 */
function namesFile(
  user: string,
  quoted: readonly string[],
  file: string,
): boolean {
  const target = file.replace(SOURCE_FILE, '');
  return quoted.some((text) => {
    const named = text.replace(SOURCE_FILE, '');
    return named.startsWith('.')
      ? path.posix.join(path.posix.dirname(user), named) === target
      : named === target || named.endsWith(`/${target}`);
  });
}
