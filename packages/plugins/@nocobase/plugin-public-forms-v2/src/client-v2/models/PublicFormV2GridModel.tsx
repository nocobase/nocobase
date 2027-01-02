/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SettingOutlined } from '@ant-design/icons';
import { FormGridModel } from '@nocobase/client-v2';
import { AddSubModelButton, type FlowModel, FlowSettingsButton } from '@nocobase/flow-engine';
import { pick } from 'lodash';
import React from 'react';
import { MODELS } from '../../common/constants';

/** The layout settings of the form block, the way its fields need them. */
export function layoutOf(block: FlowModel | undefined) {
  const props = pick(block?.props, ['layout', 'labelAlign', 'labelWidth', 'labelWrap', 'colon']);
  return props.layout === 'vertical' ? { ...props, labelWidth: '100%', labelWrap: true } : props;
}

/** The fields of the form, or of a sub-form. */
export class PublicFormV2GridModel extends FormGridModel {
  onInit(options: Parameters<FormGridModel['onInit']>[0]) {
    super.onInit(options);
    // The form block hands its layout settings to the fields it was loaded with. A field that is added later gets them here.
    this.emitter.on('onSubModelAdded', (item: FlowModel) => {
      item.setProps(layoutOf(this.context.blockModel));
    });
  }

  renderAddSubModelButton() {
    return (
      <AddSubModelButton
        subModelKey="items"
        subModelBaseClasses={this.context.prefixFieldPath ? [MODELS.item] : [MODELS.item, MODELS.other]}
        model={this}
        keepDropdownOpen
      >
        <FlowSettingsButton icon={<SettingOutlined />}>{this.translate('Fields')}</FlowSettingsButton>
      </AddSubModelButton>
    );
  }
}

export default PublicFormV2GridModel;
