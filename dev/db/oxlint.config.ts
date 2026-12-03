import { createNodeLibraryConfig } from '@nocobase/dev-config/oxlint';

export default createNodeLibraryConfig({
  ignores: ['**/tmp/**', 'benchmarks/results/**'],
  overrides: [{ files: ['playground/web/**/*.js'], env: { browser: true } }],
});
