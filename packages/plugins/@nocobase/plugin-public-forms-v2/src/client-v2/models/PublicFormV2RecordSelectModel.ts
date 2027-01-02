/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { RecordSelectFieldModel } from '@nocobase/client-v2';
import { type CreateSubModelOptions, FlowModel, type FlowModelOptions } from '@nocobase/flow-engine';
import { overrideFlow } from './overrideFlow';

const SELECT = 'RecordSelectFieldModel';

/** Use the native picker without its record creation actions. Keep the stored component name for existing forms. */
class PublicFormV2RecordSelectModel extends RecordSelectFieldModel {
  constructor(options: FlowModelOptions) {
    super({ ...options, use: SELECT });
  }

  static get meta() {
    return RecordSelectFieldModel.meta;
  }

  static resolveUse() {
    // The fieldBinding of an existing draft may still point at the native picker.
    return PublicFormV2RecordSelectModel;
  }

  static async getExtraMenuItems(...args: Parameters<typeof FlowModel.getExtraMenuItems>) {
    const items = await super.getExtraMenuItems(...args);
    return items.filter(({ key }) => key !== 'block-reference:save-popup-as-template');
  }
}

PublicFormV2RecordSelectModel.registerFlow(
  overrideFlow(RecordSelectFieldModel, 'selectSettings', (steps) => ({
    ...steps,
    quickCreate: {
      hideInSettings: true,
      handler(ctx) {
        ctx.model.setProps({ quickCreate: 'none' });
      },
    },
  })),
);
for (const key of ['dropdownAdd', 'popupSettings']) {
  PublicFormV2RecordSelectModel.registerFlow(overrideFlow(RecordSelectFieldModel, key, () => ({})));
}

/** Both loading a draft and switching components go through the public item's field slot. */
export function publicFieldOptions(key: string, options: CreateSubModelOptions): CreateSubModelOptions {
  if (key !== 'field' || options instanceof FlowModel) {
    return options;
  }
  const use = options.stepParams?.fieldBinding?.use ?? options.use;
  return use === SELECT || use === RecordSelectFieldModel
    ? { ...options, use: PublicFormV2RecordSelectModel }
    : options;
}
