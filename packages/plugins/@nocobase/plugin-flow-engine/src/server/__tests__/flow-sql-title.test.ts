/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type MockServer } from '@nocobase/test';
import BackfillChartSqlTitles from '../migrations/20270102203000-backfill-chart-sql-titles';

describe('saved SQL names', () => {
  let app: MockServer;

  beforeEach(async () => {
    app = await createMockServer({ skipSupervisor: true, plugins: ['flow-engine'] });
  });

  afterEach(async () => {
    await app?.destroy();
  });

  it('allows scripts to name or clear a query and preserves the name on saves by older scripts', async () => {
    const resource = app.agent().resource('flowSql');
    const queries = app.db.getRepository('flowSql');
    const save = async (sql: string, title?: string) => {
      const response = await resource.save({ values: { uid: 'report', title, sql } });
      expect(response.status).toBe(200);
      return (await queries.findOne({ filterByTk: 'report' })).toJSON();
    };
    expect(await save('select 1', '  Budget  ')).toMatchObject({ title: 'Budget' });
    expect(await save('select 2')).toMatchObject({ sql: 'select 2', title: 'Budget' });
    expect(await save('select 2', '📊'.repeat(260))).toMatchObject({ title: '📊'.repeat(255) });
    expect(await save('select 2', '  ')).toMatchObject({ title: null });
  });

  it('adds the column on upgrade and only names SQL that matches a titled chart', async () => {
    const { db } = app;
    const queries = db.getRepository('flowSql');
    const models = db.getModel('flowModels');
    const card = (title: string) => ({ cardSettings: { titleDescription: { title } } });
    await models.bulkCreate([
      { uid: 'chart', options: { use: 'ChartBlockModel', stepParams: card(' Revenue ') } },
      { uid: 'CUSTOM', options: { use: 'ChartBlockModel', stepParams: card('Another chart') } },
      { uid: 'js', options: { use: 'JSBlockModel', stepParams: card('JS block') } },
      { uid: 'empty', options: { use: 'ChartBlockModel', stepParams: card('  ') } },
    ]);
    for (const uid of ['chart', 'js', 'empty', 'custom']) {
      await queries.create({ values: { uid, sql: 'select 1', dataSourceKey: 'external' } });
    }
    const before = await queries.findOne({ filterByTk: 'chart' });
    await db.sequelize.getQueryInterface().removeColumn(db.getCollection('flowSql').getTableNameWithSchema(), 'title');
    await app.upgrade();
    const upgraded = app.db.getRepository('flowSql');
    expect((await upgraded.findOne({ filterByTk: 'chart' })).toJSON()).toMatchObject({
      title: 'Revenue',
      sql: 'select 1',
      dataSourceKey: 'external',
      updatedAt: before.get('updatedAt'),
    });
    for (const uid of ['js', 'empty', 'custom']) {
      expect((await upgraded.findOne({ filterByTk: uid })).get('title')).toBeNull();
    }
  }, 60000);

  it('preserves existing names and does not skip records when an earlier batch gets named', async () => {
    const { db } = app;
    const queries = db.getModel('flowSql');
    const migration = new BackfillChartSqlTitles({
      db,
      sequelize: db.sequelize,
      queryInterface: db.sequelize.getQueryInterface(),
    });
    const rows = Array.from({ length: 201 }, (_, i) => ({
      uid: `report-${String(i).padStart(3, '0')}`,
      sql: 'select 1',
      title: '',
    }));
    await queries.bulkCreate([...rows, { uid: 'manual', sql: 'select 2', title: 'Custom title' }]);
    await db.getModel('flowModels').bulkCreate(
      ['manual', 'report-000', 'report-200'].map((uid) => ({
        uid,
        options: { use: 'ChartBlockModel', decoratorProps: { title: 'Chart name' } },
      })),
    );
    await migration.up();
    expect(await queries.count({ where: { title: 'Chart name' } })).toBe(2);
    await migration.up();
    expect(await queries.count({ where: { title: 'Custom title', uid: 'manual' } })).toBe(1);
  });
});
