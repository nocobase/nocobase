/** Builds archives for the Docker Engine API without writing files to disk. */

const BLOCK = 512;

export interface TarFileOptions {
  readonly mode?: number;
  readonly uid?: number;
  readonly gid?: number;
  readonly mtime?: Date;
}

/** One ustar header and its data, padded to whole blocks. Names must fit the 100-byte name field. */
export function tarFile(
  name: string,
  content: string | Buffer,
  options: TarFileOptions = {},
): Buffer {
  const data = typeof content === 'string' ? Buffer.from(content) : content;
  return Buffer.concat([
    tarHeader(name, data.length, options),
    data,
    Buffer.alloc(padding(data.length)),
  ]);
}

/** A complete archive of the given files. */
export function tarArchive(
  files: readonly {
    readonly name: string;
    readonly content: string | Buffer;
    readonly options?: TarFileOptions;
  }[],
): Buffer {
  return Buffer.concat([
    ...files.map((file) => tarFile(file.name, file.content, file.options)),
    Buffer.alloc(BLOCK * 2),
  ]);
}

function tarHeader(
  name: string,
  size: number,
  options: TarFileOptions,
): Buffer {
  const nameBytes = Buffer.from(name);
  if (nameBytes.length > 100 || !name || name.startsWith('/'))
    throw new Error(`Invalid tar entry name "${name}".`);
  const header = Buffer.alloc(BLOCK);
  nameBytes.copy(header, 0);
  writeOctal(header, 100, 8, options.mode ?? 0o644);
  writeOctal(header, 108, 8, options.uid ?? 0);
  writeOctal(header, 116, 8, options.gid ?? 0);
  writeOctal(header, 124, 12, size);
  writeOctal(
    header,
    136,
    12,
    Math.floor((options.mtime ?? new Date()).getTime() / 1000),
  );
  header.write('        ', 148, 'ascii');
  header.write('0', 156, 'ascii');
  header.write('ustar\u000000', 257, 'ascii');
  let sum = 0;
  for (const byte of header) sum += byte;
  header.write(`${sum.toString(8).padStart(6, '0')}\u0000 `, 148, 'ascii');
  return header;
}

function writeOctal(
  header: Buffer,
  offset: number,
  length: number,
  value: number,
): void {
  header.write(
    `${value.toString(8).padStart(length - 1, '0')}\u0000`,
    offset,
    length,
    'ascii',
  );
}

function padding(size: number): number {
  return (BLOCK - (size % BLOCK)) % BLOCK;
}
