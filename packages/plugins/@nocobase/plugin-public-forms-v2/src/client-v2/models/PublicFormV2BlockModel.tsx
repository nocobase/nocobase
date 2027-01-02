/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { CreateFormModel } from '@nocobase/client-v2';
import type { FlowModel } from '@nocobase/flow-engine';
import { MODELS } from '../../common/constants';
import { layoutOf } from './PublicFormV2GridModel';

/** The native form block with public form fields and settings. */
export class PublicFormV2BlockModel extends CreateFormModel {
  customModelClasses = { FormItemModel: MODELS.item, FormGridModel: MODELS.grid };

  static async getExtraMenuItems(...args: Parameters<typeof FlowModel.getExtraMenuItems>) {
    const items = await super.getExtraMenuItems(...args);
    return items.filter(({ key }) => key !== 'block-reference:convert-to-template');
  }
}

PublicFormV2BlockModel.define({ hide: true });

// The layout settings of the form only reach the fields of the form itself.
PublicFormV2BlockModel.registerFlow({
  key: 'subFormLayout',
  sort: 1000,
  steps: {
    apply: {
      handler(ctx) {
        const grid = ctx.model.subModels.grid as FlowModel | undefined;
        grid?.mapSubModels('items', (item) => {
          const inner = (item.subModels.field as FlowModel | undefined)?.subModels.grid as FlowModel | undefined;
          inner?.mapSubModels('items', (field) => field.setProps(layoutOf(ctx.model)));
        });
      },
    },
  },
});

export default PublicFormV2BlockModel;
