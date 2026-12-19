import { parse } from '@babel/parser';
import * as t from '@babel/types';
import path from 'node:path';

export type Fields = Record<string, unknown>;
export function fields(value: unknown): Fields {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Fields)
    : {};
}
export function items(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [value];
}
export function name(node: t.Node | null | undefined): string {
  if (t.isIdentifier(node)) return node.name;
  if (t.isStringLiteral(node)) return node.value;
  if (t.isMemberExpression(node) || t.isOptionalMemberExpression(node))
    return name(node.property);
  return '';
}
type Bindings = Map<string, unknown>;
type FunctionNode =
  t.ArrowFunctionExpression | t.FunctionDeclaration | t.FunctionExpression;
interface Declaration {
  node: t.Node;
  start: number;
  end: number;
  key?: string;
}

function bind(env: Bindings, pattern: t.Node, value: unknown): void {
  if (t.isAssignmentPattern(pattern)) bind(env, pattern.left, value);
  if (t.isIdentifier(pattern)) env.set(pattern.name, value);
  if (t.isArrayPattern(pattern))
    pattern.elements.forEach((element, i) => {
      if (element)
        bind(env, element, Array.isArray(value) ? value[i] : undefined);
    });
  if (t.isObjectPattern(pattern))
    for (const property of pattern.properties)
      if (t.isObjectProperty(property))
        bind(env, property.value, fields(value)[name(property.key)]);
}

