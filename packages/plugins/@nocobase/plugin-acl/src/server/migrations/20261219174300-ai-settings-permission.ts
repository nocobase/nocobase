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
    const listKey = 'pm.ai.list';
    const legacy = [oldKey, '!' + oldKey, '!pm.ai.employees'];
    // Compare wildcard rules with the ACL's own matcher even when the AI plugin is disabled.
    const acl = new ACL();
    acl.registerSnippet({ name: oldKey, actions: [] });
    acl.registerSnippet({ name: listKey, actions: [] });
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
        const snippets = current.filter((key) => !legacy.includes(key));
        // The global switch can be enabled again without editing the saved per-plugin rules.
        matcher.snippets = new Set(current.filter((key) => key !== '!pm.*'));
        const { allowed, rejected } = matcher.effectiveSnippets();
        // A rule like pm.ai.ai-* used to grant the list. A rule like pm.ai.l* must not start granting it.
        const lostGrant = allowed.includes(oldKey) && !allowed.includes(listKey) && !rejected.includes(listKey);
        const newGrant = !allowed.includes(oldKey) && allowed.includes(listKey) && !current.includes(listKey);
        const lostDenial = rejected.includes(oldKey) && !rejected.includes(listKey);
        // Only the old server key could grant access. Both the menu and the server could deny it.
        const grant = current.includes(oldKey) || lostGrant;
        const deny = current.includes('!pm.ai.employees') || current.includes('!' + oldKey) || lostDenial || newGrant;
        if (snippets.length === current.length && !lostGrant && !lostDenial && !newGrant) continue;
        if (grant && !snippets.includes(listKey)) snippets.push(listKey);
        if (deny && !snippets.includes('!' + listKey)) snippets.push('!' + listKey);

        // A normal role save also rewrites the main data source strategy.
        await role.update({ snippets }, { transaction, hooks: false, silent: true });
        updated.push(role);
      }
      return updated;
    });
    for (const role of changed) role.writeToAcl({ acl: this.app.acl, withOutStrategy: true });
  }
}
