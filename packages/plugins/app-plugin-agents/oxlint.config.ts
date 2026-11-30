import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

// This plugin knows no business plugin: the application joins it to one (the assembling application joins it to the projects plugin in
// `server/agents/`).
const businessPlugins = {
  group: ['@nocobase/app-plugin-projects', '@nocobase/app-plugin-projects/*'],
  message:
    'The agents plugin does not know the projects plugin; the application joins them (for example, server/agents).',
};

export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
  rules: {
    'no-restricted-imports': ['error', { patterns: [businessPlugins] }],
  },
});
