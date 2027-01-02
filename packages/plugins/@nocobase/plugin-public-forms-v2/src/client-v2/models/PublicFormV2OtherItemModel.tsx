/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FormCustomItemModel } from '@nocobase/client-v2';
import { FlowModel, type FlowModelContext } from '@nocobase/flow-engine';
import { tExpr } from '../locale';

const ITEMS = ['DividerItemModel', 'MarkdownItemModel'];

/** The menu entries next to the fields. Items that run code are not offered, because they cannot be published. */
export class PublicFormV2OtherItemModel extends FlowModel {
  static defineChildren(ctx: FlowModelContext) {
    return FormCustomItemModel.defineChildren(ctx).filter((item) => ITEMS.includes(item.key));
  }
}

PublicFormV2OtherItemModel.define({ hide: true, label: tExpr('Others') });

export default PublicFormV2OtherItemModel;
