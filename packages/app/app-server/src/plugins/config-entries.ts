// Reads and edits how an application registers a plugin's configuration section: the thin `server/config/<name>.ts`
// that `plugin register` copies from the plugin, and its entry in the `defaultAppConfigs({ ... })` map of
// `server/config/index.ts`.
//
// Everything here works on source text alone and imports nothing from this package, so `pnpm plugins:check` can load
// it as it stands. `config-registration.ts` reads the application's files and decides what a command changes.
import { createRequire } from 'node:module';

import type {
  File,
  Identifier,
  ImportDeclaration,
  Node,
  ObjectExpression,
  Program,
  TSPropertySignature,
  TSTypeLiteral,
} from '@babel/types';

/** Where an application combines its configuration sections, relative to its root. */
export const CONFIG_ROOT_FILE = 'server/config/index.ts';

const CONFIG_MAP_CALL = 'defaultAppConfigs';
const NAMESPACE = /^[a-z][A-Za-z0-9]*$/u;
const CONFIG_FILE =
  /^server\/config\/(?!index\.ts$)[a-z0-9]+(?:-[a-z0-9]+)*\.ts$/u;

/** What a plugin declares in `nocobase.appConfig` about the configuration section it reads. */
export interface PluginAppConfig {
  /** The section's name in `config.yml`, also the key and the local name in `server/config/index.ts`. */
  readonly namespace: string;
  /** The file `plugin register` creates in the application, directly under `server/config/`. */
  readonly configFile: string;
  /** The plugin whose registration of the same section this one takes over, such as a Community plugin it extends. */
  readonly replaces?: string;
}

/** The declaration in a plugin's manifest, absent when it has none. Throws when it is malformed. */
export function readPluginAppConfig(
  manifest: unknown,
): PluginAppConfig | undefined {
  const declared = record(record(manifest)?.nocobase)?.appConfig;
  if (declared === undefined) return undefined;
  const { namespace, configFile, replaces } = record(declared) ?? {};
  if (typeof namespace !== 'string' || !NAMESPACE.test(namespace))
    throw new Error(
      'nocobase.appConfig.namespace must be a camelCase section name.',
    );
  if (typeof configFile !== 'string' || !CONFIG_FILE.test(configFile))
    throw new Error(
      'nocobase.appConfig.configFile must be a kebab-case .ts file directly under server/config/, other than index.ts.',
    );
  if (replaces !== undefined && (typeof replaces !== 'string' || !replaces))
    throw new Error('nocobase.appConfig.replaces must be a package name.');
  return {
    namespace,
    configFile,
    ...(replaces === undefined ? {} : { replaces }),
  };
}

/** The file in the plugin package `plugin register` copies, by convention at the same path under `templates/`. */
export function configTemplateFile({ configFile }: PluginAppConfig): string {
  return `templates/${configFile}`;
}

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

// Loaded on first use, so importing `@nocobase/app-server/plugins` from a composition root does not load the parser.
let parser: typeof import('@babel/parser') | undefined;

function parse(sourceText: string, tokens = false): File {
  parser ??= createRequire(import.meta.url)(
    '@babel/parser',
  ) as typeof import('@babel/parser');
  return parser.parse(sourceText, {
    sourceType: 'module',
    plugins: ['typescript'],
    tokens,
  });
}

function tryParse(sourceText: string, tokens = false): File | undefined {
  try {
    return parse(sourceText, tokens);
  } catch {
    return undefined;
  }
}

function start(node: Node): number {
  return offset(node.start);
}

function end(node: Node): number {
  return offset(node.end);
}

function offset(value: number | null | undefined): number {
  if (value == null) throw new Error('Missing configuration source offset.');
  return value;
}

/** Visits `node` and everything below it; `visit` returns false to skip a node's children. */
function walk(
  node: Node,
  visit: (node: Node, parent?: Node) => boolean | void,
  parent?: Node,
): void {
  if (visit(node, parent) === false) return;
  for (const [key, value] of Object.entries(node)) {
    if (key === 'loc' || key.endsWith('Comments')) continue;
    for (const child of Array.isArray(value) ? value : [value])
      if (typeof (child as Node | null)?.type === 'string')
        walk(child as Node, visit, node);
  }
}

interface ConfigRoot {
  readonly program: Program;
  readonly map: ObjectExpression;
  /** The section types spelled out in the map's annotation, when it has one. */
  readonly types?: TSTypeLiteral;
}

