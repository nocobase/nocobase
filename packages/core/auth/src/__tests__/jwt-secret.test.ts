/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { vi } from 'vitest';
import { AuthManager } from '../auth-manager';

describe('JWT signing secret', () => {
  let storage: string;
  let secretPath: string;
  const createJwt = () => new AuthManager({ authKey: 'X-Authenticator' }).jwt;

  beforeEach(() => {
    storage = fs.mkdtempSync(path.join(os.tmpdir(), 'nocobase-auth-'));
    secretPath = path.join(storage, 'apps', 'main', 'jwt_secret.dat');
    vi.stubEnv('STORAGE_PATH', storage);
    vi.stubEnv('APP_KEY', '');
    vi.stubEnv('UNSAFE_USE_DEFAULT_JWT_SECRET', 'false');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(storage, { recursive: true, force: true });
  });

  it.each([undefined, '', '  ', 'test-jwt-secret', 'test-key', 'your-secret-key'])(
    'generates and reuses a private secret for a missing or placeholder APP_KEY (%s)',
    async (key) => {
      if (key === undefined) {
        delete process.env.APP_KEY;
      } else {
        vi.stubEnv('APP_KEY', key);
      }
      const jwt = createJwt();
      const saved = fs.readFileSync(secretPath);
      expect(saved).toHaveLength(32);
      expect(jwt.getSecret()).toEqual(saved);
      if (process.platform !== 'win32') {
        expect(fs.statSync(secretPath).mode & 0o777).toBe(0o600);
      }
      const token = jwt.sign({ sub: 'test' });
      await expect(createJwt().decode(token)).resolves.toMatchObject({ sub: 'test' });
    },
  );

  it('uses independent secrets for separate storage roots', () => {
    const first = createJwt().getSecret();
    vi.stubEnv('STORAGE_PATH', path.join(storage, 'other'));
    expect(createJwt().getSecret()).not.toEqual(first);
  });

  it('reuses the secret if another process creates it after the initial check', () => {
    const first = createJwt().getSecret();
    const exists = vi.spyOn(fs, 'existsSync').mockReturnValueOnce(false);
    try {
      expect(createJwt().getSecret()).toEqual(first);
      expect(exists).toHaveBeenCalledWith(secretPath);
      expect(fs.readdirSync(path.dirname(secretPath))).toEqual(['jwt_secret.dat']);
    } finally {
      exists.mockRestore();
    }
  });

  it('does not start with an unpersisted key if publishing fails', () => {
    const publish = vi.spyOn(fs, 'linkSync').mockImplementationOnce(() => {
      throw new Error('Cannot persist key');
    });
    try {
      expect(createJwt).toThrow('Cannot persist key');
      expect(fs.readdirSync(path.dirname(secretPath))).toEqual([]);
    } finally {
      publish.mockRestore();
    }
  });

  it('keeps an explicit APP_KEY without creating a secret file', () => {
    vi.stubEnv('APP_KEY', 'configured-key');
    expect(createJwt().getSecret()).toBe('configured-key');
    expect(fs.existsSync(secretPath)).toBe(false);
  });

  it('preserves the existing file and the explicit environment override', () => {
    const saved = createJwt().getSecret();
    vi.stubEnv('APP_KEY', 'configured-key');
    expect(createJwt().getSecret()).toEqual(saved);
    vi.stubEnv('UNSAFE_USE_DEFAULT_JWT_SECRET', 'true');
    expect(createJwt().getSecret()).toBe('configured-key');
    expect(fs.readFileSync(secretPath)).toEqual(saved);
  });

  it('does not use an empty or placeholder key when the environment override is enabled', () => {
    vi.stubEnv('UNSAFE_USE_DEFAULT_JWT_SECRET', 'true');
    const saved = createJwt().getSecret();
    expect(saved).toHaveLength(32);
    vi.stubEnv('APP_KEY', 'test-jwt-secret');
    expect(createJwt().getSecret()).toEqual(saved);
  });

  it('does not replace a damaged secret file', () => {
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    fs.writeFileSync(secretPath, 'invalid');
    expect(createJwt).toThrow('Invalid api key length in file');
    expect(fs.readFileSync(secretPath, 'utf8')).toBe('invalid');
  });
});
