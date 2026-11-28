import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { build, transform, type Loader, type Plugin } from 'esbuild';
import { parse } from 'acorn';
import type {
  RuntimeModuleSource,
  RuntimeHostManifest,
  RuntimeModuleOutput,
} from './types.js';

const paths = path.posix;
const loaders: Readonly<Record<string, Loader>> = {
  '.ts': 'ts',
  '.tsx': 'tsx',
  '.js': 'js',
  '.jsx': 'jsx',
  '.json': 'json',
  '.mjs': 'js',
};
const require = createRequire(import.meta.url);

export function isModulePath(file: string): boolean {
  return Boolean(
    file &&
    !file.startsWith('/') &&
    !file.startsWith('../') &&
    file !== '.' &&
    file !== '..' &&
    !/[\\:#?%]/u.test(file) &&
    Array.from(file).every((character) => character.charCodeAt(0) >= 32) &&
    paths.normalize(file) === file,
  );
}
function localFile(
  files: RuntimeModuleSource['files'],
  name: string,
): string | undefined {
  const stem = name.replace(/\.(?:m?js|jsx)$/u, '');
  return [
    name,
    ...Object.keys(loaders).flatMap((extension) => [
      stem + extension,
      paths.join(name, 'index' + extension),
    ]),
  ].find((value) => Object.hasOwn(files, value));
}

/** Bundle in virtual namespaces. A package source never resolves against the server's filesystem. */
export async function bundleModules(
  source: RuntimeModuleSource,
  manifest: RuntimeHostManifest,
  publicBase: string,
): Promise<RuntimeModuleOutput> {
  const { files, entries, assets = {} } = source;
  const base = publicBase.endsWith('/') ? publicBase : publicBase + '/';
  const shared = new Map(
    Object.entries(manifest.modules).map(([id, mod]) => [base + mod.file, id]),
  );
  const lucideRoot = path.dirname(require.resolve('lucide-react/package.json'));
  const lucide = JSON.parse(
    await readFile(path.join(lucideRoot, 'package.json'), 'utf8'),
  ) as { module: string };
  const plugin: Plugin = {
    name: 'runtime-module-sources',
    setup(context) {
      context.onResolve({ filter: /.*/ }, (args) => {
        const id = args.path;
        if (args.kind === 'entry-point')
          return { path: id, namespace: 'source' };
        if (args.namespace === 'host') return { path: id, external: true };
        if (Object.hasOwn(manifest.modules, id))
          return { path: id, namespace: 'host', sideEffects: false };
        if (args.namespace === 'library' && id.startsWith('.')) {
          const local = paths.join(paths.dirname(args.importer), id);
          if (!isModulePath(local))
            throw new Error('Invalid bundled library import.');
          return { path: local, namespace: 'library', sideEffects: false };
        }
        if (id === 'lucide-react')
          return {
            path: lucide.module,
            namespace: 'library',
            sideEffects: false,
          };
        const local =
          id.startsWith('./') || id.startsWith('../')
            ? paths.join(paths.dirname(args.importer), id)
            : id.startsWith('#components/ui/')
              ? id.slice(1)
              : undefined;
        if (local && isModulePath(local)) {
          if (Object.hasOwn(assets, local))
            return { path: local, namespace: 'asset' };
          const match = localFile(files, local);
          if (match) return { path: match, namespace: 'source' };
        }
        throw new Error(
          'Unavailable runtime module ' + id + ' imported by ' + args.importer,
        );
      });
      context.onLoad({ filter: /.*/, namespace: 'source' }, async (args) => {
        const loader = loaders[paths.extname(args.path)];
        const contents = files[args.path];
        if (loader === 'json') return { contents, loader };
        // Erase types per file first. During linking, every surviving re-export must exist at runtime.
        const js = await transform(contents, {
          loader,
          sourcefile: args.path,
          format: 'esm',
          jsx: 'automatic',
          target: 'es2022',
          sourcemap: 'inline',
          tsconfigRaw: { compilerOptions: { verbatimModuleSyntax: true } },
        });
        return { contents: js.code, loader: 'js' };
      });
      context.onLoad({ filter: /.*/, namespace: 'asset' }, (args) => ({
        contents: 'export default ' + JSON.stringify(assets[args.path]),
        loader: 'js',
      }));
      context.onLoad({ filter: /.*/, namespace: 'library' }, async (args) => ({
        contents: await readFile(path.join(lucideRoot, args.path), 'utf8'),
        loader: 'js',
      }));
      context.onLoad({ filter: /.*/, namespace: 'host' }, (args) => {
        const mod = manifest.modules[args.path];
        return {
          contents:
            'export {' +
            mod.exports
              .map(
                (name) => JSON.stringify(name) + ' as ' + JSON.stringify(name),
              )
              .join(',') +
            '} from ' +
            JSON.stringify(base + mod.file) +
            ';',
          loader: 'js',
        };
      });
    },
  };
  if (
    [...Object.keys(files), ...Object.keys(assets)].some(
      (file) => !isModulePath(file),
    ) ||
    entries.some(
      (file) => !Object.hasOwn(files, file) || !loaders[paths.extname(file)],
    )
  )
    throw new Error('Invalid runtime source path.');
  const result = await build({
    entryPoints: entries.map((file) => ({
      in: file,
      out: file.slice(0, -paths.extname(file).length),
    })),
    plugins: [plugin],
    tsconfigRaw: { compilerOptions: { verbatimModuleSyntax: true } },
    bundle: true,
    splitting: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    target: 'es2022',
    minify: true,
    sourcemap: 'external',
    logLevel: 'silent',
    logOverride: {
      'unsupported-dynamic-import': 'error',
      'unsupported-require-call': 'error',
    },
    outdir: 'runtime-output',
    chunkNames: 'chunks/[hash]',
  });
  const output: Record<string, string> = {};
  const required = new Map<string, Set<string>>();
  for (const file of result.outputFiles) {
    const key = path
      .relative(path.resolve('runtime-output'), file.path)
      .split(path.sep)
      .join('/');
    output[key] = file.text;
    if (!key.endsWith('.js')) continue;
    const ast = parse(file.text, {
      sourceType: 'module',
      ecmaVersion: 'latest',
    });
    for (const node of ast.body) {
      if (
        node.type !== 'ImportDeclaration' &&
        node.type !== 'ExportNamedDeclaration' &&
        node.type !== 'ExportAllDeclaration'
      )
        continue;
      const id = shared.get(String(node.source?.value));
      if (!id) continue;
      const names = required.get(id) ?? new Set<string>();
      required.set(id, names);
      if (node.type === 'ExportAllDeclaration') {
        for (const name of manifest.modules[id].exports) names.add(name);
        continue;
      }
      for (const spec of node.specifiers) {
        if (spec.type === 'ImportDefaultSpecifier') names.add('default');
        else if (spec.type === 'ImportNamespaceSpecifier')
          for (const name of manifest.modules[id].exports) names.add(name);
        else {
          const ref =
            spec.type === 'ImportSpecifier' ? spec.imported : spec.local;
          names.add(ref.type === 'Identifier' ? ref.name : String(ref.value));
        }
      }
    }
  }
  return {
    files: output,
    required: Object.fromEntries(
      [...required].map(([id, names]) => [id, [...names].sort()]),
    ),
  };
}
