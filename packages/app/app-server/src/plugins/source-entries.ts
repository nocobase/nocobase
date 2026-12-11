// Finds, adds and removes a plugin's registration in an application's composition roots: `client/plugins.ts`,
// `server/plugins.ts` and `cli/plugins.ts`.
//
// `plugin register` and `plugin unregister` edit the roots with these functions, and the check that a plugin can be
// unregistered simulates the same removal before it looks for imports that are left, so the App Foundation plugins
// page and the command line read one answer. Edits are splices into the original text, located with the parser, so
// everything else the author wrote stays byte for byte.
import { createRequire } from 'node:module';

import type { ArrayExpression, ImportDeclaration, Program } from '@babel/types';

/** How one composition root registers plugins. */
export interface PluginSourceDefinition {
  /** `call` for `alpha()` in the array, `value` for `alpha`. */
  readonly entryKind: 'call' | 'value';
  /** What `plugin register` appends to the package name in the import it writes. */
  readonly entrySpecifierSuffix: string;
  /** The entry subpaths an import can register a plugin from. */
  readonly entrySuffixes: readonly string[];
  /** The root's path relative to the application, `client/plugins.ts`. */
  readonly fileLabel: string;
  /** The call the registration array is passed to. */
  readonly registerCallName: string;
}

export interface PluginSourceEntry {
  readonly localName: string;
  readonly packageName: string;
}

export interface PluginSourceEdit {
  readonly changed: boolean;
  readonly localName?: string;
  readonly sourceText: string;
}

export const CLIENT_PLUGIN_SOURCE: PluginSourceDefinition = {
  entryKind: 'call',
  entrySpecifierSuffix: '/client',
  entrySuffixes: ['/client/plugin', '/client'],
  fileLabel: 'client/plugins.ts',
  registerCallName: 'defineClientPlugins',
};

export const SERVER_PLUGIN_SOURCE: PluginSourceDefinition = {
  entryKind: 'value',
  entrySpecifierSuffix: '/server',
  entrySuffixes: ['/server/plugin', '/server'],
  fileLabel: 'server/plugins.ts',
  registerCallName: 'defineServerPlugins',
};

export const CLI_PLUGIN_SOURCE: PluginSourceDefinition = {
  entryKind: 'value',
  entrySpecifierSuffix: '/cli',
  entrySuffixes: ['/cli'],
  fileLabel: 'cli/plugins.ts',
  registerCallName: 'defineCliPlugins',
};

/** The three composition roots, in the order `plugin unregister` edits them. */
export const PLUGIN_SOURCE_DEFINITIONS: readonly PluginSourceDefinition[] = [
  CLIENT_PLUGIN_SOURCE,
  SERVER_PLUGIN_SOURCE,
  CLI_PLUGIN_SOURCE,
];

const PLUGIN_PACKAGE_PATTERN =
  /^@[a-z0-9][a-z0-9-]*\/app-(?:plugin|portal)-([a-z0-9][a-z0-9-]*)$/u;

/** `@nocobase/app-plugin-audit-log` -> `auditLog`. */
export function localNameFor(packageName: string): string {
  const match = PLUGIN_PACKAGE_PATTERN.exec(packageName);
  if (!match) {
    throw new Error(
      `Plugin package "${packageName}" must match @scope/app-plugin-<name>.`,
    );
  }
  return match[1].replace(/-([a-z0-9])/gu, (_all, character: string) =>
    character.toUpperCase(),
  );
}

// Loaded on first use, so importing `@nocobase/app-server/plugins` from a composition root does not load the parser.
let parser: typeof import('@babel/parser') | undefined;
function babelParser(): typeof import('@babel/parser') {
  parser ??= createRequire(import.meta.url)(
    '@babel/parser',
  ) as typeof import('@babel/parser');
  return parser;
}

function parse(
  sourceText: string,
  definition: PluginSourceDefinition,
): Program {
  try {
    return babelParser().parse(sourceText, {
      sourceType: 'module',
      plugins: ['typescript'],
    }).program;
  } catch (error) {
    throw new Error(`${definition.fileLabel}: ${String(error)}`, {
      cause: error,
    });
  }
}