// Interpret only data expressions. Never import or run the application's code.
export class Source {
  readonly file: string;
  readonly tree: t.Program;
  private readonly modules: Map<string, Source>;
  private readonly imports = new Map<string, { file: string; key: string }>();
  private readonly declarations = new Map<string, Declaration[]>();
  private readonly manifest: Fields;
  private readonly active = new Set<t.Node>();
  constructor(
    file: string,
    code: string,
    modules: Map<string, Source>,
    manifest: Fields,
  ) {
    this.manifest = manifest;
    this.file = file;
    this.modules = modules;
    this.tree = parse(code, {
      sourceType: 'unambiguous',
      plugins: ['typescript', ...(file.endsWith('x') ? ['jsx' as const] : [])],
    }).program;
    const blocks: t.Node[] = [this.tree];
    const declare = (id: string, node: t.Node, key?: string) => {
      const block = blocks.at(-1)!;
      const entries = this.declarations.get(id) ?? [];
      entries.unshift({ node, start: block.start!, end: block.end!, key });
      this.declarations.set(id, entries);
    };
    t.traverseFast(this.tree, (node) => {
      while (blocks.length > 1 && node.start! >= blocks.at(-1)!.end!)
        blocks.pop();
      if (t.isBlockStatement(node)) blocks.push(node);
      if (t.isVariableDeclarator(node) && node.init) {
        if (t.isIdentifier(node.id)) declare(node.id.name, node.init);
        if (t.isObjectPattern(node.id))
          for (const p of node.id.properties)
            if (t.isObjectProperty(p))
              declare(name(p.value), node.init, name(p.key));
      }
      if (t.isFunctionDeclaration(node) && node.id) declare(node.id.name, node);
      if (t.isExportDefaultDeclaration(node))
        declare('default', node.declaration);
      if (t.isExportNamedDeclaration(node) && node.source)
        for (const spec of node.specifiers) {
          if (t.isExportSpecifier(spec))
            this.imports.set(name(spec.exported), {
              file: node.source.value,
              key: name(spec.local),
            });
        }
      if (t.isImportDeclaration(node) && node.importKind !== 'type')
        for (const spec of node.specifiers) {
          const key = t.isImportSpecifier(spec)
            ? name(spec.imported)
            : 'default';
          this.imports.set(spec.local.name, { file: node.source.value, key });
        }
    });
  }
  private lookup(
    id: string,
    pos: number,
    seen = new Set<Source>(),
  ): { source: Source; node: t.Node; key?: string } | undefined {
    if (seen.has(this)) return;
    seen.add(this);
    const local = this.declarations
      .get(id)
      ?.find((entry) => entry.start <= pos && pos <= entry.end);
    if (local) return { source: this, ...local };
    const ref = this.imports.get(id);
    if (!ref) return;
    const base = ref.file.startsWith('.')
      ? path.resolve(path.dirname(this.file), ref.file)
      : ref.file;
    const source =
      this.modules.get(base.replace(/\.[jt]sx?$/, '')) ??
      this.modules.get(base + '/index');
    const entry = source?.declarations.get(ref.key)?.[0];
    if (source && entry) return { source, ...entry };
    return source?.lookup(ref.key, 0, seen);
  }
  receiverKey(node: t.Node): string {
    if (t.isIdentifier(node)) {
      const binding = this.lookup(node.name, node.start!);
      return binding ? node.name + '@' + binding.node.start : node.name;
    }
    if (t.isMemberExpression(node) && !node.computed)
      return this.receiverKey(node.object) + '.' + name(node.property);
    if (t.isThisExpression(node)) return 'this';
    return '@' + node.start;
  }
  exported(key: string): unknown {
    return this.value(this.declarations.get(key)?.[0]?.node);
  }
  private invoke(fn: FunctionNode, args: unknown[], env: Bindings): unknown {
    const bindings = new Map(env);
    fn.params.forEach((param, i) => bind(bindings, param, args[i]));
    const body = fn.body;
    if (t.isBlockStatement(body))
      for (const stmt of body.body)
        if (t.isVariableDeclaration(stmt)) {
          for (const declaration of stmt.declarations)
            if (t.isArrayPattern(declaration.id))
              bind(
                bindings,
                declaration.id,
                this.value(declaration.init, bindings),
              );
        }
    return this.value(
      t.isBlockStatement(body)
        ? body.body.find((node) => t.isReturnStatement(node))?.argument
        : body,
      bindings,
    );
  }
  value(node: t.Node | null | undefined, env: Bindings = new Map()): unknown {
    if (!node || this.active.has(node)) return;
    this.active.add(node);
    try {
      return this.evaluate(node, env);
    } finally {
      this.active.delete(node);
    }
  }
  private evaluate(node: t.Node, env: Bindings): unknown {
    const read = (child: t.Node | null | undefined) => this.value(child, env);
    if (
      t.isStringLiteral(node) ||
      t.isBooleanLiteral(node) ||
      t.isNumericLiteral(node)
    )
      return node.value;
    if (
      t.isTSAsExpression(node) ||
      t.isTSSatisfiesExpression(node) ||
      t.isTSNonNullExpression(node)
    )
      return read(node.expression);
    if (t.isAwaitExpression(node)) return read(node.argument);
    if (t.isIdentifier(node)) {
      if (env.has(node.name)) return env.get(node.name);
      const imported = this.imports.get(node.name);
      if (
        imported?.key === 'default' &&
        /^(?:\.{1,2}\/)+package\.json$/.test(imported.file)
      )
        return this.manifest;
      const ref = this.lookup(node.name, node.start!);
      if (!ref) return;
      const value = ref.source.value(
        ref.node,
        ref.source === this ? env : undefined,
      );
      if (ref.key && fields(value).policyKind === 'policies')
        return { ...fields(value), slot: ref.key };
      return ref.key ? fields(value)[ref.key] : value;
    }
    if (t.isObjectExpression(node)) {
      const result: Fields = Object.create(null) as Fields;
      for (const p of node.properties) {
        if (t.isSpreadElement(p))
          Object.assign(result, fields(read(p.argument)));
        if (t.isObjectMethod(p)) result[name(p.key)] = true;
        if (t.isObjectProperty(p)) {
          const key = p.computed ? read(p.key) : name(p.key);
          if (typeof key === 'string') result[key] = read(p.value);
        }
      }
      return result;
    }
    if (t.isArrayExpression(node))
      return node.elements.flatMap((el) =>
        t.isSpreadElement(el) ? items(read(el.argument)) : [read(el)],
      );
    if (t.isMemberExpression(node) || t.isOptionalMemberExpression(node)) {
      const obj = read(node.object);
      const key = node.computed ? read(node.property) : name(node.property);
      if (typeof key === 'string' && fields(obj).policyKind === 'policies')
        return { ...fields(obj), slot: key };
      if (typeof key === 'string' && Object.hasOwn(fields(obj), key))
        return fields(obj)[key];
      if (Array.isArray(obj) && typeof key === 'number') return obj[key];
    }
    if (t.isTemplateLiteral(node)) {
      let result = node.quasis[0].value.cooked ?? '';
      for (const [i, expr] of node.expressions.entries()) {
        const part = read(expr);
        if (typeof part !== 'string' && typeof part !== 'number') return;
        result += String(part) + node.quasis[i + 1].value.cooked;
      }
      return result;
    }
    if (t.isConditionalExpression(node)) {
      const test = read(node.test);
      if (test !== undefined)
        return read(test ? node.consequent : node.alternate);
    }
    if (t.isBinaryExpression(node)) {
      const l = read(node.left),
        r = read(node.right);
      if (l === undefined || r === undefined) return;
      if (
        node.operator === '+' &&
        typeof l === 'number' &&
        typeof r === 'number'
      )
        return l + r;
      if (
        node.operator === '+' &&
        typeof l === 'string' &&
        typeof r === 'string'
      )
        return l + r;
      if (node.operator === '===') return l === r;
    }
    if (!t.isCallExpression(node)) return;
    const callee = node.callee;
    const method = name(callee);
    const [first, second] = node.arguments;
    if (t.isIdentifier(callee)) {
      const helper = this.imports.get(method)?.key ?? method;
      if (helper === 'pageAccess' || helper === 'actionAccess') {
        const page = helper === 'pageAccess';
        return {
          resource: { type: page ? 'page' : 'resource', id: read(first) },
          action: page ? 'access' : read(second),
        };
      }
      if (helper === 'portalSurface' || helper === 'portalAllPagesAccess') {
        const id = read(first);
        if (typeof id !== 'string') return;
        const surface = 'portal:' + id;
        return helper === 'portalSurface'
          ? surface
          : {
              resource: { type: 'page', id: surface + '/*' },
              action: 'access',
            };
      }
      const ref = this.lookup(method, node.start!);
      if (
        ref &&
        (t.isArrowFunctionExpression(ref.node) ||
          t.isFunctionDeclaration(ref.node) ||
          t.isFunctionExpression(ref.node))
      ) {
        return ref.source.invoke(
          ref.node,
          node.arguments.map(read),
          ref.source === this ? env : new Map(),
        );
      }
    }
    if (!t.isMemberExpression(callee)) return;
    if (method === 'required')
      return { scopedKeys: fields(read(first)).scopedKeys };
    if (method === 'guard') return { guard: read(first) };
    if (method === 'repository') return { repositoryTable: read(first) };
    if (method === 'policy' || method === 'policies')
      return { policyKind: method, check: read(first) };
    if (method === 'recordAccess')
      return { type: 'recordAccess', key: read(first) };
    if (name(callee.object) === 'Object') {
      const arg = read(first);
      if (method === 'freeze') return arg;
      if (method === 'entries') return Object.entries(fields(arg));
      if (method === 'keys') return Object.keys(fields(arg));
      if (
        method === 'fromEntries' &&
        Array.isArray(arg) &&
        arg.every(Array.isArray)
      )
        return Object.fromEntries(arg);
    }
    if (
      (method === 'map' || method === 'flatMap' || method === 'filter') &&
      t.isArrowFunctionExpression(first)
    ) {
      const list = read(callee.object);
      if (!Array.isArray(list)) return;
      const apply = (value: unknown) => this.invoke(first, [value], env);
      return method === 'filter'
        ? list.filter(apply)
        : method === 'map'
          ? list.map(apply)
          : list.flatMap(apply);
    }
    if (method === 'slice' || method === 'indexOf' || method === 'split') {
      const str = read(callee.object),
        arg = read(first);
      if (
        typeof str === 'string' &&
        method === 'split' &&
        typeof arg === 'string'
      )
        return str.split(arg);
      if (
        typeof str === 'string' &&
        method === 'indexOf' &&
        typeof arg === 'string'
      )
        return str.indexOf(arg);
      if (typeof str === 'string' && typeof arg === 'number')
        return str.slice(arg);
    }
  }
  // A resource catalog often uses a for-of loop over a shared array or action map.
  variants(call: t.CallExpression, loops: t.ForOfStatement[]): Bindings[] {
    let variants = [new Map<string, unknown>()];
    for (const loop of loops) {
      if (
        loop.start! > call.start! ||
        loop.end! < call.end! ||
        !t.isVariableDeclaration(loop.left)
      )
        continue;
      const pattern = loop.left.declarations[0].id;
      variants = variants.flatMap((env) =>
        items(this.value(loop.right, env)).map((value) => {
          const next = new Map(env);
          bind(next, pattern, value);
          return next;
        }),
      );
    }
    return variants;
  }
}
