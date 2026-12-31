/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { BindingOptions, CollectionField, FlowModel } from '@nocobase/flow-engine';
import { componentsOf } from '../../common/fields';
import type { AdminField } from '../../common/types';

/** All fields that can be published by their path. Visitors get a form without this list, and need none. */
export const fieldsOf = (ctx: object) => (ctx as { publicFormsV2Fields?: Map<string, AdminField> }).publicFormsV2Fields;

export const joinPath = (prefix: string | undefined, name: string) => (prefix ? `${prefix}.${name}` : name);

/** Public fields cannot open record details or create records from a dropdown. */
export function restrictFieldActions(item: FlowModel) {
  item.context.defineProperty('disableFieldClickToOpen', { value: true });
  item.context.defineProperty('disableFieldQuickCreate', { value: true });
  item.emitter.on('onSubModelAdded', (field: FlowModel) => {
    // A saved switch overrides the native default. The popup menu also checks the step directly.
    if (field.getFlow('displayFieldSettings')?.steps.clickToOpen) {
      field.setStepParams('displayFieldSettings', 'clickToOpen', { clickToOpen: false });
    }
  });
}

/** The components that the server accepts for a field. */
export function allowedBindings(ctx: object, path: string, bindings: BindingOptions[] = []) {
  const field = fieldsOf(ctx)?.get(path);
  return field ? bindings.filter(({ modelName }) => componentsOf(field).includes(modelName)) : [];
}

/** Prefer a dropdown only when the relation allows choosing existing records. */
export function defaultBinding(allowed: BindingOptions[], usual: BindingOptions | null): BindingOptions | null {
  return (
    allowed.find(({ modelName }) => modelName === 'RecordSelectFieldModel') ??
    allowed.find(({ modelName }) => modelName === usual?.modelName) ??
    allowed[0] ??
    null
  );
}

/** Settings a component starts with where the usual defaults cannot be published. */
export function startingSettings(field: AdminField, source: CollectionField) {
  const titleFields = field.relation?.titleFields;
  if (titleFields?.length && !titleFields.some(({ name }) => name === source.targetCollectionTitleFieldName)) {
    return { selectSettings: { fieldNames: { label: titleFields[0].name } } };
  }
  return undefined;
}