/**
 * The file's one `defaultAppConfigs({ ... })` call, or undefined when the file has no such call this module can edit:
 * none or several, an argument that is not an object literal, or a spread or computed key that could hide a section.
 */
function configRoot(sourceText: string): ConfigRoot | undefined {
  const program = tryParse(sourceText)?.program;
  if (!program) return undefined;
  const names = new Set<string>();
  for (const statement of program.body)
    if (statement.type === 'ImportDeclaration')
      for (const item of statement.specifiers)
        if (
          item.type === 'ImportSpecifier' &&
          nameOf(item.imported) === CONFIG_MAP_CALL
        )
          names.add(item.local.name);
  const found: ConfigRoot[] = [];
  let calls = 0;
  walk(program, (node, parent) => {
    if (
      node.type !== 'CallExpression' ||
      node.callee.type !== 'Identifier' ||
      !names.has(node.callee.name)
    )
      return;
    calls += 1;
    const [map] = node.arguments;
    if (
      map?.type !== 'ObjectExpression' ||
      map.properties.some((property) => keyOf(property) === undefined)
    )
      return;
    const types =
      parent?.type === 'VariableDeclarator' ? sectionTypes(parent) : undefined;
    found.push({ program, map, ...(types ? { types } : {}) });
  });
  return calls === 1 ? found[0] : undefined;
}

/** `{ ... }` in `const configs: AppConfigFactory<{ ... }> = defaultAppConfigs(...)`. */
function sectionTypes(
  declarator: Extract<Node, { type: 'VariableDeclarator' }>,
): TSTypeLiteral | undefined {
  const annotation =
    declarator.id.type === 'Identifier'
      ? declarator.id.typeAnnotation
      : undefined;
  if (annotation?.type !== 'TSTypeAnnotation') return undefined;
  const type = annotation.typeAnnotation;
  const argument =
    type.type === 'TSTypeReference'
      ? type.typeParameters?.params[0]
      : undefined;
  return argument?.type === 'TSTypeLiteral' ? argument : undefined;
}

function nameOf(node: Node): string | undefined {
  if (node.type === 'Identifier') return node.name;
  return node.type === 'StringLiteral' ? node.value : undefined;
}

function keyOf(node: Node): string | undefined {
  return (node.type === 'ObjectProperty' ||
    node.type === 'ObjectMethod' ||
    node.type === 'TSPropertySignature') &&
    !node.computed
    ? nameOf(node.key)
    : undefined;
}

/** The sections a file registers, or undefined when it has no `defaultAppConfigs({ ... })` this module can read. */
export function listConfigSections(sourceText: string): string[] | undefined {
  if (!sourceText.includes(CONFIG_MAP_CALL)) return undefined;
  const root = configRoot(sourceText);
  return root && sectionsOf(root.map);
}

function sectionsOf(map: ObjectExpression): string[] {
  return map.properties.flatMap((property) => keyOf(property) ?? []);
}

/** The module specifier of the default import a section is bound to, when it is bound to one. */
export function configSectionImport(
  sourceText: string,
  section: string,
): string | undefined {
  const root = configRoot(sourceText);
  const property = root?.map.properties.find(
    (candidate) => keyOf(candidate) === section,
  );
  if (
    !root ||
    property?.type !== 'ObjectProperty' ||
    property.value.type !== 'Identifier'
  )
    return undefined;
  const local = property.value.name;
  return defaultImports(root.program).find((item) => item.local === local)
    ?.statement.source.value;
}

interface DefaultImport {
  readonly local: string;
  readonly statement: ImportDeclaration;
}

function defaultImports(program: Program): DefaultImport[] {
  return program.body.flatMap((statement) => {
    if (
      statement.type !== 'ImportDeclaration' ||
      statement.importKind === 'type'
    )
      return [];
    const item = statement.specifiers.find(
      ({ type }) => type === 'ImportDefaultSpecifier',
    );
    return item ? [{ local: item.local.name, statement }] : [];
  });
}

/** The relative modules a file imports as nothing but a default import, which is how a section file is wired. */
export function listDefaultImports(sourceText: string): string[] {
  const program = tryParse(sourceText)?.program;
  if (!program) return [];
  return defaultImports(program)
    .filter(
      ({ statement }) =>
        statement.specifiers.length === 1 &&
        statement.source.value.startsWith('.'),
    )
    .map(({ statement }) => statement.source.value);
}

