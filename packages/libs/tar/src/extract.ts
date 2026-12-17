import { createReadStream } from 'node:fs';
import path from 'node:path';
import {
  backend,
  compression,
  operation,
  run,
  TarError,
  type NativeProcessOptions,
  type TarOptions,
} from './backend.ts';
import { scan, type TarEntry } from './list.ts';

export interface ExtractOptions extends TarOptions, NativeProcessOptions {
  /** Restricts the safe default types (File, Directory and Link). */
  allowedTypes?: readonly TarEntry['type'][];
  reservedRootPaths?: readonly string[];
  noDuplicates?: boolean;
  /** Exact archive names, before stripping path components. */
  entries?: readonly string[];
  /** Positive values require unambiguous, slash-separated paths without dot segments. */
  strip?: number;
  validateEntry?: (entry: TarEntry) => void;
}

function safePath(name: string, options: ExtractOptions): string {
  const parts = name.replaceAll('\\', '/').split('/');
  if (!name || !parts[0] || parts.includes('..') || name.includes('\0'))
    throw new TarError('UNSAFE_ENTRY');
  // Backends count empty segments, dots and backslashes differently when
  // stripping. A single trailing directory slash is unambiguous.
  if (
    options.strip &&
    (name.includes('//') || name.includes('\\') || parts.includes('.'))
  )
    throw new TarError('UNSAFE_ENTRY');
  const output = parts
    .slice(options.strip ?? 0)
    .filter((part) => part && part !== '.')
    .join('/');
  if (
    /^[a-z]:/i.test(name) ||
    /^[a-z]:/i.test(output) ||
    options.reservedRootPaths?.some(
      (root) => root.toLowerCase() === output.split('/')[0]?.toLowerCase(),
    )
  )
    throw new TarError('UNSAFE_ENTRY');
  return output;
}

function validator(options: ExtractOptions) {
  const paths = new Map<string, 'parent' | 'directory' | 'file'>();
  const strip = options.strip ?? 0;
  if (!Number.isSafeInteger(strip) || strip < 0)
    throw new TarError('UNSAFE_ENTRY');
  return (entry: TarEntry) => {
    if (
      !Number.isSafeInteger(entry.size) ||
      entry.size < 0 ||
      !['Directory', 'File', 'Link'].includes(entry.type) ||
      (options.allowedTypes && !options.allowedTypes.includes(entry.type))
    )
      throw new TarError('UNSAFE_ENTRY');
    const output = safePath(entry.path, options);
    if (entry.type === 'Link' && !safePath(entry.linkpath ?? '', options))
      throw new TarError('UNSAFE_ENTRY');
    if (options.noDuplicates && output) {
      const prior = paths.get(output);
      const directory = entry.type === 'Directory';
      if (prior && !(directory && prior === 'parent'))
        throw new TarError('DUPLICATE_ENTRY');
      paths.set(output, directory ? 'directory' : 'file');
      for (
        let i = output.indexOf('/');
        i >= 0;
        i = output.indexOf('/', i + 1)
      ) {
        const parent = output.slice(0, i);
        if (paths.get(parent) === 'file') throw new TarError('DUPLICATE_ENTRY');
        if (!paths.has(parent)) paths.set(parent, 'parent');
      }
    }
    options.validateEntry?.(entry);
  };
}

async function extractChecked(
  file: string,
  cwd: string,
  options: ExtractOptions,
  signal: AbortSignal,
) {
  const kind = await backend(signal, options.inheritProcessGroup);
  const entries = options.entries && [...options.entries];
  if (entries?.length === 0) return;
  if (kind === 'node-tar') {
    const { extract } = await import('node-tar');
    const selected = entries && new Set(entries);
    await extract({
      input: createReadStream(file, { signal }),
      cwd,
      strict: true,
      strip: options.strip,
      preservePaths: false,
      preserveOwner: false,
      filter: (name) => !selected || selected.has(name),
    });
    return;
  }
  // bsdtar treats operands as patterns even after --.
  if (kind.startsWith('bsd') && entries?.some((name) => /[*?\\[]/.test(name)))
    throw new TarError('UNSAFE_ENTRY');
  await run(
    'extraction',
    [
      '-x',
      '--no-same-owner',
      '--no-same-permissions',
      ...compression(kind, options.gzip),
      '-f',
      path.resolve(file),
      '-C',
      path.resolve(cwd),
      ...(options.strip ? ['--strip-components=' + options.strip] : []),
      ...(entries ? ['--no-recursion', '--', ...entries] : []),
    ],
    signal,
    { inheritProcessGroup: options.inheritProcessGroup },
  );
}

/** Extract into a private, empty staging directory. Keep the input immutable throughout the operation. */
export function extractArchive(
  file: string,
  destDir: string,
  options: ExtractOptions = {},
): Promise<void> {
  return operation(options, async (signal) => {
    await scan(file, options, signal, validator(options));
    await extractChecked(file, destDir, options, signal);
  });
}

export interface ReadOptions extends Omit<ExtractOptions, 'entries' | 'strip'> {
  /** Limits apply to selected files only. */
  maxEntryBytes?: number;
  maxFiles?: number;
}

export function readArchiveFiles(
  file: string,
  selector: (entry: TarEntry) => boolean,
  options: ReadOptions = {},
): Promise<{ entries: TarEntry[]; files: Map<string, Buffer> }> {
  return operation(options, async (signal) => {
    const entries: TarEntry[] = [];
    const selected = new Map<number, Uint8Array[]>();
    const validate = validator({ ...options, noDuplicates: true });
    const kind = await backend(signal, options.inheritProcessGroup);
    const reader = path.join(
      import.meta.dirname,
      'reader' + path.extname(import.meta.filename),
    );
    // Node's bundled zlib can inflate directly in the reader without a
    // second process and pipe. Keep the native tools on system-zlib builds.
    const command =
      kind === 'node-tar' || options.gzip === false
        ? 'node-tar'
        : process.config.variables.node_shared_zlib === false
          ? 'zlib'
          : kind.endsWith('+pigz')
            ? 'pigz'
            : 'gzip';
    await run('reading', [reader, path.resolve(file), command], signal, {
      command: process.execPath,
      inheritProcessGroup: options.inheritProcessGroup,
      message(batch) {
        if (!Array.isArray(batch)) {
          selected.get(batch.index)!.push(batch.data);
          return;
        }
        const keep: number[] = [];
        for (const [i, entry] of batch.entries()) {
          validate(entry);
          entries.push(entry);
          if (!selector(entry)) continue;
          if (entry.type !== 'File') throw new TarError('UNSAFE_ENTRY');
          if (
            entry.size > (options.maxEntryBytes ?? Infinity) ||
            selected.size >= (options.maxFiles ?? Infinity)
          )
            throw new TarError('ENTRY_TOO_LARGE');
          selected.set(entries.length - 1, []);
          keep.push(i);
        }
        return keep;
      },
    });
    const files = new Map<string, Buffer>();
    for (const [index, chunks] of selected) {
      const entry = entries[index];
      const content = Buffer.concat(chunks);
      if (content.length !== entry.size) throw new TarError('ARCHIVE_FAILED');
      files.set(entry.path, content);
    }
    return { entries, files };
  });
}
