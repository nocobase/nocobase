/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { ACL } from '@nocobase/acl';
import { Migration } from '@nocobase/server';
import type { RoleModel } from '../model/RoleModel';

export default class extends Migration {
  async up() {
    const oldKey = 'pm.ai.ai-employees';
    const menuKey = 'pm.ai.employees';
    // Compare wildcard rules with the ACL's own matcher even when the AI plugin is disabled.
    const acl = new ACL();
    acl.registerSnippet({ name: oldKey, actions: [] });
    acl.registerSnippet({ name: menuKey, actions: [] });
    const matcher = acl.define({ role: 'migration' });
    const roles = this.db.getRepository('roles');
    const changed = await this.sequelize.transaction(async (transaction) => {
      const rows = (await roles.find({
        fields: ['name', 'snippets'],
        transaction,
        lock: transaction.LOCK.UPDATE,
      })) as RoleModel[];
      const updated: RoleModel[] = [];
      for (const role of rows) {
        const current: unknown = role.get('snippets');
        if (!Array.isArray(current) || !current.every((key) => typeof key === 'string')) continue;
        // Compare saved rules even when the global switch is off. A positive menu key alone never granted actions.
        matcher.snippets = new Set(current.filter((key) => key !== '!pm.*' && key !== menuKey));
        const { allowed, rejected } = matcher.effectiveSnippets();
        const wasAllowed = allowed.includes(oldKey);
        const menuDenied = rejected.includes(menuKey);
        const preserveGrant = wasAllowed && !menuDenied && (current.includes(oldKey) || !allowed.includes(menuKey));
        const preserveDenial = current.includes('!' + oldKey) || (rejected.includes(oldKey) && !menuDenied);
        const newWildcardGrant = !wasAllowed && allowed.includes(menuKey);
        const snippets = current.filter(
          (key) => key !== oldKey && key !== '!' + oldKey && (key !== menuKey || (wasAllowed && !menuDenied)),
        );
        if (preserveGrant && !snippets.includes(menuKey)) snippets.push(menuKey);
        if ((preserveDenial || newWildcardGrant) && !snippets.includes('!' + menuKey)) snippets.push('!' + menuKey);
        if (snippets.length === current.length && snippets.every((key, i) => key === current[i])) continue;

        // A normal role save also rewrites the main data source strategy.
        await role.update({ snippets }, { transaction, hooks: false, silent: true });
        updated.push(role);
      }
      return updated;
    });
    for (const role of changed) role.writeToAcl({ acl: this.app.acl, withOutStrategy: true });
  }
}
