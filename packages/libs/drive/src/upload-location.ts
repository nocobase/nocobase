import { lstat, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

import { DriveDiskConfigError } from './disk-config.js';

function invalidLocation(): never {
  throw new DriveDiskConfigError(
    'location',
    'Use storage/uploads or a directory below it without traversal or external links.',
  );
}

/** Stored locations are portable across instances. Never resolve them against the server process's working directory. */
export function storedUploadLocation(
  storageDir: string,
  location: string,
): string {
  const [storage, uploads, ...parts] = location.split('/');
  if (
    storage !== 'storage' ||
    uploads !== 'uploads' ||
    location.includes('\\') ||
    location.includes('\0') ||
    location.includes(':') ||
    parts.some((part) => part === '..' || (part !== '.' && /[. ]$/u.test(part)))
  )
    invalidLocation();
  return path.resolve(storageDir, 'uploads', ...parts);
}

/** Check every existing ancestor, even when the final directory has not been created yet. Fail closed on broken links. */
export async function validateStoredUploadLocation(
  storageDir: string,
  location: string,
): Promise<void> {
  const resolvedStorage = path.resolve(storageDir);
  const target = storedUploadLocation(resolvedStorage, location);
  try {
    // Resolve storage only: a link at uploads must still be checked against this boundary.
    const realStorage = await realpath(resolvedStorage).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return resolvedStorage;
        throw error;
      },
    );
    const realRoot = path.join(realStorage, 'uploads');
    let current = resolvedStorage;
    for (const part of path.relative(resolvedStorage, target).split(path.sep)) {
      current = path.join(current, part);
      const info = await lstat(current).catch(
        (error: NodeJS.ErrnoException) => {
          if (error.code === 'ENOENT') return undefined;
          throw error;
        },
      );
      if (!info) return;
      if (info.isSymbolicLink()) {
        const relative = path.relative(realRoot, await realpath(current));
        if (
          relative === '..' ||
          relative.startsWith('..' + path.sep) ||
          path.isAbsolute(relative) ||
          !(await stat(current)).isDirectory()
        )
          invalidLocation();
      } else if (!info.isDirectory()) invalidLocation();
    }
  } catch {
    invalidLocation();
  }
}
