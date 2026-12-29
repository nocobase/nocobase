/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

interface AppRequestTarget {
  basePath: string;
  signal: AbortSignal;
}

interface RequestInitWithDuplex extends RequestInit {
  duplex?: 'half';
}

export function toFetchRequest(
  req: IncomingMessage,
  runtime: AppRequestTarget,
): Request {
  const url = requestUrl(req);
  const pathInsideApp = url.pathname.slice(runtime.basePath.length) || '/';
  url.pathname = pathInsideApp.startsWith('/')
    ? pathInsideApp
    : `/${pathInsideApp}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(key, item);
      }
      continue;
    }

    if (value !== undefined) {
      headers.set(key, value);
    }
  }

  const method = req.method ?? 'GET';
  const init: RequestInitWithDuplex = {
    method,
    headers,
    signal: AbortSignal.any([runtime.signal, requestAbortSignal(req)]),
  };

  if (method !== 'GET' && method !== 'HEAD') {
    init.body = Readable.toWeb(req) as unknown as BodyInit;
    init.duplex = 'half';
  }

  return new Request(url, init);
}

export async function applyFetchResponse(
  res: ServerResponse,
  response: Response,
): Promise<void> {
  res.statusCode = response.status;
  res.statusMessage = response.statusText;

  const headersWithSetCookie = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const setCookies = headersWithSetCookie.getSetCookie?.() ?? [];

  response.headers.forEach((value, key) => {
    if (key.toLowerCase() !== 'set-cookie') {
      res.setHeader(key, value);
    }
  });

  if (setCookies.length > 0) {
    res.setHeader('set-cookie', setCookies);
  }

  if (!response.body) {
    res.end();
    return;
  }

  const body = Readable.fromWeb(
    response.body as unknown as import('node:stream/web').ReadableStream,
  );
  try {
    await pipeline(body, res);
  } catch (error) {
    if (isClientResponseClose(error, res)) {
      return;
    }

    throw error;
  }
}

export function isClientResponseClose(
  error: unknown,
  res: ServerResponse,
): boolean {
  if (!isPrematureCloseError(error)) {
    return false;
  }

  const maybeClosed = res as ServerResponse & { closed?: boolean };
  return (
    res.destroyed ||
    res.writableEnded ||
    res.writableFinished ||
    maybeClosed.closed === true
  );
}

export function requestPath(req: IncomingMessage): string {
  return requestUrl(req).pathname;
}

function requestUrl(req: IncomingMessage): URL {
  const host = req.headers.host || 'localhost';
  const forwardedProto = req.headers['x-forwarded-proto'];
  const first = (
    Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto
  )
    ?.split(',', 1)[0]
    ?.trim()
    .toLowerCase();
  const protocol =
    first === 'https' || first === 'http'
      ? first
      : 'encrypted' in req.socket && req.socket.encrypted
        ? 'https'
        : 'http';

  // Keep even network-path references and backslashes inside the path.
  const target = req.url ?? '/';
  const url = new URL(`${protocol}://${host}`);
  const query = target.indexOf('?');
  url.pathname = query < 0 ? target : target.slice(0, query);
  if (query >= 0) url.search = target.slice(query);
  return url;
}

function requestAbortSignal(req: IncomingMessage): AbortSignal {
  const controller = new AbortController();

  req.once('aborted', () =>
    controller.abort(new Error('client request aborted')),
  );
  req.once('close', () => {
    if (!req.complete) {
      controller.abort(
        new Error('client connection closed before request completed'),
      );
    }
  });

  return controller.signal;
}

function isPrematureCloseError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'AbortError' ||
      (error as NodeJS.ErrnoException).code === 'ERR_STREAM_PREMATURE_CLOSE')
  );
}
