import {
  NEW_ROW_ID,
  hasBusinessRows,
  newRowColumns,
  type DocumentField,
} from '../../shared/definition/field-model.js';
/**
 * Compiles and type-checks the server-side code of an approval package, such as `hooks/*.ts` and the `lib/*.ts` it
 * imports (`docs/approval/discussing/hooks.md` section 11.1). esbuild bundles an entry with the one library it may
 * import into a script that defines a global, for the QuickJS sandbox; any other import is refused. Type checking is
 * separate, because esbuild does not check types: the TypeScript 6 compiler API checks the files against the library's
 * types and `approval-env.d.ts`, generated from model.json and flow.json.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, posix } from 'node:path';

import type {
  ApprovalModel,
  ModelField,
} from '../../shared/definition/model.js';

import type * as esbuild from 'esbuild';
import type ts from 'typescript6';
import { requireCompiler } from './typescript.js';

/** The generated declarations the code imports its types from. */
export const ENV_FILE = 'approval-env.d.ts';

/** What the compiler is given: the package's files and what of them it may import. */
export interface CodeSource {
  /** The package's files, by path relative to its directory. */
  readonly files: ReadonlyMap<string, string>;
  /** The file compiled, such as `hooks/*.ts`. */
  readonly entry: string;
  /** The package the code may import by name, such as `@nocobase/app-plugin-approvals/hooks`. */
  readonly library: string;
  /** The files besides the entry it may import by a relative path, such as `lib/*.ts`. */
  readonly imports: (path: string) => boolean;
  /** Those files as a message names them: `lib/*.ts`. */
  readonly importsLabel: string;
}

export interface CodeDiagnostic {
  /** The package file, when the problem is in one. */
  readonly file?: string;
  readonly message: string;
  /** 1-based. */
  readonly line?: number;
  /** 1-based. */
  readonly column?: number;
}

export class CodeCompileError extends Error {
  public constructor(public readonly diagnostics: readonly CodeDiagnostic[]) {
    super(diagnostics.map((d) => d.message).join('\n'));
  }
}

interface HooksExport {
  readonly import: string;
}

/** Resolve the plugin's own export from the workspace or packed manifest. */
function libraryFiles(name: string): { source: string; types: string } {
  const index = name.lastIndexOf('/');
  const manifest = createRequire(import.meta.url).resolve(
    `${name.slice(0, index)}/package.json`,
  );
  const exports = (
    JSON.parse(readFileSync(manifest, 'utf8')) as {
      exports: Record<string, HooksExport>;
    }
  ).exports;
  const entry = exports[`.${name.slice(index)}`];
  if (!entry) throw new Error(`Missing approval hooks export "${name}"`);
  return {
    source: join(dirname(manifest), entry.import),
    // Deployment pruning removes dist/shared/hooks.d.ts. The plugin ships the same self-contained
    // source the workspace uses, so the compiler can read it in both layouts.
    types: join(dirname(manifest), 'shared/hooks.ts'),
  };
}

/** The package directory as the compilers see it. */
const ROOT = '/approval';
const ENTRY = '#entry';

/** The package file a relative import of `importer` names, with or without its `.ts`; undefined outside the package. */
export function packagePath(
  specifier: string,
  importer: string,
  files: ReadonlyMap<string, string>,
): string | undefined {
  if (!specifier.startsWith('./') && !specifier.startsWith('../'))
    return undefined;
  const joined = posix.normalize(
    posix.join(posix.dirname(importer), specifier),
  );
  if (joined.startsWith('../') || posix.isAbsolute(joined)) return undefined;
  for (const candidate of [joined, `${joined}.ts`])
    if (files.has(candidate)) return candidate;
  return undefined;
}

const fileOf = (location: string | undefined): string | undefined => {
  if (!location) return undefined;
  const path = location.replace(/^approval:/, '');
  return path.startsWith(`${ROOT}/`) ? path.slice(ROOT.length + 1) : undefined;
};

/**
 * Bundles `source.entry` into a script defining `globalThis[globalName]` with what `main` exports. `main` is a module
 * that imports the entry as `#entry`; a `CodeCompileError` lists what esbuild refused.
 */
