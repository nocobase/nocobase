import { createNodeLibraryConfig } from '@nocobase/dev-config/oxlint';

export default createNodeLibraryConfig({
  ignores: ['fixtures/app-dist/**'],
});
