import { renameSync } from 'node:fs';
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  symlink,
  writeFile,
  watch,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { Header } from 'node-tar';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  createArchive,
  detectTarBackend,
  extractArchive,
  listArchive,
  readArchiveFiles,
  resetTarBackendForTests,
} from '../src/index.ts';

let dir: string;
let file: string;
let out: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'archive-'));
  file = path.join(dir, 'test.tgz');
  out = path.join(dir, 'out');
  await mkdir(out);
  resetTarBackendForTests();
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  resetTarBackendForTests();
  await rm(dir, { force: true, recursive: true });
});

async function binary(name: string, script: string) {
  await writeFile(path.join(dir, name), '#!/bin/sh\n' + script, {
    mode: 0o755,
  });
}

it.skipIf(process.platform === 'win32').each(['available', 'broken', 'absent'])(
  'uses GNU tar with pigz %s and caches the probe',
  async (state) => {
    await binary(
      'tar',
      `echo "$*" >> "${dir}/args"
if [ "$1" = "--version" ]; then echo "tar (GNU tar)"; exit; fi
echo "do not leak" >&2
exit 9`,
    );
    if (state !== 'absent')
      await binary('pigz', state === 'broken' ? 'exit 127' : 'echo pigz');
    vi.stubEnv('PATH', dir);
    const pigz = state === 'available';
    expect(await detectTarBackend()).toBe(
      pigz ? 'gnu-tar+pigz' : 'gnu-tar+gzip',
    );
    await expect(listArchive(file)).rejects.toMatchObject({
      code: 'ARCHIVE_FAILED',
      message: 'tar failed (9) during listing',
    });
    expect(
      (await readFile(path.join(dir, 'args'), 'utf8')).trim().split('\n'),
    ).toEqual(['--version', expect.stringContaining(pigz ? '-I pigz' : '-z')]);
  },
);

it.skipIf(process.platform === 'win32')(
  'uses distinct bsdtar compressor arguments and parses hard links with spaces',
  async () => {
    await binary(
      'tar',
      `if [ "$1" = "--version" ]; then echo bsdtar; exit; fi
echo "$COPYFILE_DISABLE:$TAR_OPTIONS:$PIGZ:$GZIP:$LC_TIME:$LC_CTYPE:$*" >> "${dir}/args"
if [ "$1" = "-tvP" ]; then
echo "-rw-r--r--  0 501  20  23 Jan  4  2025 a file"
echo "hrw-r--r--  0 501  20   0 Jan  4 12:30 another file link to a file"
fi`,
    );
    await binary('pigz', 'echo pigz');
    vi.stubEnv('PATH', dir);
    vi.stubEnv('LC_CTYPE', 'en_US.utf8');
    for (const name of ['TAR_OPTIONS', 'PIGZ', 'GZIP'])
      vi.stubEnv(name, 'inherited');
    await createArchive(file, { cwd: dir, entries: ['tar'] });
    const seen: string[] = [];
    await extractArchive(file, out, {
      validateEntry: (entry) => seen.push(entry.linkpath ?? entry.path),
    });
    expect(seen).toEqual(['a file', 'a file']);
    const calls = (await readFile(path.join(dir, 'args'), 'utf8'))
      .trim()
      .split('\n');
    expect(calls[0]).toContain(
      '1::::C:en_US.utf8:-c --use-compress-program=pigz -f',
    );
    expect(calls[0]).toContain('--null --no-recursion -T');
    expect(calls.slice(1)).toEqual([
      expect.stringContaining(
        '-tvP --numeric-owner --use-compress-program=pigz -d',
      ),
      expect.stringContaining(
        '-x --no-same-owner --no-same-permissions --use-compress-program=pigz -d',
      ),
    ]);
  },
);

