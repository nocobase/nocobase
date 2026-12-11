// Which plugin packages an application's own source imports at runtime.
//
// `plugin unregister` and `plugin remove` refuse to drop a plugin the application's code still imports, and the App
// Foundation plugins page warns before offering that command; both read the answer here, so they never disagree.
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

/** The directories of an application's own source that can import a plugin. */
export const APPLICATION_SOURCE_DIRECTORIES: readonly string[] = [
  'client',
  'server',
  'cli',
  'database',
];

const SOURCE_FILE = /\.[cm]?[jt]sx?$/u;
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist']);

export interface PluginSourceReferenceOptions {
  /** Text to read instead of a file's content, by absolute path, such as a composition root about to be rewritten. */
  readonly sources?: ReadonlyMap<string, string>;
  /** Absolute paths of files to leave out. */
  readonly skip?: ReadonlySet<string>;
}

/**
 * The composition roots, `client/plugins.*`, `server/plugins.*` and `cli/plugins.*`, where importing a plugin's
 * `./client`, `./server` or `./cli` entry by its default export is the plugin's registration — what `plugin register`
 * writes and `plugin unregister` removes — rather than a reference to it. Anything else they import from it is a
 * reference like one in any other file.
 */
function isCompositionRoot(appRoot: string, file: string): boolean {
  const relative = path.relative(appRoot, file).split(path.sep);
  return (
    relative.length === 2 &&
    ['client', 'server', 'cli'].includes(relative[0]) &&
    /^plugins\.[cm]?[jt]sx?$/u.test(relative[1])
  );
}

const ENTRY_SUFFIX = /\/(?:client|server|cli)$/u;

/**
 * For each of `packageNames`, the files below `appRoot`'s source directories that import it, or a subpath of it, at
 * runtime, relative to `appRoot`. Type-only imports and exports are not counted, since they disappear from the
 * emitted JavaScript; neither is a name inside a comment or a string that is not a module specifier, nor the default
 * import of a plugin entry in a composition root, which is its registration. A package nothing imports is left out of
 * the result.
 */
export async function findPluginSourceReferences(
  appRoot: string,
  packageNames: readonly string[],
  options: PluginSourceReferenceOptions = {},
): Promise<Map<string, string[]>> {
  const references = new Map<string, string[]>();
  if (packageNames.length === 0) return references;
  for (const directory of APPLICATION_SOURCE_DIRECTORIES) {
    for (const file of await sourceFiles(path.join(appRoot, directory))) {
      if (options.skip?.has(file)) continue;
      const source =
        options.sources?.get(file) ?? (await readFile(file, 'utf8'));
      const candidates = packageNames.filter((name) => source.includes(name));
      if (candidates.length === 0) continue;
      const specifiers = await runtimeSpecifiers(
        file,
        source,
        isCompositionRoot(appRoot, file),
      );
      for (const packageName of candidates) {
        if (
          !specifiers.some(
            (specifier) =>
              specifier === packageName ||
              specifier.startsWith(`${packageName}/`),
          )
        )
          continue;
        const files = references.get(packageName) ?? [];
        files.push(path.relative(appRoot, file));
        references.set(packageName, files);
      }
    }
  }
  return references;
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

/** The module specifiers a file imports, exports from or requires at runtime. */
async function runtimeSpecifiers(
  file: string,
  source: string,
  compositionRoot: boolean,
): Promise<string[]> {
  const { parse } = await import('@babel/parser');
  const typescript = /\.[cm]?tsx?$/u.test(file);
  const jsx = !typescript || file.endsWith('.tsx');
  const { program } = parse(source, {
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
      case 'ImportDeclaration': {
        if (node.importKind === 'type') break;
        const specifier = stringValue(node.source);
        const bindings = node.specifiers as readonly Node[];
        // A plugin's registration in a composition root: `import mail from '@nocobase/app-plugin-mail/server'`.
        const registration =
          compositionRoot &&
          specifier !== undefined &&
          ENTRY_SUFFIX.test(specifier) &&
          bindings.length === 1 &&
          bindings[0]?.type === 'ImportDefaultSpecifier';
        if (!registration) add(specifier);
        break;
      }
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
