/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SubTableColumnModel, SubTableFieldModel } from '@nocobase/client-v2';
import {
  type CollectionField,
  type CreateSubModelOptions,
  type FlowEngineContext,
  type FlowModel,
  type FlowModelContext,
  tExpr as coreExpr,
} from '@nocobase/flow-engine';
import { MODELS } from '../../common/constants';
import { type FieldMenuItem, fieldMenu } from './fieldMenu';
import { allowedBindings, defaultBinding, fieldsOf, joinPath, restrictFieldActions } from './fieldPolicy';
import { publicFieldOptions } from './PublicFormV2RecordSelectModel';
import { publicSettings } from './publicSettings';

/** In the menu the model is the sub-table, in the settings of a column it is the column itself. */
function pathOf(ctx: FlowEngineContext, field: CollectionField) {
  const { model, fieldPath } = ctx as { model?: FlowModel; fieldPath?: string };
  return model instanceof PublicFormV2ColumnModel ? model.fieldPath : joinPath(fieldPath, field.name);
}

/** A column of a sub-table. */
export class PublicFormV2ColumnModel extends SubTableColumnModel {
  onInit(options: Parameters<SubTableColumnModel['onInit']>[0]) {
    super.onInit(options);
    restrictFieldActions(this);
  }

  setSubModel(key: string, options: CreateSubModelOptions) {
    return super.setSubModel(key, publicFieldOptions(key, options));
  }

  static defineChildren(ctx: FlowModelContext) {
    const { collection } = ctx.model as SubTableFieldModel;
    const usual = super.defineChildren(ctx) as unknown as FieldMenuItem[];
    return fieldMenu(ctx, usual, collection.getFields(), MODELS.column, ctx.fieldPath) as unknown as ReturnType<
      typeof SubTableColumnModel.defineChildren
    >;
  }

  static getBindingsByField(ctx: FlowEngineContext, field: CollectionField) {
    const bindings = super.getBindingsByField(ctx, field);
    return fieldsOf(ctx) && field ? allowedBindings(ctx, pathOf(ctx, field), bindings) : bindings;
  }

  static getDefaultBindingByField(...args: Parameters<typeof SubTableColumnModel.getDefaultBindingByField>) {
    const usual = super.getDefaultBindingByField(...args);
    const [ctx, field] = args;
    return fieldsOf(ctx) && field ? defaultBinding(this.getBindingsByField(ctx, field), usual) : usual;
  }

  get component() {
    return this.subModels.field as FlowModel | undefined;
  }

  get publicField() {
    return fieldsOf(this.context)?.get(this.fieldPath);
  }
}

PublicFormV2ColumnModel.define({ label: coreExpr('Display fields'), searchable: true, hide: true });

PublicFormV2ColumnModel.registerFlow(publicSettings);

export default PublicFormV2ColumnModel;
