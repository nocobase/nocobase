import { createNodeLibraryConfig } from '@nocobase/dev-config/oxlint';

export default createNodeLibraryConfig({
  overrides: [
    {
      // unstorage's driver subpath declarations are not visible to the
      // project service, although the package passes TypeScript typecheck.
      files: ['src/stores.ts'],
      rules: {
        'typescript/no-unsafe-assignment': 'off',
      },
    },
  ],
});
