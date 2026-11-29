import { Buffer } from 'node:buffer';
import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { URL } from 'node:url';
import { developmentAssets } from './runtime-development.mjs';
import { runtimeStyles } from './runtime-styles.mjs';
import { componentDeclarations } from './runtime-declarations.mjs';

const registryId = 'virtual:nocobase/runtime-modules';
const contributionName = 'nocobase-runtime-module-contribution';
const proxyPrefix = '\0nocobase:shared:';

function assetName(id) {
  // Hex keeps aliases such as #components and scoped package names URL-safe.
  return 'runtime-modules/shared/' + Buffer.from(id).toString('hex') + '.js';
}

async function sharedImports(root, contributions) {
  const require = createRequire(path.join(root, 'package.json'));
  const baseUi = JSON.parse(
    await readFile(require.resolve('@base-ui/react/package.json'), 'utf8'),
  );
  const ids = [
    'react',
    'react/jsx-runtime',
    'react-day-picker',
    'cn',
    'class-variance-authority',
  ];
  for (const key of Object.keys(baseUi.exports)) {
    if (key.startsWith('./') && key !== './package.json')
      ids.push('@base-ui/react/' + key.slice(2));
  }
  const components = await readdir(path.join(root, 'client/components/ui'), {
    withFileTypes: true,
  }).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const sources = new Map(ids.map((id) => [id, id]));
  for (const entry of components) {
    if (entry.isFile() && entry.name.endsWith('.tsx')) {
      sources.set(
        '#components/ui/' + entry.name.slice(0, -4),
        path.join(root, 'client/components/ui', entry.name),
      );
    }
  }
  for (const modules of contributions) {
    for (const [id, source] of Object.entries(modules)) {
      if (sources.has(id)) throw new Error('Duplicate shared module: ' + id);
      sources.set(id, source);
    }
  }
  return sources;
}

/** Return this Vite contribution from a registered client plugin's Vite hook. */
export function contributeRuntimeModules(modules) {
  return { name: contributionName, api: { modules } };
}

