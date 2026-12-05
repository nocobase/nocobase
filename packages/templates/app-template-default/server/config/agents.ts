import { defineAgentsConfig } from '@nocobase/app-plugin-agents/config';
import manifest from '../../package.json' with { type: 'json' };

// Runners register with the application by its name, and install its command line from the application itself.
// Model services and agents the application ships go here too (`modelServices.services`, `agents`): see the agents
// plugin's docs/agents-config.md. Keys stay out of this file: give each service an `apiKeyEnv`.
const agents = defineAgentsConfig((runtime) => ({
  app: { id: runtime.routing.name, name: runtime.routing.name },
  cli: { name: manifest.nocobase.cli.bin, package: { kind: 'served' } },
}));

export default agents;
