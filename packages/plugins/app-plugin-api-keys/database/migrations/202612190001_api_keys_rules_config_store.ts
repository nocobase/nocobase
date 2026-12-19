import {
  seedConfigStoreEntries,
  type ConfigStoreSeedEntry,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

interface RulesRow {
  readonly allowSameAsMe: unknown;
  readonly personalMaxDays: unknown;
  readonly personalDefaultDays: unknown;
  readonly idleDisableDays: unknown;
  readonly updatedById: unknown;
}

const days = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);

/**
 * The key rules an administrator saved in `apiKeyRules` move into the configuration store as `apiKeys.*`, where the
 * settings page now saves them, so they keep applying over `config.yml`. A rule set to "no limit" or "off" (`null` in
 * the table) is stored as `0`. A value already in the store wins, and an application without the store tables or
 * without saved rules changes nothing. The table stays for one release so an upgrade can be rolled back; it is no
 * longer read or written.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612190001_api_keys_rules_config_store',

  async up(context) {
    if (!(await context.builder.hasCollection('apiKeyRules'))) return;
    const row = await context.query
      .selectFrom('apiKeyRules')
      .select([
        'allowSameAsMe',
        'personalMaxDays',
        'personalDefaultDays',
        'idleDisableDays',
        'updatedById',
      ])
      .where('id', '=', 'default')
      .executeTakeFirst<RulesRow>();
    if (!row) return;
    const updatedBy =
      typeof row.updatedById === 'string' ? row.updatedById : null;
    const entries: ConfigStoreSeedEntry[] = [
      {
        path: 'apiKeys.allowSameAsMe',
        value: row.allowSameAsMe === true || Number(row.allowSameAsMe) === 1,
      },
      {
        path: 'apiKeys.personalMaxDays',
        value: days(row.personalMaxDays) ?? 0,
      },
      {
        path: 'apiKeys.idleDisableDays',
        value: days(row.idleDisableDays) ?? 0,
      },
    ];
    const defaultDays = days(row.personalDefaultDays);
    if (defaultDays !== null)
      entries.push({ path: 'apiKeys.personalDefaultDays', value: defaultDays });
    await seedConfigStoreEntries(
      context,
      entries.map((entry) => ({ ...entry, updatedBy })),
    );
  },

  // The previous version reads the rules from `apiKeyRules` again, which kept them. The store keeps what it holds, as
  // a value someone saved there may not have come from this migration.
  async down() {},
});

export default migration;
