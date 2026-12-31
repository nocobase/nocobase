import { fork, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  watch,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { Header } from 'tar';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { artifactWorker } from '../src/artifact-worker-client.js';
vi.mock('node:child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:child_process')>();
  return { ...actual, fork: vi.fn(actual.fork) };
});
const directories: string[] = [];
beforeEach(() => {
  vi.mocked(fork).mockClear();
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  await Promise.all(
    directories
      .splice(0)
      .map((dir) => rm(dir, { recursive: true, force: true })),
  );
});
async function archive(
  name: string,
  link?: { type: 'SymbolicLink' | 'Link'; linkpath: string },
) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'artifact-worker-'));
  directories.push(dir);
  const header = new Header({ path: name, size: 4, type: 'File', mode: 0o600 });
  header.encode();
  const extra = link
    ? new Header({ path: 'other', ...link, mode: 0o600, size: 0 })
    : undefined;
  extra?.encode();
  const bytes = gzipSync(
    Buffer.concat([
      header.block!,
      Buffer.from('test'),
      Buffer.alloc(508),
      ...(extra ? [extra.block!] : []),
      Buffer.alloc(1024),
    ]),
  );
  const file = path.join(dir, 'archive.tar.gz');
  await writeFile(file, bytes);
  const destination = path.join(dir, 'staging');
  await mkdir(destination);
  return { dir, file, bytes, destination };
}
it('hashes and extracts in a child and waits for its completed output', async () => {
  const fixture = await archive('file.txt');
  expect(await artifactWorker('hash', fixture.file)).toBe(
    createHash('sha256').update(fixture.bytes).digest('hex'),
  );
  await artifactWorker('extract', fixture.file, fixture.destination);
  expect(
    await readFile(path.join(fixture.destination, 'file.txt'), 'utf8'),
  ).toBe('test');
});
it.each([
  '../escape',
  'dir/../escape',
  '/absolute',
  'C:\\escape',
  '.nocobase-artifact.json',
  './.nocobase-artifact.json/child',
])(
  'rejects unsafe or reserved path %s without an uncaught stream error',
  async (name) => {
    const fixture = await archive(name);
    await expect(
      artifactWorker('extract', fixture.file, fixture.destination),
    ).rejects.toThrow(/unsafe|reserved/);
    await expect(
      readFile(path.join(fixture.dir, 'escape')),
    ).rejects.toMatchObject({ code: 'ENOENT' });
  },
);
it.each([true, false])(
  'validates links before writing any files (native available: %s)',
  async (native) => {
    for (const type of ['SymbolicLink', 'Link'] as const) {
      const fixture = await archive('first', { type, linkpath: '../escape' });
      if (!native) vi.stubEnv('PATH', fixture.dir);
      await expect(
        artifactWorker('extract', fixture.file, fixture.destination),
      ).rejects.toThrow(/unsafe/);
      expect(await readdir(fixture.destination)).toEqual([]);
    }
  },
);

it('uses node-tar without a native tar and still rejects reserved paths', async () => {
  const fixture = await archive('file.txt');
  vi.stubEnv('PATH', fixture.dir);
  await artifactWorker('extract', fixture.file, fixture.destination);
  expect(
    await readFile(path.join(fixture.destination, 'file.txt'), 'utf8'),
  ).toBe('test');
  const invalid = await archive('./.nocobase-artifact.json');
  await expect(
    artifactWorker('extract', invalid.file, invalid.destination),
  ).rejects.toThrow(/reserved/);
});

it
  .skipIf(process.platform === 'win32')
  .each(['available', 'missing', 'broken'])(
  'lists and extracts with native tar (pigz %s)',
  async (pigz) => {
    const fixture = await archive('a file.txt', {
      type: 'Link',
      linkpath: 'a file.txt',
    });
    const log = path.join(fixture.dir, 'calls');
    await writeFile(
      path.join(fixture.dir, 'tar'),
      `#!/bin/sh
echo "$*" >> "${log}"
exec /usr/bin/tar "$@"
`,
      { mode: 0o755 },
    );
    await symlink('/usr/bin/gzip', path.join(fixture.dir, 'gzip'));
    const compressor = path.join(fixture.dir, 'pigz');
    if (pigz === 'available') await symlink('/usr/bin/gzip', compressor);
    if (pigz === 'broken')
      await writeFile(compressor, '#!/bin/sh\nexit 127\n', { mode: 0o755 });
    vi.stubEnv('PATH', fixture.dir);
    await artifactWorker('extract', fixture.file, fixture.destination);
    const calls = (await readFile(log, 'utf8')).trim().split('\n').slice(1);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toContain('-t');
    expect(calls[1]).toContain('-x --no-same-owner');
    for (const call of calls)
      expect(call).toContain(pigz === 'available' ? 'pigz' : '-z');
    expect(
      await readFile(path.join(fixture.destination, 'other'), 'utf8'),
    ).toBe('test');
  },
);