it.each([true, false])(
  'round trips deterministic filtered entries, selective reads and strip (fallback %s)',
  async (fallback) => {
    if (fallback) {
      vi.stubEnv('PATH', dir);
      expect(await detectTarBackend()).toBe('node-tar');
    }
    await mkdir(path.join(dir, 'src'));
    for (const name of ['x', 'a b', 'skip'])
      await writeFile(path.join(dir, 'src', name), name);
    await writeFile(path.join(dir, '-option'), 'opt');
    const options = {
      cwd: dir,
      entries: ['-option', 'src'],
      filter: (name: string) => !name.endsWith('skip'),
      atomic: true,
      mode: 0o600,
    };
    await createArchive(file, options);
    await expect(
      createArchive(file, { ...options, exclusive: true }),
    ).rejects.toMatchObject({ code: 'ARCHIVE_FAILED' });
    if (process.platform !== 'win32')
      expect((await stat(file)).mode & 0o777).toBe(0o600);
    const names: string[] = [];
    await listArchive(file, { onEntry: (entry) => names.push(entry.path) });
    expect(names).toEqual(['-option', 'src/', 'src/a b', 'src/x']);
    const { files, entries } = await readArchiveFiles(
      file,
      (entry) => entry.path === 'src/a b',
      { maxFiles: 1, maxEntryBytes: 3, includeEntries: false },
    );
    expect(entries).toEqual([]);
    expect(files.get('src/a b')?.toString()).toBe('a b');
    for (const limits of [{ maxFiles: 1 }, { maxEntryBytes: 2 }])
      await expect(
        readArchiveFiles(file, (entry) => entry.type === 'File', limits),
      ).rejects.toMatchObject({ code: 'ENTRY_TOO_LARGE' });
    await extractArchive(file, out, { strip: 1, entries: ['src/a b'] });
    expect(await readdir(out)).toEqual(['a b']);
  },
);

it.each([true, false])(
  'reads selected bytes across chunks without reopening the archive (fallback %s)',
  async (fallback) => {
    if (fallback) vi.stubEnv('PATH', dir);
    const large = Buffer.alloc(5 * 1024 * 1024 + 1, 42);
    for (let i = 0; i < large.length; i += 1024) large[i] = i / 1024;
    large[large.length - 1] = 1;
    await writeFile(path.join(dir, 'empty'), '');
    await writeFile(path.join(dir, 'large'), large);
    await writeFile(path.join(dir, 'last'), 'last');
    await createArchive(file, {
      cwd: dir,
      entries: ['empty', 'large', 'last'],
    });
    const { files, entries } = await readArchiveFiles(file, (entry) => {
      if (entry.path === 'empty') renameSync(file, file + '.moved');
      return entry.path !== 'last';
    });
    expect(entries.map((entry) => entry.path)).toEqual([
      'empty',
      'large',
      'last',
    ]);
    expect([...files.keys()]).toEqual(['empty', 'large']);
    expect(files.get('empty')?.length).toBe(0);
    expect(files.get('large')?.equals(large)).toBe(true);
  },
);

it('rejects an unsafe or conflicting header after the selected file', async () => {
  const ok = new Header({ path: 'ok', type: 'File', size: 0 });
  for (const [name, code] of [
    ['../outside', 'UNSAFE_ENTRY'],
    ['./ok', 'DUPLICATE_ENTRY'],
    ['ok//./x/y', 'DUPLICATE_ENTRY'],
  ]) {
    await writeHeaders(ok, new Header({ path: name, type: 'File', size: 0 }));
    await expect(
      readArchiveFiles(file, (entry) => entry.path === 'ok', {
        includeEntries: false,
      }),
    ).rejects.toMatchObject({ code });
  }
});

it('allows a highly compressible first file within the whole archive limit', async () => {
  // Concatenate gzip members to avoid allocating the entire 64 MiB fixture.
  const size = 64 * 1024 * 1024;
  const large = new Header({ path: 'large', type: 'File', size });
  large.encode();
  const last = new Header({ path: 'last', type: 'File', size: 2 });
  last.encode();
  const zeros = gzipSync(Buffer.alloc(size / 8));
  const prefix = Buffer.concat([
    gzipSync(large.block!),
    ...Array<Buffer>(8).fill(zeros),
  ]);
  expect(prefix.length).toBeLessThan(64 * 1024);
  const tail = gzipSync(
    Buffer.concat([last.block!, Buffer.from('ok'), Buffer.alloc(1534)]),
    { level: 0 },
  );
  await writeFile(file, Buffer.concat([prefix, tail]));
  vi.stubEnv('PATH', dir);
  const { files } = await readArchiveFiles(
    file,
    (entry) => entry.path === 'last',
  );
  expect(files.get('last')?.toString()).toBe('ok');
});