/** Every name a file declares or imports at its top level. */
function topLevelNames(program: Program): Set<string> {
  const names = new Set<string>();
  const addPattern = (pattern: Node): void =>
    walk(pattern, (node, parent) => {
      if (node.type === 'TSTypeAnnotation') return false;
      if (
        node.type === 'Identifier' &&
        !(
          parent?.type === 'ObjectProperty' &&
          parent.key === node &&
          !parent.shorthand
        )
      )
        names.add(node.name);
      return undefined;
    });
  for (const outer of program.body) {
    if (outer.type === 'ImportDeclaration')
      for (const item of outer.specifiers) names.add(item.local.name);
    const statement =
      (outer.type === 'ExportNamedDeclaration' ||
        outer.type === 'ExportDefaultDeclaration') &&
      outer.declaration
        ? outer.declaration
        : outer;
    if (statement.type === 'VariableDeclaration')
      for (const { id } of statement.declarations) addPattern(id);
    else if ('id' in statement && statement.id?.type === 'Identifier')
      names.add(statement.id.name);
  }
  return names;
}

/** A replacement of `[from, to)` in the source. */
type Splice = readonly [from: number, to: number, text: string];

function splice(sourceText: string, edits: readonly Splice[]): string {
  let text = sourceText;
  for (const [from, to, replacement] of [...edits].sort((a, b) => b[0] - a[0]))
    text = text.slice(0, from) + replacement + text.slice(to);
  return text;
}

/** Where a comma or semicolon stands between two offsets, skipping comments, or -1. */
function separatorAfter(
  sourceText: string,
  from: number,
  to: number,
  separators: string,
): number {
  const pattern = /\/\*[\s\S]*?\*\/|\/\/[^\r\n]*|[,;]/gu;
  pattern.lastIndex = from;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(sourceText)) && match.index < to)
    if (separators.includes(match[0])) return match.index;
  return -1;
}

/** Appends an entry to a `{ ... }` list, after any comment that follows its last member. */
function appendMember(
  sourceText: string,
  list: ObjectExpression | TSTypeLiteral,
  entry: string,
  separator: ',' | ';',
): Splice[] {
  const members =
    list.type === 'ObjectExpression' ? list.properties : list.members;
  const close = end(list) - 1;
  const at = sourceText.slice(0, close).trimEnd().length;
  const last = members.at(-1);
  const edits: Splice[] = [[at, at, `\n  ${entry}${separator}`]];
  // The parser counts a type member's own separator as part of it, but not a property's.
  if (
    last &&
    !/[,;]$/u.test(sourceText.slice(start(last), end(last))) &&
    separatorAfter(sourceText, end(last), close, ',;') < 0
  )
    edits.push(
      end(last) === at
        ? [at, at, separator]
        : [end(last), end(last), separator],
    );
  // Two insertions at one offset are written in reverse, so the separator has to come first in the text.
  if (edits.length === 2 && edits[0][0] === edits[1][0])
    return [[at, at, `${separator}\n  ${entry}${separator}`]];
  return edits;
}

/**
 * The splice that drops a member of a `{ ... }` list together with its separator. A member alone on its line goes with
 * the line. When something follows on that line, only the member goes: the line break before it may be what ends a
 * comment, and a comment after it stays on a line of its own instead of moving to the entry before.
 */
function dropMember(
  sourceText: string,
  list: ObjectExpression | TSTypeLiteral,
  member: Node,
): Splice {
  const members: readonly Node[] =
    list.type === 'ObjectExpression' ? list.properties : list.members;
  const next = members[members.indexOf(member) + 1];
  const comma = separatorAfter(
    sourceText,
    end(member),
    next ? start(next) : end(list) - 1,
    ',',
  );
  const to = comma < 0 ? end(member) : comma + 1;
  const rest = /^[^\S\r\n]*/u.exec(sourceText.slice(to))?.[0].length ?? 0;
  // A comment may stand between a member and its comma.
  const comment = comma < 0 ? '' : sourceText.slice(end(member), comma).trim();
  if (comment) return [start(member), to + rest, `${comment}\n`];
  return /^(?:\r?\n|$)/u.test(sourceText.slice(to + rest))
    ? [sourceText.slice(0, start(member)).trimEnd().length, to, '']
    : [start(member), to + rest, ''];
}

/**
 * The edited source, or undefined unless it parses and registers exactly the sections it should. The splices are
 * located with the parser but written as text, so this is what keeps an unforeseen layout from losing a section.
 */
function verified(
  sourceText: string,
  sections: readonly string[],
): ConfigSourceEdit | undefined {
  const actual = listConfigSections(sourceText);
  return actual?.length === sections.length &&
    actual.every((section, index) => section === sections[index])
    ? { changed: true, sourceText }
    : undefined;
}

