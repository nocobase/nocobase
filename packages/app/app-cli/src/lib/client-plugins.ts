// Reads and edits an application's `client/plugins.ts`.
//
// The file is application source, so edits preserve everything the author wrote. The parser is used only to locate two
// things — the package import group and the argument array of `defineClientPlugins(...)` — and the edit itself is a
// splice into the original text. A full AST reprint would discard comments and formatting.
//
// Prettier is resolved from the application, so it formats the edit with its own configuration and version.
import { createRequire } from 'node:module';
import { existsSync, statSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  parseSync,
  Visitor,
  type ArrayExpression,
  type ArrayExpressionElement,
  type ImportDeclaration,
  type Program,
} from 'oxc-parser';

const PLUGIN_PACKAGE_PATTERN =
  /^@[a-z0-9][a-z0-9-]*\/app-(?:plugin|portal)-([a-z0-9][a-z0-9-]*)$/;
const CLIENT_SOURCE_DEFINITION: PluginSourceDefinition = {
  entryKind: 'call',
  entrySpecifierSuffix: '/client',
  entrySuffixes: ['/client/plugin', '/client'],
  fileLabel: 'client/plugins.ts',
  registerCallName: 'defineClientPlugins',
};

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

export interface PluginSourceEntry {
  readonly localName: string;
  readonly packageName: string;
}

export type ClientPluginEntry = PluginSourceEntry;

export interface PluginSourceEdit {
  readonly changed: boolean;
  readonly localName?: string;
  readonly sourceText: string;
}

export type ClientPluginsEdit = PluginSourceEdit;

export interface PluginSourceDefinition {
  readonly entryKind: 'call' | 'value';
  readonly entrySpecifierSuffix: string;
  readonly entrySuffixes: readonly string[];
  readonly fileLabel: string;
  readonly registerCallName: string;
}

export function clientPluginsPath(appRoot: string): string {
  return path.join(appRoot, 'client', 'plugins.ts');
}

/** `@nocobase/app-plugin-audit-log` -> `auditLog`. */
export function localNameFor(packageName: string): string {
  const match = PLUGIN_PACKAGE_PATTERN.exec(packageName);
  if (!match) {
    throw new Error(
      `Plugin package "${packageName}" must match @scope/app-plugin-<name>.`,
    );
  }
  return match[1].replace(/-([a-z0-9])/g, (_all, character: string) =>
    character.toUpperCase(),
  );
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

// Preserve the manual edit path for applications without a compiler installed.
function requireApplicationCompiler(appRoot: string, fileLabel: string): void {
  try {
    createRequire(path.join(appRoot, 'package.json')).resolve(
      'typescript/package.json',
    );
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !('code' in error) ||
      error.code !== 'MODULE_NOT_FOUND'
    )
      throw error;
    throw new MissingTypeScriptError(
      `TypeScript is not installed in ${appRoot}, so ${fileLabel} cannot be edited automatically.`,
      { cause: error },
    );
  }
}

/**
 * Raised when the application has no compiler installed. It is a distinct type because
 * callers treat it as a reason to degrade to printed instructions rather than as a failure: everything else about a
 * registration works without a compiler, and losing the install over a formatting tool would be a poor trade.
 */
export class MissingTypeScriptError extends Error {
  public constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'MissingTypeScriptError';
  }
}

/** The exact lines a person or agent has to write when the automatic edit is unavailable. */
export interface ManualClientPluginEdit {
  readonly entry: string;
  readonly filePath: string;
  readonly importStatement: string;
  readonly localName: string;
}

/**
 * Describes the edit without parsing anything, so the instructions survive the absence of an installed application compiler.
 */
