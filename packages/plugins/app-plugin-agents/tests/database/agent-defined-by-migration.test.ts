import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

describeMigration('202612030001_ag_agent_defined_by', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('agAgents').toHaveField('definedBy', {
      type: 'string',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agAgents').not.toHaveField('definedBy');
  },
});
