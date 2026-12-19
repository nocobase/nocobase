import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const VIEWS = 'tableViews';
/** The owner every everyone-default row gets, so one unique index covers both kinds of row. */
const EVERYONE = '*';

type Row = {
  id: string;
  tableKey: string;
  scope: string;
  ownerId: string;
  isDefault: boolean | number | string;
  updatedAt: Date | string;
};

const isTrue = (value: Row['isDefault']) =>
  value === true || value === 1 || value === '1' || value === 'true';

const newestFirst = (a: Row, b: Row) =>
  new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() ||
  a.id.localeCompare(b.id);

/** Deletes rows by id, a bounded batch at a time. */
async function deleteRows(
  query: Parameters<MigrationDefinition['up']>[0]['query'],
  ids: readonly string[],
): Promise<void> {
  for (let start = 0; start < ids.length; start += 200)
    await query
      .deleteFrom(VIEWS)
      .where('id', 'in', ids.slice(start, start + 200))
      .execute();
}

// Table settings keep at most one row per person and table (`personal`) and one per table (`default`). Saved views
// left more: shared views, personal views besides the one in use, and a cleared setting stayed as a personal view
// that was no longer the default. This keeps each person's settings in effect (their personal view marked
// `isDefault`, the newest if several are) and each table's newest everyone default, owned by `*`; everything else is
// deleted. A plain unique index on the three columns then holds the rule on every database: partial indexes, which
// could have left `ownerId` of a default alone, are not available on MySQL or Oracle. The deleted rows cannot be
// brought back: down only replaces the unique index with the earlier plain one.
const migration: MigrationDefinition = defineMigration({
  name: '202612030001_table_views_one_per_person',
  async up({ builder, query }) {
    await query
      .deleteFrom(VIEWS)
      .where('scope', 'not in', ['personal', 'default'])
      .execute();
    const rows = await query
      .selectFrom(VIEWS)
      .select(['id', 'tableKey', 'scope', 'ownerId', 'isDefault', 'updatedAt'])
      .execute<Row>();
    const groups = new Map<string, Row[]>();
    for (const row of rows) {
      const key = JSON.stringify(
        row.scope === 'default'
          ? [row.tableKey, 'default']
          : [row.tableKey, 'personal', row.ownerId],
      );
      const group = groups.get(key);
      if (group) group.push(row);
      else groups.set(key, [row]);
    }
    const doomed: string[] = [];
    const defaults: string[] = [];
    for (const group of groups.values()) {
      const candidates =
        group[0].scope === 'default'
          ? group
          : group.filter((row) => isTrue(row.isDefault));
      const [kept] = [...candidates].sort(newestFirst);
      for (const row of group) if (row !== kept) doomed.push(row.id);
      if (kept && kept.scope === 'default' && kept.ownerId !== EVERYONE)
        defaults.push(kept.id);
    }
    await deleteRows(query, doomed);
    for (let start = 0; start < defaults.length; start += 200)
      await query
        .updateTable(VIEWS)
        .set({ ownerId: EVERYONE })
        .where('id', 'in', defaults.slice(start, start + 200))
        .execute();
    await builder.dropIndex(VIEWS, 'ix_table_views_table_scope_owner');
    await builder.alterCollection(VIEWS, (collection) => {
      collection.unique(['tableKey', 'scope', 'ownerId'], {
        name: 'uq_table_views_table_scope_owner',
      });
    });
  },
  async down({ builder }) {
    await builder.alterCollection(VIEWS, (collection) => {
      collection.dropConstraint('uq_table_views_table_scope_owner');
    });
    await builder.alterCollection(VIEWS, (collection) => {
      collection.index(['tableKey', 'scope', 'ownerId'], {
        name: 'ix_table_views_table_scope_owner',
      });
    });
  },
});
export default migration;
