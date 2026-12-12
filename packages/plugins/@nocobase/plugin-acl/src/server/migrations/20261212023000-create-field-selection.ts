/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import { DataTypes } from 'sequelize';

export default class extends Migration {
  on = 'afterSync';

  async up() {
    for (const name of ['rolesResourcesActions', 'dataSourcesRolesResourcesActions']) {
      const collection = this.db.getCollection(name);
      const field = collection?.getField('fieldsConfigured');
      if (field && !(await field.existsInDb())) {
        await this.queryInterface.addColumn(collection.getTableNameWithSchema(), field.columnName(), DataTypes.BOOLEAN);
      }
    }
  }
}
