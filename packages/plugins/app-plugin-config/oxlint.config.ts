import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  // The primitives in client/components/ui are shadcn registry output.
  overrides: [...createShadcnRegistryConfig()],
});