export interface ConfigSourceEdit {
  readonly changed: boolean;
  readonly sourceText: string;
}

/**
 * Registers `section` in a configuration root from the default export of `specifier`. Returns undefined when the file
 * is not in a form this module can edit, and throws when the section's name is already bound to something else.
 */
export function addConfigSection(
  sourceText: string,
  section: string,
  specifier: string,
): ConfigSourceEdit | undefined {
  const root = configRoot(sourceText);
  if (!root) return undefined;
  const { program, map, types } = root;
  if (map.properties.some((property) => keyOf(property) === section))
    return { changed: false, sourceText };

  const edits: Splice[] = [];
  const imported = defaultImports(program).some(
    ({ local, statement }) =>
      local === section && statement.source.value === specifier,
  );
  if (!imported) {
    if (topLevelNames(program).has(section))
      throw new Error(
        `${CONFIG_ROOT_FILE} already binds "${section}" to something else; register the "${section}" configuration section by hand.`,
      );
    const last = program.body
      .filter((statement) => statement.type === 'ImportDeclaration')
      .at(-1);
    // `configRoot` found the imported `defaultAppConfigs`, so there is always an import to follow.
    if (!last) return undefined;
    // A comment closing the import's line stays with that import.
    const rest =
      /^[^\S\r\n]*(?:\/\/[^\r\n]*|\/\*[^\r\n]*?\*\/[^\S\r\n]*(?=\r?\n|$))/u.exec(
        sourceText.slice(end(last)),
      );
    const at = end(last) + (rest?.[0].length ?? 0);
    edits.push([at, at, `\nimport ${section} from '${specifier}';`]);
  }
  edits.push(...appendMember(sourceText, map, section, ','));
  if (types && !types.members.some((member) => keyOf(member) === section))
    edits.push(
      ...appendMember(
        sourceText,
        types,
        `${section}: ReturnType<typeof ${section}>`,
        ';',
      ),
    );
  return verified(splice(sourceText, edits), [...sectionsOf(map), section]);
}

/**
 * Removes the section registered from the default import of `specifier`: its import, its entry and the entry's type.
 * Returns undefined when the file uses that import in any other way, so the edit would take more than a registration.
 */
export function removeConfigSection(
  sourceText: string,
  specifier: string,
): ConfigSourceEdit | undefined {
  const root = configRoot(sourceText);
  if (!root) return undefined;
  const { program, map, types } = root;
  const imports = program.body.filter(
    (statement): statement is ImportDeclaration =>
      statement.type === 'ImportDeclaration' &&
      statement.source.value === specifier,
  );
  const [statement] = imports;
  const [item] = statement?.specifiers ?? [];
  if (
    imports.length !== 1 ||
    statement.importKind === 'type' ||
    statement.specifiers.length !== 1 ||
    item.type !== 'ImportDefaultSpecifier'
  )
    return undefined;
  const local = item.local.name;
  const property = map.properties.find(
    (candidate) =>
      candidate.type === 'ObjectProperty' &&
      candidate.value.type === 'Identifier' &&
      candidate.value.name === local,
  );
  const section = property && keyOf(property);
  if (!property || section === undefined) return undefined;
  const type = types?.members.find(
    (member): member is TSPropertySignature => keyOf(member) === section,
  );
  if (isReferenced(program, local, [statement, property, type]))
    return undefined;

  const lineStart = sourceText.lastIndexOf('\n', start(statement) - 1) + 1;
  const startsLine = !sourceText.slice(lineStart, start(statement)).trim();
  const rest = sourceText.slice(end(statement));
  const endsLine = /^[^\S\r\n]*(?:\r?\n|$)/u.exec(rest);
  const edits: Splice[] = [
    startsLine && endsLine
      ? [lineStart, end(statement) + endsLine[0].length, '']
      : [start(statement), end(statement), ''],
    dropMember(sourceText, map, property),
    ...(types && type ? [dropMember(sourceText, types, type)] : []),
  ];
  return verified(
    splice(sourceText, edits),
    sectionsOf(map).filter((name) => name !== section),
  );
}

/** Whether `name` is read anywhere outside the given nodes. */
function isReferenced(
  program: Program,
  name: string,
  except: readonly (Node | undefined)[],
): boolean {
  let referenced = false;
  walk(program, (node, parent) => {
    if (except.includes(node)) return false;
    if (node.type === 'Identifier' && node.name === name)
      referenced ||= !isPropertyName(node, parent);
    return undefined;
  });
  return referenced;
}

