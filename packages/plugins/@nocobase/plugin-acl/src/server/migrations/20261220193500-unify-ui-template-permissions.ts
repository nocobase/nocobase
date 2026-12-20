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
const uiTemplates = '!pm.ui-templates';
const blockTemplates = '!pm.block-templates';
const legacyReference = '!pm.ui-schema-storage.block-templates';
const reference = '!pm.ui-templates.reference-v1';
const obsolete = [
  uiTemplates,
  '!pm.ui-templates.block',
  '!pm.ui-templates.popup',
  '!pm.ui-templates.inherited-v1',
  reference,
  legacyReference,
  '!pm.ui-templates/inherited-v1/:key',
  blockTemplates,
  '!pm.block-templates.reference',
  '!pm.block-templates.inherited',
  '!pm.block-templates/:key',
  '!pm.block-templates/inherited/:key',
];

export default class extends Migration {
  private async getLegacyMainSnippets() {
    // #9591 switched both editors to the current key on separate alpha and beta branches.
    if (await this.app.version.satisfies('>=2.1.0-alpha.47 <2.1.0-beta || >=2.1.0-beta.45')) return [];
    // #8163 moved the Classic tabs under UI templates.
    if (await this.app.version.satisfies('>=2.0.0-alpha.57')) return [uiTemplates];

    // #6398 hid the original reference template entry once the block templates page replaced it.
    if (
      await this.app.version.satisfies('>=1.6.0-alpha.31 <1.6.0-beta || >=1.7.0-alpha <1.7.0-beta || >=1.7.0-beta.9')
    ) {
      return [blockTemplates];
    }
    // #12356 may already have renamed the original key. Two alpha releases displayed both entries.
    const keys = [legacyReference, reference];
    if (await this.app.version.satisfies('>=1.6.0-alpha.29 <1.6.0-alpha.31')) keys.push(blockTemplates);
    return keys;
  }

  async up() {
    const legacyMain = await this.getLegacyMainSnippets();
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
        // V2 can re-enable the main switch while leaving all of the old Classic exclusions in place.
        const snippets = current.filter((key) => !obsolete.includes(key));
        if (snippets.length === current.length) continue;
        if (!snippets.includes(templates) && legacyMain.some((key) => current.includes(key))) {
          snippets.push(templates);
        }

        // Avoid the role save hooks that also rewrite the main data source strategy.
        await role.update({ snippets }, { transaction, hooks: false, silent: true });
        updated.push(role);
      }
      return updated;
    });

    for (const role of changed) role.writeToAcl({ acl: this.app.acl, withOutStrategy: true });
  }
}
