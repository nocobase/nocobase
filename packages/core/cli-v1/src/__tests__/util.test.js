/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/* eslint-env jest */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { initEnv, _test } = require('../util');
const { colorizedDevLogEnv, createRunWithPrefixLabel } = _test;

describe('cli-v1 util helpers', () => {
  test.each([undefined, '', 'configured-key'])('initEnv preserves the supplied APP_KEY (%s)', (key) => {
    const storage = fs.mkdtempSync(path.join(os.tmpdir(), 'nocobase-cli-env-'));
    const originalEnv = process.env;
    try {
      process.env = { STORAGE_PATH: storage, APP_ENV_PATH: path.join(storage, '.env'), TZ: 'UTC' };
      if (key !== undefined) process.env.APP_KEY = key;
      initEnv();
      expect(process.env.APP_KEY).toBe(key);
    } finally {
      process.env = originalEnv;
      fs.rmSync(storage, { recursive: true, force: true });
    }
  });

  test('colorizedDevLogEnv enables color for dev child output by default', () => {
    expect(colorizedDevLogEnv({})).toEqual({ FORCE_COLOR: '1' });
  });

  test('colorizedDevLogEnv keeps explicit FORCE_COLOR', () => {
    expect(colorizedDevLogEnv({ FORCE_COLOR: '3' })).toEqual({ FORCE_COLOR: '3' });
  });

  test('colorizedDevLogEnv removes inherited NO_COLOR so dev logs stay colored', () => {
    expect(colorizedDevLogEnv({ NO_COLOR: '1', TERM: 'dumb' })).toEqual({
      FORCE_COLOR: '1',
      TERM: 'dumb',
    });
  });

  test('createRunWithPrefixLabel colorizes prefixed output even when the parent disables colors', () => {
    expect(createRunWithPrefixLabel('client', 'cyan')).toBe('\u001b[36m[client]\u001b[39m');
  });
});
