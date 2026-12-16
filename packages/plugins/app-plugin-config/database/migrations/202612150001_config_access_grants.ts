import { randomUUID } from 'node:crypto';

import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/**
 * The configuration page and its routes no longer ask for a permission, so nothing declares `config.application` or the
 * page `settings.config` any more. A role still holding either could not be saved, because an unknown action is refused:
 * this removes both from every role, with a new revision so an editor open on an old one reloads. Without the
 * authorization plugin's table there is nothing to change. API keys keep theirs, which grant nothing.
 */
const TABLE = 'authorizationPermissionSets';
const REMOVED = new Set([
  'resource:config.application',
  'settings:config.application',
  'page:settings.config',
]);

interface Grant {
  readonly resource?: { readonly type?: unknown; readonly id?: unknown };
}

const migration: MigrationDefinition = defineMigration({
  name: '202612150001_config_access_grants',

  async up({ builder, query }) {
    if (!(await builder.hasCollection(TABLE))) return;
    const rows = await query
      .selectFrom(TABLE)
      .select(['key', 'grants'])
      .orderBy('key')
      .execute();
    for (const row of rows) {
      // A system API key's own set, which its key's editor maintains.
      if (String(row.key).startsWith('system-key-')) continue;
      const grants: unknown =
        typeof row.grants === 'string' ? JSON.parse(row.grants) : row.grants;
      if (!Array.isArray(grants)) continue;
      const kept = (grants as Grant[]).filter(
        ({ resource }) =>
          !REMOVED.has(`${String(resource?.type)}:${String(resource?.id)}`),
      );
      if (kept.length === grants.length) continue;
      await query
        .updateTable(TABLE)
        .set({
          grants: JSON.stringify(kept),
          revision: randomUUID(),
          updatedAt: new Date(),
        })
        .where('key', '=', row.key)
        .execute();
    }
  },

  // The removed grants are not recorded: after a rollback an administrator grants the page again.
  async down() {},
});

export default migration;
