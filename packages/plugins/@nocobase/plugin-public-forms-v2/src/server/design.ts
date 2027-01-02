/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { uid } from '@nocobase/utils';
import { MODELS } from '../common/constants';
import type { ModelNode } from '../common/types';

type Options = {
  key: string;
  success: string;
  dataSource: string;
  collection: string;
};

// The defaults of the form block, but without a colon after every label. It can be switched on again in the settings.
const LAYOUT = { layout: 'vertical', labelAlign: 'left', labelWidth: 120, labelWrap: true, colon: false };

/** The configuration a new form starts with. From then on it is edited like any other block. */
export function createDesign({ key, success, dataSource, collection }: Options): ModelNode {
  return {
    uid: key,
    use: MODELS.design,
    subModels: {
      form: {
        uid: uid(),
        use: MODELS.form,
        stepParams: {
          resourceSettings: { init: { dataSourceKey: dataSource, collectionName: collection } },
        },
        subModels: {
          grid: { uid: uid(), use: MODELS.grid, stepParams: { formModelSettings: { layout: LAYOUT } } },
          actions: [{ uid: uid(), use: MODELS.submit }],
        },
      },
      success: {
        uid: uid(),
        use: MODELS.success,
        stepParams: { markdownBlockSettings: { editMarkdown: { content: success } } },
      },
    },
  };
}
