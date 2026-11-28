import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

// This plugin knows no business plugin: the application ties its records to sessions (for Studio, `server/agent-sessions/`).
const businessPlugins = {
  group: ['@nocobase/app-plugin-projects', '@nocobase/app-plugin-projects/*'],
  message:
    'Agent sessions do not know the projects plugin; the application ties its records to sessions.',
};

export default createClientLibraryConfig({
  // The primitives in client/components/ui are shadcn registry output.
  overrides: [
    ...createShadcnRegistryConfig(),
    {
      files: ['**/*.{js,mjs,cjs,ts,tsx,mts,cts}'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [businessPlugins] }],
      },
    },
  ],
});
