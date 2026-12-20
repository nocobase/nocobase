/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import type { RoleModel } from '../model/RoleModel';

export default class extends Migration {
  async up() {
    const group = '!pm.backups';
    const list = '!pm.backups.list';
    const roles = this.db.getRepository('roles');
    const changed = await this.sequelize.transaction(async (transaction) => {
      const rows = (await roles.find({
        fields: ['name', 'snippets'],
        filter: { 'snippets.$anyOf': [group] },
        transaction,
        lock: transaction.LOCK.UPDATE,
      })) as RoleModel[];
      const updated: RoleModel[] = [];
      for (const role of rows) {
        const current: unknown = role.get('snippets');
        // The former group switch also represented the list, even with plugin configuration off.
        if (!Array.isArray(current) || !current.includes(group) || current.includes(list)) continue;
        const snippets = [...current, list];
        // Saving through the role repository would also rewrite the main data source strategy.
        await role.update({ snippets }, { transaction, hooks: false, silent: true });
        updated.push(role);
      }
      return updated;
    });
    for (const role of changed) role.writeToAcl({ acl: this.app.acl, withOutStrategy: true });
  }
}
