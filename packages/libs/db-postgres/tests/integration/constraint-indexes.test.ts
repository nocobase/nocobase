import type { CollectionDefinitionBuilder } from '@nocobase/db';
import {
  describeIntegrationDatabases,
  listIndexes,
} from '@nocobase/db-testkit';
import { expect, it } from 'vitest';

describeIntegrationDatabases('PostgreSQL constraint indexes', (context) => {
  for (const operation of ['create', 'alter']) {
    it.each([
      ['primary', 'belongsTo'],
      ['unique', 'belongsTo'],
      ['primary', 'index'],
      ['unique', 'index'],
    ] as const)(
      'uses the %s index for %s on ' + operation,
      async (key, source) => {
        await context.builder.createCollection('users', (table) => {
          table.string('id').primary();
        });
        const define = (table: CollectionDefinitionBuilder) => {
          const field = table.string('userId').notNull();
          if (key === 'primary') field.primary();
          else table.unique('userId');
          if (source === 'belongsTo') {
            table
              .belongsTo('user', 'users')
              .foreignKey('userId')
              .targetKey('id')
              .constraints(true);
          } else {
            table.index('userId');
          }
        };
        if (operation === 'create') {
          await context.builder.createCollection('phones', define);
        } else {
          await context.builder.createCollection('phones', (table) => {
            table.string('number');
          });
          await context.builder.alterCollection('phones', define);
        }

        const tableName = context.table('phones');
        const name = `idx_${tableName}_user_id`;
        expect(await listIndexes(context, tableName)).toEqual([{ name }]);
        const schema = await context.database
          .connection()
          .schemaInspector.getPhysicalCollection({ tableName });
        expect(
          key === 'primary' ? schema?.primaryKey : schema?.uniqueConstraints[0],
        ).toMatchObject({ name, columns: ['user_id'] });
        expect(schema?.foreignKeys).toHaveLength(
          source === 'belongsTo' ? 1 : 0,
        );
      },
    );
  }

  it('reuses a previously created constraint and keeps separately named indexes', async () => {
    const tableName = context.table('phones');
    const name = `idx_${tableName}_user_id`;
    const other = context.identifier('other');
    await context.builder.createCollection('phones', (table) => {
      table.string('userId').unique();
    });
    await context.builder.alterCollection('phones', (table) => {
      table.index('userId');
      table.index('userId', { name: other });
    });
    expect(await listIndexes(context, tableName)).toEqual(
      expect.arrayContaining([{ name }, { name: other }]),
    );
    await context.builder.dropConstraint('phones', name);
    await context.builder.dropIndex('phones', other);
    expect(await listIndexes(context, tableName)).toEqual([]);
  });
});
