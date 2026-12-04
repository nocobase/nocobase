import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const VIEWS = 'tableViews';
const MARKED = 'tableViewSettingsMarked';

type PersonalView = {
  id: string;
  tableKey: string;
  ownerId: string;
  isDefault: boolean | number | string;
  updatedAt: Date | string;
};

const isTrue = (value: PersonalView['isDefault']) =>
  value === true || value === 1 || value === '1' || value === 'true';

// Each person now has one set of settings per table: their personal view marked `isDefault`. Saved views never recorded
// which view a person used: the one they selected lived only in the page address (`?view=`). The table opened their
// default view whenever no view was selected, so a default personal view is the one they used and is kept as their
// settings. Someone without a default gets their most recently changed personal view (`updatedAt`, then `id` when two
// changed at the same moment), the last one they saved, renamed or arranged. Shared views are not touched. The ids
// marked here are kept so that down clears exactly those marks.
const migration: MigrationDefinition = defineMigration({
  name: '202612010001_table_view_personal_settings',
  async up({ builder, query }) {
    await builder.createCollection(MARKED, (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.primary('id', { name: 'pk_table_view_settings_marked' });
    });
    const rows = await query
      .selectFrom(VIEWS)
      .select(['id', 'tableKey', 'ownerId', 'isDefault', 'updatedAt'])
      .where('scope', '=', 'personal')
      .execute<PersonalView>();
    const groups = new Map<string, PersonalView[]>();
    for (const row of rows) {
      const key = JSON.stringify([row.tableKey, row.ownerId]);
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    for (const views of groups.values()) {
      if (views.some((view) => isTrue(view.isDefault))) continue;
      const [newest] = views.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() ||
          a.id.localeCompare(b.id),
      );
      await query
        .updateTable(VIEWS)
        .set({ isDefault: true })
        .where('id', '=', newest.id)
        .execute();
      await query.insertInto(MARKED).values({ id: newest.id }).execute();
    }
  },
  async down({ builder, query }) {
    const marked = await query
      .selectFrom(MARKED)
      .select(['id'])
      .execute<{ id: string }>();
    for (const { id } of marked)
      await query
        .updateTable(VIEWS)
        .set({ isDefault: false })
        .where('id', '=', id)
        .execute();
    await builder.dropCollection(MARKED);
  },
});
export default migration;
