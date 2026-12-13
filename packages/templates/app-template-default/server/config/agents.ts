import { defineAgentsConfig } from '@nocobase/app-plugin-agents/server';
import manifest from '../../package.json' with { type: 'json' };

// Runners register with the application by its name, and install its command line from the application itself.
const agents = defineAgentsConfig((runtime) => ({
  app: { id: runtime.routing.name, name: runtime.routing.name },
  cli: { name: manifest.nocobase.cli.bin, package: { kind: 'served' } },
}));

export default agents;
