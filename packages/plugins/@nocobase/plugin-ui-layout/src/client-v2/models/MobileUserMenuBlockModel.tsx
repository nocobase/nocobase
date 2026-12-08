/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { BlockModel, UserCenterMenuPanel } from '@nocobase/client-v2';
import { tExpr } from '@nocobase/flow-engine';
import React from 'react';
import { NAMESPACE } from '../../constants';

export class MobileUserMenuBlockModel extends BlockModel {
  renderComponent() {
    return <UserCenterMenuPanel model={this} inline />;
  }
}

MobileUserMenuBlockModel.define({
  label: tExpr('User menu', { ns: NAMESPACE }),
  hide: (ctx) => ctx.layout?.layoutModelClass !== 'MobileLayoutModel',
});
