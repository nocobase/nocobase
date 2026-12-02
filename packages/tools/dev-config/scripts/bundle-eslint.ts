import { existsSync } from 'node:fs';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

/** The optional ESLint export owns its adapters. Their required peers stay out of Oxlint-only installs. */
export async function bundleEslint(
  packageRoot: string,
  staging: string,
): Promise<void> {
  const directory = path.join(staging, 'eslint');
  const { metafile } = await build({
    absWorkingDir: packageRoot,
    entryPoints: [path.join(directory, 'index.js')],
    bundle: true,
    allowOverwrite: true,
    outfile: path.join(directory, 'index.js'),
    platform: 'node',
    format: 'esm',
    target: 'node24',
    minify: true,
    keepNames: true,
    external: ['eslint', 'typescript', '@eslint/js'],
    banner: {
      js: 'import { createRequire as createLegacyRequire } from "node:module"; const require = createLegacyRequire(import.meta.url);',
    },
    metafile: true,
  });
  // The TypeScript source map describes the unbundled intermediate file.
  await rm(path.join(directory, 'index.js.map'), { force: true });

  const packages = new Set<string>();
  for (const input of Object.keys(metafile?.inputs ?? {})) {
    const absolute = path.resolve(packageRoot, input);
    const owner =
      /^(.*[/\\]node_modules[/\\](?:@[^/\\]+[/\\])?[^/\\]+)[/\\]/u.exec(
        absolute,
      )?.[1];
    if (owner && existsSync(path.join(owner, 'package.json')))
      packages.add(owner);
  }
  const notices = await Promise.all(
    [...packages].sort().map(async (owner) => {
      const name = path.basename(owner);
      const files = (await readdir(owner)).filter((file) =>
        /^(licen[cs]e|notice|copying)(\.|$)/iu.test(file),
      );
      return Promise.all(
        files.map(
          async (file) =>
            `${name}/${file}\n\n${await readFile(path.join(owner, file), 'utf8')}`,
        ),
      );
    }),
  );
  await writeFile(
    path.join(directory, 'THIRD_PARTY_LICENSES.txt'),
    notices.flat().join('\n\n'),
  );
}
