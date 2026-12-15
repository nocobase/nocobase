/** CPU-heavy archive work runs outside the application Host. */
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { promisify } from 'node:util';

const [mode, archive, destination] = process.argv.slice(2);
// Do not inherit TAR_OPTIONS, GZIP or PIGZ. Keep listing fields predictable
// without losing UTF-8 paths on libarchive.
const env = {
  PATH: process.env.PATH,
  LC_TIME: 'C',
  LC_CTYPE: process.platform === 'darwin' ? 'UTF-8' : 'C.UTF-8',
};
const unsafeEntry = new Error(
  'Artifact archive contains an unsafe or reserved path or entry type',
);

// A terminated Host must not leave CPU or I/O work orphaned.
let finished = false;
process.once('disconnect', () => {
  if (finished) return;
  if (mode === 'extract' && process.platform !== 'win32')
    process.kill(-process.pid, 'SIGKILL');
  process.exit(1);
});

function safePath(name: string): boolean {
  const portable = name.replaceAll('\\', '/');
  return (
    !!name &&
    !path.win32.isAbsolute(name) &&
    !/^[a-z]:/i.test(portable) &&
    !portable.split('/').includes('..') &&
    path.posix.normalize(portable).split('/')[0]?.toLowerCase() !==
      '.nocobase-artifact.json'
  );
}

// The deployment build materializes symbolic links. Accept only files,
// directories and hard links whose archive-root-relative target is safe.
function safeListing(line: string, bsd: boolean): boolean {
  // --numeric-owner and the C time locale leave a fixed number of fields
  // before the name, which can itself contain spaces. Both tars escape LF.
  const match = bsd
    ? /^([-dh])\S* +\d+ +\d+ +\d+ +\d+ +\w+ +\d+ +[\d:]+ (.+)$/.exec(line)
    : /^([-dh])\S* +\d+\/\d+ +\d+ +[\d-]+ +[\d:]+ (.+)$/.exec(line);
  if (!match) return false;
  const name = match[2];
  if (match[1] !== 'h') return safePath(name);
  const links = name.split(' link to ');
  return links.length === 2 && links.every(safePath);
}

async function extractWithNode(file: string, cwd: string): Promise<void> {
  const { list, extract } = await import('tar');
  const options = { file, gzip: true, strict: true };
  let rejected = false;
  await list({
    ...options,
    onReadEntry(entry) {
      if (
        !safePath(entry.path) ||
        !(
          entry.type === 'File' ||
          entry.type === 'OldFile' ||
          entry.type === 'Directory' ||
          (entry.type === 'Link' && safePath(entry.linkpath ?? ''))
        )
      )
        rejected = true;
    },
  });
  if (rejected) throw unsafeEntry;
  await extract({
    ...options,
    cwd,
    preservePaths: false,
    preserveOwner: false,
  });
}

async function version(command: 'tar' | 'pigz'): Promise<string | undefined> {
  try {
    const { stdout, stderr } = await promisify(execFile)(
      command,
      ['--version'],
      { env },
    );
    return stdout || stderr;
  } catch (error) {
    // A tool can be installed but unusable (e.g. a missing shared library).
    // Only probes may fall back. Never retry an archive operation.
    const { code } = error as { code?: string | number };
    if (typeof code === 'number' || code === 'ENOENT' || code === 'EACCES')
      return undefined;
    throw error;
  }
}

function runTar(
  args: string[],
  check?: (line: string) => boolean,
): Promise<void> {
  return new Promise((resolve, reject) => {
    // Do not relay raw stderr (including local paths and archive-controlled
    // names) through deployment errors.
    const tar = spawn('tar', args, {
      env,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    // The Host signals the entire group. Reap tar before releasing the queue
    // and never start extraction if the listing was cancelled as it finished.
    let cancelled = false;
    const cancel = () => {
      cancelled = true;
    };
    process.once('SIGTERM', cancel);
    let rejected = false;
    if (check) {
      createInterface({ input: tar.stdout }).on('line', (line) => {
        if (!check(line)) rejected = true;
      });
    } else tar.stdout.resume();
    tar.once('error', reject);
    tar.once('close', (code, signal) => {
      process.off('SIGTERM', cancel);
      if (cancelled) reject(new Error('Artifact extraction cancelled'));
      else if (rejected) reject(unsafeEntry);
      else if (code !== 0)
        reject(
          new Error(
            `Artifact tar failed (${signal ?? code}) during ${check ? 'listing' : 'extraction'}`,
          ),
        );
      else resolve();
    });
  });
}

async function extractArtifact(file: string, cwd: string): Promise<void> {
  const tar = process.platform === 'win32' ? undefined : await version('tar');
  if (!tar || !/GNU tar|bsdtar/.test(tar)) return extractWithNode(file, cwd);

  const bsd = tar.startsWith('bsdtar');
  const compression = (await version('pigz'))
    ? bsd
      ? ['--use-compress-program=pigz -d']
      : ['-I', 'pigz']
    : ['-z'];
  const args = [...compression, '-f', path.resolve(file)];
  // Only listing uses -P so absolute paths are visible before any writes.
  await runTar(['-tvP', '--numeric-owner', ...args], (line) =>
    safeListing(line, bsd),
  );
  await runTar([
    '-x',
    '--no-same-owner',
    '--no-same-permissions',
    ...args,
    '-C',
    cwd,
  ]);
}

async function main(): Promise<void> {
  if (!archive) throw new Error('Missing archive path');
  if (mode === 'hash') {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archive))
      hash.update(chunk as Buffer);
    process.send?.({ result: hash.digest('hex') });
  } else if (mode === 'extract' && destination) {
    await extractArtifact(archive, destination);
    process.send?.({ result: '' });
  } else throw new Error('Invalid artifact worker operation');
}
main()
  .catch((error: unknown) => {
    process.send?.({
      error: error instanceof Error ? error.message : String(error),
    });
    process.exitCode = 1;
  })
  .finally(() => {
    finished = true;
    process.disconnect?.();
  });
