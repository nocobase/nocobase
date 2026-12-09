/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it } from 'vitest';
import { getPreviewTokenTtlMs, signPreviewToken, verifyPreviewToken } from '../previewToken';

const SECRET = 'test-secret';
const payload = () => ({ fileId: '7', collection: 'attachments', exp: Date.now() + 60_000 });

describe('previewToken', () => {
  it('round-trips a signed payload', () => {
    const token = signPreviewToken(SECRET, payload());
    expect(verifyPreviewToken(SECRET, token)).toMatchObject({ fileId: '7', collection: 'attachments' });
  });

  it('keeps the token URL-safe', () => {
    const token = signPreviewToken(SECRET, payload());
    expect(token).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    expect(encodeURIComponent(token)).toBe(token);
  });

  it('rejects a token signed with another secret', () => {
    const token = signPreviewToken('other-secret', payload());
    expect(() => verifyPreviewToken(SECRET, token)).toThrow(/signature/);
  });

  it('rejects a tampered body', () => {
    const [, signature] = signPreviewToken(SECRET, payload()).split('.');
    const forged = Buffer.from(JSON.stringify({ ...payload(), fileId: '8' })).toString('base64url');
    expect(() => verifyPreviewToken(SECRET, `${forged}.${signature}`)).toThrow(/signature/);
  });

  it('rejects an expired token', () => {
    const token = signPreviewToken(SECRET, { ...payload(), exp: Date.now() - 1 });
    expect(() => verifyPreviewToken(SECRET, token)).toThrow(/expired/);
  });

  it('falls back to the default ttl when the env value is unusable', () => {
    expect(getPreviewTokenTtlMs()).toBe(10 * 60 * 1000);
  });
});
