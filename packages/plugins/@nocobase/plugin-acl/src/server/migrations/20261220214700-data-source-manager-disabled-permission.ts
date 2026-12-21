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
    const legacy = '!pm.data-source-manager';
    const menu = '!pm.data-source-manager*';
    const changed = await this.sequelize.transaction(async (transaction) => {
      const rows = (await this.db.getRepository('roles').find({
        fields: ['name', 'snippets'],
        filter: { 'snippets.$anyOf': [legacy] },
        transaction,
        lock: transaction.LOCK.UPDATE,
      })) as RoleModel[];
      const updated: RoleModel[] = [];
      for (const role of rows) {
        const current: unknown = role.get('snippets');
        if (!Array.isArray(current) || !current.every((key) => typeof key === 'string')) continue;
        const index = current.indexOf(legacy);
        if (index === -1 || !current.includes('!pm.*') || current.includes('pm.*')) continue;

        // The earlier migration kept an isolated list denial while plugin configuration was off.
        // Keep it denied through the visible switch so an administrator can explicitly grant it again.
        const snippets = current.filter((key) => key !== legacy);
        if (!snippets.includes(menu)) snippets.splice(index, 0, menu);

        // Avoid role save hooks that also rewrite the main data source strategy.
        await role.update({ snippets }, { transaction, hooks: false, silent: true });
        updated.push(role);
      }
      return updated;
    });
    for (const role of changed) role.writeToAcl({ acl: this.app.acl, withOutStrategy: true });
  }
}
