/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import { isPlainObject, omit } from 'lodash';

// These association selectors load records at runtime. Static select and enum options must stay in the model.
const RUNTIME_SELECT_FIELDS = new Set([
  'CascadeSelectFieldModel',
  'CascadeSelectListFieldModel',
  'RecordSelectFieldModel',
  'FilterFormRecordSelectFieldModel',
  'FilterFormCustomRecordSelectFieldModel',
  'UserRolesSelectFieldModel',
  'PatternRecordSelectFieldModel',
]);

export default class extends Migration {
  on = 'afterLoad';

  async up() {
    const repository = this.context.db.getRepository('flowModels');

    await repository.chunk({
      chunkSize: 100,
      sort: ['uid'],
      callback: async (rows) => {
        for (const row of rows) {
          const options = row.get('options');
          if (!isPlainObject(options) || !isPlainObject(options.props) || !Array.isArray(options.props.options)) {
            continue;
          }

          // Bulk edit can pass a constructor as "use", which is omitted from JSON. Only infer it in a field slot.
          const isFieldWrapper =
            options.use === 'PatternFormFieldModel' ||
            options.use === 'FieldModel' ||
            (options.use == null && options.subKey === 'field');
          if (!isFieldWrapper && !RUNTIME_SELECT_FIELDS.has(options.use)) {
            continue;
          }
          // As in FieldModel.resolveUse, an explicit binding takes precedence, including a switch to a static select.
          const use = options.stepParams?.fieldBinding?.use || options.use;
          if (!RUNTIME_SELECT_FIELDS.has(use)) {
            continue;
          }

          await row.update({ options: { ...options, props: omit(options.props, ['options']) } }, { hooks: false });
        }
      },
    });
  }
}
