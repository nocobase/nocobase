/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineConfig } from '@nocobase/build';
import { cp } from 'node:fs/promises';
import path from 'node:path';

export default defineConfig({
  async afterBuild() {
    // Keep the ESM loader and its WASM file together. Bundling the loader as CommonJS breaks its dynamic import.
    const name = '@guanmingchiu/sqlparser-ts';
    const source = path.resolve(require.resolve(name), '../..');
    await cp(source, path.join(__dirname, 'dist/node_modules', name), { recursive: true });
  },
});
