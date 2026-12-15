import { describeIntegrationDatabases } from '@nocobase/db-testkit';
import { expect, it } from 'vitest';

describeIntegrationDatabases('PostgreSQL relation indexes', (context) => {
  it('uses the primary index for a shared foreign key and retains other indexes', async () => {
    await context.builder.createCollection('accounts', (c) => {
      c.string('id').primary().notNull();
    });
    await context.builder.createCollection('phones', (c) => {
      c.string('accountId').primary().notNull();
      c.string('number').notNull();
      c.index('number');
      c.belongsTo('account', 'accounts')
        .targetKey('id')
        .foreignKey('accountId')
        .constraints(true)
        .onDelete('cascade');
    });
    const accounts = context.table('accounts');
    const phones = context.table('phones');
    const indexes = await context
      .db('pg_indexes')
      .where({ tablename: phones })
      .pluck('indexdef');
    expect(indexes).toHaveLength(2);
    expect(indexes).toContainEqual(
      expect.stringMatching(/UNIQUE.*\(account_id\)/),
    );
    expect(indexes).toContainEqual(expect.stringMatching(/\(number\)/));
    await context.db(accounts).insert({ id: 'A' });
    await context.db(phones).insert({ account_id: 'A', number: '123' });
    await context.db(accounts).where({ id: 'A' }).delete();
    expect(await context.db(phones).select()).toEqual([]);
  });
});
