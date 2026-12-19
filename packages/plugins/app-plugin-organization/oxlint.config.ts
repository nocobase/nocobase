import { createNodeLibraryConfig } from '@nocobase/dev-config/oxlint';

// The business entry and the settings pages are maintained independently: neither imports the other. Both may use
// the UI Library primitives in client/components/ui and the shared contracts.
export default createNodeLibraryConfig({
  overrides: [
    {
      files: ['client/business/**'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: [
                  '../components/*.js',
                  '../lib/*',
                  '../pages/*',
                  '../locales/*',
                  '../*.js',
                  '@nocobase/app-plugin-organization/client',
                  '@nocobase/app-plugin-organization/client/page-kit',
                ],
                message:
                  'Business components must not use the settings pages’ components, hooks or management API.',
              },
            ],
          },
        ],
      },
    },
    {
      files: [
        'client/*.ts',
        'client/components/**',
        'client/lib/**',
        'client/pages/**',
      ],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: [
                  '**/business/*',
                  '@nocobase/app-plugin-organization/client/business',
                ],
                message:
                  'The settings pages must not use the business components or hooks.',
              },
            ],
          },
        ],
      },
    },
  ],
});
