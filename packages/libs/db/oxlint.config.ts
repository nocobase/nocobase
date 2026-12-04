import { createNodeLibraryConfig } from '@nocobase/dev-config/oxlint';

export default createNodeLibraryConfig({
  // Knex deliberately exposes dynamic query-builder and schema boundaries.
  // Keep the rest of the type-aware preset enabled while these boundaries are
  // migrated to narrower public types incrementally.
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@nocobase/db-*'],
            message:
              'The database core must not import its dialect or testkit consumers. Use a test driver or move the test to its dialect.',
          },
        ],
      },
    ],
    'typescript/no-explicit-any': 'off',
    'typescript/no-redundant-type-constituents': 'off',
    'typescript/no-unsafe-argument': 'off',
    'typescript/no-unsafe-assignment': 'off',
    'typescript/no-unsafe-call': 'off',
    'typescript/no-unsafe-member-access': 'off',
    'typescript/no-unsafe-return': 'off',
    'prefer-rest-params': 'off',
  },
});
