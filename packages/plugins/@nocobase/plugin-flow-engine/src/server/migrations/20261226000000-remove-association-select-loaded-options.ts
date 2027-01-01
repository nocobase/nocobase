/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import { castArray, isPlainObject, omit } from 'lodash';

const CASCADER_FIELDS = new Set(['CascadeSelectFieldModel', 'CascadeSelectListFieldModel']);

// These association selectors load records at runtime. Static select and enum options must stay in the model.
const RUNTIME_SELECT_FIELDS = new Set([
  ...CASCADER_FIELDS,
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
          if (!isPlainObject(options) || !isPlainObject(options.props)) {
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

          const { props } = options;
          let nextProps = Array.isArray(props.options) ? omit(props, ['options']) : props;
          // Only Cascaders use children as the dropdown subtree. Leave defaults and other association data intact.
          if (CASCADER_FIELDS.has(use) && props.value != null) {
            const selected = castArray(props.value);
            const paths = selected.map((item) =>
              Array.isArray(item?.children) && item.children.length > 0 ? omit(item, ['children']) : item,
            );
            if (paths.some((item, index) => item !== selected[index])) {
              nextProps = { ...nextProps, value: Array.isArray(props.value) ? paths : paths[0] };
            }
          }
          if (nextProps !== props) {
            await row.update({ options: { ...options, props: nextProps } }, { hooks: false });
          }
        }
      },
    });
  }
}
