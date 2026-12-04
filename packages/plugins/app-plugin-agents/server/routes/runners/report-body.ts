import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { createGunzip } from 'node:zlib';

import {
  ApiError,
  apiErrorResponse,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { MiddlewareHandler } from 'hono';
import type { z } from 'zod';

import { agentsApiError } from '../../kernel/http.js';
import {
  heldWorkErrors,
  protocolHeader,
  runnerKeySecurity,
  tags,
} from '../openapi.js';

// A batch can carry 200 events of up to 64 KiB each, plus JSON overhead.
const maxReportMiB = 32;
export const MAX_GZIP_REPORT_BYTES: number = maxReportMiB * 1024 * 1024;

export const decodeGzipReport: MiddlewareHandler = async (context, next) => {
  const raw = context.req.raw;
  const contentType = raw.headers.get('content-type')?.split(';')[0]?.trim();
  if (contentType?.toLowerCase() !== 'application/gzip') return next();

  const invalidGzip = () =>
    agentsApiError({
      status: 'INVALID_ARGUMENT',
      reason: 'INVALID_GZIP',
      message: 'The runner report does not contain a valid gzip stream.',
    });
  if (!raw.body) throw invalidGzip();

  let decoded: Buffer<ArrayBuffer>;
  try {
    decoded = await pipeline(
      Readable.fromWeb(raw.body as ReadableStream<Uint8Array>),
      createGunzip(),
      async (stream: AsyncIterable<Buffer>) => {
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of stream) {
          size += chunk.length;
          if (size > MAX_GZIP_REPORT_BYTES)
            throw agentsApiError({
              status: 'INVALID_ARGUMENT',
              httpStatus: 413,
              reason: 'GZIP_REPORT_TOO_LARGE',
              message: `The decompressed runner report exceeds ${maxReportMiB} MiB.`,
            });
          chunks.push(chunk);
        }
        return Buffer.concat(chunks, size);
      },
      { signal: raw.signal },
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw invalidGzip();
  }

  // Hono's JSON validator reads the media type before parsing the body.
  const headers = new Headers(raw.headers);
  headers.set('content-type', 'application/json');
  headers.delete('content-length');
  context.req.raw = new Request(raw.url, {
    method: raw.method,
    headers,
    body: decoded,
    signal: raw.signal,
  });
  return next();
};

/** An endpoint for work held by the runner, authenticated by its key. */
export function describeRunnerReport(
  operationId: string,
  summary: string,
  response: z.ZodType,
  options: { description?: string; gzip?: boolean } = {},
): ReturnType<typeof describeRoute> {
  return describeRoute({
    tags,
    summary,
    operationId,
    ...cliRoute(false),
    ...(options.description ? { description: options.description } : {}),
    security: runnerKeySecurity,
    parameters: [protocolHeader],
    ...(options.gzip
      ? {
          requestBody: {
            required: true,
            content: {
              'application/gzip': {
                schema: {
                  type: 'string',
                  format: 'binary',
                  description: 'The same JSON report compressed with gzip.',
                },
              },
            },
          } satisfies Parameters<typeof describeRoute>[0]['requestBody'],
        }
      : {}),
    responses: {
      200: dataResponse(response),
      ...heldWorkErrors,
      ...(options.gzip
        ? {
            400: apiErrorResponse(
              400,
              'Invalid input, a damaged gzip stream (`INVALID_GZIP`), inactive work (`RUN_NOT_ACTIVE`), or an unsupported runner protocol (`PROTOCOL_UNSUPPORTED`).',
            ),
            413: apiErrorResponse(
              413,
              `The decompressed runner report exceeds ${maxReportMiB} MiB (\`GZIP_REPORT_TOO_LARGE\`).`,
            ),
          }
        : {}),
    },
  });
}
