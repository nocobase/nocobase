import {
  defineMigration,
  type CollectionBuilder,
  type MigrationDefinition,
  type QueryAdapter,
} from '@nocobase/db';

/**
 * Renames the job title catalog and its assignment column to the product's name, Job Title: `departmentPositions`
 * becomes `departmentJobTitles` and `departmentAssignments.positionId` becomes `jobTitleId`, keeping every ID and
 * reference. The database layer renames neither a table that has metadata nor a column, so each is created under the
 * new name, filled from the old one and the old one dropped. Each step checks the current schema first, so a run
 * interrupted on a database without transactional DDL finishes when it is run again.
 */
async function moveCatalog(
  builder: CollectionBuilder,
  query: QueryAdapter,
  from: { collection: string; constraint: string },
  to: { collection: string; constraint: string },
): Promise<void> {
  if (!(await builder.getCollection(to.collection)))
    await builder.createCollection(to.collection, (t) => {
      t.string('id', { length: 64 }).primary();
      t.string('name', { length: 50 }).notNull();
      t.boolean('enabled').notNull().defaultTo(true);
      t.datetimeTz('createdAt', { nullable: false });
      t.datetimeTz('updatedAt', { nullable: false });
      t.unique('name', { name: to.constraint });
    });
  if (!(await builder.getCollection(from.collection))) return;
  const copied = new Set(
    (await query.selectFrom(to.collection).select('id').execute()).map(
      (row) => row.id as string,
    ),
  );
  // The catalog holds the organization's job titles, a short list.
  const rows = (
    await query
      .selectFrom(from.collection)
      .select(['id', 'name', 'enabled', 'createdAt', 'updatedAt'])
      .execute()
  ).filter((row) => !copied.has(row.id as string));
  if (rows.length) await query.insertInto(to.collection).values(rows).execute();
  await builder.dropCollection(from.collection);
}

async function moveColumn(
  builder: CollectionBuilder,
  query: QueryAdapter,
  from: { field: string; index: string },
  to: { field: string; index: string },
): Promise<void> {
  const assignments = await builder.getCollection('departmentAssignments');
  if (!assignments) return;
  const has = (field: string) =>
    assignments.fields?.some((f) => f.name === field) ?? false;
  if (!has(to.field))
    await builder.alterCollection('departmentAssignments', (t) => {
      t.string(to.field, { length: 64 }).nullable();
      t.index(to.field, { name: to.index });
    });
  if (!has(from.field)) return;
  // One statement per job title: the catalog is small, and `set` takes values rather than another column.
  const ids = await query
    .selectFrom('departmentAssignments')
    .select(from.field)
    .distinct()
    .where(from.field, 'is not', null)
    .execute();
  for (const row of ids) {
    const id = row[from.field] as string;
    await query
      .updateTable('departmentAssignments')
      .set({ [to.field]: id })
      .where(from.field, '=', id)
      .execute();
  }
  if (assignments.indexes?.some((i) => i.name === from.index))
    await builder.alterCollection('departmentAssignments', (t) =>
      t.dropIndex(from.index),
    );
  await builder.alterCollection('departmentAssignments', (t) =>
    t.dropField(from.field),
  );
}

const OLD = {
  catalog: {
    collection: 'departmentPositions',
    constraint: 'uq_department_positions_name',
  },
  column: { field: 'positionId', index: 'idx_department_assignments_position' },
};
const NEW = {
  catalog: {
    collection: 'departmentJobTitles',
    constraint: 'uq_department_job_titles_name',
  },
  column: {
    field: 'jobTitleId',
    index: 'idx_department_assignments_job_title',
  },
};

const migration: MigrationDefinition = defineMigration({
  name: '202612200001_department_job_titles',
  async up({ builder, query }) {
    await moveCatalog(builder, query, OLD.catalog, NEW.catalog);
    await moveColumn(builder, query, OLD.column, NEW.column);
  },
  async down({ builder, query }) {
    await moveColumn(builder, query, NEW.column, OLD.column);
    await moveCatalog(builder, query, NEW.catalog, OLD.catalog);
  },
});
export default migration;
