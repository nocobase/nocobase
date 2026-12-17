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
import { scan, toTarEntry, type TarEntry } from './list.ts';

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
  /** Inspect relative, in-tree symlinks as metadata only. Never follow them. */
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
    const files = new Map<string, Buffer>();
    const validate = validator({ ...options, noDuplicates: true }, options);
    function select(entry: TarEntry) {
      validate(entry);
      entries.push(entry);
      if (!selector(entry)) return false;
      if (entry.type !== 'File') throw new TarError('UNSAFE_ENTRY');
      if (
        entry.size > (options.maxEntryBytes ?? Infinity) ||
        files.size >= (options.maxFiles ?? Infinity)
      )
        throw new TarError('ENTRY_TOO_LARGE');
      return true;
    }

    const kind = await backend(signal, options.inheritProcessGroup);
    const { Parser, list } = await import('node-tar');
    if (kind === 'node-tar' || options.gzip === false) {
      const input = createReadStream(file, { signal });
      try {
        await list({
          input,
          strict: true,
          platform: 'posix',
          async onEntry(entry) {
            if (select(toTarEntry(entry)))
              files.set(entry.path, Buffer.from(await entry.bytes()));
          },
        });
      } finally {
        input.destroy();
      }
    } else {
      // Parse raw headers, independent of tar's locale and quoting. Drain stdout
      // through compressor exit so a late error invalidates earlier selections.
      const parser = new Parser({ strict: true, platform: 'posix' });
      let selected: TarEntry | undefined;
      const chunks: Uint8Array[] = [];
      function drain() {
        for (let event; (event = parser.next());) {
          if (event.type === 'entry') {
            const entry = toTarEntry(event.entry);
            selected = select(entry) ? entry : undefined;
          } else if (selected && event.type === 'body') {
            chunks.push(event.data);
          } else if (selected && event.type === 'entryEnd') {
            const data = Buffer.concat(chunks);
            if (data.length !== selected.size)
              throw new TarError('ARCHIVE_FAILED');
            files.set(selected.path, data);
            chunks.length = 0;
            selected = undefined;
          }
        }
      }
      await run('listing', ['-dc', '--', path.resolve(file)], signal, {
        command: kind.endsWith('+pigz') ? 'pigz' : 'gzip',
        inheritProcessGroup: options.inheritProcessGroup,
        chunk(data) {
          parser.push(data);
          drain();
        },
      });
      parser.end();
      drain();
    }
    return { entries, files };
  });
}
