/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SubFormListFieldModel } from '@nocobase/client-v2';
import { tExpr as coreExpr } from '@nocobase/flow-engine';
import React from 'react';
import { DEFAULT_ROWS, MODELS } from '../../common/constants';
import { SubForms } from '../components/SubForms';
import { overrideFlow } from './overrideFlow';

/** The list of sub-forms of NocoBase for records that a visitor creates. The settings show the original. */
export class PublicFormV2SubFormListModel extends SubFormListFieldModel {
  render() {
    const { name, maxRows = DEFAULT_ROWS } = this.props;
    return this.context.publicFormsV2 ? (
      <SubForms model={this} name={name} maxRows={maxRows} isRequired={this.parent?.props.required === true} />
    ) : (
      React.cloneElement(super.render(), { allowAddNew: true, allowSelectExistingRecord: false })
    );
  }
}

PublicFormV2SubFormListModel.define({
  label: coreExpr('Subform'),
  createModelOptions: { use: MODELS.subFormList, subModels: { grid: { use: MODELS.grid } } },
});

// Adding and removing is always possible up to the number of rows, choosing records never is. Linkage rules inside of
// a sub-form cannot be published yet.
for (const key of ['subFormListSettings', 'selectExitRecordSettings', 'eventSettings']) {
  PublicFormV2SubFormListModel.registerFlow(overrideFlow(SubFormListFieldModel, key, () => ({})));
}

export default PublicFormV2SubFormListModel;