export async function compileCode(
  source: CodeSource,
  main: string,
  globalName: string,
): Promise<string> {
  // Loaded on first use so that importing the server entry, for example from a jsdom test, never starts esbuild.
  const { visitSource } = await import('./syntax.js');
  const { build: bundle } = await import('esbuild');
  const { source: libraryPath } = libraryFiles(source.library);
  const allowed = (path: string) =>
    path === source.entry || source.imports(path);
  const plugin: esbuild.Plugin = {
    name: 'approval-code-imports',
    setup(build) {
      build.onResolve({ filter: /.*/ }, (args) => {
        if (args.path === source.library) return { path: libraryPath };
        if (args.path === ENTRY)
          return { path: `${ROOT}/${source.entry}`, namespace: 'approval' };
        if (args.namespace === 'approval') {
          const importer = fileOf(args.importer) ?? source.entry;
          const path = packagePath(args.path, importer, source.files);
          if (path && allowed(path))
            return { path: `${ROOT}/${path}`, namespace: 'approval' };
          // A type-only import of the generated env file is dropped before it is resolved.
          return {
            errors: [
              {
                text: `${importer} may only import ${source.library} and ${source.importsLabel}, not "${args.path}"`,
              },
            ],
          };
        }
        return { errors: [{ text: `"${args.path}" cannot be imported` }] };
      });
      build.onLoad({ filter: /.*/, namespace: 'approval' }, (args) => {
        const file = fileOf(args.path) ?? source.entry;
        const contents = source.files.get(file) ?? '';
        const errors: esbuild.PartialMessage[] = [];
        visitSource(contents, (node) => {
          let specifier: import('@babel/types').Node | null | undefined;
          let typeOnly = false;
          switch (node.type) {
            case 'ImportDeclaration':
              specifier = node.source;
              typeOnly =
                node.importKind === 'type' ||
                (node.specifiers.length > 0 &&
                  node.specifiers.every(
                    (item) =>
                      item.type === 'ImportSpecifier' &&
                      item.importKind === 'type',
                  ));
              break;
            case 'ExportNamedDeclaration':
            case 'ExportAllDeclaration':
              specifier = node.source;
              typeOnly = node.exportKind === 'type';
              break;
            case 'TSImportType':
              specifier = node.argument;
              typeOnly = true;
              break;
            case 'TSExternalModuleReference':
              specifier = node.expression;
              break;
            case 'ImportExpression':
              specifier = node.source;
              break;
          }
          if (specifier) {
            const name =
              specifier.type === 'StringLiteral' ? specifier.value : '';
            const path = packagePath(name, file, source.files);
            if (
              name !== source.library &&
              !(path && source.imports(path)) &&
              !(
                typeOnly &&
                [ENV_FILE, 'approval-env'].includes(
                  posix.join(posix.dirname(file), name),
                ) &&
                name.startsWith('.')
              )
            ) {
              const { line, column } = specifier.loc!.start;
              errors.push({
                text: `${file} may only import ${source.library}, the types from ./approval-env and ${source.importsLabel}`,
                location: {
                  file: args.path,
                  namespace: 'approval',
                  line,
                  column,
                },
              });
            }
          }
        });
        return {
          contents,
          loader: 'ts',
          resolveDir: posix.dirname(args.path),
          errors,
        };
      });
    },
  };
  try {
    const result = await bundle({
      stdin: { contents: main, resolveDir: ROOT, loader: 'js' },
      bundle: true,
      write: false,
      target: 'es2022',
      format: 'iife',
      globalName,
      minify: true,
      plugins: [plugin],
      logLevel: 'silent',
    });
    return result.outputFiles?.[0]?.text ?? '';
  } catch (error) {
    const failure = error as Partial<esbuild.BuildFailure>;
    if (!Array.isArray(failure.errors)) throw error;
    throw new CodeCompileError(
      failure.errors.map((message) => {
        const file = fileOf(message.location?.file);
        return {
          message: message.text,
          ...(file && message.location
            ? {
                file,
                line: message.location.line,
                column: message.location.column + 1,
              }
            : {}),
        };
      }),
    );
  }
}

