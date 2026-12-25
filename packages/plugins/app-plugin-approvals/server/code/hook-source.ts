import { mergeAccess, operations } from './hook-access.js';
import { posix } from 'node:path';
import type TS from 'typescript6';
import { requireCompiler } from './typescript.js';

import {
  dataOperations,
  MAIN_CONNECTION,
  type HookAccess,
} from '../../shared/definition/access.js';
import type { HookEffects } from '../../shared/hook-manifest.js';

const ts = requireCompiler();

export const property = (
  name: TS.PropertyName | undefined,
): string | undefined =>
  name && (ts.isIdentifier(name) || ts.isStringLiteralLike(name))
    ? name.text
    : undefined;
export const initializer = (
  node: TS.ObjectLiteralElementLike,
): TS.Expression | undefined =>
  ts.isPropertyAssignment(node) ? node.initializer : undefined;

export function object(
  node: TS.Node | undefined,
): TS.ObjectLiteralExpression | undefined {
  if (!node) return undefined;
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isAsExpression(node)
  )
    return object(node.expression);
  if (ts.isCallExpression(node)) return object(node.arguments[0]);
  return ts.isObjectLiteralExpression(node) ? node : undefined;
}

type Body =
  | TS.MethodDeclaration
  | TS.ArrowFunction
  | TS.FunctionExpression
  | TS.FunctionDeclaration;

function forEachReturn(fn: Body, visit: (result: TS.Expression) => void) {
  function walk(node: TS.Node) {
    if (ts.isFunctionLike(node)) return;
    if (ts.isReturnStatement(node)) {
      if (node.expression) visit(node.expression);
    } else ts.forEachChild(node, walk);
  }
  if (!fn.body) return;
  if (ts.isBlock(fn.body)) walk(fn.body);
  else visit(fn.body);
}

export interface HookPosition {
  file: string;
  line: number;
  column: number;
}
function position(node: TS.Node): HookPosition {
  const file = node.getSourceFile();
  const { line, character } = file.getLineAndCharacterOfPosition(
    node.getStart(file),
  );
  return { file: file.fileName, line: line + 1, column: character + 1 };
}
interface HookReference {
  enqueue?: boolean;
  kind: 'reads' | 'writes' | 'functions' | 'setFields' | 'messages';
  value: string;
  node: HookPosition;
}
export interface HookWriteBackCall {
  readonly node: HookPosition;
  readonly field: string | null | undefined;
  readonly options: Record<string, unknown> | undefined;
}

function methodCall(call: TS.Node | undefined, names: readonly string[]) {
  if (
    !call ||
    !ts.isCallExpression(call) ||
    !ts.isPropertyAccessExpression(call.expression)
  )
    return;
  const name = call.expression.name.text;
  if (names.includes(name))
    return { call, name, owner: call.expression.expression };
}

export interface HookSource {
  readonly calls: { access: HookAccess; node: HookPosition }[];

  readonly writeBacks: HookWriteBackCall[];
  readonly references: HookReference[];
  readonly file: string;
  readonly line: number;
  readonly effects: HookEffects;
}