it.skipIf(process.platform === 'win32').each(['pigz', 'zlib'])(
  'rejects unsupported headers and excessive padding after a selected file with %s',
  async (decoder) => {
    await binary('tar', 'echo "GNU tar"');
    if (decoder === 'pigz')
      await binary('pigz', 'PATH=/usr/bin:/bin exec gzip "$@"');
    vi.stubEnv('PATH', dir);
    expect(await detectTarBackend()).toBe(
      decoder === 'pigz' ? 'gnu-tar+pigz' : 'gnu-tar+gzip',
    );

    const ok = new Header({ path: 'ok', type: 'File', size: 2 });
    ok.encode();
    const first = Buffer.concat([
      ok.block!,
      Buffer.from('ok'),
      Buffer.alloc(510),
    ]);
    const read = () =>
      readArchiveFiles(file, (entry) => entry.path === 'ok', {
        includeEntries: false,
      });
    const skipped = new Header({ path: 'skip', type: 'File', size: 0 });
    skipped.encode();
    for (const flag of ['V', 'M', 'I', 'Z']) {
      // Header.encode cannot emit unknown flags. Set the raw type and
      // recalculate the tar checksum with the checksum field blanked.
      const header = new Header({ path: 'dist/.env', type: 'File', size: 0 });
      header.encode();
      const block = Buffer.from(header.block!);
      block.write(flag, 156);
      block.fill(32, 148, 156);
      const sum = block.reduce((total, byte) => total + byte, 0);
      block.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
      await writeFile(
        file,
        gzipSync(
          Buffer.concat([first, skipped.block!, block, Buffer.alloc(1024)]),
        ),
      );
      await expect(read()).rejects.toMatchObject({ code: 'UNSAFE_ENTRY' });
    }

    const padded = Buffer.concat([first, Buffer.alloc(8 * 1024 * 1024)]);
    const compressed = gzipSync(padded);
    expect(padded.length).toBeGreaterThan(1000 * compressed.length);
    await writeFile(file, compressed);
    await expect(read()).rejects.toMatchObject({ code: 'ARCHIVE_FAILED' });
  },
);

it.each([true, false])(
  'checks the gzip trailer even after finding the selected file (fallback %s)',
  async (fallback) => {
    if (fallback) vi.stubEnv('PATH', dir);
    await writeHeaders(new Header({ path: 'ok', type: 'File', size: 0 }));
    const bytes = await readFile(file);
    await writeFile(file, bytes.subarray(0, -6));
    await expect(readArchiveFiles(file, () => true)).rejects.toMatchObject({
      code: 'ARCHIVE_FAILED',
    });
  },
);

it('reads a plain archive when gzip is disabled', async () => {
  await writeFile(path.join(dir, 'data'), 'plain');
  await createArchive(file, { cwd: dir, entries: ['data'], gzip: false });
  const { files } = await readArchiveFiles(file, () => true, { gzip: false });
  expect(files.get('data')?.toString()).toBe('plain');
});

it.each(
  process.platform === 'win32' ? ['zlib', 'plain'] : ['pigz', 'zlib', 'plain'],
)(
  'stops validation and selection within a buffered chunk on cancellation with %s',
  async (decoder) => {
    if (decoder === 'pigz') {
      await binary('tar', 'echo "GNU tar"');
      await binary('pigz', 'PATH=/usr/bin:/bin exec gzip "$@"');
    }
    vi.stubEnv('PATH', dir);
    await writeHeaders(
      new Header({ path: 'first', type: 'File', size: 0 }),
      new Header({ path: 'second', type: 'File', size: 0 }),
    );
    if (decoder === 'plain')
      await writeFile(file, gunzipSync(await readFile(file)));
    for (const abortAt of ['validate', 'select']) {
      const controller = new AbortController();
      const seen: string[] = [];
      await expect(
        readArchiveFiles(
          file,
          (entry) => {
            seen.push('select ' + entry.path);
            controller.abort();
            return true;
          },
          {
            gzip: decoder !== 'plain',
            signal: controller.signal,
            validateEntry(entry) {
              seen.push('validate ' + entry.path);
              if (abortAt === 'validate') controller.abort();
            },
          },
        ),
      ).rejects.toMatchObject({ code: 'ARCHIVE_CANCELLED' });
      expect(seen).toEqual(
        abortAt === 'validate'
          ? ['validate first']
          : ['validate first', 'select first'],
      );
    }
  },
);

async function writeHeaders(...headers: Header[]) {
  const blocks = headers.map((header) => {
    header.encode();
    return header.block!;
  });
  await writeFile(
    file,
    gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)])),
  );
}

