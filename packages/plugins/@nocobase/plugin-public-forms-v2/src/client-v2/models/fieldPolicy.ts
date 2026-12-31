/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { BindingOptions, CollectionField } from '@nocobase/flow-engine';
import { componentsOf, nestedComponents } from '../../common/fields';
import type { AdminField } from '../../common/types';

/** All fields that can be published by their path. Visitors get a form without this list, and need none. */
export const fieldsOf = (ctx: object) => (ctx as { publicFormsV2Fields?: Map<string, AdminField> }).publicFormsV2Fields;

export const joinPath = (prefix: string | undefined, name: string) => (prefix ? `${prefix}.${name}` : name);

/** The components that the server accepts for a field. */
export function allowedBindings(ctx: object, path: string, bindings: BindingOptions[] = []) {
  const field = fieldsOf(ctx)?.get(path);
  return field ? bindings.filter(({ modelName }) => componentsOf(field).includes(modelName)) : [];
}

/** The usual default of NocoBase if it is allowed, otherwise the first one that is. */
export function defaultBinding(
  ctx: object,
  path: string,
  allowed: BindingOptions[],
  usual: BindingOptions | null,
): BindingOptions | null {
  const { relation, nested } = fieldsOf(ctx)?.get(path) ?? {};
  // Creating records is harmless. Letting visitors take existing ones has to be a decision.
  const preferred = relation?.isExclusive && nested ? nestedComponents(nested)[0] : usual?.modelName;
  return allowed.find((item) => item.modelName === preferred) ?? allowed[0] ?? null;
}

/** Settings a component starts with where the usual defaults cannot be published. */
export function startingSettings(field: AdminField | undefined, source: CollectionField | undefined) {
  if (field?.file) {
    // Visitors only upload. Choosing from the files that are already there would mean showing them.
    return { uploadSettings: { allowSelectExistingRecord: { allowSelectExistingRecord: false } } };
  }
  const titleFields = field?.relation?.titleFields;
  if (titleFields?.length && !titleFields.some(({ name }) => name === source?.targetCollectionTitleFieldName)) {
    return { selectSettings: { fieldNames: { label: titleFields[0].name } } };
  }
  return undefined;
}
