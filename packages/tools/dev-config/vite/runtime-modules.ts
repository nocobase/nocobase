// Shares the application's modules with code the server compiles and the browser loads at run time, such as an
// approval's node pages: that code imports `react` or `#components/ui/button` and gets the application's own instance,
// so one page never holds two copies of React, and rebuilding the application never breaks code compiled before.
//
// - A registry module, injected into the page, maps each shared id to a dynamic import of it and installs itself as
//   `globalThis.__NB_SHARED__`. Nothing is downloaded until runtime code imports it.
// - A shim per shared module, at a stable address under `runtime-modules/shared/`, loads it through the registry and
//   re-exports the names it had at build time. Compiled runtime code imports the shims, never the application's
//   content-hashed chunks.
// - `runtime-modules/manifest.json` lists the shims and their export names, the theme the server generates runtime
//   utilities against, the shared modules' declarations, and the UI Registry snapshot.
//
// Plugins share modules of their own through a Vite plugin whose `api.nocobaseSharedModules` maps each id to what to
// import; the approval plugin shares `@nocobase/approval-ui` this way.
import path from 'node:path';
import type { Plugin, ResolvedConfig, ViteDevServer } from 'vite';

import {
  collectSharedModules,
  createRuntimeModulesOutput,
  registrySource,
  RUNTIME_MODULES_DIR,
  type SharedModule,
  type SharedModuleSource,
} from './runtime-modules-output.js';

export {
  analyzeSharedModules,
  collectSharedModules,
  createRuntimeModulesOutput,
  DEFAULT_SHARED_PACKAGES,
  inlineTheme,
  registrySource,
  RUNTIME_MODULES_DIR,
  SHARED_REGISTRY_GLOBAL,
  shimFileName,
  shimSource,
  type RuntimeModulesManifest,
  type SharedModule,
  type SharedModuleSource,
} from './runtime-modules-output.js';

/** What a plugin exposes on its Vite plugin's `api` to share modules with runtime code. */
export interface RuntimeModulesContributionApi {
  readonly nocobaseSharedModules: Readonly<
    Record<string, string | SharedModuleSource>
  >;
}

export interface RuntimeModulesPluginOptions {
  /** The application root; defaults to Vite's `root`. */
  readonly appRoot?: string;
  /** The installed shadcn components, relative to the root. */
  readonly componentsDir?: string;
  /** The styles entry, relative to the root. */
  readonly styles?: string;
  /** The UI Registry snapshot directory, relative to the root. */
  readonly registryDir?: string;
  /** The shared packages; defaults to {@link DEFAULT_SHARED_PACKAGES} and the `@base-ui/react` primitives. */
  readonly packages?: readonly string[];
}

const REGISTRY_ID = '/@nocobase/runtime-modules/registry';
const RESOLVED_REGISTRY_ID = '\0nocobase-runtime-modules-registry';

function contributionsOf(
  config: ResolvedConfig,
): Record<string, SharedModuleSource> {
  const contributions: Record<string, SharedModuleSource> = {};
  for (const plugin of config.plugins) {
    const api = (plugin as { api?: Partial<RuntimeModulesContributionApi> })
      .api;
    const shared = api?.nocobaseSharedModules;
    if (!shared) continue;
    for (const [id, source] of Object.entries(shared)) {
      if (Object.hasOwn(contributions, id))
        throw new Error(
          `The shared module "${id}" is contributed by two plugins (the second is ${plugin.name}).`,
        );
      contributions[id] =
        typeof source === 'string' ? { import: source } : source;
    }
  }
  return contributions;
}