/** Types from the document schema (D21), including nullable fields and typed subtable rows. */
function fieldType(field: ModelField): string {
  if (
    field.enum?.length &&
    field.enum.every(
      (value) =>
        value === null ||
        ['string', 'number', 'boolean'].includes(typeof value),
    )
  )
    return field.enum.map((value) => JSON.stringify(value)).join(' | ');
  const types =
    typeof field.type === 'string' ? [field.type] : (field.type ?? []);
  const hookTypes =
    field.source?.type === 'decimal'
      ? types.filter((type) => type !== 'string')
      : types;
  return (
    [
      ...new Set(
        hookTypes.map((type) => {
          switch (type) {
            case 'integer':
              return 'number';
            case 'array':
              return `ReadonlyArray<${field.items ? rowType(field.items, field.source) : 'unknown'}>`;
            case 'object':
              return `{ ${members(field).join(' ')} }`;
            default:
              return type;
          }
        }),
      ),
    ].join(' | ') || 'unknown'
  );
}

function rowType(item: ModelField, field: DocumentField | undefined): string {
  if (!field || !hasBusinessRows(field) || !item.properties)
    return fieldType(item);
  const {
    [field.targetKey!]: key,
    [NEW_ROW_ID]: rowId,
    ...rest
  } = item.properties;
  const snapshotNames = new Set((field.snapshot ?? []).map(({ name }) => name));
  const selected = {
    properties: { ...rest, [field.targetKey!]: key },
    required: [...(item.required ?? []), ...snapshotNames, field.targetKey!],
  };
  const newColumns = newRowColumns(field);
  const added = {
    properties: Object.fromEntries([
      ...Object.entries(rest).filter(
        ([name]) =>
          !snapshotNames.has(name) ||
          newColumns.some((column) => column.name === name),
      ),
      [NEW_ROW_ID, rowId],
    ]),
    required: [
      ...(item.required ?? []),
      NEW_ROW_ID,
      ...newColumns
        .filter(({ nullable }) => nullable === false)
        .map(({ name }) => name),
    ],
  };
  return `{ ${members(selected).join(' ')} readonly "${NEW_ROW_ID}"?: never; } | { ${members(added).join(' ')} readonly "${field.targetKey}"?: never; }`;
}

function members(field: ModelField): string[] {
  const required = new Set(field.required);
  const properties = Object.entries(field.properties ?? {}).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  const members = properties.map(
    ([name, schema]) =>
      `readonly ${JSON.stringify(name)}${required.has(name) ? '' : '?'}: ${fieldType(schema)};`,
  );
  if (field.additionalProperties === true || field.properties === undefined)
    members.push('readonly [field: string]: unknown;');
  return members;
}

export interface ApprovalEnvInput {
  readonly functions?: readonly import('./functions.js').ApprovalFunctionView[];
  readonly model: ApprovalModel | undefined;
  /** The keys of flow.json's approve, handle and cc nodes. */
  readonly nodeKeys: readonly string[];
  /** The types of flow.json's plugin nodes with hooks, each with the outcomes `afterLeave` reports. */
  readonly pluginTypes?: ReadonlyMap<string, readonly string[]>;
}

/** `approval-env.d.ts` derives `Values` from model.json and `NodeKey` from flow.json. */
export function approvalEnv(input: ApprovalEnvInput): string {
  const values = `export interface Values {\n${
    input.model
      ? members(input.model)
          .map((member) => `  ${member}\n`)
          .join('')
      : ''
  }}\n`;
  const keys = [...new Set(input.nodeKeys)].sort();
  const nodeKey = keys.length
    ? keys.map((key) => JSON.stringify(key)).join(' | ')
    : 'never';
  const functions =
    input.functions
      ?.map((fn) => {
        const type = (schema: Readonly<Record<string, unknown>>) =>
          fieldType(schema);
        return `    readonly ${JSON.stringify(fn.name)}: { args: ${type(fn.args)}; result: ${type(fn.result)} };
`;
      })
      .join('') ?? '';
  const signatures = functions
    ? `declare module "@nocobase/app-plugin-approvals/hooks" {
  interface ApprovalFunctionTypes {
${functions}  }
}
`
    : '';
  const plugins = [...(input.pluginTypes ?? [])]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([type, outcomes]) =>
        `    readonly ${JSON.stringify(type)}: ${outcomes.map((outcome) => JSON.stringify(outcome)).join(' | ')};\n`,
    )
    .join('');
  const pluginTypes = plugins
    ? `declare module "@nocobase/app-plugin-approvals/hooks" {
  interface HookNodeTypes {
${plugins}  }
}
`
    : '';
  return `// Generated from model.json and flow.json; do not edit.
${values}export type NodeKey = ${nodeKey};
${signatures}${pluginTypes}`;
}

