import path from 'node:path';

import { createNodeVitestConfig } from '@nocobase/dev-config/vitest/node';
import { createReactVitestConfig } from '@nocobase/dev-config/vitest/react';
import { defineConfig } from 'vitest/config';

import { JUST_BASH_BUNDLE_DIR } from './tests/helpers/just-bash-bundle-dir.js';

export default defineConfig({
  test: {
    projects: [
      createNodeVitestConfig({
        resolve: {
          // Exercise the same lightweight runtime that the published plugin ships.
          alias: [
            {
              find: /^.*\/vendor\/just-bash\.js$/u,
              replacement: path.join(JUST_BASH_BUNDLE_DIR, 'just-bash.js'),
            },
          ],
        },
        test: {
          name: 'node',
          globalSetup: ['tests/global-setup.ts'],
          include: ['tests/**/*.test.{ts,tsx}'],
          // DOM-free client tests live in tests/client-unit/.
          exclude: ['tests/client/**'],
        },
      }),
      createReactVitestConfig({
        test: {
          name: 'client',
          include: ['tests/client/**/*.test.{ts,tsx}'],
        },
      }),
    ],
  },
});
