import { createReadStream } from 'node:fs';
import path from 'node:path';
import {
  backend,
  compression,
  operation,
  readerBackend,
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
  // Reuse canonical names in the conflict map instead of retaining a second
  // copy of every path alongside the returned entries.
  const output =
    !options.strip &&
    !name.includes('\\') &&
    !parts.includes('.') &&
    !parts.includes('')
      ? name
      : parts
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

function validator(options: ExtractOptions, read?: ReadOptions) {
  const paths = new Map<string, 'parent' | 'directory' | 'file'>();
  const strip = options.strip ?? 0;
  if (!Number.isSafeInteger(strip) || strip < 0)
    throw new TarError('UNSAFE_ENTRY');
  return (entry: TarEntry) => {
    if (
      !Number.isSafeInteger(entry.size) ||
      entry.size < 0 ||
      (!['Directory', 'File', 'Link'].includes(entry.type) &&
        !(entry.type === 'SymbolicLink' && read?.allowSymlinks)) ||
      (options.allowedTypes && !options.allowedTypes.includes(entry.type))
    )
      throw new TarError('UNSAFE_ENTRY');
    const output = safePath(entry.path, options);
    if (read && !output && entry.type !== 'Directory')
      throw new TarError('UNSAFE_ENTRY');
    if (entry.type === 'Link' && !safePath(entry.linkpath ?? '', options))
      throw new TarError('UNSAFE_ENTRY');
    if (entry.type === 'SymbolicLink') {
      const target = entry.linkpath;
      if (
        !target ||
        target.includes('\\') ||
        path.win32.isAbsolute(target) ||
        /^[a-z]:/i.test(target)
      )
        throw new TarError('UNSAFE_ENTRY');
      const resolved = path.posix.join(path.posix.dirname(output), target);
      if (!safePath(resolved, options)) throw new TarError('UNSAFE_ENTRY');
    }
    if (options.noDuplicates && output) {
      const prior = paths.get(output);
      const directory = entry.type === 'Directory';
      if (
        prior &&
        !(
          directory &&
          (prior === 'parent' ||
            (prior === 'directory' && read?.allowRepeatedDirectories))
        )
      )
        throw new TarError('DUPLICATE_ENTRY');
      paths.set(output, directory ? 'directory' : 'file');
      for (
        let i = output.lastIndexOf('/');
        i > 0;
        i = output.lastIndexOf('/', i - 1)
      ) {
        const parent = output.slice(0, i);
        const kind = paths.get(parent);
        if (kind === 'file') throw new TarError('DUPLICATE_ENTRY');
        // An existing directory already has all its ancestors recorded.
        if (kind) break;
        paths.set(parent, 'parent');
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
  /** Set to false to return an empty entries array while still validating every header. */
  includeEntries?: boolean;
  /** Limits apply to selected files only. */
  maxEntryBytes?: number;
  maxFiles?: number;
  /** Inspect relative links as metadata only. Each target is checked lexically
   * against the archive root. Link chains are neither resolved nor followed. */
  allowSymlinks?: boolean;
  /** Permit repeated directory headers, never conflicting paths. */
  allowRepeatedDirectories?: boolean;
}

export function readArchiveFiles(
  file: string,
  selector: (entry: TarEntry) => boolean,
  options: ReadOptions = {},
): Promise<{ entries: TarEntry[]; files: Map<string, Buffer> }> {
  return operation(options, async (signal) => {
    const entries: TarEntry[] = [];
    const selected = new Map<
      number,
      { entry: TarEntry; chunks: Uint8Array[] }
    >();
    let index = 0;
    const validate = validator({ ...options, noDuplicates: true }, options);
    const kind = await backend(signal, options.inheritProcessGroup);
    const reader = path.join(
      import.meta.dirname,
      'reader' + path.extname(import.meta.filename),
    );
    const command = readerBackend(kind, options.gzip);
    await run('reading', [reader, path.resolve(file), command], signal, {
      command: process.execPath,
      inheritProcessGroup: options.inheritProcessGroup,
      message(batch) {
        if (!Array.isArray(batch)) {
          selected.get(batch.index)!.chunks.push(batch.data);
          return;
        }
        const keep: number[] = [];
        for (const [i, entry] of batch.entries()) {
          validate(entry);
          const current = index++;
          if (options.includeEntries !== false) entries.push(entry);
          if (!selector(entry)) continue;
          if (entry.type !== 'File') throw new TarError('UNSAFE_ENTRY');
          if (
            entry.size > (options.maxEntryBytes ?? Infinity) ||
            selected.size >= (options.maxFiles ?? Infinity)
          )
            throw new TarError('ENTRY_TOO_LARGE');
          selected.set(current, { entry, chunks: [] });
          keep.push(i);
        }
        return keep;
      },
    });
    const files = new Map<string, Buffer>();
    for (const { entry, chunks } of selected.values()) {
      const content = Buffer.concat(chunks);
      if (content.length !== entry.size) throw new TarError('ARCHIVE_FAILED');
      files.set(entry.path, content);
    }
    return { entries, files };
  });
}
