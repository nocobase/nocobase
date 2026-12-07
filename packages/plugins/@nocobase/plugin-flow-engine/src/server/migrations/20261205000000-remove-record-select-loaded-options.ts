/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import _ from 'lodash';

// Record select field models load their dropdown options at runtime and reset `props.options` in `onInit`, so a persisted
// `props.options` is never read. Older clients serialized the loaded target records into the model; remove them.
const RECORD_SELECT_MODEL_USES = new Set([
  'RecordSelectFieldModel',
  'FilterFormRecordSelectFieldModel',
  'FilterFormCustomRecordSelectFieldModel',
  'UserRolesSelectFieldModel',
]);

export default class extends Migration {
  on = 'afterLoad';

  async up() {
    const repository = this.context.db.getRepository('flowModels');

    await repository.chunk({
      chunkSize: 500,
      sort: ['uid'],
      callback: async (rows) => {
        for (const row of rows) {
          const options = row.get('options');
          if (!_.isPlainObject(options) || !_.isPlainObject(options.props) || !Array.isArray(options.props.options)) {
            continue;
          }
          const isApprovalRecordSelect =
            options.use === 'PatternFormFieldModel' &&
            options.stepParams?.fieldBinding?.use === 'RecordSelectFieldModel';
          if (!RECORD_SELECT_MODEL_USES.has(options.use) && !isApprovalRecordSelect) {
            continue;
          }

          await row.update(
            {
              options: {
                ...options,
                props: _.omit(options.props, ['options']),
              },
            },
            {
              hooks: false,
            },
          );
        }
      },
    });
  }
}
