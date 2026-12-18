/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockDatabase } from '@nocobase/database';
import executions from '../collections/executions';
import workflows from '../collections/workflows';

it.each([
  { first: workflows, second: executions },
  { first: executions, second: workflows },
])('indexes execution history by key and id when $first.name loads first', async ({ first, second }) => {
  const db = await createMockDatabase();
  try {
    await db.clean({ drop: true });
    db.collection(first);
    db.collection(second);
    await db.sync();

    const table = db.getCollection('executions').getTableNameWithSchema();
    const indexes = await db.sequelize.getQueryInterface().showIndex(table);
    expect(indexes).toContainEqual(
      expect.objectContaining({
        fields: [expect.objectContaining({ attribute: 'key' }), expect.objectContaining({ attribute: 'id' })],
      }),
    );
  } finally {
    await db.close();
  }
});
