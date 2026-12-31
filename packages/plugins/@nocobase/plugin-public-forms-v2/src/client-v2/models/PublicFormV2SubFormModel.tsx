/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SubFormFieldModel } from '@nocobase/client-v2';
import { tExpr as coreExpr } from '@nocobase/flow-engine';
import { MODELS } from '../../common/constants';
import { overrideFlow } from './overrideFlow';

/** The sub-form of NocoBase for a record that a visitor creates. */
export class PublicFormV2SubFormModel extends SubFormFieldModel {}

PublicFormV2SubFormModel.define({
  label: coreExpr('Subform'),
  createModelOptions: { use: MODELS.subForm, subModels: { grid: { use: MODELS.grid } } },
});

// Linkage rules inside of a sub-form cannot be published yet.
PublicFormV2SubFormModel.registerFlow(overrideFlow(SubFormFieldModel, 'eventSettings', () => ({})));

export default PublicFormV2SubFormModel;
