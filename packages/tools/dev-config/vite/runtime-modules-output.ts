// What an application build hands to code it loads at run time: one shim per shared module, the manifest listing the
// shims and their export names, the application's theme as one stylesheet and the shared modules' declarations. Kept
// apart from the Vite plugin so the server side and tests can produce the same output.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolve as resolveImport } from 'import-meta-resolve';
import type ts from 'typescript6';

/** The directory, inside the client build, that holds the runtime-module output. */
export const RUNTIME_MODULES_DIR = 'runtime-modules';

/** Where a shared module comes from. */
export interface SharedModuleSource {
  /** What the application imports to load it: a package specifier or an absolute file path. */
  readonly import: string;
  /** What declares its types, when that differs from `import`: a package specifier. */
  readonly types?: string;
}

export interface SharedModule extends SharedModuleSource {
  /** The specifier runtime code imports, such as `react` or `#components/ui/button`. */
  readonly id: string;
  readonly kind: 'package' | 'component' | 'plugin';
}

export interface RuntimeModulesManifest {
  readonly version: 1;
  /** Each shared module's shim, relative to the manifest, and the names it exports. */
  readonly modules: Readonly<
    Record<
      string,
      { readonly shim: string; readonly exports: readonly string[] }
    >
  >;
  /** The application's theme, relative to the manifest: the styles entry with its imports inlined. */
  readonly theme: string | null;
  /**
   * A digest of the theme's content: a compiler keys its builds by the manifest, so a changed theme, under the same
   * file name, gives runtime code new styles.
   */
  readonly themeDigest: string | null;
  /** The declarations of every shared module, relative to the manifest. */
  readonly types: string;
}

/** Packages every application shares with runtime code: the ones holding React context or module state. */
export const DEFAULT_SHARED_PACKAGES: readonly string[] = [
  'react',
  'react/jsx-runtime',
  'cn',
  'class-variance-authority',
  'react-day-picker',
];

/** The global the registry installs; a shim loads its module through it. */
export const SHARED_REGISTRY_GLOBAL = '__NB_SHARED__';

/** A shim's file name: readable, and unique per id however the id is spelt. */
export function shimFileName(id: string): string {
  const readable = id.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const digest = createHash('sha256').update(id).digest('hex').slice(0, 8);
  return `${readable}-${digest}.js`;
}

async function findPackageDirectory(
  appRoot: string,
  packageName: string,
): Promise<string | undefined> {
  for (let directory = path.resolve(appRoot); ;) {
    const candidate = path.join(directory, 'node_modules', packageName);
    try {
      await fs.access(path.join(candidate, 'package.json'));
      return candidate;
    } catch {
      // Keep walking up, as Node does.
    }
    const parent = path.dirname(directory);
    if (parent === directory) return undefined;
    directory = parent;
  }
}

/** Splits `@scope/name/sub/path` into its package name and subpath. */
function splitSpecifier(specifier: string): { name: string; subpath: string } {
  const parts = specifier.split('/');
  const length = specifier.startsWith('@') ? 2 : 1;
  return {
    name: parts.slice(0, length).join('/'),
    subpath: parts.slice(length).join('/'),
  };
}

/**
 * The `@base-ui/react` primitives, one per subpath. Its root is not shared: it would pull every primitive into one
 * chunk, and a component imports the subpath it needs anyway.
 */
async function baseUiSubpaths(appRoot: string): Promise<string[]> {
  const directory = await findPackageDirectory(appRoot, '@base-ui/react');
  if (!directory) return [];
  const manifest = JSON.parse(
    await fs.readFile(path.join(directory, 'package.json'), 'utf8'),
  ) as { exports?: Record<string, unknown> };
  return Object.keys(manifest.exports ?? {})
    .filter((key) => /^\.\/[a-z][a-z0-9-]*$/.test(key) && key !== './types')
    .map((key) => `@base-ui/react/${key.slice(2)}`)
    .sort();
}

/**
 * Every module runtime code may import from the application: the shared packages installed in it, its installed
 * shadcn components (`#components/ui/<name>`), and what plugins contribute.
 */
