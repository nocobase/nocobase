import {
  defineAuthorizationMigrationV1,
  type AuthorizationMigrationV1,
} from '@nocobase/app-plugin-authorization/server';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';
import { isDeepStrictEqual } from 'node:util';

// Frozen identifiers. This must keep working when the live approval declarations change.
const name = '202612230001_approval_settings_page_access';
const journal = 'approvalFlowAuthorizationJournal';
const formerType = 'approvalFlows';
const businesses = ['approvalFlows.flows', 'approvalFlows.documents'];

type PrepareGrants = NonNullable<AuthorizationMigrationV1['prepareGrants']>;

// Grants made on the former resource type still work through an alias, but the role editor matches only the current
// type: it would show them as off and could never turn them off. Move every action of theirs, one grant per business.
const prepareGrants: PrepareGrants = (grants) => {
  const former = ({ resource }: (typeof grants)[number]) =>
    resource.type === formerType && businesses.includes(resource.id);
  if (!grants.some(former)) return grants;
  const moved = new Set(
    grants.filter(former).map(({ resource }) => resource.id),
  );
  const merged = new Map<string, (typeof grants)[number]>();
  const result: typeof grants = [];
  for (const grant of grants) {
    const { type, id } = grant.resource;
    if (!moved.has(id) || (type !== 'resource' && type !== formerType)) {
      result.push(grant);
      continue;
    }
    let target = merged.get(id);
    if (!target) {
      target = { resource: { type: 'resource', id }, actions: [] };
      merged.set(id, target);
      result.push(target);
    }
    for (const entry of grant.actions)
      if (!target.actions.some((item) => isDeepStrictEqual(item, entry)))
        target.actions.push(entry);
  }
  return result;
};

// Approval management opened with either view action. It now needs its own page grant, which roles that could open it
// receive next to the grants they keep. API keys and agents never hold pages, so they receive none.
const page = { type: 'page', id: 'settings.approvals', action: 'access' };
const grants = defineAuthorizationMigrationV1({
  name,
  journal,
  exactSystemKeys: true,
  prepareGrants,
  mappings: [
    { type: 'resource', id: 'approvalFlows.flows', action: 'view' },
    { type: 'resource', id: 'approvalFlows.documents', action: 'view' },
    { type: 'resource', id: 'approvalFlows.documents', action: 'handover' },
  ].map((from) => ({ from, to: [from, page] })),
});

const migration: MigrationDefinition = defineMigration({
  name,
  async up(context) {
    if (!(await context.builder.hasCollection(journal))) {
      await context.builder.createCollection(journal, (c) => {
        c.string('key', { length: 128 }).primary().notNull();
        c.json('value').notNull();
        c.datetime('updatedAt').notNull();
      });
    }
    await grants.up(context);
  },
  async down(context) {
    await grants.down!(context);
    await context.builder.dropCollection(journal);
  },
});
export default migration;
