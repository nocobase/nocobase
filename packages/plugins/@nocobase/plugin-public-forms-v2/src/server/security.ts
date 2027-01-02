/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import crypto from 'crypto';
import { promisify } from 'util';

const scrypt = promisify(crypto.scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;
const HASH_PREFIX = 'scrypt$';
const ENV_TEMPLATE = /^\{\{\s*\$env\.[\w.-]+\s*\}\}$/;

export type Session = { formKey: string; id: string; expiresAt: number };

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

export const isEnvTemplate = (value: string) => ENV_TEMPLATE.test(value.trim());

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 32);
  return `${HASH_PREFIX}${salt.toString('hex')}$${hash.toString('hex')}`;
}

function safeEqual(a: string, b: string) {
  const digest = (value: string) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
}

export async function verifyPassword(input: string, stored: string, renderEnv: (template: string) => unknown) {
  if (stored.startsWith(HASH_PREFIX)) {
    const [, salt, hash] = stored.split('$');
    const actual = await scrypt(input, Buffer.from(salt, 'hex'), 32);
    return safeEqual(actual.toString('hex'), hash);
  }
  const expected = renderEnv(stored);
  // An environment variable that is missing must not turn into an empty password.
  return typeof expected === 'string' && expected !== '' && safeEqual(input, expected);
}

const sign = (payload: string, secret: string) =>
  crypto.createHmac('sha256', secret).update(payload).digest('base64url');

export function createSession(formKey: string, secret: string, minutes: number) {
  const session: Session = { formKey, id: randomToken(16), expiresAt: Date.now() + minutes * 60_000 };
  const payload = Buffer.from(JSON.stringify([session.formKey, session.id, session.expiresAt])).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

export function readSession(token: string, formKey: string, secret: string): Session | null {
  const parts = token.split('.');
  if (!secret || parts.length !== 2 || !safeEqual(parts[1], sign(parts[0], secret))) {
    return null;
  }
  const [key, id, expiresAt] = JSON.parse(Buffer.from(parts[0], 'base64url').toString()) as [string, string, number];
  return key === formKey && expiresAt > Date.now() ? { formKey: key, id, expiresAt } : null;
}
