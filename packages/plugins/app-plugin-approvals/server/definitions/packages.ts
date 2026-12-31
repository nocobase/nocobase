/**
 * Approval packages in and out (`docs/approval/spec/versioning.md` sections 5.1, 5.3 and 5.5, api.md section 6):
 * exporting a version or the draft as a zip, importing uploaded zips or the approvals directory, and the import at
 * startup. An archive holds one directory per approval (`<key>/flow.json`, …) and a `manifest.json` at its root with
 * each approval's content hash, so unpacking it into the repository's `approvals/` gives the same directories. The
 * people are never exported (env.md section 6): environment files stay out of versions, so they are never in a
 * package written here.
 */
import { stat } from 'node:fs/promises';
import path from 'node:path';

import { APPROVAL_KEY_PATTERN } from '../../shared/names.js';
import { ApprovalFlowsError } from '../errors.js';
import type { ApprovalPackage } from './check.js';
import { findApprovalDirectories, readApprovalPackage } from './directory.js';
import { definitionHash, isMissingReference, versionFiles } from './env.js';
import { indexApprovals, packageHash, readBuildManifest } from './manifest.js';
import type { ApprovalManagement } from './management.js';
import type {
  ApprovalDefinitionsService,
  ImportOptions,
  ImportResult,
} from './service.js';
import { readZip, writeZip, ZipError } from './zip.js';

/** The files a package carries as text; the same as an approvals directory is read with. */
const TEXT_FILE = /\.(?:json|ts|tsx|css|md)$/;
/** The total inflated size an uploaded archive may have. */
export const MAX_ARCHIVE_SIZE: number = 20 * 1024 * 1024;

export interface ApprovalPackageManifest {
  readonly approvals: readonly {
    readonly key: string;
    readonly hash: string;
    readonly version: number;
  }[];
}

export interface ApprovalExport {
  readonly fileName: string;
  readonly data: Buffer;
}

export interface ApprovalPackagesOptions {
  readonly extensions?:
    import('../spi.js').ApprovalExtensionRegistry | undefined;
  readonly definitions: ApprovalDefinitionsService;
  readonly management: () => ApprovalManagement;
  /** The approvals directory (`approvalsDir`). */
  readonly dir: string;
}

function invalidPackage(
  message: string,
  details?: Record<string, unknown>,
): ApprovalFlowsError {
  return new ApprovalFlowsError('INVALID_PACKAGE', message, details);
}

/** A path inside an archive: relative, `/`-separated, without `.` or `..` segments. */
function safePath(name: string): string[] | undefined {
  if (name.startsWith('/') || name.includes('\\') || name.includes('\0'))
    return undefined;
  const segments = name.split('/');
  if (
    segments.some(
      (segment) => segment === '' || segment === '.' || segment === '..',
    )
  )
    return undefined;
  return segments;
}

export class ApprovalPackages {
  // Scoped to this application's directory scan, including keys with no flow row yet.
  private readonly failures = new Map<
    string,
    { reason: string; checkpoint?: bigint | Date }
  >();

  private async rememberFailure(key: string, reason: string): Promise<void> {
    // A failed lookup must not interrupt startup when the database itself is unavailable.
    const failedAt = new Date();
    const checkpoint = await this.options.definitions
      .latestSuccessfulDeliveries([key])
      .then((rows) => rows.get(key)?.id ?? 0n)
      .catch(() => failedAt);
    this.failures.set(key, { reason, checkpoint });
  }

  public async importFailures(): Promise<{ key: string; reason: string }[]> {
    const snapshot = [...this.failures];
    const keys = snapshot
      .filter(([, failure]) => failure.checkpoint !== undefined)
      .map(([key]) => key);
    if (keys.length) {
      const latest =
        await this.options.definitions.latestSuccessfulDeliveries(keys);
      for (const [key, failure] of snapshot) {
        const success = latest.get(key);
        const { checkpoint } = failure;
        if (
          success &&
          checkpoint !== undefined &&
          (typeof checkpoint === 'bigint'
            ? success.id > checkpoint
            : success.at > checkpoint) &&
          this.failures.get(key) === failure
        )
          this.failures.delete(key);
      }
    }
    return Array.from(this.failures, ([key, { reason }]) => ({ key, reason }));
  }

  public constructor(private readonly options: ApprovalPackagesOptions) {}