it.skipIf(process.platform === 'win32').each(['listing', 'extraction'])(
  'never retries a failed native %s with node-tar',
  async (phase) => {
    const fixture = await archive('file.txt');
    await writeFile(
      path.join(fixture.dir, 'tar'),
      `#!/bin/sh
if [ "$1" = "--version" ]; then echo "tar (GNU tar)"; exit 0; fi
if [ "$1" = "-tvP" ] && [ "${phase}" = "extraction" ]; then exit 0; fi
exit 2
`,
      { mode: 0o755 },
    );
    vi.stubEnv('PATH', fixture.dir);
    await expect(
      artifactWorker('extract', fixture.file, fixture.destination),
    ).rejects.toThrow(`tar failed (2) during ${phase}`);
    expect(await readdir(fixture.destination)).toEqual([]);
  },
);

it.skipIf(process.platform === 'win32').each(['timeout', 'abort'])(
  'reaps native tar before releasing the queue on %s',
  async (reason) => {
    const fixture = await archive('file.txt');
    const pidFile = path.join(fixture.dir, 'ready');
    await writeFile(
      path.join(fixture.dir, 'tar'),
      `#!${process.execPath}
if (process.argv[2] === '--version') {
  console.log('tar (GNU tar)');
} else {
  const fs = require('node:fs');
  fs.writeFileSync('${pidFile}.tmp', String(process.pid));
  fs.renameSync('${pidFile}.tmp', '${pidFile}');
  setInterval(() => {}, 1000);
}
`,
      { mode: 0o755 },
    );
    vi.stubEnv('PATH', fixture.dir);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const ready = watch(fixture.dir);
    const controller = new AbortController();
    const work = artifactWorker('extract', fixture.file, fixture.destination, {
      signal: controller.signal,
    });
    const failure = work.catch((error: unknown) => error);
    for await (const event of ready) {
      if (event.filename === 'ready') break;
    }
    const pid = Number(await readFile(pidFile, 'utf8'));
    if (reason === 'timeout') await vi.advanceTimersByTimeAsync(120_000);
    else controller.abort(new Error('cancelled'));
    vi.useRealTimers();
    expect(await failure).toMatchObject({
      message: expect.stringContaining(
        reason === 'timeout' ? 'timed out' : 'cancelled',
      ),
    });
    expect(() => process.kill(pid, 0)).toThrow();
  },
);

it.skipIf(process.platform === 'win32')(
  'kills tar and its writer when the extraction worker cannot acknowledge cancellation',
  async () => {
    const { dir, file, destination } = await archive('file.txt');
    await writeFile(
      path.join(dir, 'tar'),
      `#!/bin/sh
case "$1" in
  --version) echo 'GNU tar'; exit ;;
  -tvP) exit ;;
esac
trap '' TERM
pigz &
wait
`,
      { mode: 0o755 },
    );
    await writeFile(
      path.join(dir, 'pigz'),
      `#!${process.execPath}
if (process.argv[2] === '--version') {
  console.log('pigz');
} else {
  const fs = require('node:fs');
  process.on('SIGTERM', () => {});
  const write = () => fs.appendFileSync('${destination}/partial', 'x');
  write();
  setInterval(write, 10);
  fs.writeFileSync('${dir}/pids', process.ppid + ',' + process.pid);
  fs.renameSync('${dir}/pids', '${dir}/ready');
}
`,
      { mode: 0o755 },
    );
    vi.stubEnv('PATH', dir);
    const events = watch(dir);
    const controller = new AbortController();
    const work = artifactWorker('extract', file, destination, {
      signal: controller.signal,
    });
    for await (const event of events) if (event.filename === 'ready') break;
    const worker = vi.mocked(fork).mock.results[0]!.value as ReturnType<
      typeof fork
    >;
    const pids = await readFile(path.join(dir, 'ready'), 'utf8');
    const states = (ids: string) => {
      const ps = spawnSync('/bin/ps', ['-o', 'stat=', '-p', ids], {
        encoding: 'utf8',
      });
      if (ps.error) throw ps.error;
      return ps.stdout.trim().split(/\s+/).filter(Boolean);
    };
    try {
      worker.kill('SIGSTOP');
      await vi.waitFor(() =>
        expect(states(String(worker.pid))).toEqual([
          expect.stringMatching(/^T/),
        ]),
      );
      expect(states(pids)).toHaveLength(2);
      controller.abort(new Error('cancelled'));
      await expect(work).rejects.toThrow('cancelled');
      expect(worker.signalCode).toBe('SIGKILL');
      // A container's init may leave zombies. Only live processes can write.
      await vi.waitFor(() => {
        expect(states(pids).filter((state) => !state.startsWith('Z'))).toEqual(
          [],
        );
      });
    } catch (error) {
      controller.abort();
      await work.catch(() => {});
      for (const pid of pids.split(',')) {
        try {
          process.kill(Number(pid), 'SIGKILL');
        } catch {
          /* Already gone. */
        }
      }
      throw error;
    }
  },
);