export async function collectSharedModules(options: {
  readonly appRoot: string;
  readonly componentsDir: string;
  readonly packages?: readonly string[];
  readonly contributions?: Readonly<Record<string, SharedModuleSource>>;
}): Promise<SharedModule[]> {
  const modules: SharedModule[] = [];
  const seen = new Set<string>();
  const add = (module: SharedModule) => {
    if (seen.has(module.id)) return;
    seen.add(module.id);
    modules.push(module);
  };
  for (const id of [
    ...(options.packages ?? DEFAULT_SHARED_PACKAGES),
    ...(await baseUiSubpaths(options.appRoot)),
  ]) {
    // A package the application does not install is not shared: runtime code importing it is refused when compiled.
    if (await findPackageDirectory(options.appRoot, splitSpecifier(id).name))
      add({ id, import: id, kind: 'package' });
  }
  const files = await fs.readdir(options.componentsDir).catch(() => []);
  for (const file of files.filter((name) => name.endsWith('.tsx')).sort())
    add({
      id: `#components/ui/${file.slice(0, -'.tsx'.length)}`,
      import: path.join(options.componentsDir, file),
      kind: 'component',
    });
  for (const [id, source] of Object.entries(options.contributions ?? {}).sort(
    ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0),
  )) {
    if (seen.has(id))
      throw new Error(
        `The shared module "${id}" is contributed twice: a plugin cannot replace a module the application shares.`,
      );
    add({ id, ...source, kind: 'plugin' });
  }
  return modules;
}

type TypeScript = typeof ts;

let typescript: Promise<TypeScript> | undefined;

/**
 * The TypeScript 6 compiler, loaded on first use: only analyzing the shared modules needs it, so loading the Vite
 * configuration, and a development server nothing requests runtime modules from, never pays for it.
 */
function loadTypeScript(): Promise<TypeScript> {
  typescript ??= import('typescript6').then((module) => module.default);
  return typescript;
}

const programOptions = (ts: TypeScript): ts.CompilerOptions => ({
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  skipLibCheck: true,
  allowJs: true,
  allowImportingTsExtensions: true,
  resolvePackageJsonImports: true,
  resolveJsonModule: true,
  declaration: true,
  emitDeclarationOnly: true,
  noEmitOnError: false,
  types: [],
});

function isTypeOnlyExport(ts: TypeScript, symbol: ts.Symbol): boolean {
  return (symbol.declarations ?? []).some(
    (declaration) =>
      (ts.isExportSpecifier(declaration) &&
        (declaration.isTypeOnly || declaration.parent.parent.isTypeOnly)) ||
      (ts.isImportSpecifier(declaration) && declaration.isTypeOnly),
  );
}

/** The value names a module exports, read through the type checker, sorted. */
function valueExports(
  ts: TypeScript,
  checker: ts.TypeChecker,
  module: ts.Symbol,
): string[] {
  const names: string[] = [];
  for (const symbol of checker.getExportsOfModule(module)) {
    if (symbol.name === 'default' || isTypeOnlyExport(ts, symbol)) continue;
    const target =
      symbol.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(symbol)
        : symbol;
    if (!(target.flags & ts.SymbolFlags.Value)) continue;
    if (!/^[A-Za-z_$][\w$]*$/.test(symbol.name)) continue;
    names.push(symbol.name);
  }
  return names.sort();
}

