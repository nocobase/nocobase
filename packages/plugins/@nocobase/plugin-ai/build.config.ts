import { defineConfig } from '@nocobase/build';
import { build } from 'esbuild';
import fg from 'fast-glob';
import fs from 'fs-extra';
import path from 'path';

const DOCS_SOURCE_DIR = path.resolve(__dirname, '../../../../docs/docs/en');
const DOCS_DIST_DIR = path.resolve(__dirname, 'dist/ai/docs/nocobase');

async function bundleJustBash(distPath: string) {
  // just-bash 3.6.4 exposes dist/bundle/index.cjs but does not export its package.json.
  const entry = require.resolve('just-bash');
  const source = path.resolve(path.dirname(entry), '../..');
  const target = path.join(distPath, 'node_modules/just-bash');
  const { name, version, license, types } = await fs.readJson(path.join(source, 'package.json'));

  // run uses createRequire(import.meta.url), which also accepts an absolute filename.
  await build({
    entryPoints: [entry],
    outfile: path.join(target, 'index.cjs'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    define: { 'import.meta.url': '__filename' },
    legalComments: 'eof',
    minify: true,
  });

  // DocsFsCache references just-bash types. Keep the declarations without shipping the compiler.
  const files = await fg(['LICENSE', 'dist/**/*.d.ts'], { cwd: source });
  await Promise.all(files.map((file) => fs.copy(path.join(source, file), path.join(target, file))));

  // slice() returns Uint8Array on TS 5.1 and Uint8Array<ArrayBuffer> on TS 5.7+.
  const fetchTypes = path.join(target, 'dist/network/fetch.d.ts');
  const declaration = await fs.readFile(fetchTypes, 'utf8');
  await fs.writeFile(fetchTypes, declaration.replace('Uint8Array<ArrayBuffer>', 'ReturnType<Uint8Array["slice"]>'));

  // The server dependency builder reuses packages with a matching version, skipping its ncc pass.
  await fs.writeJson(path.join(target, 'package.json'), { name, version, license, types, main: 'index.cjs' });
}

export default defineConfig({
  beforeBuild: async () => {
    const distPath = path.resolve(__dirname, 'dist');
    await fs.remove(distPath);
    await bundleJustBash(distPath);
  },

  afterBuild: async (log) => {
    log('copying markdown files from src/server to dist/server');
    await fs.copy(
      path.resolve(__dirname, 'src/server/ai-employees'),
      path.resolve(__dirname, 'dist/server/ai-employees'),
      {
        overwrite: true,
        filter: (src) => {
          // Keep directory structure and only copy .md files
          if (fs.lstatSync(src).isDirectory()) return true;
          return src.endsWith('.md');
        },
      },
    );

    if (await fs.pathExists(DOCS_SOURCE_DIR)) {
      log('copying NocoBase documentation files to dist/ai/docs/nocobase');
      await fs.copy(DOCS_SOURCE_DIR, DOCS_DIST_DIR, {
        overwrite: true,
        filter: (src) => {
          if (fs.lstatSync(src).isDirectory()) return true;
          return /\.(md|mdx)$/i.test(src);
        },
      });
    } else {
      log(`skipping NocoBase documentation copy, source directory not found: ${DOCS_SOURCE_DIR}`);
    }

    log('remove zod src dir');
    fg.sync('**/zod/src', {
      cwd: path.resolve(__dirname, 'dist', 'node_modules'),
      absolute: true,
      onlyDirectories: true,
    })
      .filter((dir) => dir.endsWith('/node_modules/zod/src'))
      .forEach((dir) => fs.rmSync(dir, { recursive: true, force: true }));
  },
});
