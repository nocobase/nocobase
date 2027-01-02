/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import flowSqlRoles from '../collections/flowSqlRoles';

export default class extends Migration {
  // Check before schema sync. An existing empty table can mean every grant was revoked.
  on = 'beforeLoad';

  async up() {
    const grants = this.db.getCollection('flowSqlRoles') ?? this.db.collection(flowSqlRoles);
    if (await grants.existsInDb()) return;

    const queries = this.db.getCollection('flowSql') ?? this.db.collection({ name: 'flowSql', sync: false });
    const roles = this.db.getCollection('roles') ?? this.db.collection({ name: 'roles', sync: false });
    if (!(await queries.existsInDb()) || !(await roles.existsInDb())) return;

    // Before per-query permissions, every signed-in role could run every saved query. Root always has access.
    const sqlUid = grants.getRealFieldName('sqlUid', true);
    const roleName = grants.getRealFieldName('roleName', true);
    await this.sequelize.transaction(async (transaction) => {
      await this.queryInterface.createTable(grants.getTableNameWithSchema(), grants.model.getAttributes(), {
        transaction,
      });
      await this.sequelize.query(
        `INSERT INTO ${grants.quotedTableName()} (${sqlUid}, ${roleName})
         SELECT q.uid, r.name FROM ${queries.quotedTableName()} q CROSS JOIN ${roles.quotedTableName()} r
         WHERE r.name <> 'root' AND q.uid IS NOT NULL`,
        { transaction },
      );
    });
  }
}