/** `export declare function x` is `export function x` inside `declare module`; a second `declare` is an error. */
function ambientBody(declarations: string): string {
  return declarations
    .replace(/^export \{\};?\s*$/gm, '')
    .replace(/^(export )?declare /gm, '$1')
    .replace(/^\/\/# sourceMappingURL=.*$/gm, '')
    .trim();
}

export interface SharedModuleAnalysis {
  readonly exports: ReadonlyMap<string, readonly string[]>;
  /** `declare module` blocks for every shared module, as one declaration file. */
  readonly types: string;
}

/**
 * Reads each shared module's export names and declarations with one TypeScript program over the application. A shim
 * exports exactly these names; the declarations let runtime code be type checked away from the application.
 */
export async function analyzeSharedModules(
  appRoot: string,
  modules: readonly SharedModule[],
): Promise<SharedModuleAnalysis> {
  const probe = path.join(appRoot, 'client', '__nocobase_runtime_modules__.ts');
  const probeText = modules
    .map(
      (module, index) =>
        `import * as m${index} from ${JSON.stringify(module.kind === 'plugin' ? (module.types ?? module.import) : module.import)};\nvoid m${index};`,
    )
    .join('\n');
  const ts = await loadTypeScript();
  const options = programOptions(ts);
  const host = ts.createCompilerHost(options, true);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (fileName, language, onError, shouldCreate) =>
    path.resolve(fileName) === probe
      ? ts.createSourceFile(fileName, probeText, language, true)
      : getSourceFile(fileName, language, onError, shouldCreate);
  const fileExists = host.fileExists.bind(host);
  host.fileExists = (fileName) =>
    path.resolve(fileName) === probe || fileExists(fileName);
  const components = modules.filter((module) => module.kind === 'component');
  const program = ts.createProgram({
    rootNames: [probe, ...components.map((module) => module.import)],
    options,
    host,
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(probe);
  if (!source) throw new Error('The shared modules cannot be analyzed.');
  const exports = new Map<string, readonly string[]>();
  const imports = source.statements.filter(ts.isImportDeclaration);
  modules.forEach((module, index) => {
    const statement = imports[index];
    const symbol = statement
      ? checker.getSymbolAtLocation(statement.moduleSpecifier)
      : undefined;
    if (!symbol && module.kind === 'package') return; // Read from the package itself below.
    if (!symbol)
      throw new Error(
        `The shared module "${module.id}" cannot be resolved from ${appRoot} (${module.import}).`,
      );
    exports.set(module.id, valueExports(ts, checker, symbol));
  });
  // A package's declarations can name more than it exports, or less: what it exports when loaded decides.
  const parent = pathToFileURL(path.join(appRoot, 'package.json')).href;
  for (const module of modules) {
    if (module.kind !== 'package') continue;
    let namespace: Record<string, unknown>;
    try {
      namespace = (await import(
        resolveImport(module.import, parent)
      )) as Record<string, unknown>;
    } catch {
      continue; // A package that cannot load in Node keeps the names its declarations give.
    }
    exports.set(
      module.id,
      Object.keys(namespace)
        .filter((name) => name !== 'default' && /^[A-Za-z_$][\w$]*$/.test(name))
        .sort(),
    );
  }

  const blocks: string[] = [
    '// Generated by the application build: the modules runtime code can import from this application.',
  ];
  for (const module of modules) {
    if (module.kind === 'component') {
      const file = program.getSourceFile(module.import);
      let text = '';
      if (file)
        program.emit(file, (name, content) => {
          if (name.endsWith('.d.ts')) text = content;
        });
      blocks.push(
        `declare module ${JSON.stringify(module.id)} {\n${ambientBody(text)}\n}`,
      );
    } else if (module.kind === 'plugin') {
      // An installed package declares itself; a plugin's module is declared under the id it is shared as.
      const target = module.types ?? module.import;
      blocks.push(
        `declare module ${JSON.stringify(module.id)} {\n  export * from ${JSON.stringify(target)};\n}`,
      );
    }
  }
  return { exports, types: `${blocks.join('\n\n')}\n` };
}

/** A shim: loads the shared instance through the registry and re-exports its names, computed at build time. */
export function shimSource(id: string, exports: readonly string[]): string {
  return [
    `const ns = await globalThis.${SHARED_REGISTRY_GLOBAL}.load(${JSON.stringify(id)});`,
    // A CommonJS package such as React may arrive as `{ default: module.exports }`.
    'const pick = (name) => (name in ns ? ns[name] : ns.default?.[name]);',
    'export default ns.default ?? ns;',
    ...exports.map(
      (name) => `export const ${name} = pick(${JSON.stringify(name)});`,
    ),
    '',
  ].join('\n');
}

/** The registry module: a lazy loader per shared module, installed as `globalThis.__NB_SHARED__`. */
export function registrySource(modules: readonly SharedModule[]): string {
  return [
    '// Generated by the runtime-modules Vite plugin. Each loader is a dynamic import, so a shared module costs nothing',
    '// until runtime code imports it, and the application and that code share one instance of it.',
    'const loaders = {',
    ...modules.map(
      (module) =>
        `  ${JSON.stringify(module.id)}: () => import(${JSON.stringify(module.import)}),`,
    ),
    '};',
    `globalThis.${SHARED_REGISTRY_GLOBAL} = Object.freeze({`,
    '  ids: Object.freeze(Object.keys(loaders)),',
    '  load(id) {',
    '    const load = Object.hasOwn(loaders, id) ? loaders[id] : undefined;',
    '    if (!load) return Promise.reject(new Error(`The module "${id}" is not shared with runtime code.`));',
    '    return load();',
    '  },',
    '});',
    '',
  ].join('\n');
}

async function resolveStylesheet(
  specifier: string,
  importer: string,
  appRoot: string,
): Promise<string | undefined> {
  if (specifier.startsWith('.') || specifier.startsWith('/'))
    return path.resolve(path.dirname(importer), specifier);
  const { name, subpath } = splitSpecifier(specifier);
  const directory = await findPackageDirectory(appRoot, name);
  if (!directory) return undefined;
  const manifest = JSON.parse(
    await fs.readFile(path.join(directory, 'package.json'), 'utf8'),
  ) as { exports?: Record<string, unknown>; style?: string };
  const entry = manifest.exports?.[subpath ? `./${subpath}` : '.'];
  const style =
    typeof entry === 'string'
      ? entry
      : entry && typeof entry === 'object'
        ? ((entry as Record<string, unknown>).style ??
          (entry as Record<string, unknown>).default)
        : undefined;
  if (typeof style === 'string' && style.endsWith('.css'))
    return path.join(directory, style);
  if (!subpath && manifest.style) return path.join(directory, manifest.style);
  return subpath ? path.join(directory, subpath) : undefined;
}

/**
 * The application's styles entry as one stylesheet, for generating utilities of runtime code against its theme: its
 * imports are inlined, except `tailwindcss` itself, which the server resolves; `@config`, `@source` and `@plugin`
 * point at files of the source tree and are dropped, since runtime code is scanned on its own.
 */
export async function inlineTheme(
  entry: string,
  appRoot: string,
  seen: Set<string> = new Set(),
): Promise<string> {
  if (seen.has(entry)) return '';
  seen.add(entry);
  const text = await fs.readFile(entry, 'utf8');
  const lines: string[] = [];
  for (const line of text.split('\n')) {
    const directive = /^\s*@(config|source|plugin)\b/.exec(line);
    if (directive) continue;
    const imported = /^\s*@import\s+(['"])([^'"]+)\1\s*;\s*$/.exec(line);
    if (!imported || imported[2] === 'tailwindcss') {
      lines.push(line);
      continue;
    }
    const target = await resolveStylesheet(imported[2], entry, appRoot);
    if (!target)
      throw new Error(`${entry}: cannot resolve @import "${imported[2]}".`);
    lines.push(
      `/* ${imported[2]} */`,
      await inlineTheme(target, appRoot, seen),
    );
  }
  return lines.join('\n');
}

export interface RuntimeModulesOutputOptions {
  readonly appRoot: string;
  readonly modules: readonly SharedModule[];
  /** The application's styles entry; none skips the theme. */
  readonly styles?: string | undefined;
}

/** Every file of the runtime-module output, keyed by its path inside {@link RUNTIME_MODULES_DIR}. */
export async function createRuntimeModulesOutput(
  options: RuntimeModulesOutputOptions,
): Promise<{ manifest: RuntimeModulesManifest; files: Map<string, string> }> {
  const analysis = await analyzeSharedModules(options.appRoot, options.modules);
  const files = new Map<string, string>();
  const modules: Record<string, { shim: string; exports: readonly string[] }> =
    {};
  for (const module of options.modules) {
    const exports = analysis.exports.get(module.id) ?? [];
    const shim = `shared/${shimFileName(module.id)}`;
    files.set(shim, shimSource(module.id, exports));
    modules[module.id] = { shim, exports };
  }
  files.set('types/index.d.ts', analysis.types);
  let theme: string | null = null;
  let themeDigest: string | null = null;
  // An application without a styles entry gets no theme: runtime code then has no utilities generated.
  if (
    options.styles &&
    (await fs.stat(options.styles).catch(() => undefined))
  ) {
    const text = await inlineTheme(options.styles, options.appRoot);
    files.set('theme.css', text);
    theme = 'theme.css';
    themeDigest = createHash('sha256').update(text).digest('hex').slice(0, 16);
  }
  const manifest: RuntimeModulesManifest = {
    version: 1,
    modules,
    theme,
    themeDigest,
    types: 'types/index.d.ts',
  };
  files.set('manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);
  return { manifest, files };
}
