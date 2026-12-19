import { defineAuthorizationMigrationV1 } from '@nocobase/app-plugin-authorization/server';
import type { MigrationDefinition } from '@nocobase/db';

// Move only the connection switch. The settings actions and the independent page grant keep their IDs.
const migration: MigrationDefinition = defineAuthorizationMigrationV1({
  name: '202612170001_ag_mcp_client_access',
  journal: 'agAuthorizationJournal',
  exactSystemKeys: true,
  mappings: ['resource', 'settings'].map((type) => ({
    from: { type, id: 'agents.mcp', action: 'use' },
    to: [{ type: 'resource', id: 'agents.mcpClient', action: 'use' }],
  })),
});

export default migration;
