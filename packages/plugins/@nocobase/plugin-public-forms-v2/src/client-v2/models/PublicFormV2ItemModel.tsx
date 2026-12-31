/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FormItemModel } from '@nocobase/client-v2';
import {
  type CollectionField,
  type CreateSubModelOptions,
  type FlowEngineContext,
  type FlowModel,
  type FlowModelContext,
  tExpr as coreExpr,
} from '@nocobase/flow-engine';
import { MODELS } from '../../common/constants';
import { fieldMenu } from './fieldMenu';
import { allowedBindings, defaultBinding, fieldsOf, joinPath, restrictFieldActions } from './fieldPolicy';
import { publicFieldOptions } from './PublicFormV2RecordSelectModel';
import { publicSettings } from './publicSettings';

/** The path of a field in a menu or in the settings of an item. It has a prefix inside of a sub-form. */
function pathOf(ctx: FlowEngineContext, field: CollectionField) {
  const { model, prefixFieldPath } = ctx as { model?: FlowModel; prefixFieldPath?: string };
  return model instanceof PublicFormV2ItemModel ? model.fieldPath : joinPath(prefixFieldPath, field.name);
}

/** A field of the form, or of a sub-form. */
export class PublicFormV2ItemModel extends FormItemModel {
  onInit(options: Parameters<FormItemModel['onInit']>[0]) {
    super.onInit(options);
    restrictFieldActions(this);
  }

  setSubModel(key: string, options: CreateSubModelOptions) {
    return super.setSubModel(key, publicFieldOptions(key, options));
  }

  static defineChildren(ctx: FlowModelContext) {
    const collectionFields: CollectionField[] = ctx.collection?.getFields() ?? [];
    return fieldMenu(ctx, super.defineChildren(ctx), collectionFields, MODELS.item, ctx.prefixFieldPath);
  }

  static getBindingsByField(ctx: FlowEngineContext, field: CollectionField) {
    const bindings = super.getBindingsByField(ctx, field);
    return fieldsOf(ctx) && field ? allowedBindings(ctx, pathOf(ctx, field), bindings) : bindings;
  }

  static getDefaultBindingByField(...args: Parameters<typeof FormItemModel.getDefaultBindingByField>) {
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

PublicFormV2ItemModel.define({
  label: coreExpr('Display fields'),
  searchable: true,
  searchPlaceholder: coreExpr('Search fields'),
  sort: 100,
});

PublicFormV2ItemModel.registerFlow(publicSettings);

// Only for this class, so that the forms on other pages do not offer them.
PublicFormV2ItemModel.bindModelToInterface(MODELS.subForm, ['m2o', 'obo', 'oho'], { order: 100 });
PublicFormV2ItemModel.bindModelToInterface(MODELS.subFormList, ['o2m', 'm2m', 'mbm'], { order: 100 });
PublicFormV2ItemModel.bindModelToInterface(MODELS.subTable, ['o2m', 'm2m', 'mbm'], { order: 200 });

export default PublicFormV2ItemModel;
