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
    await this.db.getRepository('aiEmployees').destroy({
      filter: { username: 'orin', builtIn: true },
    });

    // Other plugins can register a skill with the same name through the loader.
    await this.db.getRepository('aiSkills').destroy({
      filter: {
        name: 'data-modeling',
        scope: 'SPECIFIED',
        from: 'loader',
        title: '{{t("ai.skills.dataModeling.title", { ns: "@nocobase/plugin-data-source-manager" })}}',
      },
    });
  }
}
