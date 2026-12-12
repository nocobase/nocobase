/**
 * Limits a multipart body while it streams in, before anything parses it: how many file parts it carries, in any
 * field, and how large each one is. Parsing a form buffers every part, so checking the parsed form would let a caller
 * make the server read and hold everything the body limit allows before being refused.
 */

/** Why a multipart body was cut off. */
export type MultipartViolation =
  'TOO_MANY_FILES' | 'FILE_TOO_LARGE' | 'INVALID_MULTIPART';

export interface MultipartLimits {
  /** File parts the body may carry, counted across every field. */
  readonly maxFiles: number;
  /** The largest file part's content, in bytes. */
  readonly maxFileBytes: number;
}

export interface GuardedMultipart {
  /** The body, unchanged, which errors as soon as a limit is broken. */
  readonly stream: ReadableStream<Uint8Array>;
  /** The limit the body broke, once it has. */
  violation(): MultipartViolation | undefined;
}

/** The longest header block a part may have before the body is treated as malformed. */
const MAX_PART_HEADER_BYTES = 64 * 1024;
const CRLF_CRLF = Buffer.from('\r\n\r\n');

/** The boundary a `multipart/form-data` content type declares, or `undefined`. */
export function multipartBoundary(contentType: string): string | undefined {
  const match = /;\s*boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
  return match?.[1] ?? match?.[2];
}

export function guardMultipart(
  body: ReadableStream<Uint8Array>,
  boundary: string,
  limits: MultipartLimits,
): GuardedMultipart {
  // Every delimiter is CRLF, two dashes and the boundary; the first one may open the body, so a CRLF is assumed before
  // it.
  const delimiter = Buffer.from(`\r\n--${boundary}`);
  let carry: Buffer = Buffer.from('\r\n');
  let state: 'preamble' | 'headers' | 'content' = 'preamble';
  let headers: Buffer = Buffer.alloc(0);
  let isFile = false;
  let files = 0;
  let contentBytes = 0;
  let broken: MultipartViolation | undefined;

  const consume = (segment: Buffer): void => {
    if (broken || !segment.length) return;
    if (state === 'preamble') return;
    if (state === 'headers') {
      headers = Buffer.concat([headers, segment]);
      const end = headers.indexOf(CRLF_CRLF);
      if (end === -1) {
        if (headers.length > MAX_PART_HEADER_BYTES)
          broken = 'INVALID_MULTIPART';
        return;
      }
      const block = headers.subarray(0, end).toString('latin1');
      isFile = /\bfilename\*?=/i.test(block);
      if (isFile && ++files > limits.maxFiles) {
        broken = 'TOO_MANY_FILES';
        return;
      }
      state = 'content';
      contentBytes = 0;
      const rest = headers.subarray(end + CRLF_CRLF.length);
      headers = Buffer.alloc(0);
      consume(rest);
      return;
    }
    contentBytes += segment.length;
    if (isFile && contentBytes > limits.maxFileBytes) broken = 'FILE_TOO_LARGE';
  };

  const scan = (data: Buffer, final: boolean): void => {
    let position = 0;
    for (;;) {
      const found = data.indexOf(delimiter, position);
      if (found === -1) break;
      consume(data.subarray(position, found));
      // A delimiter closes the current part and opens the next; the bytes after it, the CRLF or the closing `--`,
      // are read as the start of the next part's headers, where they do no harm.
      state = 'headers';
      headers = Buffer.alloc(0);
      position = found + delimiter.length;
    }
    // Hold back what could be the start of a delimiter split across chunks.
    const keep = final
      ? 0
      : Math.min(delimiter.length - 1, data.length - position);
    consume(data.subarray(position, data.length - keep));
    carry = data.subarray(data.length - keep);
  };

  const stream = body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        scan(Buffer.concat([carry, Buffer.from(chunk)]), false);
        if (broken) {
          controller.error(new Error(`Multipart body rejected: ${broken}.`));
          return;
        }
        controller.enqueue(chunk);
      },
      flush(controller) {
        scan(carry, true);
        if (broken)
          controller.error(new Error(`Multipart body rejected: ${broken}.`));
      },
    }),
  );
  return { stream, violation: () => broken };
}