it.each([true, false])(
  'rejects ambiguous stripped paths before writing (fallback %s)',
  async (fallback) => {
    if (fallback) vi.stubEnv('PATH', dir);
    for (const [strip, name, linkpath] of [
      [2, 'a//b/.nocobase-artifact.json'],
      [2, 'a//b/file'],
      [2, 'a//b/C:/evil'],
      [1, 'a\\b/.nocobase-artifact.json'],
      [1, './a/b'],
      [1, 'a/./b'],
      [1, 'a/link', 'x//y/file'],
    ] as const) {
      await writeHeaders(
        new Header({ path: 'x/y/file', type: 'File', size: 0 }),
        new Header({
          path: name,
          type: linkpath ? 'Link' : 'File',
          linkpath,
          size: 0,
        }),
      );
      await expect(
        extractArchive(file, out, {
          strip,
          noDuplicates: true,
          reservedRootPaths: ['.nocobase-artifact.json'],
        }),
      ).rejects.toMatchObject({ code: 'UNSAFE_ENTRY' });
      expect(await readdir(out)).toEqual([]);
    }
  },
);

it.each([true, false])(
  'validates the entire listing before writing (fallback %s)',
  async (fallback) => {
    if (fallback) vi.stubEnv('PATH', dir);
    for (const [name, type, linkpath, code = 'UNSAFE_ENTRY'] of [
      ['../bad', 'File'],
      ['/bad', 'File'],
      ['C:bad', 'File'],
      ['./.reserved/child', 'File'],
      ['link', 'SymbolicLink', 'ok'],
      ['link', 'Link', '../bad'],
      ['pipe', 'FIFO'],
      ['./ok', 'File', undefined, 'DUPLICATE_ENTRY'],
      ['ok/x', 'File', undefined, 'DUPLICATE_ENTRY'],
      ['ok/', 'Directory', undefined, 'DUPLICATE_ENTRY'],
    ] as const) {
      await writeHeaders(
        new Header({ path: 'ok', type: 'File', size: 0 }),
        new Header({ path: name, type, linkpath, size: 0 }),
      );
      await expect(
        extractArchive(file, out, {
          reservedRootPaths: ['.reserved'],
          noDuplicates: true,
        }),
      ).rejects.toMatchObject({ code });
      await expect(
        readArchiveFiles(file, (entry) => entry.path === 'ok', {
          reservedRootPaths: ['.reserved'],
        }),
      ).rejects.toMatchObject({ code });
      expect(await readdir(out)).toEqual([]);
    }
  },
);

it.skipIf(process.platform === 'win32')(
  'keeps relative symbolic links when packing uncompressed archives',
  async () => {
    await symlink('target', path.join(dir, 'link'));
    await createArchive(file, {
      cwd: dir,
      entries: ['link'],
      gzip: false,
      portable: true,
    });
    expect(await listArchive(file, { gzip: false })).toMatchObject([
      { type: 'SymbolicLink', linkpath: 'target' },
    ]);
  },
);

it.skipIf(process.platform === 'win32').each(['abort', 'timeout'])(
  'terminates the compressor group and waits for close on %s',
  async (reason) => {
    await binary(
      'tar',
      `if [ "$1" = "--version" ]; then echo "GNU tar"; exit; fi
trap '' TERM
/bin/sleep 30 &
echo "$$" > "${dir}/pid"
: > "${dir}/ready"
wait`,
    );
    vi.stubEnv('PATH', dir);
    const controller = new AbortController();
    const events = watch(dir);
    const work = listArchive(
      file,
      reason === 'abort' ? { signal: controller.signal } : { timeoutMs: 500 },
    );
    const failure = work.catch((error: unknown) => error);
    for await (const event of events) if (event.filename === 'ready') break;
    if (reason === 'abort') controller.abort();
    expect(await failure).toMatchObject({
      code: reason === 'abort' ? 'ARCHIVE_CANCELLED' : 'ARCHIVE_TIMEOUT',
    });
    const pid = Number(await readFile(path.join(dir, 'pid'), 'utf8'));
    expect(() => process.kill(pid, 0)).toThrow();
  },
);

