import { createRequire } from 'node:module';
import { mkdir, writeFile, rename, readFile } from 'node:fs/promises';
import path from 'node:path';
import { URL, pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';

/** Vite serves browser modules directly in development. Build their export metadata using the same linker as production. */
export function developmentAssets(server, createPlugin, warm) {
  const { root, resolve, base } = server.config;
  const cache = path.join(root, 'node_modules/.cache/nocobase-runtime-ui');
  let snapshot;
  let build;
  let generation = 0;
  async function compile() {
    const require = createRequire(path.join(root, 'package.json'));
    const { build: viteBuild } = await import(
      pathToFileURL(require.resolve('vite')).href
    );
    const built = await viteBuild({
      root,
      configFile: false,
      publicDir: false,
      logLevel: 'silent',
      resolve: {
        alias: resolve.alias,
        conditions: resolve.conditions,
        dedupe: resolve.dedupe,
      },
      plugins: [createPlugin()],
      build: {
        minify: false,
        write: false,
        rollupOptions: { input: 'virtual:nocobase/runtime-modules' },
      },
    });
    const files = new Map();
    for (const asset of built.output)
      if (
        asset.type === 'asset' &&
        asset.fileName.startsWith('runtime-modules/')
      )
        files.set(asset.fileName, asset.source);
    const name = 'runtime-modules/manifest.json';
    const manifest = JSON.parse(files.get(name));
    async function save(key, source) {
      const file = path.join(cache, key);
      await mkdir(path.dirname(file), { recursive: true });
      const temporary = file + '.' + randomUUID();
      await writeFile(temporary, source);
      await rename(temporary, file);
    }
    // Publish the manifest after its dependencies for the running server-side compiler.
    await Promise.all(
      [...files]
        .filter(([key]) => key !== name)
        .map(([key, source]) => save(key, source)),
    );
    await save(name, files.get(name));
    return { files, manifest };
  }
  async function ready() {
    if (snapshot) return snapshot;
    if (!build) {
      const revision = generation;
      build = compile()
        .then((result) => {
          if (generation === revision) snapshot = result;
          return result;
        })
        .finally(() => {
          build = undefined;
        });
    }
    return build;
  }
  // A plugin can publish its first module before anyone has requested a browser adapter.
  if (warm)
    server.httpServer?.once('listening', () => {
      void ready().catch((error) =>
        server.config.logger.error('Runtime module metadata: ' + error.message),
      );
    });
  function invalidate(file) {
    if (
      file.startsWith(root + path.sep) &&
      !file.includes(path.sep + 'node_modules' + path.sep) &&
      /\.(?:tsx?|jsx?|css|json|mjs)$/u.test(file)
    ) {
      generation++;
      snapshot = undefined;
    }
  }
  function catalogueChanged(file) {
    invalidate(file);
    if (
      path.dirname(file) === path.join(root, 'client/components/ui') &&
      file.endsWith('.tsx')
    )
      void server.restart();
  }
  server.watcher
    .on('add', catalogueChanged)
    .on('change', invalidate)
    .on('unlink', catalogueChanged);
  server.middlewares.use(async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://vite.invalid');
    let pathname = url.pathname;
    if (base !== '/' && pathname.startsWith(base))
      pathname = '/' + pathname.slice(base.length);
    if (!pathname.startsWith('/runtime-modules/')) return next();
    try {
      const file = pathname.slice(1);
      const value = (await ready()).files.get(file);
      if (value === undefined) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Content-Type',
        file.endsWith('.js')
          ? 'text/javascript'
          : file.endsWith('.json')
            ? 'application/json'
            : file.endsWith('.css')
              ? 'text/css'
              : 'text/plain',
      );
      res.end(value);
    } catch (error) {
      next(error);
    }
  });
  // Minimal Vite fixtures without a client entry do not need an SDK.
  void readFile(path.join(root, 'client/index.tsx'))
    .then(() => ready())
    .catch((error) => {
      if (error.code !== 'ENOENT')
        server.config.logger.error('Runtime modules: ' + error.message);
    });
  return ready;
}
