/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Collection, createMockDatabase } from '@nocobase/database';
import { Sequelize } from 'sequelize';
import { SQLCollection, SQLModel } from '../sql-collection';

it.each([
  ['postgres', 'postgres'],
  ['kingbase', 'postgres'],
  ['mysql', 'mysql'],
  ['mariadb', 'mariadb'],
  ['oceanbase', 'mysql'],
] as const)('does not run the SQL query if %s cannot start a read-only transaction', async (dialect, driver) => {
  const sequelize = new Sequelize({ dialect: driver, logging: false });
  vi.spyOn(sequelize, 'getDialect').mockReturnValue(dialect);
  vi.spyOn(sequelize.connectionManager, 'getConnection').mockResolvedValue({});
  const release = vi.spyOn(sequelize.connectionManager, 'releaseConnection').mockImplementation(() => {});
  const query = vi.fn().mockRejectedValueOnce(new Error('Cannot start read-only transaction')).mockResolvedValue([]);
  sequelize.query = query;
  const model = class extends SQLModel {};
  model.init({}, { modelName: 'report', sequelize });
  model.sql = 'select 1 as total';
  try {
    await expect(model.findAll({ raw: true })).rejects.toThrow('Cannot start read-only transaction');
    expect(query.mock.calls.map(([statement]) => statement)).toEqual(['START TRANSACTION READ ONLY;', 'ROLLBACK;']);
    expect(release).toHaveBeenCalledTimes(1);
  } finally {
    await sequelize.close();
  }
});

test('sql-collection', async () => {
  const db = await createMockDatabase({ tablePrefix: '' });
  await db.clean({ drop: true });
  db.collectionFactory.registerCollectionType(SQLCollection, {
    condition: (options) => {
      return options.sql;
    },

    async onSync() {
      return;
    },

    async onDump(dumper, collection: Collection) {
      return;
    },
  });
  const collection = db.collectionFactory.createCollection<SQLCollection>({
    name: 'test',
    sql: 'SELECT * FROM test;\n',
  });
  expect(collection.isSql()).toBe(true);
  expect(collection.collectionSchema()).toBeUndefined();
  expect(collection.options.autoGenId).toBe(false);
  expect(collection.options.timestamps).toBe(false);
  expect(collection.options.underscored).toBe(false);

  collection.modelInit();
  expect((collection.model as typeof SQLModel).sql).toBe('SELECT * FROM test');
  expect(Reflect.get(collection.model, '_schema')).toBeUndefined();
});
