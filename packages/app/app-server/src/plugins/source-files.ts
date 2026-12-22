import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

const SOURCE_FILE = /\.[cm]?[jt]sx?$/u;
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist']);

/** The JavaScript and TypeScript sources below `root`, sorted, without declarations, dependencies and build output. */
export async function sourceFiles(root: string): Promise<string[]> {
  if (!existsSync(root)) return [];
  const files: string[] = [];
  const visit = async (directory: string): Promise<void> => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRECTORIES.has(entry.name)) await visit(file);
      } else if (
        entry.isFile() &&
        SOURCE_FILE.test(entry.name) &&
        !entry.name.endsWith('.d.ts')
      )
        files.push(file);
    }
  };
  await visit(root);
  return files.sort();
}
