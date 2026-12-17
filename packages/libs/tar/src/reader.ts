// Run outside the application process. Only headers and selected bytes cross IPC.
// The selector is an arbitrary caller closure, so it stays in the parent.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { Parser } from 'node-tar';
import { fromHeader, type TarEntry } from './list.ts';

export type ReadMessage = TarEntry[] | { index: number; data: Uint8Array };

// Keep the two in-flight batches small. Even a tiny body slice can pin
// the inflater's entire output buffer until the parent replies.
const batchBytes = 512 * 1024;
const inflateChunkSize = 128 * 1024;

async function select(headers: TarEntry[]): Promise<number[]> {
  const reply = once(process, 'message');
  process.send!(headers);
  return (await reply)[0] as number[];
}

async function sendBody(index: number, data: Uint8Array) {
  await new Promise<void>((resolve, reject) => {
    process.send!({ index, data }, (error: Error | null) =>
      error ? reject(error) : resolve(),
    );
  });
}

async function readHeaders(
  input: AsyncIterable<Buffer>,
  compressed?: import('node:fs').ReadStream,
) {
  const parser = new Parser({ strict: true, platform: 'posix' });
  // Amortize the round trip over a bounded window. Body slices reference
  // the input chunks only until the parent selects from this batch.
  let index = -1;
  // A file may continue in the next batch without another header. Keep
  // that decision and allow only one outstanding batch while parsing.
  let selected = false;
  let pending: Promise<void> | undefined;
  async function deliver(
    headers: TarEntry[],
    bodies: [number, Uint8Array][],
    last: number,
  ) {
    const first = last + 1 - headers.length;
    const keep = new Set(headers.length ? await select(headers) : []);
    for (const [i, data] of bodies) {
      if (i < first ? selected : keep.has(i - first)) await sendBody(i, data);
    }
    if (headers.length) selected = keep.has(headers.length - 1);
  }

  let headers: TarEntry[] = [];
  let bodies: [number, Uint8Array][] = [];
  let total = 0;
  let inflated = 0;
  function parse() {
    for (let event; (event = parser.next());) {
      if (event.type === 'entry') {
        index++;
        headers.push(fromHeader(event.entry));
      } else if (event.type === 'body') bodies.push([index, event.data]);
    }
  }
  for await (const chunk of input) {
    // Keep node-tar's default expansion limit on the fallback path.
    inflated += chunk.length;
    if (compressed && inflated > 1000 * compressed.bytesRead)
      throw new Error('Archive expansion limit exceeded');
    parser.push(chunk);
    parse();
    total += chunk.length;
    if (total >= batchBytes || headers.length >= 512) {
      await pending;
      pending = deliver(headers, bodies, index);
      headers = [];
      bodies = [];
      total = 0;
    }
  }
  parser.end();
  parse();
  await pending;
  await deliver(headers, bodies, index);
}

async function readNative(file: string, command: string) {
  const child = spawn(command, ['-dc', '--', file], {
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  try {
    await Promise.all([
      once(child, 'close').then(([code]) => {
        if (code !== 0) throw new Error('Decompression failed');
      }),
      readHeaders(child.stdout as AsyncIterable<Buffer>),
    ]);
  } finally {
    if (child.exitCode === null) child.kill('SIGKILL');
  }
}

const [, , file, command] = process.argv;
if (command === 'zlib' || command === 'node-tar') {
  // Drain the gzip stream even after the tar end marker. Stopping the
  // inflater there would silently accept a corrupt or missing trailer.
  const source = createReadStream(file, { highWaterMark: 1024 * 1024 });
  await pipeline(
    source,
    createGunzip({ chunkSize: inflateChunkSize }),
    (input) =>
      readHeaders(
        input as AsyncIterable<Buffer>,
        command === 'node-tar' ? source : undefined,
      ),
  );
} else if (command === 'plain') {
  await readHeaders(createReadStream(file));
} else if (command === 'pigz' || command === 'gzip') {
  await readNative(file, command);
} else {
  throw new Error('Unknown archive reader');
}
process.disconnect();
