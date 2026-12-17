/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, test } from 'vitest';
import { MockServer } from '@nocobase/test';
import { getApp } from '@nocobase/plugin-workflow-test';

import Migration from '../../migrations/20261218000000-add-executions-key-id-index';

interface TableIndex {
  name: string;
}

describe('20261218000000-add-executions-key-id-index', () => {
  let app: MockServer;

  beforeEach(async () => {
    app = await getApp();
  });

  afterEach(async () => {
    await app.destroy();
  });

  async function showExecutionIndexNames() {
    const executionCollection = app.db.getCollection('executions');
    const tableInfo = executionCollection.getTableNameWithSchema();
    const indexes = (await app.db.sequelize.getQueryInterface().showIndex(tableInfo)) as TableIndex[];
    return {
      tableInfo,
      names: indexes.map((index) => index.name),
    };
  }

  test('adds (key, id) index when missing and stays idempotent', async () => {
    const queryInterface = app.db.sequelize.getQueryInterface();
    const initial = await showExecutionIndexNames();
    const existingKeyIdIndex = initial.names.find((name) => name.endsWith('executions_key_id'));

    if (existingKeyIdIndex) {
      await queryInterface.removeIndex(initial.tableInfo, existingKeyIdIndex);
    }

    const beforeMigration = await showExecutionIndexNames();
    expect(beforeMigration.names.some((name) => name.endsWith('executions_key_id'))).toBe(false);

    const migration = new Migration({ db: app.db, app } as ConstructorParameters<typeof Migration>[0]);
    await migration.up();

    const afterMigration = await showExecutionIndexNames();
    expect(afterMigration.names).toContain('executions_key_id');

    await expect(migration.up()).resolves.toBeUndefined();
  });
});
