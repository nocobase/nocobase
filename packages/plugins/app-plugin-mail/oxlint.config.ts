import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  // Registry source is compiled after installation by the consuming app.
  // The primitives in client/components/ui are shadcn registry output.
  overrides: createShadcnRegistryConfig(),
});
