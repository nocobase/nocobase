import { defineAgentsConfig } from '@nocobase/app-plugin-agents/config';

const agents = defineAgentsConfig((runtime) => ({
  // Keep existing Runner registrations keyed by the application, not the new CLI brand.
  app: { id: runtime.routing.name, name: runtime.routing.name },
  cli: { name: 'nocobase-examples', package: { kind: 'served' } },
}));

export default agents;
