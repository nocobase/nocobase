/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { EXECUTION_STATUS, WorkflowModel } from '@nocobase/plugin-workflow';
import { getApp } from '@nocobase/plugin-workflow-test';

it.skipIf(!process.env.DB_DIALECT || process.env.DB_DIALECT === 'sqlite')(
  'lets synchronous workflow nodes read uncommitted rows and keeps the caller in control of rollback',
  async () => {
    const app = await getApp({ plugins: ['collection-sql', 'workflow-aggregate', 'workflow-sql'] });
    const { db } = app;
    try {
      const posts = db.getCollection('posts');
      await posts.repository.create({ values: { title: 'earlier', score: 30 } });
      db.collection({
        name: 'postReport',
        sql: `select title, score from ${posts.quotedTableName()}`,
        fields: [
          { name: 'title', type: 'string' },
          { name: 'score', type: 'double' },
        ],
      });
      const workflow: WorkflowModel = await db.getRepository('workflows').create({
        values: { enabled: true, sync: true, type: 'collection', config: { mode: 1, collection: 'posts' } },
      });
      const query = await workflow.createNode({
        type: 'query',
        config: { collection: 'postReport', failOnEmpty: true, params: { filter: { title: 'new' } } },
      });
      const sum = await workflow.createNode({
        type: 'aggregate',
        config: { collection: 'postReport', aggregator: 'sum', params: { field: 'score' } },
        upstreamId: query.id,
      });
      await query.setDownstream(sum);
      const sql = await workflow.createNode({
        type: 'sql',
        config: { sql: `update ${posts.quotedTableName()} set score = 80 where title = 'new'` },
        upstreamId: sum.id,
      });
      await sum.setDownstream(sql);

      const transaction = await db.sequelize.transaction();
      try {
        await posts.repository.create({ values: { title: 'new', score: 70 }, transaction });
        // Workflow execution logs are persisted separately from the business transaction.
        const [execution] = await workflow.getExecutions();
        expect(execution.status).toBe(EXECUTION_STATUS.RESOLVED);
        const [first, second] = await execution.getJobs({ order: [['id', 'ASC']] });
        expect(first.result).toMatchObject({ title: 'new', score: 70 });
        expect(second.result).toBe(100);
        expect(await posts.model.sum('score', { transaction })).toBe(110);
      } finally {
        await transaction.rollback();
      }
      expect(await posts.model.sum('score')).toBe(30);
    } finally {
      await app.destroy();
    }
  },
);
