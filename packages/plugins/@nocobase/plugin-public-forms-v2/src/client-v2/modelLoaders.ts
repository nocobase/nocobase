/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FlowEngine } from '@nocobase/flow-engine';
import { MODELS } from '../common/constants';

export function registerModels(flowEngine: Pick<FlowEngine, 'registerModelLoaders'>) {
  flowEngine.registerModelLoaders({
    [MODELS.design]: { loader: () => import('./models/PublicFormV2DesignModel') },
    [MODELS.form]: { loader: () => import('./models/PublicFormV2BlockModel') },
    [MODELS.grid]: { loader: () => import('./models/PublicFormV2GridModel') },
    [MODELS.item]: { loader: () => import('./models/PublicFormV2ItemModel') },
    [MODELS.other]: { loader: () => import('./models/PublicFormV2OtherItemModel') },
    [MODELS.subForm]: { loader: () => import('./models/PublicFormV2SubFormModel') },
    [MODELS.subFormList]: { loader: () => import('./models/PublicFormV2SubFormListModel') },
    [MODELS.subTable]: { loader: () => import('./models/PublicFormV2SubTableModel') },
    [MODELS.cascade]: { loader: () => import('./models/PublicFormV2CascadeModel') },
    [MODELS.cascadeList]: { loader: () => import('./models/PublicFormV2CascadeListModel') },
    [MODELS.column]: { loader: () => import('./models/PublicFormV2ColumnModel') },
    [MODELS.submit]: { loader: () => import('./models/PublicFormV2SubmitActionModel') },
  });
}
