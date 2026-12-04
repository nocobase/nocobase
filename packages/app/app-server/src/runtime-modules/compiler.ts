/**
 * Compiling and hosting front-end code that is data rather than part of the application build, such as the node pages
 * of an approval: each version holds its own source, published while the application runs, so the server compiles it
 * and the browser loads it on demand.
 *
 * - **Shared modules.** An import of a module the application shares (its `runtime-modules/manifest.json`, written
 *   by the `runtimeModules` Vite plugin) becomes an import of that module's shim, from anywhere, including inside a
 *   bundled package, so a page never holds a second React. A package the source registers as bundled (`bundle`) is
 *   compiled in, tree-shaken; anything else is refused with the file and line of the import.
 * - **Styles.** Tailwind generates the utilities the source uses, against the application's theme by reference: theme
 *   variables, dark mode and custom variants are the application's, and nothing it already has is emitted again.
 * - **Cache.** A build is keyed by the source's content hash together with everything else its output depends on: the
 *   manifest (which carries the theme's digest), the options and the mount path. It is compiled once, kept in memory
 *   and in a local directory, and compiled at most once at a time. Instances compile alike, so none needs another's
 *   cache. A build is served under both the source's hash and the key's digest (`<hash>/<id>/`), so an address that
 *   is cached for good never names different output.
 *
 * The output depends only on the shims' addresses and export names, never on the application's chunk hashes, so
 * rebuilding the application leaves builds working; {@link incompatibleImports} finds the ones a changed manifest
 * breaks.
 */
import { createHash } from 'node:crypto';
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { RuntimeModulesManifestSource } from './manifest.js';
import type { RuntimeModulesManifest } from './types.js';
import { scopeStyles } from './scope-styles.js';

export interface RuntimeModuleBundle {
  /** Stateless packages compiled into the output, such as `lucide-react`; their subpaths are included. */
  readonly packages: readonly string[];
  /** The directory they resolve from: the registering plugin's own. */
  readonly resolveDir: string;
}

export interface RuntimeModuleSource {
  /** What the source belongs to, such as `approvalFlows/trip`: keeps caches of different owners apart. */
  readonly scope: string;
  /** Path → content of every file of the source. */
  readonly files: Readonly<Record<string, string>>;
  /** The files compiled as entries, such as `steps/fin.tsx`. */
  readonly entries: readonly string[];
  /**
   * Where the output is served, inside the application's mount path and without the hash, such as
   * `/api/approvalFlows/trip/modules`. A build is served at `<mount path><publicPath>/<hash>/`.
   */
  readonly publicPath: string;
  readonly bundle?: RuntimeModuleBundle | undefined;
  /** Where the source carries components the application does not install, as `<name>.tsx`. */
  readonly componentsDir?: string | undefined;
  /** The URL of a non-code file the source imports, such as an image; none refuses the import. */
  readonly assetUrl?: ((file: string) => string | undefined) | undefined;
  /** The stylesheet's file name; `null` generates none. */
  readonly stylesheet?: string | null | undefined;
  /**
   * A selector for the element the host renders the modules in, such as `[data-approval-page]`: every generated style
   * applies only inside it, so a utility the source happens to mention (`hidden` in a comment) never reaches the host
   * page. The host wraps what it renders in that element. Without it, the styles apply to the whole document.
   */
  readonly styleScope?: string | undefined;
}

export interface RuntimeModuleFile {
  readonly contents: Uint8Array;
  readonly contentType: string;
}

