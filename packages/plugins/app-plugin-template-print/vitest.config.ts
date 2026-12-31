import { createNodeVitestConfig } from '@nocobase/dev-config/vitest/node';
export default createNodeVitestConfig({
  test: { name: 'node', include: ['tests/server/**/*.test.ts'] },
});
