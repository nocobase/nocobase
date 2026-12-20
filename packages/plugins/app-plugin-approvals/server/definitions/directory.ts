/**
 * Reads approval packages from the approvals directory (package.md section 2): each subdirectory with a flow.json is
 * one approval, named by its directory.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import type { ApprovalPackage } from './check.js';

/** The files a check reads as text; images and other assets are left out. */
const TEXT_FILE = /\.(?:json|ts|tsx|css|md)$/;

async function collect(
  root: string,
  relative: string,
  files: Map<string, string>,
): Promise<void> {
  const entries = await readdir(path.join(root, relative), {
    withFileTypes: true,
  });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const child = relative === '' ? entry.name : `${relative}/${entry.name}`;
    if (entry.isDirectory()) await collect(root, child, files);
    else if (entry.isFile() && TEXT_FILE.test(entry.name))
      files.set(child, await readFile(path.join(root, child), 'utf8'));
  }
}

/** Reads one approval directory. */
export async function readApprovalPackage(
  directory: string,
): Promise<ApprovalPackage> {
  const files = new Map<string, string>();
  await collect(directory, '', files);
  return { key: path.basename(path.resolve(directory)), files };
}

async function isFile(file: string): Promise<boolean> {
  return stat(file).then(
    (info) => info.isFile(),
    () => false,
  );
}

/**
 * The approval directories at `directory`: the directory itself when it holds a flow.json or an approval.json,
 * otherwise each subdirectory that does. A missing directory has none.
 */
export async function findApprovalDirectories(
  directory: string,
): Promise<readonly string[]> {
  const resolved = path.resolve(directory);
  if (
    (await isFile(path.join(resolved, 'flow.json'))) ||
    (await isFile(path.join(resolved, 'approval.json')))
  )
    return [resolved];
  const entries = await readdir(resolved, { withFileTypes: true }).catch(
    () => [],
  );
  const found: string[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const child = path.join(resolved, entry.name);
    if (
      (await isFile(path.join(child, 'flow.json'))) ||
      (await isFile(path.join(child, 'approval.json')))
    )
      found.push(child);
  }
  return found;
}
