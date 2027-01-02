/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Op } from '@nocobase/database';
import { Migration } from '@nocobase/server';
import { sqlTitleValues } from '../helper';
import FlowModelRepository from '../repository';

export default class extends Migration {
  // Let plugins migrate existing SQL names during afterSync before filling in missing ones.
  on = 'afterLoad';

  async up() {
    const queries = this.db.getModel('flowSql');
    const models = this.db.getModel('flowModels');
    const unnamed = { [Op.or]: [{ title: null }, { title: '' }] };
    const limit = 200;
    let after: string | undefined;
    // Updating names removes rows from the result set. Page by the unique UID to avoid skipping a batch.
    for (;;) {
      const rows = await queries.findAll({
        attributes: ['uid'],
        where: { ...unnamed, uid: after === undefined ? { [Op.ne]: null } : { [Op.gt]: after } },
        order: [['uid', 'ASC']],
        limit,
      });
      if (!rows.length) return;
      const uids = rows.map((row) => row.get('uid') as string);
      const blocks = await models.findAll({ attributes: ['uid', 'options'], where: { uid: uids } });
      for (const block of blocks) {
        const uid = block.get('uid') as string;
        // Database collations can also return UIDs that only differ in case.
        if (!uids.includes(uid)) continue;
        const options = FlowModelRepository.optionsToJson(block.get('options') || {});
        if ((options?.use ?? options?.schema?.use) !== 'ChartBlockModel') continue;
        const { title } = sqlTitleValues(
          options.stepParams?.cardSettings?.titleDescription?.title ??
            options.decoratorProps?.title ??
            options.props?.title,
        );
        if (!title) continue;
        await queries.update({ title }, { where: { ...unnamed, uid }, silent: true });
      }
      if (rows.length < limit) return;
      after = uids[uids.length - 1];
    }
  }
}
