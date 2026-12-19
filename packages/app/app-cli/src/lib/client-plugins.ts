// Reads and edits an application's `client/plugins.ts`.
//
// The file is application source, so edits preserve everything the author wrote. The editor itself lives in
// `@nocobase/app-server/plugins/source-entries`, where the check that a plugin can be unregistered simulates the same removal; this
// module adds reading, writing and formatting the file.
//
// Prettier is resolved from the application, so it formats the edit with its own configuration and version.
import { createRequire } from 'node:module';
import { existsSync, statSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  addPluginSourceEntry,
  CLIENT_PLUGIN_SOURCE,
  listPluginSourceEntries,
  removePluginSourceEntry,
  type PluginSourceDefinition,
  type PluginSourceEdit,
  type PluginSourceEntry,
} from '@nocobase/app-server/plugins/source-entries';

export {
  addPluginSourceEntry,
  listPluginSourceEntries,
  localNameFor,
  removePluginSourceEntry,
  type PluginSourceDefinition,
  type PluginSourceEdit,
  type PluginSourceEntry,
} from '@nocobase/app-server/plugins/source-entries';

const EMPTY_FILE = `import {
  defineClientPlugins,
  type AppClientPlugins,
} from '@nocobase/app-client/plugins';

// Array order is contribution order. A plugin is enabled by appearing in this
// list; removing its entry and its import disables it.
const clientPlugins: AppClientPlugins = defineClientPlugins([]);

export default clientPlugins;
`;

export interface ClientPluginsFile {
  readonly exists: boolean;
  readonly filePath: string;
  readonly sourceText: string;
}

export type ClientPluginEntry = PluginSourceEntry;

export type ClientPluginsEdit = PluginSourceEdit;

export function clientPluginsPath(appRoot: string): string {
  return path.join(appRoot, 'client', 'plugins.ts');
}

export function clientPluginEntrySpecifier(packageName: string): string {
  return `${packageName}/client`;
}

export async function readClientPlugins(
  appRoot: string,
): Promise<ClientPluginsFile> {
  const filePath = clientPluginsPath(appRoot);
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    return { exists: false, filePath, sourceText: EMPTY_FILE };
  }
  return {
    exists: true,
    filePath,
    sourceText: await readFile(filePath, 'utf8'),
  };
}

export async function writeClientPlugins(
  appRoot: string,
  sourceText: string,
): Promise<string> {
  const filePath = clientPluginsPath(appRoot);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, sourceText);
  return filePath;
}

/**
 * Node hoists named exports from some CJS modules and not others, so the
 * usable object is either the namespace itself or its `default`. Probing for a known member picks the right one
 * without depending on which form a given version produces.
 */
function interopDefault<T>(loaded: unknown, member: string): T {
  const namespace = loaded as Record<string, unknown>;
  if (typeof namespace[member] === 'function') {
    return namespace as T;
  }
  const fallback = namespace.default as Record<string, unknown> | undefined;
  if (fallback && typeof fallback[member] === 'function') {
    return fallback as T;
  }
  throw new Error(`Loaded module does not provide ${member}().`);
}

/**
 * Formats with the application's own Prettier and configuration. An app without Prettier keeps the unformatted splice,
 * which is still valid TypeScript, rather than failing the registration over formatting.
 */
export async function formatPluginsFile(
  appRoot: string,
  sourceText: string,
  filePath: string,
): Promise<string> {
  const localPrettierManifest = path.join(
    appRoot,
    'node_modules',
    'prettier',
    'package.json',
  );
  if (!existsSync(localPrettierManifest)) {
    return sourceText;
  }

  const require = createRequire(path.join(appRoot, 'package.json'));
  let prettier: typeof import('prettier');
  try {
    prettier = interopDefault<typeof import('prettier')>(
      await import(require.resolve('prettier')),
      'format',
    );
  } catch {
    return sourceText;
  }
  const config = await prettier.resolveConfig(filePath);
  return prettier.format(sourceText, {
    ...config,
    filepath: filePath,
    parser: 'typescript',
  });
}

export function listClientPlugins(sourceText: string): ClientPluginEntry[] {
  return listPluginSourceEntries(sourceText, CLIENT_PLUGIN_SOURCE);
}

export function addClientPlugin(
  sourceText: string,
  packageName: string,
): ClientPluginsEdit {
  return addPluginSourceEntry(sourceText, packageName, CLIENT_PLUGIN_SOURCE);
}

export function removeClientPlugin(
  sourceText: string,
  packageName: string,
): ClientPluginsEdit {
  return removePluginSourceEntry(sourceText, packageName, CLIENT_PLUGIN_SOURCE);
}

export async function formatClientPlugins(
  appRoot: string,
  sourceText: string,
  filePath: string,
): Promise<string> {
  return formatPluginsFile(appRoot, sourceText, filePath);
}

export interface PluginSourceEditor {
  readonly add: (sourceText: string, packageName: string) => ClientPluginsEdit;
  readonly list: (sourceText: string) => ClientPluginEntry[];
  readonly remove: (
    sourceText: string,
    packageName: string,
  ) => ClientPluginsEdit;
}

export type ClientPluginsEditor = PluginSourceEditor;

export function createClientPluginsEditor(): ClientPluginsEditor {
  return createPluginSourceEditor(CLIENT_PLUGIN_SOURCE);
}

export function createPluginSourceEditor(
  definition: PluginSourceDefinition,
): PluginSourceEditor {
  return {
    add: (sourceText, packageName) =>
      addPluginSourceEntry(sourceText, packageName, definition),
    list: (sourceText) => listPluginSourceEntries(sourceText, definition),
    remove: (sourceText, packageName) =>
      removePluginSourceEntry(sourceText, packageName, definition),
  };
}
