import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { compile } from 'tailwindcss';
import { Scanner } from '@tailwindcss/oxide';
import type { RuntimeModuleSource } from './types.js';

export async function compileModuleStyles(
  clientDir: string,
  entry: string,
  source: RuntimeModuleSource,
): Promise<string> {
  const stylesheet = path.resolve(clientDir, entry);
  const root = path.dirname(stylesheet);
  const compiler = await compile(
    '@reference "./' + path.basename(stylesheet) + '"; @tailwind utilities;',
    {
      base: root,
      loadStylesheet: async (id, base) => {
        const file = path.resolve(base, id);
        if (!file.startsWith(root + path.sep))
          throw new Error(
            'Theme reference outside the host stylesheet snapshot.',
          );
        return {
          path: file,
          base: path.dirname(file),
          content: await readFile(file, 'utf8'),
        };
      },
    },
  );
  const candidates = new Scanner({ sources: [] }).scanFiles(
    Object.entries(source.files).map(([file, content]) => ({
      content,
      extension: path.extname(file).slice(1),
    })),
  );
  return compiler.build(candidates);
}
