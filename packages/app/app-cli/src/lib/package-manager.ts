import { access, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { findWorkspaceRoot } from '../tools/scripts/utils/workspace-packages.mjs';

export type PackageManager = 'npm' | 'pnpm' | 'yarn';

const LOCKFILES: Record<PackageManager, string> = {
  pnpm: 'pnpm-lock.yaml',
  yarn: 'yarn.lock',
  npm: 'package-lock.json',
};

async function exists(target: string): Promise<boolean> {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

/**
 * Picks the package manager a project is already using, so running a script through the CLI does not create a second
 * lockfile next to the one that is there. The `packageManager` field wins when present because it is a deliberate
 * declaration; otherwise the lockfile on disk is the evidence. pnpm is the fallback, matching what the templates use.
 */
export async function detectPackageManager(
  directory: string,
  declared?: string,
): Promise<PackageManager> {
  const fromField = String(declared ?? '').split('@')[0];

  if (fromField === 'npm' || fromField === 'pnpm' || fromField === 'yarn') {
    return fromField;
  }

  for (const manager of Object.keys(LOCKFILES) as PackageManager[]) {
    if (await exists(path.join(directory, LOCKFILES[manager]))) {
      return manager;
    }
  }

  return 'pnpm';
}

/** Save one install's inputs so a rejected plugin cannot become a direct dependency. */
export async function snapshotDependencyFiles(
  appRoot: string,
  packageManager: PackageManager,
): Promise<() => Promise<void>> {
  const manifest = path.join(appRoot, 'package.json');
  const root =
    packageManager === 'pnpm'
      ? (findWorkspaceRoot(appRoot) ?? appRoot)
      : appRoot;
  const lockfile = path.join(root, LOCKFILES[packageManager]);
  const original = await readFile(manifest);
  const lock = await readFile(lockfile).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return undefined;
      throw error;
    },
  );
  return async () => {
    await writeFile(manifest, original);
    if (lock === undefined) await rm(lockfile, { force: true });
    else await writeFile(lockfile, lock);
  };
}
