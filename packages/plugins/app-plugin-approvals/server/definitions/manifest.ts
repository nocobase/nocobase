import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

import { APPROVAL_KEY_PATTERN } from '../../shared/names.js';
import type { ApprovalPackage } from './check.js';
import { definitionHash, versionFiles } from './env.js';

interface BuildManifest {
  readonly commit?: string | undefined;
  readonly builtAt?: string | undefined;
  readonly approvals?:
    | readonly {
        key: string;
        hash: string;
        compiledHooks?: string | undefined;
      }[]
    | undefined;
}

const manifestSchema: z.ZodType<BuildManifest> = z.object({
  commit: z.string().min(1).max(200).optional(),
  builtAt: z.string().min(1).max(200).optional(),
  approvals: z
    .array(
      z.object({
        key: z.string().regex(APPROVAL_KEY_PATTERN),
        hash: z.string(),
        compiledHooks: z.string().optional(),
      }),
    )
    .optional(),
});

export async function readBuildManifest(
  dir: string,
): Promise<BuildManifest | undefined> {
  try {
    return manifestSchema.parse(
      JSON.parse(await readFile(path.join(dir, 'manifest.json'), 'utf8')),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw new Error(
      'Cannot read approvals/manifest.json. Rebuild the application.',
      { cause: error },
    );
  }
}

export function packageHash(pkg: ApprovalPackage): string {
  return definitionHash(versionFiles(pkg.files));
}

/** A duplicate is ambiguous even if one of the hashes matches. */
export function indexApprovals(
  entries: readonly { key: string; hash: string }[],
): Map<string, string> {
  const hashes = new Map<string, string>();
  for (const { key, hash } of entries)
    hashes.set(key, hashes.has(key) ? '' : hash);
  return hashes;
}