export function hookSources(
  files: ReadonlyMap<string, string>,
  entryPath: string,
  eventFiles: ReadonlyMap<string, string>,
): Map<string, HookSource> {
  // Bind identifiers in their lexical scopes, including imports and local result variables.
  const options: TS.CompilerOptions = { noLib: true, types: [] };
  const host = ts.createCompilerHost(options);
  host.getCurrentDirectory = () => '/';
  host.getSourceFile = (path) => {
    const text = files.get(path);
    return text === undefined
      ? undefined
      : ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  };
  host.resolveModuleNameLiterals = (names, importer) =>
    names.map(({ text }) => {
      const path = posix.join(
        posix.dirname(posix.relative('/', importer)),
        text,
      );
      const resolvedFileName = files.has(path) ? path : path + '.ts';
      return {
        resolvedModule:
          text.startsWith('.') && files.has(resolvedFileName)
            ? { resolvedFileName, extension: ts.Extension.Ts }
            : undefined,
      };
    });
  const program = ts.createProgram([entryPath], options, host);
  const checker = program.getTypeChecker();
  // Follow repository and connection aliases passed to helpers in lib/*.ts.
  const argumentsByParameter = new Map<TS.ParameterDeclaration, TS.Node>();
  function binding(id: TS.Identifier): TS.Node | undefined {
    let symbol = ts.isShorthandPropertyAssignment(id.parent)
      ? checker.getShorthandAssignmentValueSymbol(id.parent)
      : checker.getSymbolAtLocation(id);
    if (symbol && symbol.flags & ts.SymbolFlags.Alias)
      symbol = checker.getAliasedSymbol(symbol);
    const declaration = symbol?.valueDeclaration;
    if (declaration && ts.isParameter(declaration))
      return argumentsByParameter.get(declaration) ?? declaration;
    return declaration && ts.isVariableDeclaration(declaration)
      ? declaration.initializer
      : declaration;
  }
  function resolve(node: TS.Node | undefined): TS.Node | undefined {
    const seen = new Set<TS.Node>();
    while (node && !seen.has(node)) {
      seen.add(node);
      if (ts.isIdentifier(node)) node = binding(node);
      else if (ts.isExportAssignment(node)) node = node.expression;
      else if (
        ts.isParenthesizedExpression(node) ||
        ts.isAwaitExpression(node) ||
        ts.isNonNullExpression(node) ||
        ts.isAsExpression(node) ||
        ts.isSatisfiesExpression(node)
      )
        node = node.expression;
      else return node;
    }
  }

  function body(
    node: TS.Node | undefined,
    seen = new Set<TS.Node>(),
  ): Body | undefined {
    node = resolve(node);
    if (!node || seen.has(node)) return;
    seen.add(node);
    if (
      ts.isMethodDeclaration(node) ||
      ts.isArrowFunction(node) ||
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node)
    )
      return node;
    const run = object(node)?.properties.find(
      (p) => property(p.name) === 'run',
    );
    return (
      run &&
      body(
        initializer(run) ??
          (ts.isShorthandPropertyAssignment(run) ? run.name : run),
        seen,
      )
    );
  }
  function inspect(fn: Body, location: TS.Node): HookSource {
    const references: HookReference[] = [];
    const calls: HookSource['calls'] = [];
    const literal = (expression: TS.Node | undefined) => {
      const value = resolve(expression);
      return value && ts.isStringLiteralLike(value) ? value.text : '*';
    };
    const writeBacks: HookWriteBackCall[] = [];
    const names = (kind: HookReference['kind']) => [
      ...new Set(
        references.filter((ref) => ref.kind === kind).map((ref) => ref.value),
      ),
    ];
    let setsRefKey = false;
    let unknownAccess: TS.Node | undefined;
    const visited = new Set<TS.Node>();
    function scan(
      target: Body,
      ctx: TS.ParameterDeclaration | undefined,
      callSite?: TS.CallExpression,
    ) {
      const site = callSite ?? target;
      if (!target.body || visited.has(site)) return;
      visited.add(site);
      const bound: TS.ParameterDeclaration[] = [];
      if (callSite)
        target.parameters.forEach((param, index) => {
          const actual = resolve(callSite.arguments[index]);
          if (actual && actual !== param && !argumentsByParameter.has(param)) {
            argumentsByParameter.set(param, actual);
            bound.push(param);
          }
        });
      const isContext = (node: TS.Node) => {
        if (!ts.isIdentifier(node)) return false;
        const value = resolve(node);
        return (
          value !== undefined && (value === ctx || value === fn.parameters[0])
        );
      };
      function isContextMember(
        value: TS.Node | undefined,
        member: string,
      ): boolean {
        if (!value) return false;
        if (ts.isPropertyAccessExpression(value))
          return value.name.text === member && isContext(value.expression);
        if (ts.isElementAccessExpression(value))
          return (
            literal(value.argumentExpression) === member &&
            isContext(value.expression)
          );
        if (
          !ts.isBindingElement(value) ||
          !ts.isObjectBindingPattern(value.parent)
        )
          return false;
        const key = property(
          value.propertyName ??
            (ts.isIdentifier(value.name) ? value.name : undefined),
        );
        if (key !== member) return false;
        const source = value.parent.parent;
        if (ts.isParameter(source))
          return source === ctx || source === fn.parameters[0];
        return (
          ts.isVariableDeclaration(source) &&
          !!source.initializer &&
          isContext(source.initializer)
        );
      }

      function handle(node: TS.Node) {
        const value = resolve(node);
        const repository = methodCall(value, ['repository', 'outbox']);
        const receiver = repository ? resolve(repository.owner) : value;
        const remote = methodCall(receiver, ['connection']);
        if (isContextMember(remote ? resolve(remote.owner) : receiver, 'db'))
          return {
            repository: repository?.call,
            remote: remote?.call,
            viaOutbox: repository?.name === 'outbox',
          };
      }

      // Check each use separately: a known operation on an alias does not
      // account for a second use in a computed call or an opaque helper.
      function escapes(node: TS.Node): boolean {
        const parent = node.parent;
        if (ts.isBindingElement(parent)) return false;
        if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name))
          return false;
        // Bound helper arguments are checked inside the helper.
        if (ts.isCallExpression(parent) && visited.has(parent)) return false;
        if (ts.isPropertyAccessExpression(parent)) {
          if (parent.name === node) return false;
          if (
            ts.isCallExpression(parent.parent) &&
            parent.parent.expression === parent &&
            (operations.has(parent.name.text) ||
              ['repository', 'outbox', 'connection'].includes(parent.name.text))
          )
            return false;
        }
        return !!handle(node);
      }

      function documentField(
        expression: TS.Node | undefined,
        seen = new Set<TS.Node>(),
      ): string | null | undefined {
        const value = resolve(expression);
        if (!value || seen.has(value)) return;
        seen.add(value);
        if (value && ts.isPropertyAccessExpression(value)) {
          if (value.name.text === 'values' && isContext(value.expression))
            return null;
          if (documentField(value.expression, seen) === null)
            return value.name.text;
        }
        if (
          value &&
          ts.isBindingElement(value) &&
          ts.isObjectBindingPattern(value.parent)
        ) {
          const key = property(
            value.propertyName ??
              (ts.isIdentifier(value.name) ? value.name : undefined),
          );
          const declaration = value.parent.parent;
          if (
            ts.isVariableDeclaration(declaration) &&
            declaration.initializer
          ) {
            if (key === 'values' && isContext(declaration.initializer))
              return null;
            if (documentField(declaration.initializer, seen) === null)
              return key;
          }
        }
      }

      function writeBackOptions(
        expression: TS.Node | undefined,
      ): Record<string, unknown> | undefined {
        const value = resolve(expression);
        if (!value || !ts.isObjectLiteralExpression(value)) return;
        const entries: [string, unknown][] = [];
        for (const item of value.properties) {
          const name = property(item.name);
          const raw = resolve(
            initializer(item) ??
              (ts.isShorthandPropertyAssignment(item) ? item.name : undefined),
          );
          if (!name) return;
          if (name === 'parent')
            entries.push([name, 0]); // The key itself is supplied by the hook at runtime.
          else if (name === 'columns') {
            if (!raw || !ts.isObjectLiteralExpression(raw)) return;
            const mappings: [string, string | false][] = [];
            for (const item of raw.properties) {
              const field = property(item.name);
              const column = resolve(
                initializer(item) ??
                  (ts.isShorthandPropertyAssignment(item)
                    ? item.name
                    : undefined),
              );
              if (!field || !column) return;
              if (ts.isStringLiteralLike(column))
                mappings.push([field, column.text]);
              else if (column.kind === ts.SyntaxKind.FalseKeyword)
                mappings.push([field, false]);
              else return;
            }
            entries.push([name, Object.fromEntries(mappings)]);
          } else if (raw && ts.isStringLiteralLike(raw))
            entries.push([name, raw.text]);
          else if (raw?.kind === ts.SyntaxKind.FalseKeyword)
            entries.push([name, false]);
          else return;
        }
        return Object.fromEntries(entries);
      }

      function visit(node: TS.Node) {
        if (ts.isTypeNode(node)) return;
        if (
          !unknownAccess &&
          (ts.isIdentifier(node) ||
            ts.isPropertyAccessExpression(node) ||
            ts.isElementAccessExpression(node) ||
            ts.isCallExpression(node)) &&
          escapes(node)
        )
          unknownAccess = node;
        if (ts.isFunctionLike(node)) {
          // Inline callbacks can execute at the call site. Named helpers are scanned when called.
          if (
            ts.isCallExpression(node.parent) &&
            (ts.isArrowFunction(node) || ts.isFunctionExpression(node))
          )
            scan(node, ctx);
          return;
        }
        if (ts.isCallExpression(node)) {
          const candidate = resolve(node.expression);
          const call =
            candidate && ts.isPropertyAccessExpression(candidate)
              ? candidate
              : node.expression;
          const first = node.arguments[0];
          const functionName = resolve(first);
          const value =
            functionName && ts.isStringLiteralLike(functionName)
              ? functionName.text
              : undefined;
          const enqueue = isContextMember(candidate, 'enqueue');
          if (
            enqueue ||
            (value !== undefined && isContextMember(candidate, 'fn'))
          )
            references.push({
              kind: 'functions',
              ...(enqueue ? { enqueue: true } : {}),
              value: value ?? '',
              node: position(first ?? node),
            });
          if (ts.isPropertyAccessExpression(call)) {
            const owner = call.expression;
            if (isContext(owner)) {
              if (value !== undefined && first && call.name.text === 't')
                references.push({
                  kind: 'messages',
                  value,
                  node: position(first),
                });
              if (call.name.text === 'setRefKey') setsRefKey = true;
              if (call.name.text === 'writeBack') {
                const options = writeBackOptions(node.arguments[1]);
                writeBacks.push({
                  node: position(node),
                  field: documentField(first),
                  options,
                });
                if (typeof options?.['to'] === 'string')
                  references.push({
                    kind: 'writes',
                    value: options['to'],
                    node: position(node),
                  });
              }
            }
            const ops = operations.get(call.name.text);
            if (ops) {
              const target = handle(owner);
              if (target?.repository) {
                const { repository, remote, viaOutbox } = target;
                const collection = literal(repository.arguments[0]);
                const connection = remote
                  ? literal(remote.arguments[0])
                  : MAIN_CONNECTION;
                const dynamic = connection === '*' || collection === '*';
                const access = {
                  connection,
                  collection,
                  operations: ops,
                  ...(viaOutbox ? { viaOutbox } : {}),
                  ...(dynamic ? { dynamic } : {}),
                };
                calls.push({ node: position(node), access });
                references.push({
                  kind: ops.includes('read') ? 'reads' : 'writes',
                  value: remote ? connection + '.' + collection : collection,
                  node: position(node),
                });
              }
            }
          } else if (ts.isIdentifier(call)) {
            const helper = body(call);
            if (helper) {
              const i = node.arguments.findIndex(isContext);
              scan(helper, i < 0 ? ctx : helper.parameters[i], node);
            }
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(target.body);
      for (const param of bound) argumentsByParameter.delete(param);
    }
    // Follow only expressions that contribute to the returned object (or its set).
    // A helper can execute host calls even when its caller discards its value.
    function collectReturnedObjects(
      expression: TS.Node | undefined,
      visited: Set<TS.Node>,
      collect: (value: TS.ObjectLiteralExpression) => void,
    ) {
      const value = resolve(expression);
      if (!value || visited.has(value)) return;
      visited.add(value);
      if (ts.isObjectLiteralExpression(value)) collect(value);
      else if (ts.isConditionalExpression(value)) {
        collectReturnedObjects(value.whenTrue, visited, collect);
        collectReturnedObjects(value.whenFalse, visited, collect);
      } else if (ts.isCallExpression(value)) {
        const helper = body(value.expression);
        if (helper)
          forEachReturn(helper, (result) =>
            collectReturnedObjects(result, visited, collect),
          );
      }
    }
    const results = new Set<TS.Node>();
    const patches = new Set<TS.Node>();
    const collectFields = (patch: TS.ObjectLiteralExpression) => {
      for (const field of patch.properties) {
        const key = property(field.name);
        if (key)
          references.push({
            kind: 'setFields',
            value: key,
            node: position(field),
          });
        if (ts.isSpreadAssignment(field))
          collectReturnedObjects(field.expression, patches, collectFields);
      }
    };
    const collectSet = (result: TS.ObjectLiteralExpression) => {
      for (const member of result.properties) {
        if (property(member.name) === 'set')
          collectReturnedObjects(
            initializer(member) ?? member.name,
            patches,
            collectFields,
          );
        if (ts.isSpreadAssignment(member))
          collectReturnedObjects(member.expression, results, collectSet);
      }
    };
    forEachReturn(fn, (result) =>
      collectReturnedObjects(result, results, collectSet),
    );
    scan(fn, fn.parameters[0]);
    if (unknownAccess)
      calls.push({
        node: position(unknownAccess),
        access: {
          connection: '*',
          collection: '*',
          operations: dataOperations,
          dynamic: true,
        },
      });
    const file = location.getSourceFile();
    return {
      calls,
      references,
      writeBacks,
      file: file.fileName,
      line: file.getLineAndCharacterOfPosition(location.getStart()).line + 1,
      effects: {
        ...(calls.length
          ? { dataAccess: mergeAccess(calls.map((call) => call.access)) }
          : {}),
        reads: names('reads'),
        writes: names('writes'),
        functions: names('functions').filter(Boolean),
        setFields: names('setFields'),
        setsRefKey,
      },
    };
  }
  const result = new Map<string, HookSource>();
  for (const [moment, path] of eventFiles) {
    const entry = program
      .getSourceFile(path)
      ?.statements.find(ts.isExportAssignment);
    const value = resolve(entry?.expression);
    if (!value) continue;
    const fn = body(value);
    if (fn) result.set(moment, inspect(fn, value));
  }
  return result;
}
