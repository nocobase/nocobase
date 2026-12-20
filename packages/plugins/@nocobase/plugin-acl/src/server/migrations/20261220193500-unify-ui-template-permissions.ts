/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import { UI_TEMPLATE_PERMISSION_MARKER } from '../constants';
import type { RoleModel } from '../model/RoleModel';

const templates = '!pm.ui-templates.templates';
const reference = '!pm.ui-templates.reference-v1';
const inherited = '!pm.ui-templates.inherited-v1';
const legacyReference = '!pm.ui-schema-storage.block-templates';
const exclusions = [
  templates,
  reference,
  inherited,
  legacyReference,
  // These removed menu entries no longer grant or deny any actions.
  '!pm.block-templates',
  '!pm.block-templates.reference',
  '!pm.block-templates.inherited',
  '!pm.block-templates/:key',
  '!pm.block-templates/inherited/:key',
];

export default class extends Migration {
  async up() {
    const changed = await this.sequelize.transaction(async (transaction) => {
      // A lone denial used to mean "modern templates only". After conversion it denies all three.
      // Record the format in the same transaction so a retry cannot reopen a denied role.
      const [, firstRun] = await this.db.getModel('migrations').findOrCreate({
        where: { name: UI_TEMPLATE_PERMISSION_MARKER },
        transaction,
      });
      if (!firstRun) return [];

      const roles = (await this.db.getRepository('roles').find({
        fields: ['name', 'snippets'],
        filter: { 'snippets.$anyOf': exclusions },
        transaction,
        lock: transaction.LOCK.UPDATE,
      })) as RoleModel[];
      const updated: RoleModel[] = [];
      for (const role of roles) {
        const current: unknown = role.get('snippets');
        if (!Array.isArray(current) || !current.every((key) => typeof key === 'string')) continue;
        const denyAll =
          current.includes(templates) &&
          current.includes(inherited) &&
          (current.includes(reference) || current.includes(legacyReference));
        const keepIndex = denyAll ? current.indexOf(templates) : -1;
        const snippets = current.filter((key, index) => index === keepIndex || !exclusions.includes(key));
        if (snippets.length === current.length) continue;
        // Avoid the role save hooks that also rewrite the main data source strategy.
        await role.update({ snippets }, { transaction, hooks: false, silent: true });
        updated.push(role);
      }
      return updated;
    });

    for (const role of changed) role.writeToAcl({ acl: this.app.acl, withOutStrategy: true });
  }
}
