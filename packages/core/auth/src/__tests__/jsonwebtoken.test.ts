/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { execFileSync } from 'node:child_process';

describe('jsonwebtoken', () => {
  it('signs and verifies tokens without SlowBuffer', () => {
    // Load jsonwebtoken in a fresh process so older Node.js versions also exercise the Node.js 25+ behavior.
    const script = `
      delete require('node:buffer').SlowBuffer;
      const jwt = require('jsonwebtoken');
      const key = require('node:crypto').randomBytes(32);
      const token = jwt.sign({ sub: 'test-user' }, key);
      process.stdout.write(jwt.verify(token, key).sub);
    `;
    const subject = execFileSync(process.execPath, ['-e', script], { cwd: __dirname, encoding: 'utf8' });

    expect(subject).toBe('test-user');
  });
});