function position(
  node: { start?: number | null; end?: number | null },
  edge: 'start' | 'end',
): number {
  const offset = node[edge];
  if (offset == null) throw new Error('Missing plugin source offset.');
  return offset;
}

function defaultBinding(statement: ImportDeclaration): string | undefined {
  return statement.specifiers.find(
    (item) => item.type === 'ImportDefaultSpecifier',
  )?.local.name;
}

type AnyNode = { readonly type: string } & Record<string, unknown>;

function isNode(value: unknown): value is AnyNode {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { type?: unknown }).type === 'string'
  );
}

/** The first `registerCallName([...])` in the file, in source order. */
function findRegistrationArray(
  sourceFile: Program,
  definition: PluginSourceDefinition,
): ArrayExpression {
  let found: ArrayExpression | undefined;
  const visit = (node: AnyNode): void => {
    if (found) return;
    if (node.type === 'CallExpression') {
      const callee = node.callee as AnyNode;
      const args = node.arguments as readonly AnyNode[];
      if (
        callee.type === 'Identifier' &&
        callee.name === definition.registerCallName &&
        args.length === 1 &&
        args[0].type === 'ArrayExpression'
      ) {
        found = args[0] as unknown as ArrayExpression;
        return;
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
  visit(sourceFile as unknown as AnyNode);
  if (!found)
    throw new Error(
      `${definition.fileLabel} must call ${definition.registerCallName}() with an array literal.`,
    );
  return found;
}

function elementLocalName(
  element: ArrayExpression['elements'][number],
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

/** The plugins a composition root registers: each member of its registration array traced to its default import. */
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
    if (!localName) continue;
    const specifier = importsByLocalName.get(localName);
    if (!specifier) continue;
    const packageName = packageNameFromSpecifier(specifier, definition);
    if (!packageName) continue;
    entries.push({ localName, packageName });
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
  if (lastPackageImport) return position(lastPackageImport, 'end');
  if (imports.length) return statementFullStart(sourceFile, imports[0]);
  return sourceFile.body[0]?.start ?? 0;
}

function statementFullStart(
  sourceFile: Program,
  statement: ImportDeclaration,
): number {
  const index = sourceFile.body.indexOf(statement);
  return sourceFile.body[index - 1]?.end ?? sourceFile.interpreter?.end ?? 0;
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

/** Adds the plugin's import and registration, unless it is already registered. */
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
  const entryOffset = last
    ? position(last, 'end')
    : array.elements.length
      ? position(array, 'end') - 1
      : position(array, 'start') + 1;
  const expression =
    definition.entryKind === 'call' ? `${localName}()` : localName;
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

/**
 * Removes the plugin's registration and the default import it names, which is what `plugin unregister` writes. Any
 * other import of the plugin stays, including a second default import the array does not use.
 */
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

  if (!element)
    throw new Error(`Missing registration for ${target.localName}.`);
  let previousIndex = index - 1;
  while (previousIndex >= 0 && !array.elements[previousIndex]) previousIndex--;
  const before =
    array.elements[previousIndex]?.end ?? position(array, 'start') + 1;
  // The parser represents holes as null. Count their commas to recover the start of
  // this slot without consuming any earlier elements or holes.
  let slotStart = before;
  const elementStart = position(element, 'start');
  const elementEnd = position(element, 'end');
  const arrayEnd = position(array, 'end');
  for (let slot = Math.max(previousIndex, 0); slot < index; slot++) {
    slotStart = commaEnd(sourceText, slotStart, elementStart);
  }
  let start = slotStart;
  let end = elementEnd;
  if (index === 0 && array.elements.length === 1) {
    end = arrayEnd - 1;
  } else if (index < array.elements.length - 1 || previousIndex !== index - 1) {
    // Keep the commas that belong to other slots, including holes.
    end = commaEnd(sourceText, elementEnd, arrayEnd);
  } else {
    // The last entry follows a value. Take the separator before it and keep any trailing comma.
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
    const importEnd = position(importStatement, 'end');
    const offset = start < importStart ? start - end : 0;
    updated =
      updated.slice(0, importStart + offset) +
      updated.slice(importEnd + offset);
  }

  return { changed: true, sourceText: updated };
}