export function describeClientPluginEdit(
  appRoot: string,
  packageName: string,
): ManualClientPluginEdit {
  const localName = localNameFor(packageName);
  return {
    entry: `${localName}(),`,
    filePath: clientPluginsPath(appRoot),
    importStatement: `import ${localName} from '${clientPluginEntrySpecifier(packageName)}';`,
    localName,
  };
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

function parse(
  sourceText: string,
  definition: PluginSourceDefinition,
): Program {
  const { program, errors } = parseSync(definition.fileLabel, sourceText);
  if (errors.length)
    throw new Error(`${definition.fileLabel}: ${errors[0].message}`);
  return program;
}

function defaultBinding(statement: ImportDeclaration): string | undefined {
  return statement.specifiers.find(
    (item) => item.type === 'ImportDefaultSpecifier',
  )?.local.name;
}

/** Locate the registration array for the source editor. */
function findRegistrationArray(
  sourceFile: Program,
  definition: PluginSourceDefinition,
): ArrayExpression {
  let found: ArrayExpression | undefined;
  new Visitor({
    CallExpression(node) {
      if (
        !found &&
        node.callee.type === 'Identifier' &&
        node.callee.name === definition.registerCallName &&
        node.arguments.length === 1 &&
        node.arguments[0].type === 'ArrayExpression'
      )
        found = node.arguments[0];
    },
  }).visit(sourceFile);
  if (!found)
    throw new Error(
      `${definition.fileLabel} must call ${definition.registerCallName}() with an array literal.`,
    );
  return found;
}

function elementLocalName(
  element: ArrayExpressionElement,
  definition: PluginSourceDefinition,
): string | undefined {
  const candidate =
    definition.entryKind === 'call' && element?.type === 'CallExpression'
      ? element.callee
      : element;
  return candidate?.type === 'Identifier' ? candidate.name : undefined;
}

function packageNameFromSpecifier(
  specifier: string,
  definition: PluginSourceDefinition,
): string | undefined {
  const suffix = definition.entrySuffixes.find((entry) =>
    specifier.endsWith(entry),
  );
  return suffix ? specifier.slice(0, -suffix.length) : undefined;
}

export function listPluginSourceEntries(
  sourceText: string,
  definition: PluginSourceDefinition,
): PluginSourceEntry[] {
  const sourceFile = parse(sourceText, definition);
  const importsByLocalName = new Map<string, string>();
  for (const statement of sourceFile.body) {
    if (statement.type !== 'ImportDeclaration') continue;
    const localName = defaultBinding(statement);
    if (localName) importsByLocalName.set(localName, statement.source.value);
  }

  const entries: PluginSourceEntry[] = [];
  for (const element of findRegistrationArray(sourceFile, definition)
    .elements) {
    const localName = elementLocalName(element, definition);
    if (!localName) {
      continue;
    }
    const specifier = importsByLocalName.get(localName);
    if (!specifier) {
      continue;
    }
    const packageName = packageNameFromSpecifier(specifier, definition);
    if (!packageName) {
      continue;
    }
    entries.push({
      localName,
      packageName,
    });
  }
  return entries;
}

function insertionOffsetForImport(sourceFile: Program): number {
  const imports = sourceFile.body.filter(
    (statement) => statement.type === 'ImportDeclaration',
  );
  const lastPackageImport = imports
    .filter((statement) => !statement.source.value.startsWith('.'))
    .at(-1);
  if (lastPackageImport) return lastPackageImport.end;
  if (imports.length) return statementFullStart(sourceFile, imports[0]);
  return sourceFile.body[0]?.start ?? 0;
}

function statementFullStart(
  sourceFile: Program,
  statement: ImportDeclaration,
): number {
  const index = sourceFile.body.indexOf(statement);
  return sourceFile.body[index - 1]?.end ?? sourceFile.hashbang?.end ?? 0;
}

/** Skip comments while locating the comma between two array slots. */
function commaEnd(sourceText: string, start: number, end: number): number {
  const separator = /\/\*[\s\S]*?\*\/|\/\/[^\r\n]*|,/gu;
  separator.lastIndex = start;
  let match: RegExpExecArray | null;
  while ((match = separator.exec(sourceText)) && match.index < end) {
    if (match[0] === ',') return separator.lastIndex;
  }
  return start;
}

export function addPluginSourceEntry(
  sourceText: string,
  packageName: string,
  definition: PluginSourceDefinition,
): PluginSourceEdit {
  const localName = localNameFor(packageName);
  const existing = listPluginSourceEntries(sourceText, definition);
  if (existing.some((entry) => entry.packageName === packageName)) {
    return { changed: false, sourceText };
  }

  const sourceFile = parse(sourceText, definition);
  const conflicting = sourceFile.body.some(
    (statement) =>
      statement.type === 'ImportDeclaration' &&
      defaultBinding(statement) === localName,
  );
  if (conflicting) {
    throw new Error(
      `${definition.fileLabel} already binds "${localName}" to something else; add ${packageName} by hand.`,
    );
  }

  const array = findRegistrationArray(sourceFile, definition);
  const importText = `\nimport ${localName} from '${packageName}${definition.entrySpecifierSuffix}';`;
  const importOffset = insertionOffsetForImport(sourceFile);

  // Append rather than sort: appending is predictable and preserves the contribution order arranged by the author.
  const last = array.elements[array.elements.length - 1];
  const entryOffset = last?.end ?? array.start + 1;
  const expression =
    definition.entryKind === 'call' ? `${localName}()` : localName;
  if (array.elements.length && !last)
    throw new Error(
      `${definition.fileLabel} has an empty slot at the end of its registration array.`,
    );
  const entryText = last ? `,\n  ${expression}` : `\n  ${expression},\n`;

  const withEntry =
    sourceText.slice(0, entryOffset) +
    entryText +
    sourceText.slice(entryOffset);
  const updated =
    withEntry.slice(0, importOffset) +
    importText +
    withEntry.slice(importOffset);

  return { changed: true, localName, sourceText: updated };
}

export function removePluginSourceEntry(
  sourceText: string,
  packageName: string,
  definition: PluginSourceDefinition,
): PluginSourceEdit {
  const existing = listPluginSourceEntries(sourceText, definition);
  const target = existing.find((entry) => entry.packageName === packageName);
  if (!target) {
    return { changed: false, sourceText };
  }

  const sourceFile = parse(sourceText, definition);
  const array = findRegistrationArray(sourceFile, definition);
  const index = array.elements.findIndex((element) => {
    return elementLocalName(element, definition) === target.localName;
  });
  const element = array.elements[index];

  // Take the trailing comma with the element, or the leading one for the last entry, so the array never ends up with a
  // doubled or dangling comma. The sole remaining entry is its own case: taking only the element would leave the comma
  // it carried behind as `[,]`, which is an array hole rather than an empty array, so the whole span between the
  // brackets goes.
  if (!element)
    throw new Error(`Missing registration for ${target.localName}.`);
  const previous = array.elements[index - 1];
  const next = array.elements[index + 1];
  const before = previous?.end ?? array.start + 1;
  let start =
    index === 0 ? before : commaEnd(sourceText, before, element.start);
  let end = element.end;
  if (array.elements.length === 1) {
    start = array.start + 1;
    end = array.end - 1;
  } else if (index < array.elements.length - 1) {
    end = commaEnd(sourceText, element.end, next?.start ?? array.end);
  } else if (index > 0) {
    start = before;
  }

  const importStatement = sourceFile.body.find(
    (statement) =>
      statement.type === 'ImportDeclaration' &&
      defaultBinding(statement) === target.localName,
  );

  let updated = sourceText.slice(0, start) + sourceText.slice(end);
  if (importStatement?.type === 'ImportDeclaration') {
    const importStart = statementFullStart(sourceFile, importStatement);
    const importEnd = importStatement.end;
    const offset = start < importStart ? start - end : 0;
    updated =
      updated.slice(0, importStart + offset) +
      updated.slice(importEnd + offset);
  }

  return { changed: true, sourceText: updated };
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
  return listPluginSourceEntries(sourceText, CLIENT_SOURCE_DEFINITION);
}

export function addClientPlugin(
  sourceText: string,
  packageName: string,
): ClientPluginsEdit {
  return addPluginSourceEntry(
    sourceText,
    packageName,
    CLIENT_SOURCE_DEFINITION,
  );
}

export function removeClientPlugin(
  sourceText: string,
  packageName: string,
): ClientPluginsEdit {
  return removePluginSourceEntry(
    sourceText,
    packageName,
    CLIENT_SOURCE_DEFINITION,
  );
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

export async function createClientPluginsEditor(
  appRoot: string,
): Promise<ClientPluginsEditor> {
  return createPluginSourceEditor(appRoot, CLIENT_SOURCE_DEFINITION);
}

export async function createPluginSourceEditor(
  appRoot: string,
  definition: PluginSourceDefinition,
): Promise<PluginSourceEditor> {
  requireApplicationCompiler(appRoot, definition.fileLabel);
  return {
    add: (sourceText, packageName) =>
      addPluginSourceEntry(sourceText, packageName, definition),
    list: (sourceText) => listPluginSourceEntries(sourceText, definition),
    remove: (sourceText, packageName) =>
      removePluginSourceEntry(sourceText, packageName, definition),
  };
}
