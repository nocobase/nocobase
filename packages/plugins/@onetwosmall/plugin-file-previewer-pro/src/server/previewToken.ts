/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Token handed to an external preview service (kkFileView / BaseMetas). Those services fetch the file server-side
 * without a NocoBase session, so they cannot read files that live in private storage. The token authorizes exactly one
 * file record for a short window and is verified by the plugin's own proxy route.
 */
export interface PreviewTokenPayload {
  fileId: string;
  collection: string;
  exp: number;
}

const encodeBody = (payload: PreviewTokenPayload) => Buffer.from(JSON.stringify(payload)).toString('base64url');

const sign = (secret: string, body: string) => createHmac('sha256', secret).update(body).digest('base64url');

export const signPreviewToken = (secret: string, payload: PreviewTokenPayload): string => {
  const body = encodeBody(payload);
  return `${body}.${sign(secret, body)}`;
};

export const verifyPreviewToken = (secret: string, token: string): PreviewTokenPayload => {
  const [body, signature] = String(token || '').split('.');
  if (!body || !signature) {
    throw new Error('invalid preview token');
  }

  const expected = Buffer.from(sign(secret, body));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw new Error('invalid preview token signature');
  }

  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as PreviewTokenPayload;
  if (!payload?.fileId || !payload?.collection || !payload?.exp) {
    throw new Error('invalid preview token payload');
  }
  if (payload.exp < Date.now()) {
    throw new Error('preview token expired');
  }
  return payload;
};

/** Preview tokens stay valid for a single preview session; the client requests a fresh one for every open. */
export const getPreviewTokenTtlMs = () => {
  const configured = Number(process.env.PREVIEWER_TOKEN_TTL_MS);
  return Number.isFinite(configured) && configured > 0 ? configured : 10 * 60 * 1000;
};