it('returns corruption and child failures to the caller', async () => {
  const fixture = await archive('file.txt');
  await writeFile(fixture.file, 'not gzip');
  await expect(
    artifactWorker('extract', fixture.file, fixture.destination),
  ).rejects.toThrow();
  await expect(
    artifactWorker('hash', fixture.file + '.missing'),
  ).rejects.toThrow(/ENOENT/);
});

it.each([
  ['hash', undefined],
  ['extract', undefined],
  ['hash', 600_000],
  ['extract', 600_000],
] as const)(
  'times out a stalled %s worker at %s ms before advancing the archive queue',
  async (mode, timeoutMs) => {
    const fixture = await archive('file.txt');
    const actual =
      await vi.importActual<typeof import('node:child_process')>(
        'node:child_process',
      );
    let child!: ReturnType<typeof fork>;
    const ready = Promise.withResolvers<void>();
    vi.mocked(fork).mockImplementationOnce((_worker, args, options) => {
      child = actual.fork(
        new URL('./fixtures/stalled-artifact-worker.mjs', import.meta.url),
        args,
        options,
      );
      child.once('message', () => ready.resolve());
      return child;
    });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const work = artifactWorker(mode, fixture.file, fixture.destination, {
      timeoutMs,
    });
    const rejected = work.catch((error: unknown) => error);
    await ready.promise;
    const next = artifactWorker('hash', fixture.file);
    await vi.advanceTimersByTimeAsync((timeoutMs ?? 120_000) - 1);
    expect(child.killed).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(child.signalCode).toBeNull();
    expect(vi.mocked(fork)).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_000);
    vi.useRealTimers();
    expect(await rejected).toMatchObject({
      message: `Artifact worker ${mode} timed out after ${timeoutMs ?? 120_000} ms`,
    });
    expect(child.signalCode).toBe('SIGKILL');
    expect(() => process.kill(child.pid!, 0)).toThrow();
    expect(await next).toBe(
      createHash('sha256').update(fixture.bytes).digest('hex'),
    );
  },
);

it.each([0, -1, 1.5, NaN, Infinity, 2_147_483_648])(
  'rejects an invalid worker timeout without spawning: %s',
  async (timeoutMs) => {
    await expect(
      artifactWorker('hash', 'unused', undefined, { timeoutMs }),
    ).rejects.toThrow('host.artifactWorker.timeoutMs');
    expect(fork).not.toHaveBeenCalled();
  },
);

it('cancels queued work without spawning it and waits for running cancellation to close', async () => {
  const fixture = await archive('file.txt');
  const actual =
    await vi.importActual<typeof import('node:child_process')>(
      'node:child_process',
    );
  let child!: ReturnType<typeof fork>;
  const ready = Promise.withResolvers<void>();
  vi.mocked(fork).mockImplementationOnce((_worker, args, options) => {
    child = actual.fork(
      new URL('./fixtures/stalled-artifact-worker.mjs', import.meta.url),
      args,
      options,
    );
    child.once('message', () => ready.resolve());
    return child;
  });
  const running = new AbortController();
  const work = artifactWorker('extract', fixture.file, fixture.destination, {
    signal: running.signal,
  });
  const failure = work.catch((error: unknown) => error);
  await ready.promise;
  const queued = new AbortController();
  const skipped = artifactWorker('hash', fixture.file, undefined, {
    signal: queued.signal,
  });
  const skippedFailure = skipped.catch((error: unknown) => error);
  queued.abort(new Error('cancel queued'));
  expect(await skippedFailure).toMatchObject({ message: 'cancel queued' });
  expect(vi.mocked(fork)).toHaveBeenCalledTimes(1);
  running.abort(new Error('cancel running'));
  expect(await failure).toMatchObject({ message: 'cancel running' });
  expect(child.signalCode).toBe('SIGKILL');
  expect(() => process.kill(child.pid!, 0)).toThrow();
  await artifactWorker('hash', fixture.file);
  expect(vi.mocked(fork)).toHaveBeenCalledTimes(2);
});

it('releases the queue after a spawn failure or abnormal exit without a result', async () => {
  const fixture = await archive('file.txt');
  const actual =
    await vi.importActual<typeof import('node:child_process')>(
      'node:child_process',
    );
  vi.mocked(fork).mockImplementationOnce((_worker, _args, options) =>
    actual.fork(
      new URL('./fixtures/stalled-artifact-worker.mjs', import.meta.url),
      [],
      { ...options, execPath: '/missing-artifact-node' },
    ),
  );
  await expect(artifactWorker('hash', fixture.file)).rejects.toThrow('ENOENT');
  vi.mocked(fork).mockImplementationOnce((_worker, _args, options) =>
    actual.fork(
      new URL('./fixtures/stalled-artifact-worker.mjs', import.meta.url),
      [],
      { ...options, execArgv: ['--eval', 'process.exit(7)'] },
    ),
  );
  await expect(artifactWorker('hash', fixture.file)).rejects.toThrow('code 7');
  await artifactWorker('hash', fixture.file);
});
