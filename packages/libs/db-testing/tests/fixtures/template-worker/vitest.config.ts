import { createNodeVitestConfig } from '@nocobase/dev-config/vitest/node';

const config: ReturnType<typeof createNodeVitestConfig> =
  createNodeVitestConfig({
    test: {
      include: ['tests/fixtures/template-worker/*.case.ts'],
      maxWorkers: 2,
    },
  });

export default config;
