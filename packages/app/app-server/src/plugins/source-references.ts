// Which plugin packages an application's own source imports at runtime.
//
// `plugin unregister` and `plugin remove` refuse to drop a plugin the application's code still imports, and the App
// Foundation plugins page withholds that command in a source checkout; both read the answer here, so they never
// disagree.
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

import {
  createConfigReader,
  planConfigUnregistration,
} from './config-registration.js';
import {
  PLUGIN_SOURCE_DEFINITIONS,
  removePluginSourceEntry,
  type PluginSourceDefinition,
} from './source-entries.js';

/** The directories of an application's own source that can import a plugin. */
export const APPLICATION_SOURCE_DIRECTORIES: readonly string[] = [
  'client',
  'server',
  'cli',
  'database',
];

const SOURCE_FILE = /\.[cm]?[jt]sx?$/u;
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist']);

/**
 * For each of `packageNames`, the files below `appRoot`'s source directories that would still import it, or a
 * subpath of it, at runtime once its registration were removed, relative to `appRoot`. The removal is simulated in
 * memory with the edit `plugin unregister` writes, so the composition roots are read as they would stand afterwards:
 * any import of the plugin left in them, such as a default import the registration array does not use, counts like an
 * import in any other file. Type-only imports and exports are not counted, since they disappear from the emitted
 * JavaScript, and neither is a name inside a comment or a string that is not a module specifier. A package nothing
 * would import is left out of the result.
 *
 * The configuration file `plugin register` created is read the same way: unregistering deletes it while it still only
 * passes on the plugin's factory, so it does not count. One the application changed, or uses elsewhere, counts even
 * when all it imports is a type, because it stays wired into `server/config/index.ts`.
 *
 * A composition root the edit cannot read, because it does not pass an array literal to its `define…Plugins()` call,
 * is read as it stands; `plugin unregister` refuses such a file before it checks anything.
 */
export async function findPluginSourceReferences(
  appRoot: string,
  packageNames: readonly string[],
): Promise<Map<string, string[]>> {
  const references = new Map<string, string[]>();
  if (packageNames.length === 0) return references;
  const files: { readonly file: string; readonly source: string }[] = [];
  for (const directory of APPLICATION_SOURCE_DIRECTORIES)
    for (const file of await sourceFiles(path.join(appRoot, directory)))
      files.push({ file, source: await readFile(file, 'utf8') });
  const roots = new Map(
    PLUGIN_SOURCE_DEFINITIONS.map((definition) => [
      path.join(appRoot, definition.fileLabel),
      definition,
    ]),
  );
  const config = createConfigReader(appRoot);
  for (const packageName of packageNames) {
    const { edits, retained } = await planConfigUnregistration(
      appRoot,
      packageName,
      config,
    );
    const edited = new Map(
      edits.map((edit) => [path.join(appRoot, edit.path), edit.sourceText]),
    );
    for (const { file, source: original } of files) {
      const source = edited.has(file) ? edited.get(file) : original;
      if (!source?.includes(packageName)) continue;
      const parsed = parsedFile(file, source);
      const root = roots.get(file);
      const specifiers = root
        ? retainedSpecifiers(parsed, packageName, root)
        : (parsed.specifiers ??= runtimeSpecifiers(file, source));
      if (
        !specifiers.some(
          (specifier) =>
            specifier === packageName ||
            specifier.startsWith(`${packageName}/`),
        )
      )
        continue;
      const found = references.get(packageName) ?? [];
      found.push(path.relative(appRoot, file));
      references.set(packageName, found);
    }
    const kept = retained
      .map((item) => path.normalize(item.path))
      .filter((file) => !references.get(packageName)?.includes(file));
    if (kept.length > 0)
      references.set(packageName, [
        ...(references.get(packageName) ?? []),
        ...kept,
      ]);
  }
  return references;
}

/** A file's runtime specifiers, and a composition root's once a plugin's registration is removed from it. */
interface ParsedFile {
  readonly source: string;
  specifiers?: string[];
  readonly withoutRegistration: Map<string, string[]>;
}

/**
 * Parse results by absolute path, kept while the file's text is unchanged: the plugins page checks every plugin on
 * each request, and a source checkout rarely changes between two of them.
 */
