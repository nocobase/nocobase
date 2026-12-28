import { chmod, lstat, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

// Callers hold the cleanup lock and have checked for active writers.
async function repairPermissions(
  entry: string,
  uid: number,
  code: string,
): Promise<void> {
  try {
    const stat = await lstat(entry);
    if (stat.isSymbolicLink()) return;
    if (stat.uid !== uid)
      throw Object.assign(
        new Error(
          `${code}: cannot clean ${entry} owned by uid ${stat.uid} (runner uid ${uid})`,
        ),
        { code, path: entry },
      );
    // Hard-linked files can share permissions with the pnpm store. Unlinking only needs a writable parent.
    if (!stat.isDirectory() && !(stat.isFile() && stat.nlink === 1)) return;
    if ((stat.mode & 0o700) !== 0o700)
      await chmod(entry, (stat.mode & 0o7777) | 0o700);
    if (stat.isDirectory())
      for (const name of await readdir(entry))
        await repairPermissions(path.join(entry, name), uid, code);
  } catch (error) {
    // Recursive rm can still be deleting siblings after its first permission error.
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

export async function removeTree(dir: string): Promise<void> {
  const remove = () => rm(dir, { recursive: true, force: true });
  try {
    await remove();
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    const uid = process.getuid?.();
    if ((code !== 'EACCES' && code !== 'EPERM') || uid === undefined)
      throw error;
    await repairPermissions(dir, uid, code);
    await remove();
  }
}