/** Build the host registry and the public ESM adapters consumed by runtime-compiled modules. */
export function runtimeModulesPlugin(options = {}) {
  let root;
  let sources;
  let building;
  let publicBase;
  let resolveStyle;
  let development;
  let allContributions;
  const chunks = new Map();
  return {
    name: 'nocobase-runtime-modules',
    apply(config) {
      return !config.build?.lib && !config.build?.ssr;
    },
    async configResolved(config) {
      root = config.root;
      building = config.command === 'build';
      publicBase =
        building && /^https?:\/\//u.test(config.base) ? config.base : undefined;
      resolveStyle = config.createResolver({
        conditions: ['style'],
        mainFields: ['style'],
        extensions: ['.css', '.mjs', '.js'],
        tryIndex: true,
        preferRelative: true,
      });
      const contributions = config.plugins
        .filter((plugin) => plugin.name === contributionName)
        .map((plugin) => plugin.api.modules);
      allContributions = Object.assign({}, options.modules, ...contributions);
      sources = await sharedImports(root, [
        options.modules ?? {},
        ...contributions,
      ]);
    },
    configureServer(server) {
      development = developmentAssets(server, () =>
        runtimeModulesPlugin({ ...options, modules: allContributions }),
      );
    },
    buildStart() {
      chunks.clear();
    },
    resolveId(id) {
      if (id === registryId) return '\0' + id;
      if (id.startsWith(proxyPrefix)) return id;
    },
    transform(code, id) {
      if (id === path.join(root, 'client/index.tsx')) {
        return {
          code: 'import ' + JSON.stringify(registryId) + ';\n' + code,
          map: null,
        };
      }
    },
    async load(id) {
      if (id === '\0' + registryId) {
        if (building) {
          for (const key of sources.keys()) {
            chunks.set(
              key,
              this.emitFile({
                type: 'chunk',
                id: proxyPrefix + key,
                preserveSignature: 'strict',
              }),
            );
          }
        }
        const entries = Array.from(
          sources.keys(),
          (key) =>
            '[' +
            JSON.stringify(key) +
            ', () => import(' +
            JSON.stringify(proxyPrefix + key) +
            ')]',
        );
        return [
          'const modules = new Map([' + entries.join(',\n') + ']);',
          'globalThis.__NB_SHARED__ = { load(id) {',
          '  const load = modules.get(id);',
          '  if (!load) throw new Error("Unknown shared module: " + id);',
          '  return load();',
          '} };',
        ].join('\n');
      }
      if (!id.startsWith(proxyPrefix)) return;
      const key = id.slice(proxyPrefix.length);
      const source = sources.get(key);
      if (!source) this.error('Unknown shared module: ' + key);
      if (key === 'react' || key === 'react/jsx-runtime') {
        const require = createRequire(path.join(root, 'package.json'));
        const names = Object.keys(require(key)).filter(
          (name) => /^[A-Za-z_$][\w$]*$/.test(name) && name !== 'default',
        );
        return (
          'import api from ' +
          JSON.stringify(source) +
          ';\nexport default api;\n' +
          names
            .map(
              (name) =>
                'export const ' +
                name +
                ' = api[' +
                JSON.stringify(name) +
                '];',
            )
            .join('\n')
        );
      }
      let proxy = 'export * from ' + JSON.stringify(source) + ';';
      if (building) {
        const resolved = await this.resolve(
          source,
          path.join(root, 'client/index.tsx'),
        );
        if (!resolved) this.error('Cannot resolve shared module: ' + id);
        const info = await this.load(resolved);
        if (info.hasDefaultExport)
          proxy += '\nexport { default } from ' + JSON.stringify(source) + ';';
      }
      if (
        !building &&
        development &&
        (await development()).manifest.modules[key]?.exports.includes('default')
      )
        proxy += '\nexport { default } from ' + JSON.stringify(source) + ';';
      return proxy;
    },
    async generateBundle(_options, bundle) {
      if (!chunks.size) return;
      const stylePath = path.resolve(
        root,
        options.styles ?? 'client/styles.css',
      );
      let styles;
      try {
        const snapshot = await runtimeStyles(stylePath, resolveStyle, (file) =>
          this.addWatchFile(file),
        );
        for (const [fileName, source] of snapshot.assets)
          this.emitFile({ type: 'asset', fileName, source });
        styles = snapshot.entry;
      } catch (error) {
        if (
          options.styles ||
          error.code !== 'ENOENT' ||
          error.path !== stylePath
        )
          throw error;
      }
      const registry = Object.create(null);
      const recipes = JSON.parse(
        await readFile(
          new URL('./registry/base-nova.json', import.meta.url),
          'utf8',
        ),
      );
      for (const [name, item] of Object.entries(recipes)) {
        const fileName = 'runtime-modules/registry/' + name + '.json';
        this.emitFile({
          type: 'asset',
          fileName,
          source: JSON.stringify(item),
        });
        registry[name] = fileName;
      }
      this.emitFile({
        type: 'asset',
        fileName: 'runtime-modules/registry/LICENSE.md',
        source: await readFile(
          new URL('./registry/LICENSE.md', import.meta.url),
          'utf8',
        ),
      });
      const modules = Object.create(null);
      const { assets, entries } = componentDeclarations(root, sources);
      for (const [fileName, source] of assets)
        this.emitFile({ type: 'asset', fileName, source });
      const paths = Object.fromEntries(
        [...entries]
          .filter(([name]) => !path.isAbsolute(name))
          .map(([name, loc]) => [
            name,
            ['./' + path.posix.relative('runtime-modules/types', loc)],
          ]),
      );
      paths['*'] = ['./dependencies/*', './dependencies/@types/*'];
      for (const [id, ref] of chunks) {
        const chunk = bundle[this.getFileName(ref)];
        if (chunk?.type !== 'chunk')
          this.error('Missing shared module chunk: ' + id);
        const names = [...chunk.exports].sort();
        const exports = names.map(
          (name, i) =>
            'const value' +
            i +
            ' = api[' +
            JSON.stringify(name) +
            ']; export { value' +
            i +
            ' as ' +
            JSON.stringify(name) +
            ' };',
        );
        const fileName = assetName(id);
        this.emitFile({
          type: 'asset',
          fileName,
          source:
            'const api = await globalThis.__NB_SHARED__.load(' +
            JSON.stringify(id) +
            ');\n' +
            exports.join('\n'),
        });
        const source = sources.get(id);
        let types = entries.get(source);
        if (!types) {
          if (path.isAbsolute(source))
            throw new Error(
              'Shared modules with absolute paths require TypeScript source: ' +
                source,
            );
          types = fileName
            .replace('/shared/', '/types/')
            .replace(/\.js$/u, '.d.ts');
          const declaration =
            id === 'react'
              ? 'import React = require("react"); export = React;'
              : 'export * from ' +
                JSON.stringify(source) +
                ';' +
                (names.includes('default')
                  ? '\nexport { default } from ' + JSON.stringify(source) + ';'
                  : '');
          this.emitFile({
            type: 'asset',
            fileName: types,
            source: declaration,
          });
        }
        if (id !== source || entries.has(source))
          paths[id] = [
            './' + path.posix.relative('runtime-modules/types', types),
          ];
        modules[id] = { file: fileName, exports: names, types };
      }
      this.emitFile({
        type: 'asset',
        fileName: 'runtime-modules/types/tsconfig.json',
        source: JSON.stringify({ compilerOptions: { paths } }),
      });
      this.emitFile({
        type: 'asset',
        fileName: 'runtime-modules/manifest.json',
        source: JSON.stringify({ modules, styles, registry, publicBase }),
      });
    },
  };
}
