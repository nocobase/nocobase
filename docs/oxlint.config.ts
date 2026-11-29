import { createNodeLibraryConfig } from '@nocobase/dev-config/oxlint';

export default createNodeLibraryConfig({
  ignores: ['.astro/**', 'docs/**'],
  overrides: [
    {
      files: ['**/*.astro'],
      env: { browser: true },
      globals: { Astro: 'readonly' },
    },
    {
      files: ['src/scripts/**', 'src/components/**/*.{mjs,ts}'],
      env: { browser: true },
    },
  ],
});