export interface RuntimeModuleBuild {
  /** The content hash of the source's files: the version the build is of. */
  readonly hash: string;
  /**
   * The digest of everything the output depends on besides the files: options, manifest, theme and mount path. The
   * same source compiled differently gets another id, and so other addresses.
   */
  readonly id: string;
  /** `<mount path><publicPath>/<hash>/<id>`: where the files below are served. */
  readonly baseUrl: string;
  /** Output path → file, such as `steps/fin.js`, `chunks/3MKQ.js`, `steps.css`. */
  readonly files: ReadonlyMap<string, RuntimeModuleFile>;
  /** Each entry's script and the stylesheet, by entry: `steps/fin.tsx` → `{ js, css }` URLs. */
  readonly entries: Readonly<
    Record<string, { readonly js: string; readonly css: string | null }>
  >;
  /**
   * The shared modules the output imports and the names it imports from each (`*` for a namespace or dynamic import).
   */
  readonly imports: Readonly<Record<string, readonly string[]>>;
}

export interface RuntimeModuleProblem {
  readonly file: string | null;
  readonly line: number | null;
  readonly column: number | null;
  readonly message: string;
}

/** The source does not compile: each problem names its file and line. */
export class RuntimeModuleCompileError extends Error {
  public constructor(
    public readonly problems: readonly RuntimeModuleProblem[],
  ) {
    super(
      `The runtime module does not compile: ${problems
        .map(
          (problem) =>
            `${problem.file ? `${problem.file}${problem.line ? `:${problem.line}` : ''}: ` : ''}${problem.message}`,
        )
        .join('; ')}`,
    );
    this.name = 'RuntimeModuleCompileError';
  }
}

/** The application has no runtime-module manifest: it was built without the `runtimeModules` Vite plugin. */
export class RuntimeModulesUnavailableError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'RuntimeModulesUnavailableError';
  }
}

/** The content hash of a source's files, as its builds are addressed. */
export function runtimeModuleHash(
  files: Readonly<Record<string, string>>,
): string {
  const hash = createHash('sha256');
  for (const name of Object.keys(files).sort()) {
    hash.update(name).update('\0').update(files[name]).update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}

const CODE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js'];
const LOADERS: Record<string, 'tsx' | 'ts' | 'jsx' | 'js' | 'json'> = {
  '.tsx': 'tsx',
  '.ts': 'ts',
  '.jsx': 'jsx',
  '.js': 'js',
  '.json': 'json',
};
const CONTENT_TYPES: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};
const SOURCE_NAMESPACE = 'nocobase-runtime-source';
const ASSET_NAMESPACE = 'nocobase-runtime-asset';
const RESOLVING_BUNDLED = Symbol('resolving a bundled package');

function contentTypeOf(file: string): string {
  return CONTENT_TYPES[path.posix.extname(file)] ?? 'application/octet-stream';
}

/**
 * The names each shared module is imported with, read from the compiled output; a module imported dynamically, which
 * `dynamic` lists by address, counts as a namespace import.
 */
