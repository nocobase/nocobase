/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';

export default class extends Migration {
  on = 'afterSync';

  async up() {
    await this.sequelize.transaction(async (transaction) => {
      // Plugin employees can also be built-in. Older versions stored the localized profile before defaultPrompt existed.
      await this.db.getRepository('aiEmployees').destroy({
        filter: {
          username: 'orin',
          builtIn: true,
          deprecated: true,
          $or: [
            { defaultPrompt: { $startsWith: 'You are Orin, a professional data modeling assistant for NocoBase.' } },
            {
              defaultPrompt: { $empty: true },
              nickname: 'Orin',
              avatar: 'nocobase-055-male',
              position: { $in: ['Data modeling expert', '数据建模专家', 'Data modeling assistant', '数据建模助手'] },
            },
          ],
        },
        transaction,
      });

      // The skill loader continued to register the modeling skill even after the employee was retired.
      await this.db.getRepository('aiSkills').destroy({
        filter: {
          name: 'data-modeling',
          scope: 'SPECIFIED',
          from: 'loader',
          title: '{{t("ai.skills.dataModeling.title", { ns: "@nocobase/plugin-data-source-manager" })}}',
        },
        transaction,
      });
    });
  }
}