  /** A zip of version `version`, or of the draft, of approval `key`. */
  public async export(key: string, version: number): Promise<ApprovalExport> {
    const management = this.options.management();
    const { files } = await management.versionDetail(key, version);
    const kept = versionFiles(new Map(Object.entries(files)));
    const manifest: ApprovalPackageManifest = {
      approvals: [{ key, hash: definitionHash(kept), version }],
    };
    const entries = [
      {
        name: 'manifest.json',
        data: Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`),
      },
      ...Object.entries(kept).map(([path, content]) => ({
        name: `${key}/${path}`,
        data: Buffer.from(content, 'utf8'),
      })),
    ];
    return {
      fileName: `${key}-v${version}.zip`,
      data: writeZip(entries),
    };
  }

  /** The approvals of an uploaded archive (`INVALID_PACKAGE` for one that cannot be read). */
  public readArchive(archive: Buffer): ApprovalPackage[] {
    let entries;
    try {
      entries = readZip(archive, MAX_ARCHIVE_SIZE);
    } catch (error) {
      if (error instanceof ZipError)
        throw invalidPackage(error.message, {
          problem: /not a zip/i.test(error.message) ? 'notZip' : 'unreadable',
        });
      throw invalidPackage(
        'The approval package cannot be read as a zip archive.',
        { problem: 'unreadable' },
      );
    }
    const packages = new Map<string, Map<string, string>>();
    for (const entry of entries) {
      const segments = safePath(entry.name);
      if (!segments)
        throw invalidPackage(
          `The archive holds an unsafe path: ${entry.name}.`,
          { problem: 'unsafePath', path: entry.name },
        );
      if (segments.length === 1) continue; // manifest.json and other root files
      const [key = '', ...rest] = segments;
      if (
        rest.some((segment) => segment.startsWith('.')) ||
        rest.includes('node_modules')
      )
        continue;
      const path = rest.join('/');
      if (!TEXT_FILE.test(path)) continue;
      if (!APPROVAL_KEY_PATTERN.test(key))
        throw invalidPackage(`"${key}" is not an approval key.`, {
          problem: 'badKey',
          key,
        });
      let files = packages.get(key);
      if (!files) packages.set(key, (files = new Map<string, string>()));
      files.set(path, entry.data.toString('utf8'));
    }
    const found = [...packages]
      .filter(
        ([, files]) => files.has('flow.json') || files.has('approval.json'),
      )
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, files]) => ({ key, files }));
    if (found.length === 0)
      throw invalidPackage(
        'The archive holds no approval: put each in a directory named by its key.',
        { problem: 'empty' },
      );
    return found;
  }

  /** Imports an uploaded package: its versions have source `package`, with the file's name as their origin. */
  public async importArchive(
    archive: Buffer,
    options: ImportOptions & { readonly fileName?: string | undefined } = {},
  ): Promise<ImportResult[]> {
    const { fileName, ...rest } = options;
    const results: ImportResult[] = [];
    for (const pkg of this.readArchive(archive))
      results.push(
        await this.options.definitions.importPackage(pkg, {
          ...rest,
          source: 'package',
          ...(fileName ? { origin: { file: fileName.slice(0, 255) } } : {}),
        }),
      );
    return results;
  }

  /** Imports the approvals directory, or only the approvals `keys` of it. */
  public async importDirectory(
    options: ImportOptions & {
      readonly keys?: readonly string[] | undefined;
      /** Startup reports individual failures. Explicit imports propagate them to the caller. */
      readonly onError?: (key: string, error: unknown) => void;
    } = {},
  ): Promise<ImportResult[]> {
    const { keys, onError, ...rest } = options;
    // The configuration provider already reports DIR_MISSING on startup.
    if (!rest.startup && !(await isDirectory(this.options.dir)))
      throw invalidPackage(
        `The approvals directory ${this.options.dir} does not exist.`,
        { problem: 'directoryMissing', directory: this.options.dir },
      );
    const wanted = keys ? new Set(keys) : undefined;
    const manifest = await readBuildManifest(this.options.dir).catch(
      (error: unknown) => {
        if (rest.startup)
          this.failures.set('manifest.json', {
            reason:
              'Cannot read the approval manifest. Rebuild the application.',
          });
        throw error;
      },
    );
    this.failures.delete('manifest.json');
    const { approvals, ...origin } = manifest ?? {};
    const expected =
      rest.startup && approvals ? indexApprovals(approvals) : undefined;
    const results: ImportResult[] = [];
    const directories = await findApprovalDirectories(this.options.dir).catch(
      (error: unknown) => {
        if (rest.startup)
          this.failures.set('approvals/', {
            reason:
              'Cannot read the approvals directory. Check the server log.',
          });
        throw error;
      },
    );
    this.failures.delete('approvals/');
    const report = async (key: string, error: unknown) => {
      if (rest.startup)
        await this.rememberFailure(
          key,
          error instanceof ApprovalFlowsError
            ? error.message
            : 'Import failed. Check the server log for details.',
        );
      if (!onError) throw error;
      onError(key, error);
    };
    for (const directory of directories) {
      const key = path.basename(directory);
      if (wanted && !wanted.has(key)) continue;
      const hash = expected?.get(key);
      expected?.delete(key);
      try {
        const pkg = await readApprovalPackage(directory);
        if (expected && hash !== packageHash(pkg))
          throw invalidPackage(
            'Definition hash or approval key differs from manifest.json. Redeploy the verified archive.',
            { key },
          );
        const artifact = approvals?.find(
          (entry) => entry.key === key,
        )?.compiledHooks;
        const restored =
          artifact &&
          (await import('../code/hooks.js')).restoreHooks(pkg.files, artifact);
        await this.options.extensions?.beforeImportDirectory?.(
          directory,
          rest.authorId ?? null,
        );
        const result = await this.options.definitions.importPackage(pkg, {
          ...rest,
          source: 'import',
          verifiedBuild: Boolean(expected && restored),
          ...(Object.keys(origin).length ? { origin } : {}),
        });
        results.push(result);
        if (result.status !== 'invalid') this.failures.delete(key);
        else if (rest.startup) {
          const problem = result.problems.find(
            (item) => item.level === 'error' && !isMissingReference(item),
          );
          await this.rememberFailure(
            key,
            problem
              ? `${problem.file} · ${problem.code} · ${problem.message}`
              : 'Invalid approval definition.',
          );
        }
      } catch (error) {
        await report(key, error);
      }
    }
    for (const key of expected?.keys() ?? []) {
      if (wanted && !wanted.has(key)) continue;
      const error = invalidPackage(
        'Approval listed in manifest.json is missing from the directory.',
        { key },
      );
      await report(key, error);
    }
    return results;
  }
}

async function isDirectory(directory: string): Promise<boolean> {
  try {
    return (await stat(directory)).isDirectory();
  } catch {
    return false;
  }
}
