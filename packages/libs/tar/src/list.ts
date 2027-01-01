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

export interface TarEntry {
  path: string;
  type: 'File' | 'Directory' | 'Link' | 'SymbolicLink' | 'Other';
  size: number;
  linkpath?: string;
}

export interface ListOptions extends TarOptions {
  onEntry?: (entry: TarEntry) => void;
}

const escapes: Record<string, string> = {
  a: '\x07',
  b: '\b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
  v: '\v',
};

/**
 * GNU tar prints a backslash as `\\`, and characters the locale cannot print,
 * such as recent emoji, as the octal bytes of their UTF-8 encoding.
 */
const unquote = (name: string) =>
  name.replace(/(?:\\[0-7]{3})+|\\(.)/g, (match, char?: string) =>
    char === undefined
      ? Buffer.from(
          match
            .slice(1)
            .split('\\')
            .map((byte) => parseInt(byte, 8)),
        ).toString()
      : (escapes[char] ?? char),
  );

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
    entry.linkpath = unquote(parts[1]);
  }
  entry.path = unquote(entry.path);
  return entry;
}

export function fromHeader({
  type,
  path,
  size,
  linkpath,
}: import('node-tar').EntryData): TarEntry {
  return {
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
  };
}

export async function scan(
  file: string,
  options: TarOptions & NativeProcessOptions,
  signal: AbortSignal,
  visit: (entry: TarEntry) => void,
): Promise<void> {
  const kind = await backend(signal, options.inheritProcessGroup);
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
      {
        inheritProcessGroup: options.inheritProcessGroup,
        line: (line) => visit(parse(line, kind.startsWith('bsd'))),
      },
    );
    return;
  }
  const { list } = await import('node-tar');
  const input = createReadStream(file, { signal });
  try {
    await list({
      input,
      // Preserve raw backslashes for preflight even on Windows.
      platform: 'posix',
      strict: true,
      onEntry(entry) {
        visit(fromHeader(entry));
      },
    });
  } finally {
    input.destroy();
  }
}

/**
 * Native verbose listings reject unparseable entries with UNSAFE_ENTRY,
 * including device major/minor fields and ambiguous link separators
 * (" -> " or " link to "). The Node.js backend reads structured headers.
 */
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