export function runtimeModules(
  options: RuntimeModulesPluginOptions = {},
): Plugin {
  let config: ResolvedConfig;
  let appRoot = '';
  let modules: Promise<SharedModule[]> | undefined;
  let output: ReturnType<typeof createRuntimeModulesOutput> | undefined;
  const paths = () => ({
    componentsDir: path.resolve(
      appRoot,
      options.componentsDir ?? 'client/components/ui',
    ),
    styles: path.resolve(appRoot, options.styles ?? 'client/styles.css'),
    registryDir: path.resolve(appRoot, options.registryDir ?? 'ui-registry'),
  });
  const sharedModules = () =>
    (modules ??= collectSharedModules({
      appRoot,
      componentsDir: paths().componentsDir,
      ...(options.packages ? { packages: options.packages } : {}),
      contributions: contributionsOf(config),
    }));
  const runtimeOutput = () =>
    (output ??= sharedModules().then((list) =>
      createRuntimeModulesOutput({
        appRoot,
        modules: list,
        styles: paths().styles,
        registryDir: paths().registryDir,
      }),
    ));
  const invalidate = (server?: ViteDevServer) => {
    modules = undefined;
    output = undefined;
    const registry = server?.moduleGraph.getModuleById(RESOLVED_REGISTRY_ID);
    if (server && registry) server.moduleGraph.invalidateModule(registry);
  };

  return {
    name: 'nocobase:runtime-modules',
    async config(userConfig) {
      // Pre-bundle the shared packages up front: the registry imports them dynamically, and discovering them only
      // when runtime code first loads one would reload the page in development.
      const root = path.resolve(
        options.appRoot ?? userConfig.root ?? process.cwd(),
      );
      const installed = await collectSharedModules({
        appRoot: root,
        componentsDir: path.resolve(root, '__none__'),
        ...(options.packages ? { packages: options.packages } : {}),
      });
      return {
        optimizeDeps: { include: installed.map((module) => module.id) },
      };
    },
    configResolved(resolved) {
      config = resolved;
      appRoot = path.resolve(options.appRoot ?? resolved.root);
    },
    resolveId(id) {
      const base = config.base;
      if (
        id === REGISTRY_ID ||
        (base !== '/' && id === `${base.replace(/\/$/, '')}${REGISTRY_ID}`)
      )
        return RESOLVED_REGISTRY_ID;
      return undefined;
    },
    async load(id) {
      if (id !== RESOLVED_REGISTRY_ID) return undefined;
      return registrySource(await sharedModules());
    },
    transformIndexHtml: {
      order: 'pre',
      handler() {
        return [
          {
            tag: 'script',
            attrs: { type: 'module', src: REGISTRY_ID },
            injectTo: 'head',
          },
        ];
      },
    },
    configureServer(server) {
      const { componentsDir, styles, registryDir } = paths();
      const watched = (file: string) =>
        file.startsWith(`${componentsDir}${path.sep}`) ||
        file.startsWith(`${registryDir}${path.sep}`) ||
        file === styles ||
        file.startsWith(`${path.dirname(styles)}${path.sep}theme${path.sep}`);
      server.watcher.on('add', (file) => {
        if (watched(file)) invalidate(server);
      });
      server.watcher.on('unlink', (file) => {
        if (watched(file)) invalidate(server);
      });
      server.watcher.on('change', (file) => {
        if (watched(file)) invalidate(server);
      });
      const prefix = `/${RUNTIME_MODULES_DIR}/`;
      server.middlewares.use((request, response, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        let pathname = url.pathname;
        const base = config.base.replace(/\/$/, '');
        if (base && pathname.startsWith(`${base}/`))
          pathname = pathname.slice(base.length);
        if (!pathname.startsWith(prefix)) return next();
        const file = decodeURIComponent(pathname.slice(prefix.length));
        runtimeOutput()
          .then(({ files }) => {
            const content = files.get(file);
            if (content === undefined) {
              response.statusCode = 404;
              response.end();
              return;
            }
            response.setHeader(
              'Content-Type',
              file.endsWith('.js')
                ? 'text/javascript; charset=utf-8'
                : file.endsWith('.json')
                  ? 'application/json; charset=utf-8'
                  : file.endsWith('.css')
                    ? 'text/css; charset=utf-8'
                    : 'text/plain; charset=utf-8',
            );
            response.setHeader('Cache-Control', 'no-cache');
            response.end(content);
          })
          .catch(next);
      });
    },
    async generateBundle() {
      // A library build is not a page: nothing loads runtime code into it.
      if (config.build.lib) return;
      const { files } = await runtimeOutput();
      for (const [file, source] of files)
        this.emitFile({
          type: 'asset',
          fileName: `${RUNTIME_MODULES_DIR}/${file}`,
          source,
        });
    },
  };
}
