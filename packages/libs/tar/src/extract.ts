import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { Parser } from 'node-tar';
import {
  backend,
  compression,
  operation,
  run,
  TarError,
  type NativeProcessOptions,
  type TarOptions,
} from './backend.ts';
import { fromHeader, scan, type TarEntry } from './list.ts';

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
    // A native tar path can be a slice of a whole listing line. Detach it
    // before both the conflict map and the restore callback retain it.
    // UTF-16 preserves the original code units, including unpaired surrogates.
    if (!read && options.noDuplicates)
      entry.path = Buffer.from(entry.path, 'utf16le').toString('utf16le');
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
    const selected = new Map<TarEntry, Buffer[]>();
    const validate = validator({ ...options, noDuplicates: true }, options);
    const kind = await backend(signal, options.inheritProcessGroup);
    // Validate and select each header as it is parsed. Only selected bodies
    // are copied; every other body is skipped without an event.
    let checked = false;
    let current: Buffer[] | undefined;
    const parser = new Parser({
      strict: true,
      platform: 'posix',
      filter(_, header) {
        const entry = fromHeader(header);
        validate(entry);
        signal.throwIfAborted();
        checked = true;
        if (options.includeEntries !== false) entries.push(entry);
        current = undefined;
        if (!selector(entry)) return false;
        if (entry.type !== 'File') throw new TarError('UNSAFE_ENTRY');
        if (
          entry.size > (options.maxEntryBytes ?? Infinity) ||
          selected.size >= (options.maxFiles ?? Infinity)
        )
          throw new TarError('ENTRY_TOO_LARGE');
        selected.set(entry, (current = []));
        return true;
      },
    });
    function parse() {
      for (;;) {
        signal.throwIfAborted();
        const event = parser.next();
        if (!event) return;
        if (event.type === 'entry') {
          // node-tar skips filter for unsupported types, but still emits the header.
          if (!checked) {
            current = undefined;
            validate(fromHeader(event.entry));
          }
          checked = false;
        }
        // A body is a view into the input chunk. Copy it so the chunk can go.
        if (event.type === 'body') current?.push(Buffer.from(event.data));
      }
    }
    // A highly compressible prefix can exceed the ratio on its own. Both
    // decoders use the complete archive size, independent of read-ahead.
    const limit =
      options.gzip === false ? Infinity : 1000 * (await stat(file)).size;
    async function consume(input: AsyncIterable<Buffer>) {
      let inflated = 0;
      for await (const chunk of input) {
        signal.throwIfAborted();
        // Count even the padding after the parser has seen the end of the archive.
        inflated += chunk.length;
        if (inflated > limit) throw new TarError('ARCHIVE_FAILED');
        parser.push(chunk);
        parse();
      }
      parser.end();
      parse();
    }
    if (options.gzip !== false && kind.endsWith('+pigz')) {
      // pigz inflates outside the application process. Read its output
      // with backpressure to the end so a corrupt trailer still fails.
      await run('reading', ['-dc', '--', path.resolve(file)], signal, {
        command: 'pigz',
        inheritProcessGroup: options.inheritProcessGroup,
        stream: consume,
      });
    } else {
      // Without pigz, Node's zlib inflates in the thread pool, faster than
      // a gzip process and without a second copy of the stream in a pipe.
      const source = createReadStream(file, { signal });
      if (options.gzip === false) await consume(source);
      else {
        // Larger output chunks reduce parser calls during large archive scans.
        const gunzip = createGunzip({ chunkSize: 256 * 1024 });
        await pipeline(source, gunzip, consume, { signal });
      }
    }
    const files = new Map<string, Buffer>();
    for (const [entry, chunks] of selected) {
      const content = Buffer.concat(chunks);
      if (content.length !== entry.size) throw new TarError('ARCHIVE_FAILED');
      files.set(entry.path, content);
    }
    return { entries, files };
  });
}
