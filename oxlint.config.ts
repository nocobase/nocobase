import { createNodeLibraryConfig } from '@nocobase/dev-config/oxlint';

export default createNodeLibraryConfig({
  nodeTestFiles: ['tests/**/*.test.mjs', 'scripts/tests/**/*.test.mjs'],
});