const parsedFiles = new Map<string, ParsedFile>();

function parsedFile(file: string, source: string): ParsedFile {
  let parsed = parsedFiles.get(file);
  if (parsed?.source !== source) {
    parsed = { source, withoutRegistration: new Map() };
    parsedFiles.set(file, parsed);
  }
  return parsed;
}

function retainedSpecifiers(
  parsed: ParsedFile,
  packageName: string,
  definition: PluginSourceDefinition,
): string[] {
  const cached = parsed.withoutRegistration.get(packageName);
  if (cached) return cached;
  let text = parsed.source;
  try {
    text = removePluginSourceEntry(text, packageName, definition).sourceText;
  } catch {
    // Not a composition root the edit understands: read it as it stands.
  }
  const specifiers =
    text === parsed.source
      ? (parsed.specifiers ??= runtimeSpecifiers(definition.fileLabel, text))
      : runtimeSpecifiers(definition.fileLabel, text);
  parsed.withoutRegistration.set(packageName, specifiers);
  return specifiers;
}

async function sourceFiles(root: string): Promise<string[]> {
  if (!existsSync(root)) return [];
  const files: string[] = [];
  const visit = async (directory: string): Promise<void> => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRECTORIES.has(entry.name)) await visit(file);
      } else if (
        entry.isFile() &&
        SOURCE_FILE.test(entry.name) &&
        !entry.name.endsWith('.d.ts')
      )
        files.push(file);
    }
  };
  await visit(root);
  return files.sort();
}

type Node = { readonly type: string } & Record<string, unknown>;

function isNode(value: unknown): value is Node {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { type?: unknown }).type === 'string'
  );
}

function stringValue(value: unknown): string | undefined {
  return isNode(value) &&
    value.type === 'StringLiteral' &&
    typeof value.value === 'string'
    ? value.value
    : undefined;
}

// Loaded on first use, so importing `@nocobase/app-server/plugins` from a composition root does not load the parser.
let parser: typeof import('@babel/parser') | undefined;

/** The module specifiers a file imports, exports from or requires at runtime. */
function runtimeSpecifiers(file: string, source: string): string[] {
  parser ??= createRequire(import.meta.url)(
    '@babel/parser',
  ) as typeof import('@babel/parser');
  const typescript = /\.[cm]?tsx?$/u.test(file);
  const jsx = !typescript || file.endsWith('.tsx');
  const { program } = parser.parse(source, {
    sourceFilename: file,
    sourceType: 'unambiguous',
    createImportExpressions: true,
    errorRecovery: true,
    plugins: [
      ...(typescript ? ['typescript' as const] : []),
      ...(jsx ? ['jsx' as const] : []),
    ],
  });
  const specifiers: string[] = [];
  const add = (value: string | undefined) => {
    if (value !== undefined) specifiers.push(value);
  };
  const visit = (node: Node): void => {
    switch (node.type) {
      case 'ImportDeclaration':
        if (node.importKind !== 'type') add(stringValue(node.source));
        break;
      case 'ExportNamedDeclaration':
      case 'ExportAllDeclaration':
        if (node.exportKind !== 'type') add(stringValue(node.source));
        break;
      case 'ImportExpression':
        add(stringValue(node.source));
        break;
      case 'TSImportEqualsDeclaration': {
        const reference = node.moduleReference;
        if (
          node.importKind !== 'type' &&
          isNode(reference) &&
          reference.type === 'TSExternalModuleReference'
        )
          add(stringValue(reference.expression));
        break;
      }
      case 'CallExpression': {
        const callee = node.callee;
        const [first] = node.arguments as unknown[];
        if (
          isNode(callee) &&
          ((callee.type === 'Identifier' && callee.name === 'require') ||
            callee.type === 'Import')
        )
          add(stringValue(first));
        break;
      }
    }
    for (const [key, value] of Object.entries(node)) {
      if (
        key === 'loc' ||
        key === 'leadingComments' ||
        key === 'trailingComments' ||
        key === 'innerComments'
      )
        continue;
      if (Array.isArray(value)) {
        for (const item of value) if (isNode(item)) visit(item);
      } else if (isNode(value)) visit(value);
    }
  };
  visit(program as unknown as Node);
  return specifiers;
}
