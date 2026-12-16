import path from 'node:path';
import {
  backend,
  compression,
  operation,
  run,
  TarError,
  type TarOptions,
} from './backend.ts';

export interface TarEntry {
  path: string;
  type: 'File' | 'Directory' | 'Link' | 'SymbolicLink' | 'Other';
  size: number;
  linkpath?: string;
}

export interface ListOptions extends TarOptions {
  onEntry?: (entry: TarEntry) => void;
}

function parse(line: string, bsd: boolean): TarEntry {
  // Consume exactly one separator after the timestamp. Names may start with spaces.
  const match = bsd
    ? /^(\S)\S* +\d+ +\d+ +\d+ +(\d+) +\w+ +\d+ +[\d:]+ (.*)$/.exec(line)
    : /^(\S)\S* +\d+\/\d+ +(\d+) +[\d-]+ +[\d:]+ (.*)$/.exec(line);
  if (!match) throw new TarError('UNSAFE_ENTRY');
  const [, mode, size, name] = match;
  const type =
    mode === '-'
      ? 'File'
      : mode === 'd'
        ? 'Directory'
        : mode === 'h'
          ? 'Link'
          : mode === 'l'
            ? 'SymbolicLink'
            : 'Other';
  const entry: TarEntry = { path: name, type, size: Number(size) };
  if (type === 'Link' || type === 'SymbolicLink') {
    const parts = name.split(type === 'Link' ? ' link to ' : ' -> ');
    if (parts.length !== 2) throw new TarError('UNSAFE_ENTRY');
    entry.path = parts[0];
    entry.linkpath = parts[1];
  }
  return entry;
}

export async function scan(
  file: string,
  options: TarOptions,
  signal: AbortSignal,
  visit: (entry: TarEntry) => void,
): Promise<void> {
  const kind = await backend(signal);
  if (kind !== 'node-tar') {
    await run(
      'listing',
      [
        '-tvP',
        '--numeric-owner',
        ...compression(kind, options.gzip),
        '-f',
        path.resolve(file),
      ],
      signal,
      (line) => visit(parse(line, kind.startsWith('bsd'))),
    );
    return;
  }
  const { list } = await import('tar');
  // Throwing from a parser event would escape the promise.
  let failure: Error | undefined;
  await list({
    file,
    strict: true,
    onReadEntry(entry) {
      if (failure || signal.aborted) return;
      const { type, path, size, linkpath } = entry;
      try {
        visit({
          path,
          size,
          type:
            type === 'OldFile'
              ? 'File'
              : type === 'File' ||
                  type === 'Directory' ||
                  type === 'Link' ||
                  type === 'SymbolicLink'
                ? type
                : 'Other',
          ...(linkpath ? { linkpath } : {}),
        });
      } catch (error) {
        failure =
          error instanceof TarError ? error : new TarError('ARCHIVE_FAILED');
      }
    },
  });
  if (failure) throw failure;
  signal.throwIfAborted();
}

export function listArchive(
  file: string,
  options: ListOptions = {},
): Promise<TarEntry[]> {
  return operation(options, async (signal) => {
    const entries: TarEntry[] = [];
    await scan(file, options, signal, (entry) => {
      entries.push(entry);
      options.onEntry?.(entry);
    });
    return entries;
  });
}
