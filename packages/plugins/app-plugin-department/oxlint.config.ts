import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

// The shadcn primitives under client/components/ui keep their generated shape.
export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
});
