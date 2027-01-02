/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { CascadeSelectListFieldModel } from '@nocobase/client-v2';
import React from 'react';
import { TreeSelectList } from '../components/TreeSelect';
import { translatorOf } from '../locale';

/** The same for several records. The list of NocoBase goes on showing the old ones after a row was removed. */
export class PublicFormV2CascadeListModel extends CascadeSelectListFieldModel {
  render() {
    const { id, value, options, onChange, onDropdownVisibleChange, onSearch } = this.props;
    return (
      <TreeSelectList
        id={id}
        value={Array.isArray(value) ? value : []}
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

export default PublicFormV2CascadeListModel;