it.skipIf(process.platform === 'win32').each([true, false])(
  'reads UTF-8 names in one pass and waits for pigz to succeed (pigz %s)',
  async (pigz) => {
    const name = 'café/清单.json';
    const header = new Header({ path: name, type: 'File', size: 2 });
    header.encode();
    await writeFile(
      file,
      gzipSync(
        Buffer.concat([header.block!, Buffer.from('{}'), Buffer.alloc(1534)]),
      ),
    );
    await binary(
      'tar',
      'if [ "$1" = "--version" ]; then echo "GNU tar"; else exit 1; fi',
    );
    // Without pigz Node inflates in process; a gzip process is never started.
    for (const command of pigz ? ['pigz', 'gzip'] : ['gzip'])
      await binary(
        command,
        `if [ "$1" = "--version" ]; then echo ${command}; exit; fi
echo ${command} >> "${dir}/calls"
PATH=/usr/bin:/bin gzip "$@" || exit 1
if [ -f "${dir}/fail" ]; then exit 2; fi`,
      );
    vi.stubEnv('PATH', dir);
    const { files } = await readArchiveFiles(
      file,
      (entry) => entry.path === name,
    );
    expect(files.get(name)?.toString()).toBe('{}');
    const calls = () =>
      readFile(path.join(dir, 'calls'), 'utf8').catch(() => '');
    expect(await calls()).toBe(pigz ? 'pigz\n' : '');
    if (!pigz) return;
    await writeFile(path.join(dir, 'fail'), '');
    await expect(readArchiveFiles(file, () => true)).rejects.toMatchObject({
      code: 'ARCHIVE_FAILED',
      message: 'pigz failed (2) during reading',
    });
  },
);

it.skipIf(process.platform === 'win32').each([true, false])(
  'returns the original names for entries escaped in the listing (fallback %s)',
  async (fallback) => {
    if (fallback) vi.stubEnv('PATH', dir);
    // GNU tar escapes backslashes and unassigned code points such as U+0378 on
    // every system. Whether it escapes newer emoji depends on the C library.
    const names = ['a\\b', 'a\\360', 'x\u0378', 'фото 🫩.png'];
    const link = { path: 'link\\1', linkpath: 'x\u0378' };
    await writeHeaders(
      ...names.map((name) => new Header({ path: name, type: 'File', size: 0 })),
      new Header({ ...link, type: 'Link', size: 0 }),
    );
    const expected = [...names.map((name) => ({ path: name })), link];
    expect(await listArchive(file)).toMatchObject(expected);
    const seen: unknown[] = [];
    await extractArchive(file, out, {
      validateEntry: (entry) => seen.push(entry),
    });
    expect(seen).toMatchObject(expected);
    expect((await readdir(out)).sort()).toEqual([...names, link.path].sort());
  },
);

it.each([true, false])(
  'only permits legacy links and repeated directories for opt-in inspection (fallback %s)',
  async (fallback) => {
    if (fallback) vi.stubEnv('PATH', dir);
    const directory = new Header({ path: 'deps/', type: 'Directory', size: 0 });
    const link = (linkpath: string) =>
      new Header({ path: 'deps/pkg', type: 'SymbolicLink', linkpath, size: 0 });
    const manifest = new Header({ path: 'manifest', type: 'File', size: 0 });
    const select = (entry: { path: string }) => entry.path === 'manifest';
    const options = {
      allowRepeatedDirectories: true,
      allowSymlinks: true,
      noDuplicates: true,
    };
    await writeHeaders(manifest, directory, directory, link('../manifest'));
    await expect(readArchiveFiles(file, select)).rejects.toMatchObject({
      code: 'DUPLICATE_ENTRY',
    });
    const { entries, files } = await readArchiveFiles(file, select, options);
    expect(entries.at(-1)?.linkpath).toBe('../manifest');
    expect([...files.keys()]).toEqual(['manifest']);
    await expect(
      readArchiveFiles(file, (entry) => entry.type === 'SymbolicLink', options),
    ).rejects.toMatchObject({ code: 'UNSAFE_ENTRY' });
    await writeHeaders(manifest, link('../manifest'));
    await expect(extractArchive(file, out, options)).rejects.toMatchObject({
      code: 'UNSAFE_ENTRY',
    });
    expect(await readdir(out)).toEqual([]);
    await writeHeaders(manifest, link('../../outside'));
    await expect(readArchiveFiles(file, select, options)).rejects.toMatchObject(
      { code: 'UNSAFE_ENTRY' },
    );
    await writeHeaders(
      manifest,
      link('../manifest'),
      new Header({ path: 'deps/pkg/child', type: 'File', size: 0 }),
    );
    await expect(readArchiveFiles(file, select, options)).rejects.toMatchObject(
      { code: 'DUPLICATE_ENTRY' },
    );
  },
);
