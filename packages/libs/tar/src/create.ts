import {
  link,
  lstat,
  mkdtemp,
  open,
  readdir,
  rename,
  rm,
} from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import os from 'node:os';
import path from 'node:path';
import {
  backend,
  compression,
  operation,
  run,
  TarError,
  type TarOptions,
} from './backend.ts';

export interface CreateOptions extends TarOptions {
  cwd: string;
  entries: readonly string[];
  filter?: (name: string) => boolean;
  portable?: boolean;
  atomic?: boolean;
  exclusive?: boolean;
  mode?: number;
}

// Walk in caller order, with sorted children and no symlink traversal. Both
// backends receive the same names, including directories and empty folders.
async function collect(options: CreateOptions, signal: AbortSignal) {
  const names: string[] = [];
  async function visit(name: string, directory?: boolean) {
    signal.throwIfAborted();
    if (options.filter && !options.filter(name)) return;
    names.push(name);
    const source = path.join(options.cwd, name);
    if (directory ?? (await lstat(source)).isDirectory()) {
      const children = await readdir(source, { withFileTypes: true });
      children.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
      for (const child of children)
        await visit(path.posix.join(name, child.name), child.isDirectory());
    }
  }
  for (const name of options.entries) {
    if (
      !name ||
      path.win32.isAbsolute(name) ||
      /^[a-z]:/i.test(name) ||
      name.split(/[/\\]/).includes('..')
    )
      throw new TarError('UNSAFE_ENTRY');
    await visit(name);
  }
  return names;
}

export function createArchive(
  file: string,
  options: CreateOptions,
): Promise<void> {
  return operation(options, async (signal) => {
    const kind = await backend(signal);
    const entries = await collect(options, signal);
    if (!entries.length) throw new TarError('ARCHIVE_FAILED');
    const temp = await mkdtemp(
      path.join(options.atomic ? path.dirname(file) : os.tmpdir(), '.tar-'),
    );
    const output = options.atomic
      ? path.join(temp, 'archive')
      : path.resolve(file);
    try {
      const handle = await open(
        output,
        options.exclusive || options.atomic ? 'wx' : 'w',
        options.mode,
      );
      try {
        if (kind === 'node-tar') {
          const { create } = await import('node-tar');
          // Prefix @ operands to avoid node-tar treating them as archives to inline.
          const stream = create(
            {
              cwd: options.cwd,
              strict: true,
              noDirRecurse: true,
              gzip: options.gzip ?? true,
              portable: options.portable,
            },
            entries.map((name) => (name.startsWith('@') ? './' + name : name)),
          );
          await pipeline(stream, handle.createWriteStream(), { signal });
        } else {
          const list = path.join(temp, 'entries');
          const manifest = await open(list, 'wx', 0o600);
          try {
            for (let i = 0; i < entries.length; i += 1024)
              await manifest.writeFile(
                entries.slice(i, i + 1024).join('\0') + '\0',
                { signal },
              );
          } finally {
            await manifest.close();
          }
          const portable = kind.startsWith('bsd')
            ? [
                '--uid',
                '0',
                '--gid',
                '0',
                '--uname',
                '',
                '--gname',
                '',
                '--no-xattrs',
                '--no-acls',
              ]
            : ['--owner=0', '--group=0', '--numeric-owner'];
          await run(
            'creation',
            [
              '-c',
              ...compression(kind, options.gzip, true),
              ...(options.portable ? portable : []),
              '-f',
              '-',
              '-C',
              path.resolve(options.cwd),
              '--null',
              '--no-recursion',
              '-T',
              path.resolve(list),
            ],
            signal,
            { output: handle.fd },
          );
        }
      } finally {
        await handle.close();
      }
      signal.throwIfAborted();
      if (options.atomic) {
        // link publishes without replacing an existing destination.
        if (options.exclusive) await link(output, file);
        else await rename(output, file);
      }
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  });
}
