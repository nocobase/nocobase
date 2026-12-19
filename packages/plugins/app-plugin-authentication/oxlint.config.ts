import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  // The primitives in client/components/ui are shadcn registry output.
  overrides: [
    ...createShadcnRegistryConfig(),
    {
      // Better Auth and Knex intentionally exchange dynamic adapter rows and
      // comparison values at this boundary.
      files: ['server/better-auth/database-adapter.ts'],
      rules: {
        'typescript/no-unsafe-member-access': 'off',
        'typescript/no-unsafe-return': 'off',
        'typescript/restrict-template-expressions': 'off',
      },
    },
  ],
});
