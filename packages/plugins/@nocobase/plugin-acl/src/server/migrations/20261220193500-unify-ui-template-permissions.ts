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

const templates = '!pm.ui-templates.templates';
const reference = '!pm.ui-templates.reference-v1';
const inherited = '!pm.ui-templates.inherited-v1';
const legacyReference = '!pm.ui-schema-storage.block-templates';
const oldGroup = ['!pm.ui-templates', '!pm.ui-templates.block', '!pm.ui-templates.popup', inherited];
const obsolete = [
  ...oldGroup,
  reference,
  legacyReference,
  '!pm.ui-templates/inherited-v1/:key',
  '!pm.block-templates',
  '!pm.block-templates.reference',
  '!pm.block-templates.inherited',
  '!pm.block-templates/:key',
  '!pm.block-templates/inherited/:key',
];

export default class extends Migration {
  async up() {
    const changed = await this.sequelize.transaction(async (transaction) => {
      const roles = (await this.db.getRepository('roles').find({
        fields: ['name', 'snippets'],
        filter: { 'snippets.$anyOf': obsolete },
        transaction,
        lock: transaction.LOCK.UPDATE,
      })) as RoleModel[];
      const updated: RoleModel[] = [];
      for (const role of roles) {
        const current: unknown = role.get('snippets');
        if (!Array.isArray(current) || !current.every((key) => typeof key === 'string')) continue;
        // V2 only wrote the main exclusion. Never remove it based on the Classic tabs.
        const snippets = current.filter((key) => !obsolete.includes(key));
        if (snippets.length === current.length) continue;
        // Before the shared main key, unchecking the whole group excluded its parent and all four tabs.
        // Partial remnants can survive a later re-grant in Classic.
        const deniedOldGroup =
          oldGroup.every((key) => current.includes(key)) &&
          (current.includes(reference) || current.includes(legacyReference));
        if (deniedOldGroup && !snippets.includes(templates)) snippets.push(templates);

        // Avoid the role save hooks that also rewrite the main data source strategy.
        await role.update({ snippets }, { transaction, hooks: false, silent: true });
        updated.push(role);
      }
      return updated;
    });

    for (const role of changed) role.writeToAcl({ acl: this.app.acl, withOutStrategy: true });
  }
}
