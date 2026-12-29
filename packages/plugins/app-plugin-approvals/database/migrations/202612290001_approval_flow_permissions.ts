import { defineAuthorizationMigrationV1 } from '@nocobase/app-plugin-authorization/server';
import type { MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineAuthorizationMigrationV1({
  name: '202612290001_approval_flow_permissions',
  journal: 'approvalFlowAuthorizationJournal',
  exactSystemKeys: true,
  mappings: [],
  prepareRoleGrants: (grants) =>
    grants.map((grant) => {
      const { resource, actions } = grant;
      if (
        (resource.type !== 'resource' && resource.type !== 'approvalFlows') ||
        resource.id !== 'approvalFlows.flows'
      )
        return grant;
      const manage = actions.find((entry) => entry.action === 'manage');
      if (!manage) return grant;
      const extra = ['code', 'publish'].filter(
        (action) => !actions.some((entry) => entry.action === action),
      );
      return {
        resource,
        actions: [
          ...actions,
          ...extra.map((action) => ({ ...manage, action })),
        ],
      };
    }),
});
export default migration;
