/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { CascadeSelectFieldModel } from '@nocobase/client-v2';
import React from 'react';
import { TreeSelect } from '../components/TreeSelect';
import { translatorOf } from '../locale';

/**
 * The cascader of NocoBase as visitors see it. Its settings and requests stay, only the control is another one, which
 * fits on a phone.
 */
export class PublicFormV2CascadeModel extends CascadeSelectFieldModel {
  render() {
    const { id, value, options, onChange, onDropdownVisibleChange, onSearch } = this.props;
    return (
      <TreeSelect
        id={id}
        value={value}
        options={options}
        isPhone={this.context.isMobileLayout}
        t={translatorOf(this.context)}
        onChange={onChange}
        onOpenChange={onDropdownVisibleChange}
        onSearch={onSearch}
      />
    );
  }
}

export default PublicFormV2CascadeModel;