function readImports(
  outputs: readonly string[],
  shims: ReadonlyMap<string, string>,
  dynamic: Iterable<string>,
): Record<string, string[]> {
  const found = new Map<string, Set<string>>();
  const add = (url: string, names: readonly string[]) => {
    const id = shims.get(url);
    if (!id) return;
    let set = found.get(id);
    if (!set) found.set(id, (set = new Set()));
    for (const name of names) set.add(name);
  };
  for (const url of dynamic) add(url, ['*']);
  const pattern =
    /\bimport\s*(?:([\w$]+)\s*,?\s*)?(?:\*\s*as\s*[\w$]+|\{([^}]*)\})?\s*(?:from\s*)?(["'])([^"']+)\3/g;
  const reexport = /\bexport\s*(?:\*|\{([^}]*)\})\s*from\s*(["'])([^"']+)\2/g;
  for (const text of outputs) {
    for (const match of text.matchAll(pattern)) {
      const [whole, defaultName, named, , url] = match;
      const names: string[] = [];
      if (defaultName) names.push('default');
      if (/\*\s*as/.test(whole)) names.push('*');
      if (named)
        for (const item of named.split(',')) {
          const name = item
            .trim()
            .split(/\s+as\s+/)[0]
            ?.trim();
          if (name) names.push(name);
        }
      add(url, names);
    }
    for (const match of text.matchAll(reexport)) {
      const [, named, , url] = match;
      const names = named
        ? named
            .split(',')
            .map(
              (item) =>
                item
                  .trim()
                  .split(/\s+as\s+/)[0]
                  ?.trim() ?? '',
            )
            .filter(Boolean)
        : ['*'];
      add(url, names);
    }
  }
  return Object.fromEntries(
    [...found]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([id, names]) => [id, [...names].sort()]),
  );
}

/**
 * The imports of a build that a manifest no longer satisfies: a shared module it dropped, or a name it no longer
 * exports. A build with any must be compiled again.
 */
export function incompatibleImports(
  imports: Readonly<Record<string, readonly string[]>>,
  manifest: RuntimeModulesManifest,
): { readonly id: string; readonly missing: readonly string[] }[] {
  const problems: { id: string; missing: string[] }[] = [];
  for (const [id, names] of Object.entries(imports)) {
    const module = manifest.modules[id];
    if (!module) {
      problems.push({ id, missing: [...names] });
      continue;
    }
    const exported = new Set([...module.exports, 'default', '*']);
    const missing = names.filter((name) => !exported.has(name));
    if (missing.length > 0) problems.push({ id, missing });
  }
  return problems;
}

/**
 * Whether a directory can hold code served to browsers: no one but this user (or root) can change what is in it,
 * which an ancestor writable by others, without the sticky bit, would allow by renaming it away. Always true where
 * files have no owner, as on Windows.
 */
async function trusted(directory: string, own: boolean): Promise<boolean> {
  const uid = process.getuid?.();
  if (uid === undefined) return true;
  const link = await lstat(directory);
  if (own) return link.isDirectory() && link.uid === uid;
  // An ancestor may be a symbolic link, as `/var` is on macOS, when its owner is trusted too.
  if (link.uid !== uid && link.uid !== 0) return false;
  const target = link.isSymbolicLink() ? await stat(directory) : link;
  if (!target.isDirectory()) return false;
  if (target.uid !== uid && target.uid !== 0) return false;
  return (target.mode & 0o022) === 0 || (target.mode & 0o1000) !== 0;
}

/**
 * The cache directory when it is safe to use, created private to this user; otherwise, such as when another user of
 * the machine created it first in the shared temporary directory, a new private directory that lasts until restart.
 */
async function privateDirectory(directory: string): Promise<string> {
  try {
    let ancestor = path.dirname(path.resolve(directory));
    const ancestors: string[] = [];
    for (;;) {
      ancestors.push(ancestor);
      const parent = path.dirname(ancestor);
      if (parent === ancestor) break;
      ancestor = parent;
    }
    for (const candidate of ancestors) {
      const exists = await lstat(candidate).then(
        () => true,
        () => false,
      );
      if (exists && !(await trusted(candidate, false)))
        throw new Error('untrusted');
    }
    await mkdir(directory, { recursive: true, mode: 0o700 });
    if (!(await trusted(directory, true))) throw new Error('untrusted');
    await chmod(directory, 0o700);
    return directory;
  } catch {
    return mkdtemp(path.join(tmpdir(), 'nocobase-runtime-modules-'));
  }
}

/** The installed version of each bundled package: an upgrade changes what is compiled in, and so the build. */
async function bundledVersions(
  bundle: RuntimeModuleBundle,
): Promise<[string, string | null][]> {
  const versions: [string, string | null][] = [];
  for (const name of bundle.packages) {
    let version: string | null = null;
    for (let directory = bundle.resolveDir; ;) {
      const text = await readFile(
        path.join(directory, 'node_modules', name, 'package.json'),
        'utf8',
      ).catch(() => undefined);
      if (text !== undefined) {
        try {
          const parsed = JSON.parse(text) as { version?: unknown };
          version = typeof parsed.version === 'string' ? parsed.version : null;
        } catch {
          version = null;
        }
        break;
      }
      const parent = path.dirname(directory);
      if (parent === directory) break;
      directory = parent;
    }
    versions.push([name, version]);
  }
  return versions;
}

export interface RuntimeModuleCompilerOptions {
  readonly manifest: RuntimeModulesManifestSource;
  /** The application's public mount path, such as `/main`; the shims are addressed under it. */
  readonly publicBasePath: string;
  /**
   * Where builds are kept between restarts. Used only when no other user can change it; otherwise builds go to a new
   * private directory.
   */
  readonly cacheDir: string;
  /** How many builds stay in memory. */
  readonly memoryEntries?: number;
}

interface StoredBuild {
  readonly hash: string;
  readonly id: string;
  readonly baseUrl: string;
  readonly entries: RuntimeModuleBuild['entries'];
  readonly imports: RuntimeModuleBuild['imports'];
  readonly files: readonly {
    readonly path: string;
    readonly contentType: string;
  }[];
}

export class RuntimeModuleCompiler {
  private readonly builds = new Map<string, Promise<RuntimeModuleBuild>>();
  private readonly require = createRequire(import.meta.url);
  private cacheRoot: Promise<string> | undefined;
  private readonly versions = new Map<
    string,
    Promise<[string, string | null][]>
  >();

  public constructor(private readonly options: RuntimeModuleCompilerOptions) {}

  private basePath(): string {
    const base = this.options.publicBasePath.replace(/\/+$/, '');
    return base === '' || base.startsWith('/') ? base : `/${base}`;
  }

  private async requireManifest(): Promise<{
    manifest: RuntimeModulesManifest;
    digest: string;
  }> {
    const loaded = await this.options.manifest.load();
    if (!loaded)
      throw new RuntimeModulesUnavailableError(
        'This application was built without runtime modules: rebuild it with the runtimeModules Vite plugin of @nocobase/dev-config.',
      );
    return loaded;
  }

  /** The build of `source`, compiled when no cache holds it; at most one compilation per build at a time. */
  public async compile(
    source: RuntimeModuleSource,
  ): Promise<RuntimeModuleBuild> {
    const { manifest, digest } = await this.requireManifest();
    const hash = runtimeModuleHash(source.files);
    const key = createHash('sha256')
      .update(
        JSON.stringify([
          source.scope,
          hash,
          source.entries,
          source.publicPath,
          source.bundle ? await this.bundledVersions(source.bundle) : [],
          source.componentsDir ?? null,
          // `null` generates no stylesheet; only an absent option means the default.
          source.stylesheet === undefined ? 'styles.css' : source.stylesheet,
          source.styleScope ?? null,
          digest,
          this.basePath(),
        ]),
      )
      .digest('hex');
    const cached = this.builds.get(key);
    if (cached) {
      this.builds.delete(key);
      this.builds.set(key, cached);
      return cached;
    }
    const build = this.readStored(key).then(
      (stored) => stored ?? this.compileNow(source, hash, manifest, key),
    );
    this.builds.set(key, build);
    // A source that does not compile keeps failing until the source, manifest or options change, and those change the
    // key: remembered, so a broken version is not compiled again for every page that shows it. Anything else, such as
    // a full disk, is tried again.
    build.catch((error: unknown) => {
      if (
        !(error instanceof RuntimeModuleCompileError) &&
        this.builds.get(key) === build
      )
        this.builds.delete(key);
    });
    const limit = this.options.memoryEntries ?? 200;
    while (this.builds.size > limit) {
      const oldest = this.builds.keys().next().value;
      if (oldest === undefined) break;
      this.builds.delete(oldest);
    }
    return build;
  }

  /** Compiles each source ahead of its first request; failures are returned, not thrown. */
  public async precompile(
    sources: readonly RuntimeModuleSource[],
  ): Promise<
    { readonly source: RuntimeModuleSource; readonly error: unknown }[]
  > {
    const failures: { source: RuntimeModuleSource; error: unknown }[] = [];
    for (const source of sources) {
      try {
        await this.compile(source);
      } catch (error) {
        failures.push({ source, error });
      }
    }
    return failures;
  }

  /** The current manifest; none when the application was built without runtime modules. */
  public async manifest(): Promise<RuntimeModulesManifest | undefined> {
    return (await this.options.manifest.load())?.manifest;
  }

  private root(): Promise<string> {
    return (this.cacheRoot ??= privateDirectory(this.options.cacheDir));
  }

  /** Read once per bundle directory: a plugin's dependencies change only with a restart. */
  private bundledVersions(
    bundle: RuntimeModuleBundle,
  ): Promise<[string, string | null][]> {
    const id = JSON.stringify([bundle.resolveDir, bundle.packages]);
    let versions = this.versions.get(id);
    if (!versions) {
      versions = bundledVersions(bundle);
      this.versions.set(id, versions);
    }
    return versions;
  }

  private async directory(key: string): Promise<string> {
    return path.join(await this.root(), key.slice(0, 2), key);
  }

  private async readStored(
    key: string,
  ): Promise<RuntimeModuleBuild | undefined> {
    const directory = await this.directory(key);
    let stored: StoredBuild;
    try {
      stored = JSON.parse(
        await readFile(path.join(directory, 'build.json'), 'utf8'),
      ) as StoredBuild;
    } catch {
      return undefined;
    }
    const files = new Map<string, RuntimeModuleFile>();
    try {
      for (const file of stored.files)
        files.set(file.path, {
          contents: await readFile(path.join(directory, 'files', file.path)),
          contentType: file.contentType,
        });
    } catch {
      return undefined;
    }
    if (typeof stored.id !== 'string') return undefined;
    return {
      hash: stored.hash,
      id: stored.id,
      baseUrl: stored.baseUrl,
      entries: stored.entries,
      imports: stored.imports,
      files,
    };
  }

  private async store(key: string, build: RuntimeModuleBuild): Promise<void> {
    const directory = await this.directory(key);
    const staging = `${directory}.${process.pid}.${Date.now()}.tmp`;
    try {
      for (const [file, content] of build.files) {
        const target = path.join(staging, 'files', file);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, content.contents);
      }
      const stored: StoredBuild = {
        hash: build.hash,
        id: build.id,
        baseUrl: build.baseUrl,
        entries: build.entries,
        imports: build.imports,
        files: [...build.files].map(([file, content]) => ({
          path: file,
          contentType: content.contentType,
        })),
      };
      await writeFile(path.join(staging, 'build.json'), JSON.stringify(stored));
      await mkdir(path.dirname(directory), { recursive: true });
      await rm(directory, { recursive: true, force: true });
      await rename(staging, directory);
    } catch {
      // The local cache only saves compiling again after a restart.
      await rm(staging, { recursive: true, force: true }).catch(
        () => undefined,
      );
    }
  }

  private async compileNow(
    source: RuntimeModuleSource,
    hash: string,
    manifest: RuntimeModulesManifest,
    key: string,
  ): Promise<RuntimeModuleBuild> {
    const esbuild = await import('esbuild');
    const base = this.basePath();
    const runtimeBase = `${base}/runtime-modules/`;
    const id = key.slice(0, 16);
    const baseUrl = `${base}${source.publicPath.replace(/\/+$/, '')}/${hash}/${id}`;
    const shims = new Map<string, string>();
    const shimOf = (id: string): string | undefined => {
      const module = Object.hasOwn(manifest.modules, id)
        ? manifest.modules[id]
        : undefined;
      if (!module) return undefined;
      const url = `${runtimeBase}${module.shim}`;
      shims.set(url, id);
      return url;
    };
    const files = source.files;
    const componentsDir = (source.componentsDir ?? 'components/ui').replace(
      /\/+$/,
      '',
    );
    const bundled = source.bundle?.packages ?? [];
    const findFile = (base: string): string | undefined =>
      [
        base,
        ...CODE_EXTENSIONS.map((extension) => `${base}${extension}`),
        ...CODE_EXTENSIONS.map((extension) => `${base}/index${extension}`),
      ].find((candidate) => Object.hasOwn(files, candidate));
    for (const entry of source.entries)
      if (!Object.hasOwn(files, entry))
        throw new RuntimeModuleCompileError([
          {
            file: entry,
            line: null,
            column: null,
            message: 'The entry is not a file of the source.',
          },
        ]);

    const result = await esbuild
      .build({
        entryPoints: [...source.entries],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'browser',
        target: 'es2022',
        splitting: true,
        minify: true,
        sourcemap: 'external',
        metafile: true,
        outdir: '/out',
        outbase: '.',
        entryNames: '[dir]/[name]',
        chunkNames: 'chunks/[hash]',
        jsx: 'automatic',
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
        plugins: [
          {
            name: 'nocobase-runtime-source',
            setup(build) {
              build.onResolve({ filter: /.*/ }, async (args) => {
                if (args.pluginData === RESOLVING_BUNDLED) return undefined;
                if (args.kind === 'entry-point')
                  return { path: args.path, namespace: SOURCE_NAMESPACE };
                // Shared modules stay shared from anywhere, inside a bundled package too.
                const shim = shimOf(args.path);
                if (shim) return { path: shim, external: true };
                if (args.namespace !== SOURCE_NAMESPACE) return undefined;
                if (args.path.startsWith('./') || args.path.startsWith('../')) {
                  const target = path.posix.normalize(
                    path.posix.join(
                      path.posix.dirname(args.importer),
                      args.path,
                    ),
                  );
                  const file = target.startsWith('../')
                    ? undefined
                    : findFile(target);
                  if (file) {
                    const extension = path.posix.extname(file);
                    if (LOADERS[extension])
                      return { path: file, namespace: SOURCE_NAMESPACE };
                    const url = source.assetUrl?.(file);
                    if (url)
                      return {
                        path: file,
                        namespace: ASSET_NAMESPACE,
                        pluginData: url,
                      };
                  }
                  return {
                    errors: [
                      {
                        text: file
                          ? `"${args.path}" cannot be imported by runtime code.`
                          : `"${args.path}" is not a file of this source.`,
                      },
                    ],
                  };
                }
                const component = /^#components\/ui\/([a-z0-9-]+)$/.exec(
                  args.path,
                );
                if (component) {
                  const carried = findFile(`${componentsDir}/${component[1]}`);
                  if (carried)
                    return { path: carried, namespace: SOURCE_NAMESPACE };
                  return {
                    errors: [
                      {
                        text: `The component "${component[1]}" is neither installed in the application nor carried in ${componentsDir}/.`,
                      },
                    ],
                  };
                }
                if (
                  source.bundle &&
                  bundled.some(
                    (name) =>
                      args.path === name || args.path.startsWith(`${name}/`),
                  )
                ) {
                  const resolved = await build.resolve(args.path, {
                    kind: args.kind,
                    resolveDir: source.bundle.resolveDir,
                    pluginData: RESOLVING_BUNDLED,
                  });
                  if (resolved.errors.length > 0)
                    return { errors: resolved.errors };
                  return { path: resolved.path, namespace: 'file' };
                }
                return {
                  errors: [
                    {
                      text: `"${args.path}" is not available to runtime code: the application does not share it and it is not bundled.`,
                    },
                  ],
                };
              });
              build.onLoad(
                { filter: /.*/, namespace: SOURCE_NAMESPACE },
                (args) => ({
                  contents: files[args.path] ?? '',
                  loader: LOADERS[path.posix.extname(args.path)] ?? 'tsx',
                  resolveDir: '/',
                }),
              );
              build.onLoad(
                { filter: /.*/, namespace: ASSET_NAMESPACE },
                (args) => ({
                  contents: `export default ${JSON.stringify(args.pluginData)};`,
                  loader: 'js',
                }),
              );
            },
          },
        ],
      })
      .catch((error: { errors?: readonly import('esbuild').Message[] }) => {
        if (error.errors)
          return { errors: error.errors, outputFiles: undefined };
        throw error;
      });
    if (result.errors.length > 0 || !result.outputFiles)
      throw new RuntimeModuleCompileError(
        result.errors.map((message) => ({
          file:
            message.location?.file.replace(/^nocobase-runtime-[a-z]+:/, '') ??
            null,
          line: message.location?.line ?? null,
          column: message.location ? message.location.column + 1 : null,
          message: message.text,
        })),
      );

    const output = new Map<string, RuntimeModuleFile>();
    const scripts: string[] = [];
    for (const file of result.outputFiles) {
      const relative = path.posix.relative(
        '/out',
        file.path.split(path.sep).join('/'),
      );
      output.set(relative, {
        contents: file.contents,
        contentType: contentTypeOf(relative),
      });
      if (relative.endsWith('.js')) scripts.push(file.text);
    }

    const stylesheet =
      source.stylesheet === undefined ? 'styles.css' : source.stylesheet;
    let css: string | null = null;
    if (stylesheet && manifest.theme) {
      const generated = await this.generateStyles(source.files);
      const text =
        generated !== null && source.styleScope
          ? scopeStyles(generated, source.styleScope)
          : generated;
      if (text !== null) {
        output.set(stylesheet, {
          contents: Buffer.from(text),
          contentType: contentTypeOf(stylesheet),
        });
        css = `${baseUrl}/${stylesheet}`;
      }
    }
    const entries: Record<string, { js: string; css: string | null }> = {};
    for (const entry of source.entries) {
      const js = `${entry.slice(0, -path.posix.extname(entry).length)}.js`;
      entries[entry] = { js: `${baseUrl}/${js}`, css };
    }
    const dynamic = Object.values(result.metafile?.outputs ?? {}).flatMap(
      (file) =>
        file.imports
          .filter((item) => item.kind === 'dynamic-import' && item.external)
          .map((item) => item.path),
    );
    const build: RuntimeModuleBuild = {
      hash,
      id,
      baseUrl,
      files: output,
      entries,
      imports: readImports(scripts, shims, dynamic),
    };
    await this.store(key, build);
    return build;
  }

  private themeFile: Promise<string | null> | undefined;
  private themeDigest: string | undefined;

  /** The theme, with `tailwindcss` resolved from here, written where Tailwind can reference it. */
  private async theme(): Promise<string | null> {
    const text = await this.options.manifest.theme();
    if (text === undefined) return null;
    const digest = createHash('sha256').update(text).digest('hex').slice(0, 16);
    if (this.themeFile && this.themeDigest === digest) return this.themeFile;
    this.themeDigest = digest;
    this.themeFile = (async () => {
      const tailwind = this.require.resolve('tailwindcss/index.css');
      const resolved = text.replace(
        /^(\s*@import\s+)(['"])tailwindcss\2/gm,
        (_match, prefix: string) => `${prefix}${JSON.stringify(tailwind)}`,
      );
      const file = path.join(await this.root(), 'theme', `${digest}.css`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, resolved);
      return file;
    })();
    return this.themeFile;
  }

  private async generateStyles(
    files: Readonly<Record<string, string>>,
  ): Promise<string | null> {
    const theme = await this.theme();
    if (!theme) return null;
    const [{ compile }, { Scanner }] = await Promise.all([
      import('@tailwindcss/node'),
      import('@tailwindcss/oxide'),
    ]);
    const compiler = await compile(
      `@reference ${JSON.stringify(theme)};\n@tailwind utilities;\n`,
      { base: path.dirname(theme), onDependency: () => undefined },
    );
    const candidates = new Scanner({}).scanFiles(
      Object.entries(files)
        .filter(([file]) => /\.(?:tsx|ts|jsx|js)$/.test(file))
        .map(([file, content]) => ({
          content,
          extension: path.posix.extname(file).slice(1),
        })),
    );
    return compiler.build(candidates);
  }
}
