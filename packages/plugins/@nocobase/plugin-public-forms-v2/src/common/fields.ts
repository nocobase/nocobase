/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { COMPONENTS, MODELS } from './constants';
import type { AdminField } from './types';

type WithNested<T> = { name: string; nested?: { fields: T[] } };

/** All fields with their paths. The ones inside a sub-form or a sub-table follow the relation they belong to. */
export function flattenFields<T extends WithNested<T>>(fields: T[]): { path: string; field: T; parent?: T }[] {
  return fields.flatMap((field) => [
    { path: field.name, field },
    ...(field.nested?.fields ?? []).map((item) => ({ path: `${field.name}.${item.name}`, field: item, parent: field })),
  ]);
}

export function fieldAt<T extends WithNested<T>>(fields: T[], path: unknown) {
  return flattenFields(fields).find((item) => item.path === path);
}

/** The components that create related records. The first one is the default. */
export const nestedComponents = ({ multiple }: { multiple: boolean }): string[] =>
  multiple ? [MODELS.subTable, MODELS.subFormList] : [MODELS.subForm];

export const TREE_COMPONENTS = ['CascadeSelectFieldModel', 'CascadeSelectListFieldModel'];

/** The components that can be used for a field. */
export function componentsOf({ kind, relation, nested }: Pick<AdminField, 'kind' | 'relation' | 'nested'>): string[] {
  return [
    ...(kind ? COMPONENTS[kind] : []),
    ...(relation?.isTree ? [TREE_COMPONENTS[relation.multiple ? 1 : 0]] : []),
    ...(nested ? nestedComponents(nested) : []),
  ];
}