function isPropertyName(node: Identifier, parent: Node | undefined): boolean {
  switch (parent?.type) {
    case 'MemberExpression':
    case 'OptionalMemberExpression':
      return parent.property === node && !parent.computed;
    case 'ObjectProperty':
      return parent.key === node && !parent.computed && !parent.shorthand;
    case 'ObjectMethod':
    case 'TSPropertySignature':
      return parent.key === node && !parent.computed;
    default:
      return false;
  }
}

/** Whether a module has a default export, which a section file needs to be registered. */
export function hasDefaultExport(sourceText: string): boolean {
  return (tryParse(sourceText)?.program.body ?? []).some(
    (statement) =>
      statement.type === 'ExportDefaultDeclaration' ||
      (statement.type === 'ExportNamedDeclaration' &&
        statement.specifiers.some(
          (item) =>
            item.type === 'ExportSpecifier' &&
            nameOf(item.exported) === 'default',
        )),
  );
}

/**
 * Whether two sources differ in formatting only: whitespace, quotes, semicolons and trailing commas, which an
 * application's Prettier may write its own way. A different comment is a difference, since somebody wrote it.
 */
export function isSameConfigSource(left: string, right: string): boolean {
  const [a, b] = [codeTokens(left), codeTokens(right)];
  return (
    a !== undefined &&
    b !== undefined &&
    a.length === b.length &&
    a.every((token, index) => token === b[index])
  );
}

function codeTokens(sourceText: string): string[] | undefined {
  const file = tryParse(sourceText, true);
  if (!file) return undefined;
  const tokens = (file.tokens ?? []) as readonly {
    readonly type: string | { readonly label: string };
    readonly value?: unknown;
  }[];
  const texts = tokens.flatMap(({ type, value }) => {
    if (typeof type === 'string') {
      const text = String(value)
        .split(/\r?\n/u)
        .map((line) => line.trim())
        .join('\n');
      return [`${type} ${text.trim()}`];
    }
    return type.label === ';' || type.label === 'eof'
      ? []
      : [`${type.label} ${JSON.stringify(value) ?? ''}`];
  });
  return texts.filter(
    (text, index) =>
      !(text.startsWith(', ') && /^[)\]}] /u.test(texts[index + 1] ?? '')),
  );
}

/**
 * Whether a section file does nothing but pass on the factory `packageName` exports: imports, at most one constant and
 * a default export, each being the imported factory or its call without arguments. Such a file holds nothing an
 * application wrote. A comment might, so it is only accepted with `allowComments`, for checking a plugin's template.
 */
export function isForwardingConfigFile(
  sourceText: string,
  packageName: string,
  { allowComments = false }: { readonly allowComments?: boolean } = {},
): boolean {
  const file = tryParse(sourceText);
  if (!file || (file.comments?.length && !allowComments)) return false;
  const { body, directives } = file.program;
  if (directives.length) return false;
  const factories = new Set<string>();
  let constant: string | undefined;
  let exported = false;
  const forwards = (node: Node | null | undefined): boolean =>
    node?.type === 'Identifier'
      ? factories.has(node.name) || node.name === constant
      : node?.type === 'CallExpression' &&
        node.arguments.length === 0 &&
        node.callee.type === 'Identifier' &&
        factories.has(node.callee.name);
  for (const statement of body) {
    if (statement.type === 'ImportDeclaration') {
      const own =
        statement.source.value === packageName ||
        statement.source.value.startsWith(`${packageName}/`);
      for (const item of statement.specifiers) {
        const typeOnly =
          statement.importKind === 'type' ||
          (item.type === 'ImportSpecifier' && item.importKind === 'type');
        if (typeOnly) continue;
        if (!own || item.type === 'ImportNamespaceSpecifier') return false;
        factories.add(item.local.name);
      }
      // `import 'module'` runs code of its own.
      if (statement.specifiers.length === 0) return false;
    } else if (
      statement.type === 'VariableDeclaration' &&
      statement.kind === 'const' &&
      constant === undefined &&
      statement.declarations.length === 1 &&
      statement.declarations[0].id.type === 'Identifier' &&
      forwards(statement.declarations[0].init)
    )
      constant = statement.declarations[0].id.name;
    else if (
      statement.type === 'ExportDefaultDeclaration' &&
      !exported &&
      forwards(statement.declaration)
    )
      exported = true;
    else return false;
  }
  return exported;
}
