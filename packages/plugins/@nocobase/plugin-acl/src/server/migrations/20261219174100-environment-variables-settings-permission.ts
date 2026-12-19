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
    const roles = this.db.getRepository('roles');
    const changed = await this.sequelize.transaction(async (transaction) => {
      const rows = (await roles.find({ transaction, lock: transaction.LOCK.UPDATE })) as RoleModel[];
      const updated: RoleModel[] = [];
      for (const role of rows) {
        const current: unknown = role.get('snippets');
        if (!Array.isArray(current) || !current.every((key) => typeof key === 'string')) continue;
        // A positive menu key never granted server actions. Transfer exclusions only.
        const snippets = current.filter((key) => key !== '!pm.environment' && key !== '!pm.environment.index');
        if (snippets.length === current.length) continue;
        if (current.includes('!pm.environment') && !snippets.includes('!pm.environment-variables')) {
          snippets.push('!pm.environment-variables');
        }

        // A normal role save also rewrites the main data source strategy.
        await role.update({ snippets }, { transaction, hooks: false, silent: true });
        updated.push(role);
      }
      return updated;
    });
    for (const role of changed) role.writeToAcl({ acl: this.app.acl, withOutStrategy: true });
  }
}