// The default library files parse once per process.
const parsed = new Map<string, ts.SourceFile>();

/** Type-checks the entry and what it imports against `env` (`approval-env.d.ts`); none when it passes. */
export async function typecheckCode(
  source: CodeSource,
  env: string,
): Promise<CodeDiagnostic[]> {
  const ts = requireCompiler();
  const OPTIONS: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.es2022.d.ts'],
    types: [],
    skipLibCheck: true,
    allowImportingTsExtensions: true,
  };
  const { types } = libraryFiles(source.library);
  const files = new Map<string, string>([[`${ROOT}/${ENV_FILE}`, env]]);
  for (const [path, content] of source.files)
    if (path === source.entry || source.imports(path))
      files.set(`${ROOT}/${path}`, content);
  const entry = `${ROOT}/${source.entry}`;
  const host = ts.createCompilerHost(OPTIONS);
  const standardLib = dirname(host.getDefaultLibFileName(OPTIONS));
  // The compiler can resolve declarations as well as imports. Its filesystem
  // is limited to the hook API and TypeScript's standard library.
  const isHostFile = (file: string): boolean =>
    file === types ||
    (dirname(file) === standardLib &&
      /^lib(?:\.[a-z0-9.-]+)?\.d\.ts$/i.test(posix.basename(file)));
  const read = (file: string): string | undefined =>
    files.get(file) ??
    (isHostFile(file) && existsSync(file)
      ? readFileSync(file, 'utf8')
      : undefined);
  host.fileExists = (file) =>
    files.has(file) || (isHostFile(file) && existsSync(file));
  host.directoryExists = (directory) =>
    directory === ROOT ||
    directory.startsWith(`${ROOT}/`) ||
    directory === standardLib;
  host.readFile = read;
  host.getSourceFile = (file, language) => {
    const own = files.get(file);
    if (own !== undefined)
      return ts.createSourceFile(file, own, language, true);
    const cached = parsed.get(file);
    if (cached) return cached;
    const text = read(file);
    if (text === undefined) return undefined;
    const sourceFile = ts.createSourceFile(file, text, language, true);
    if (file !== types) parsed.set(file, sourceFile);
    return sourceFile;
  };
  host.resolveModuleNameLiterals = (literals, containingFile) =>
    literals.map((literal) => {
      const name = literal.text;
      if (name === source.library)
        return {
          resolvedModule: {
            resolvedFileName: types,
            extension: ts.Extension.Ts,
            isExternalLibraryImport: false,
          },
        };
      return ts.resolveModuleName(name, containingFile, OPTIONS, host);
    });
  const program = ts.createProgram(
    [entry, `${ROOT}/${ENV_FILE}`],
    OPTIONS,
    host,
  );
  const own = (name: string | undefined) =>
    name !== undefined &&
    name.startsWith(`${ROOT}/`) &&
    name !== `${ROOT}/${ENV_FILE}`;
  const order = (name: string) => (name === entry ? '' : name);
  return program
    .getSourceFiles()
    .filter((file) => own(file.fileName))
    .sort((a, b) =>
      order(a.fileName) < order(b.fileName)
        ? -1
        : order(a.fileName) > order(b.fileName)
          ? 1
          : 0,
    )
    .flatMap((file) => ts.getPreEmitDiagnostics(program, file))
    .filter((diagnostic) => own(diagnostic.file?.fileName))
    .map((diagnostic) => {
      const message = ts.flattenDiagnosticMessageText(
        diagnostic.messageText,
        '\n',
      );
      const file = diagnostic.file!;
      const path = file.fileName.slice(ROOT.length + 1);
      if (diagnostic.start !== undefined) {
        const { line, character } = file.getLineAndCharacterOfPosition(
          diagnostic.start,
        );
        return { file: path, message, line: line + 1, column: character + 1 };
      }
      return { file: path, message };
    });
}
